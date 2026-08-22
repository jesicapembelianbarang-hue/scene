"use client";

import { useEffect, useState } from "react";
import { VideoUploader } from "@/components/video-remover/VideoUploader";
import { VideoEditor } from "@/components/video-remover/VideoEditor";
import { ProcessButton } from "@/components/video-remover/ProcessButton";
import { ProgressModal } from "@/components/video-remover/ProgressModal";
import { ResultViewer } from "@/components/video-remover/ResultViewer";
import { Job } from "@/types/job";
import { useJobPolling } from "@/hooks/useJobPolling";

export default function VideoRemoverPage() {
  const [job, setJob] = useState<Job | null>(null);
  const [videoUrl, setVideoUrl] = useState<string>("");
  const [selection, setSelection] = useState<{ x: number; y: number; width: number; height: number } | null>(null);
  const [method, setMethod] = useState<"BLUR" | "PIXELATE">("BLUR");
  const [blurIntensity, setBlurIntensity] = useState(10);
  const [pixelateBlockSize, setPixelateBlockSize] = useState(8);
  const [trackText, setTrackText] = useState(false);
  const [timeRange, setTimeRange] = useState<{ start: number; end: number | null }>({ start: 0, end: null });

  const { data: jobUpdate } = useJobPolling(job?.status === "PROCESSING" || job?.status === "QUEUED" ? job?.id : undefined);

  useEffect(() => {
    if (jobUpdate) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setJob(jobUpdate);
    }
  }, [jobUpdate]);

  const handleUploadComplete = (jobData: Job, url: string) => {
    setJob(jobData);
    setVideoUrl(url);
  };

  const handleProcessComplete = (updatedJob: Job) => {
    setJob(updatedJob);
  };

  const handleReset = () => {
    setJob(null);
    setVideoUrl("");
    setSelection(null);
    setMethod("BLUR");
    setBlurIntensity(10);
    setPixelateBlockSize(8);
    setTrackText(false);
    setTimeRange({ start: 0, end: null });
  };

  if (!job) {
    return (
      <div className="max-w-4xl mx-auto">
        <VideoUploader onUploadComplete={handleUploadComplete} />
      </div>
    );
  }

  const isProcessing = job.status === "PROCESSING" || job.status === "QUEUED";
  const isCompleted = job.status === "COMPLETED";
  const hasResult = isCompleted && job.outputKey;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Video Text Remover</h1>
          <p className="text-muted-foreground">
            {job.originalName}
          </p>
        </div>
        {!isProcessing && !hasResult && (
          <button
            onClick={handleReset}
            className="text-sm text-muted-foreground hover:text-foreground underline"
          >
            Reset
          </button>
        )}
      </div>

      {hasResult && (
        <ResultViewer job={job} onReset={handleReset} />
      )}

      {!hasResult && (
        <>
          <VideoEditor
            job={job}
            videoUrl={videoUrl}
            selection={selection}
            onSelectionChange={setSelection}
            method={method}
            onMethodChange={setMethod}
            blurIntensity={blurIntensity}
            onBlurIntensityChange={setBlurIntensity}
            pixelateBlockSize={pixelateBlockSize}
            onPixelateBlockSizeChange={setPixelateBlockSize}
            timeRange={timeRange}
            onTimeRangeChange={setTimeRange}
          />

          <div className="flex justify-end pt-4">
            <ProcessButton
              job={job}
              onProcessed={handleProcessComplete}
              selection={selection}
              method={method}
              blurIntensity={blurIntensity}
              pixelateBlockSize={pixelateBlockSize}
              trackText={trackText}
              timeRange={timeRange}
            />
          </div>
        </>
      )}

      {isProcessing && (
        <ProgressModal
          job={job}
          open={true}
        />
      )}
    </div>
  );
}
