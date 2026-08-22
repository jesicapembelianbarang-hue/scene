import { Worker, QueueEvents, Job } from "bullmq";
import IORedis from "ioredis";
import { PrismaClient, Status } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { getPresignedDownloadUrl, getPresignedUploadUrl } from "../src/lib/storage";
import { buildFFmpegCommand, validateJobData } from "../src/lib/ffmpeg";
import { VideoJobData } from "../src/lib/queue";
import fs from "fs";
import path from "path";
import os from "os";
import https from "https";
import http from "http";
import { spawn } from "child_process";

const prisma = (() => {
  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL is not set");
    process.exit(1);
  }
  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
  return new PrismaClient({ adapter });
})();

const connection = new IORedis(process.env.REDIS_URL || "redis://localhost:6379", {
  maxRetriesPerRequest: null,
});
const isLocalDev = !process.env.R2_ACCOUNT_ID;

const worker = new Worker<VideoJobData>(
  "video-processing",
  async (job: Job<VideoJobData>) => {
    const data = job.data;
    const { jobId, inputKey, outputKey } = data;

    console.log(`[${new Date().toISOString()}] Starting processing for job ${jobId}`);

    const inputPath = path.join(os.tmpdir(), `${jobId}_input.mp4`);
    const outputPath = path.join(os.tmpdir(), `${jobId}_output.mp4`);

    try {
      await updateJob(jobId, {
        status: Status.PROCESSING,
        progress: 10,
        currentStage: "PREPARING",
      });

      console.log(`[${new Date().toISOString()}] Downloading video for job ${jobId}`);

      if (isLocalDev) {
        const localPath = path.join(process.cwd(), "uploads", inputKey.split("/").pop() || inputKey);
        if (fs.existsSync(localPath)) {
          fs.copyFileSync(localPath, inputPath);
        } else {
          throw new Error("Input file not found in local storage");
        }
      } else {
        const downloadUrl = await getPresignedDownloadUrl(inputKey, 3600);
        await downloadFile(downloadUrl, inputPath);
      }

      await updateJob(jobId, {
        status: Status.PROCESSING,
        progress: 20,
        currentStage: "DETECTING",
      });

      console.log(`[${new Date().toISOString()}] Analyzing for job ${jobId}`);

      const validationError = validateJobData(data);
      if (validationError) {
        throw new Error(validationError);
      }

      await updateJob(jobId, {
        status: Status.PROCESSING,
        progress: 30,
        currentStage: "REMOVING",
      });

      console.log(`[${new Date().toISOString()}] Running FFmpeg for job ${jobId}`);

      const ffmpegArgs = buildFFmpegCommand(inputPath, outputPath, data);
      console.log(`FFmpeg command: ffmpeg ${ffmpegArgs.join(" ")}`);

      await runFFmpeg(ffmpegArgs, jobId, async (progress: number) => {
        await updateJob(jobId, {
          status: Status.PROCESSING,
          progress: 30 + Math.round(progress * 0.5),
          currentStage: "REMOVING",
        });
      });

      await updateJob(jobId, {
        status: Status.PROCESSING,
        progress: 80,
        currentStage: "ENCODING",
      });

      await updateJob(jobId, {
        status: Status.PROCESSING,
        progress: 90,
        currentStage: "FINALIZING",
      });

      console.log(`[${new Date().toISOString()}] Finalizing job ${jobId}`);

      if (!fs.existsSync(outputPath)) {
        throw new Error("FFmpeg did not produce output file");
      }

      const resultMeta = await getVideoDuration(outputPath);
      const resultDuration = resultMeta ? resultMeta.duration : data.videoMeta?.duration || 0;

      if (isLocalDev) {
        const outputDir = path.join(process.cwd(), "outputs");
        if (!fs.existsSync(outputDir)) {
          fs.mkdirSync(outputDir, { recursive: true });
        }
        const outputLocal = path.join(outputDir, `${jobId}_output.mp4`);
        fs.copyFileSync(outputPath, outputLocal);
      } else {
        const presignedUrl = await getPresignedUploadUrl(outputKey, "video/mp4");
        await uploadFile(outputPath, presignedUrl.uploadUrl);
      }

      await prisma.job.update({
        where: { id: jobId },
        data: {
          status: Status.COMPLETED,
          progress: 100,
          outputDuration: resultDuration,
          completedAt: new Date(),
          currentStage: "COMPLETED",
        },
      });

      console.log(`[${new Date().toISOString()}] Job ${jobId} completed successfully`);

      return { status: "completed", outputKey, outputDuration: resultDuration };
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : String(error);
      console.error(`[${new Date().toISOString()}] Job ${jobId} failed:`, error);

      await prisma.job.update({
        where: { id: jobId },
        data: {
          status: Status.FAILED,
          errorMessage: errMsg,
          completedAt: new Date(),
          currentStage: "FAILED",
        },
      });

      throw error;
    } finally {
      [inputPath, outputPath].forEach((p: string) => {
        try {
          if (fs.existsSync(p)) fs.unlinkSync(p);
        } catch (e) {
          console.error("Cleanup error:", e);
        }
      });
    }
  },
  {
    connection,
    concurrency: 1,
    removeOnComplete: { age: 3600 },
    removeOnFail: { age: 86400 },
  }
);

