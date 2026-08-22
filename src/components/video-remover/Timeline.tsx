"use client";

import { useState } from "react";
import { Slider } from "@/components/ui/slider";
import { Card, CardContent } from "@/components/ui/card";
import { formatTime } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface TimelineProps {
  duration: number;
  timeRange: { start: number; end: number | null };
  onTimeRangeChange: (range: { start: number; end: number | null }) => void;
}

export function Timeline({ duration, timeRange, onTimeRangeChange }: TimelineProps) {
  const [startStr, setStartStr] = useState(formatTime(timeRange.start));
  const [endStr, setEndStr] = useState(timeRange.end ? formatTime(timeRange.end) : "End");

  const handleStartTimeChange = (vals: number | readonly number[]) => {
    const newStart = Array.isArray(vals) ? vals[0] : vals;
    onTimeRangeChange({
      start: newStart,
      end: timeRange.end ? Math.max(timeRange.end, newStart + 0.1) : null,
    });
    setStartStr(formatTime(newStart));
  };

  const handleEndTimeChange = (vals: number | readonly number[]) => {
    const newEnd = Array.isArray(vals) ? vals[0] : vals;
    if (newEnd <= timeRange.start) return;
    onTimeRangeChange({ start: timeRange.start, end: newEnd });
    setEndStr(formatTime(newEnd));
  };

  const toggleFullRange = () => {
    if (timeRange.end === null) {
      onTimeRangeChange({ start: 0, end: duration });
      setEndStr(formatTime(duration));
    } else {
      onTimeRangeChange({ start: 0, end: null });
      setEndStr("End");
    }
  };

  const isFullRange = timeRange.end === null;

  return (
    <Card>
      <CardContent className="pt-4">
        <div className="space-y-4">
          <div className="flex justify-between text-sm">
            <span>Processing Range</span>
            <Button
              variant={isFullRange ? "default" : "outline"}
              size="sm"
              onClick={toggleFullRange}
            >
              {isFullRange ? "Full Video" : "Full Video"}
            </Button>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>0:00</span>
              <span>{formatTime(duration)}</span>
            </div>

            <div className="relative h-2 bg-secondary rounded-full">
              <div
                className="absolute h-2 bg-primary rounded-full"
                style={{
                  left: `${(timeRange.start / duration) * 100}%`,
                  right: timeRange.end
                    ? `${((duration - timeRange.end) / duration) * 100}%`
                    : "0%",
                }}
              />
            </div>

            <div className="flex items-center gap-4 text-sm">
              <label className="flex items-center gap-1">
                <span>Start:</span>
                <span className="font-mono">{startStr}</span>
              </label>
            <Slider
              value={[timeRange.start]}
              min={0}
              max={duration}
              step={0.1}
              onValueChange={handleStartTimeChange}
              className="flex-1"
            />
            </div>

            <div className="flex items-center gap-4 text-sm">
              <label className="flex items-center gap-1">
                <span>End:</span>
                <span className="font-mono">{endStr}</span>
              </label>
            <Slider
              value={timeRange.end ? [timeRange.end] : [duration]}
              min={timeRange.start + 0.1}
              max={duration}
              step={0.1}
              onValueChange={handleEndTimeChange}
              className="flex-1"
              disabled={isFullRange}
            />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
