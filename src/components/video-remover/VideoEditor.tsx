"use client";

import { Card, CardContent } from "@/components/ui/card";
import { VideoPlayer } from "@/components/video-remover/VideoPlayer";
import { CanvasOverlay } from "@/components/video-remover/CanvasOverlay";
import { Timeline } from "@/components/video-remover/Timeline";
import { RemovalSettings } from "@/components/video-remover/RemovalSettings";
import { SelectionTool } from "@/components/video-remover/SelectionTool";
import { Job } from "@/types/job";
import { FileVideo, Clock } from "lucide-react";
import { formatFileSize, formatTime } from "@/lib/utils";

interface VideoEditorProps {
  job: Job;
  videoUrl: string;
  selection: { x: number; y: number; width: number; height: number } | null;
  onSelectionChange: (sel: { x: number; y: number; width: number; height: number } | null) => void;
  method: "BLUR" | "PIXELATE";
  onMethodChange: (method: "BLUR" | "PIXELATE") => void;
  blurIntensity: number;
  onBlurIntensityChange: (value: number) => void;
  pixelateBlockSize: number;
  onPixelateBlockSizeChange: (value: number) => void;
  timeRange: { start: number; end: number | null };
  onTimeRangeChange: (range: { start: number; end: number | null }) => void;
}

export function VideoEditor({
  job,
  videoUrl,
  selection,
  onSelectionChange,
  method,
  onMethodChange,
  blurIntensity,
  onBlurIntensityChange,
  pixelateBlockSize,
  onPixelateBlockSizeChange,
  timeRange,
  onTimeRangeChange,
}: VideoEditorProps) {
  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="pt-4">
          <div className="flex flex-wrap gap-4 text-sm">
            <div className="flex items-center gap-2">
              <FileVideo className="w-4 h-4 text-muted-foreground" />
              <span><strong>Filename:</strong> {job.originalName}</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-muted-foreground" />
              <span><strong>Duration:</strong> {formatTime(job.inputDuration)}</span>
            </div>
            <span><strong>Resolution:</strong> {job.resolution}</span>
            <span><strong>FPS:</strong> {job.fps}</span>
            <span><strong>Codec:</strong> {job.codec || "N/A"}</span>
            <span><strong>Size:</strong> {formatFileSize(job.fileSize)}</span>
          </div>
        </CardContent>
      </Card>

      <SelectionTool />

      <Card>
        <CardContent className="pt-4">
          <div className="relative inline-block w-full max-w-4xl">
            <VideoPlayer videoUrl={videoUrl} duration={job.inputDuration} />
            <CanvasOverlay
              selection={selection}
              onSelectionChange={onSelectionChange}
              duration={job.inputDuration}
            />
          </div>
        </CardContent>
      </Card>

      <Timeline
        duration={job.inputDuration}
        timeRange={timeRange}
        onTimeRangeChange={onTimeRangeChange}
      />

      <RemovalSettings
        method={method}
        onMethodChange={(m: "BLUR" | "PIXELATE") => onMethodChange(m)}
        blurIntensity={blurIntensity}
        onBlurIntensityChange={onBlurIntensityChange}
        pixelateBlockSize={pixelateBlockSize}
        onPixelateBlockSizeChange={onPixelateBlockSizeChange}
        trackText={false}
        onTrackTextChange={() => {}}
      />

      {selection && (
        <Card>
          <CardContent className="pt-4">
            <p className="font-medium mb-2">Selected Area</p>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div>X: {selection.x.toFixed(3)}</div>
              <div>Width: {selection.width.toFixed(3)}</div>
              <div>Y: {selection.y.toFixed(3)}</div>
              <div>Height: {selection.height.toFixed(3)}</div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