worker.on("completed", (job: Job<VideoJobData>) => {
  console.log(`[${new Date().toISOString()}] Job ${job.id} completed`);
});

worker.on("failed", (job: Job<VideoJobData> | undefined, err: Error) => {
  console.error(`[${new Date().toISOString()}] Job ${job?.id} failed:`, err.message);
});

worker.on("error", (err: Error) => {
  console.error(`[${new Date().toISOString()}] Worker error:`, err);
});

const queueEvents = new QueueEvents("video-processing", { connection });
queueEvents.on("completed", (job: { jobId: string }) => {
  console.log(`Queue event: Job ${job.jobId} completed`);
});
queueEvents.on("failed", (job: { jobId: string }) => {
  console.error(`Queue event: Job ${job.jobId} failed`);
});

async function updateJob(jobId: string, data: {
  status: Status;
  progress: number;
  currentStage: string;
}) {
  await prisma.job.update({
    where: { id: jobId },
    data: {
      status: data.status,
      progress: data.progress,
      currentStage: data.currentStage,
    },
  });
}

function runFFmpeg(args: string[], jobId: string, onProgress?: (progress: number) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const ffmpeg = spawn("ffmpeg", args, {
      stdio: ["ignore", "pipe", "pipe"],
      timeout: 30 * 60 * 1000,
    });

    let lastProgressUpdate = Date.now();
    let stderr = "";

    ffmpeg.stderr.on("data", async (buffer: Buffer) => {
      const text = buffer.toString();
      stderr += text;

      const timeMatch = text.match(/time=(\d{2}):(\d{2}):(\d{2})\.(\d+)/);
      if (timeMatch && onProgress && Date.now() - lastProgressUpdate > 2000) {
        lastProgressUpdate = Date.now();
        const h = parseInt(timeMatch[1]);
        const m = parseInt(timeMatch[2]);
        const s = parseInt(timeMatch[3]);
        const totalSecs = h * 3600 + m * 60 + s;
        onProgress(Math.min(totalSecs / 300, 0.95));
      }
    });

    ffmpeg.on("close", (code: number | null) => {
      if (code !== 0) {
        reject(new Error(`FFmpeg failed with code ${code}: ${stderr.substring(0, 500)}`));
      } else {
        resolve();
      }
    });

    ffmpeg.on("error", reject);
  });
}

function downloadFile(url: string, dest: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const client = url.startsWith("https") ? https : http;
    const file = fs.createWriteStream(dest);

    const request = client.get(url, (res) => {
      if (res.statusCode !== 200) {
        file.close();
        fs.unlinkSync(dest);
        reject(new Error(`Download failed: ${res.statusCode}`));
        return;
      }

      res.pipe(file);

      file.on("finish", () => {
        file.close(() => resolve());
      });

      file.on("error", (err: Error) => {
        fs.unlinkSync(dest);
        reject(err);
      });
    });

    request.on("error", (err: Error) => {
      fs.unlinkSync(dest);
      reject(err);
    });
  });
}

function uploadFile(filePath: string, uploadUrl: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const client = uploadUrl.startsWith("https") ? https : http;
    const fileStream = fs.createReadStream(filePath);

    fileStream.on("error", reject);

    const url = new URL(uploadUrl);
    const options = {
      hostname: url.hostname,
      port: url.port || (url.protocol === "https:" ? 443 : 80),
      path: `${url.pathname}${url.search}`,
      method: "PUT",
      headers: {
        "Content-Length": fs.statSync(filePath).size,
        "Content-Type": "video/mp4",
      },
    };

    const request = client.request(options, (res) => {
      if (res.statusCode! >= 200 && res.statusCode! < 300) {
        resolve();
      } else {
        reject(new Error(`Upload failed: ${res.statusCode}`));
      }
      res.resume();
    });

    request.on("error", reject);
    fileStream.pipe(request);
  });
}

function getVideoDuration(filePath: string): Promise<{ duration: number } | null> {
  return new Promise((resolve) => {
    const ffprobe = spawn("ffprobe", [
      "-v", "quiet",
      "-print_format", "json",
      "-show_format",
      filePath,
    ]);

    let stdout = "";
    ffprobe.stdout.on("data", (data: Buffer) => { stdout += data.toString(); });
    ffprobe.on("close", (code: number | null) => {
      if (code !== 0) { resolve(null); return; }
      try {
        const data = JSON.parse(stdout);
        const duration = parseFloat(data.format?.duration) || 0;
        resolve({ duration });
      } catch { resolve(null); }
    });
  });
}

export { worker, connection };
