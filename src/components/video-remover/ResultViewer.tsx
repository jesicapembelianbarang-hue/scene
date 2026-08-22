"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download, Play, RefreshCw } from "lucide-react";
import { Job } from "@/types/job";
import { formatTime } from "@/lib/utils";

interface ResultViewerProps {
  job: Job;
  onReset: () => void;
}

export function ResultViewer({ job, onReset }: ResultViewerProps) {
  const handleDownload = async () => {
    if (!job.outputKey) return;

    // Get presigned download URL from API
    const response = await fetch(`/api/jobs/${job.id}/result`, {
      method: "GET",
    });

    if (!response.ok) {
      throw new Error("Failed to get download URL");
    }

    const data = await response.json();
    window.open(data.data.downloadUrl, "_blank");
  };

  return (
    <Card>
      <CardContent className="pt-6 space-y-4">
        <div className="flex items-center gap-2">
          <Play className="w-5 h-5 text-green-500" />
          <h3 className="text-xl font-bold">Processing Complete!</h3>
        </div>

        <div className="relative rounded-lg overflow-hidden bg-black max-w-3xl mx-auto">
          <video
            controls
            className="w-full h-auto"
            style={{ maxHeight: "70vh", objectFit: "contain" }}
            src={job.outputKey ? `/api/jobs/${job.id}/result` : undefined}
          >
            Your browser does not support the video tag.
          </video>
        </div>

        <div className="grid grid-cols-2 gap-4 max-w-3xl mx-auto text-sm">
          <div>
            <span className="text-muted-foreground">Original Duration:</span>
            <span className="ml-2 font-medium">
              {formatTime(job.inputDuration)}
            </span>
          </div>
          <div>
            <span className="text-muted-foreground">Output Duration:</span>
            <span className="ml-2 font-medium">
              {formatTime(job.outputDuration || job.inputDuration)}
            </span>
          </div>
          <div>
            <span className="text-muted-foreground">Resolution:</span>
            <span className="ml-2 font-medium">{job.resolution}</span>
          </div>
          <div>
            <span className="text-muted-foreground">FPS:</span>
            <span className="ml-2 font-medium">{job.fps}</span>
          </div>
        </div>

        <div className="flex justify-center gap-3">
          <Button onClick={handleDownload} size="lg">
            <Download className="w-4 h-4 mr-2" />
            Download Result
          </Button>
          <Button variant="outline" onClick={onReset} size="lg">
            <RefreshCw className="w-4 h-4 mr-2" />
            Process Another Video
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
