"use client";

import { useEffect, useState, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Loader2, Pause } from "lucide-react";
import { Job } from "@/types/job";

interface ProgressModalProps {
  job: Job;
  open: boolean;
}

const STAGES = [
  { key: "UPLOADING", label: "Uploading", icon: "↑" },
  { key: "PREPARING", label: "Preparing video", icon: "⚙" },
  { key: "DETECTING", label: "Detecting selected area", icon: "🔍" },
  { key: "REMOVING", label: "Removing text", icon: "✂" },
  { key: "ENCODING", label: "Encoding", icon: "💿" },
  { key: "FINALIZING", label: "Finalizing", icon: "✓" },
];

export function ProgressModal({ job, open }: ProgressModalProps) {
  const [progress, setProgress] = useState(job.progress || 0);
  const [currentStage, setCurrentStage] = useState(job.currentStage || "QUEUED");
  const [message, setMessage] = useState("Uploading...");
  const eventSourceRef = useRef<EventSource | null>(null);

  useEffect(() => {
    if (!open || !job.id) return;

    const es = new EventSource(`/api/jobs/${job.id}/progress`);
    eventSourceRef.current = es;

    es.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        setProgress(data.progress || 0);
        setCurrentStage(data.stage || "PROCESSING");
        setMessage(data.message || "Processing...");
      } catch (e) {
        console.error("Parse progress error:", e);
      }
    };

    es.onerror = (err) => {
      console.error("SSE error:", err);
      es.close();
    };

    return () => {
      es.close();
    };
  }, [open, job.id]);

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Processing Video...</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>{message}</span>
              <span>{progress}%</span>
            </div>
            <Progress value={progress} className="w-full h-2" />
          </div>

          <div className="space-y-1">
            {STAGES.map((stage, index) => {
              const stageIndex = STAGES.findIndex(s => s.key === currentStage);
              const isActive = stage.key === currentStage;
              const isCompleted = stageIndex > index;

              return (
                <div
                  key={stage.key}
                  className={`flex items-center gap-3 text-sm ${
                    isActive
                      ? "text-primary font-medium"
                      : isCompleted
                      ? "text-green-500"
                      : "text-muted-foreground"
                  }`}
                >
                  <span className="w-5 h-5 flex items-center justify-center rounded-full bg-muted">
                    {isActive ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : isCompleted ? (
                      "✓"
                    ) : (
                      stage.icon
                    )}
                  </span>
                  {stage.label}
                </div>
              );
            })}
          </div>
        </div>

        <Button
          variant="outline"
          onClick={() => {}}
          className="mt-4 w-full"
        >
          <Pause className="w-4 h-4 mr-2" />
          Cancel Processing
        </Button>
      </DialogContent>
    </Dialog>
  );
}
