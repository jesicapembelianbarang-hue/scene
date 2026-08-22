import { Queue, QueueEvents, Job, Worker } from 'bullmq';
import IORedis from 'ioredis';

const connection = new IORedis(process.env.REDIS_URL || 'redis://localhost:6379', {
  maxRetriesPerRequest: null,
});

export const videoProcessingQueue = new Queue('video-processing', {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 5000,
    },
    removeOnComplete: { age: 3600 },
    removeOnFail: { age: 86400 },
  },
});

export const queueEvents = new QueueEvents('video-processing', {
  connection,
});

export interface VideoJobData {
  jobId: string;
  inputKey: string;
  outputKey: string;
  originalName: string;
  selection: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  method: 'BLUR' | 'PIXELATE' | 'INPAINTING';
  blurIntensity?: number;
  pixelateBlockSize?: number;
  timeRange: {
    start: number;
    end: number | null;
  };
  videoMeta: {
    duration: number;
    width: number;
    height: number;
    fps: number;
    codec: string;
  };
}

export interface VideoJobProgress {
  stage: 'UPLOADING' | 'PREPARING' | 'DETECTING' | 'REMOVING' | 'ENCODING' | 'FINALIZING';
  progress: number;
  message: string;
}

export { connection, Job, Worker };
