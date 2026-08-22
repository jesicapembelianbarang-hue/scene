"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Play, Loader2, AlertCircle } from "lucide-react";
import { Job } from "@/types/job";
import { ProgressModal } from "@/components/video-remover/ProgressModal";
import { useJobPolling } from "@/hooks/useJobPolling";

interface ProcessButtonProps {
  job: Job;
  onProcessed?: (updatedJob: Job) => void;
  selection?: { x: number; y: number; width: number; height: number } | null;
  method?: "BLUR" | "PIXELATE";
  blurIntensity?: number;
  pixelateBlockSize?: number;
  trackText?: boolean;
  timeRange?: { start: number; end: number | null };
}

export function ProcessButton({
  job,
  onProcessed,
  selection,
  method = "BLUR",
  blurIntensity = 10,
  pixelateBlockSize = 8,
  trackText = false,
  timeRange = { start: 0, end: null },
}: ProcessButtonProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showProgress, setShowProgress] = useState(false);
  const { data: jobUpdate } = useJobPolling(showProgress ? job.id : undefined);

  useEffect(() => {
    if (jobUpdate && onProcessed) {
      onProcessed(jobUpdate);
    }
  }, [jobUpdate, onProcessed]);

  const validSelection = selection &&
    selection.x >= 0 && selection.x <= 1 &&
    selection.y >= 0 && selection.y <= 1 &&
    selection.width > 0 && selection.width <= 1 &&
    selection.height > 0 && selection.height <= 1 &&
    selection.x + selection.width <= 1 &&
    selection.y + selection.height <= 1;

  const handleProcess = async () => {
    if (!validSelection) {
      setError("Please select an area on the video before processing.");
      return;
    }

    if (job.status === "COMPLETED") {
      setShowProgress(true);
      return;
    }

    setIsSubmitting(true);
    setError(null);
    setShowProgress(true);

    try {
      const response = await fetch(`/api/jobs/${job.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobId: job.id,
          selection,
          method,
          blurIntensity: method === "BLUR" ? blurIntensity : undefined,
          pixelateBlockSize: method === "PIXELATE" ? pixelateBlockSize : undefined,
          trackText,
          timeRange,
          videoMeta: {
            duration: job.inputDuration,
            width: parseInt(job.resolution.split("x")[0]),
            height: parseInt(job.resolution.split("x")[1]),
            fps: job.fps,
            codec: job.codec || "h264",
          },
        }),
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || "Failed to start processing");
      }

      // Start the worker job in background
      await fetch("/api/jobs/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId: job.id }),
      }).catch(() => {
        // If the process endpoint isn't available, the worker will pick it up from the queue
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to start processing");
      console.error("Process error:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {error && (
        <div className="mb-2 text-sm text-destructive flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          {error}
        </div>
      )}
      <Button
        onClick={handleProcess}
        disabled={isSubmitting || job.status === "PROCESSING"}
        size="lg"
      >
        {isSubmitting || job.status === "PROCESSING" ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            Processing...
          </>
        ) : job.status === "COMPLETED" ? (
          <>
            <Play className="w-4 h-4 mr-2" />
            View Result
          </>
        ) : (
          <>
            <Play className="w-4 h-4 mr-2" />
            Remove Text
          </>
        )}
      </Button>

      {showProgress && (
        <ProgressModal
          job={jobUpdate || job}
          open={showProgress}
        />
      )}
    </>
  );
}
