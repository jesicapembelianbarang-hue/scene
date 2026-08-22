"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";

interface RemovalSettingsProps {
  method: "BLUR" | "PIXELATE";
  onMethodChange: (method: "BLUR" | "PIXELATE") => void;
  blurIntensity: number;
  onBlurIntensityChange: (value: number) => void;
  pixelateBlockSize: number;
  onPixelateBlockSizeChange: (value: number) => void;
  trackText: boolean;
  onTrackTextChange: (value: boolean) => void;
}

export function RemovalSettings({
  method,
  onMethodChange,
  blurIntensity,
  onBlurIntensityChange,
  pixelateBlockSize,
  onPixelateBlockSizeChange,
  trackText,
  onTrackTextChange,
}: RemovalSettingsProps) {
  return (
    <Card>
      <CardContent className="pt-4 space-y-4">
        <div>
          <Label className="text-sm font-medium mb-3 block">
            Removal Method
          </Label>
          <RadioGroup
            value={method}
            onValueChange={(value) => onMethodChange(value as "BLUR" | "PIXELATE")}
            className="space-y-3"
          >
            <div className="flex items-center space-x-3">
              <RadioGroupItem value="BLUR" id="blur" />
              <Label htmlFor="blur" className="font-normal cursor-pointer">
                Blur - Applies a blur effect to the selected area
              </Label>
            </div>
            <div className="flex items-center space-x-3">
              <RadioGroupItem value="PIXELATE" id="pixelate" />
              <Label htmlFor="pixelate" className="font-normal cursor-pointer">
                Pixelate - Pixelates the selected area
              </Label>
            </div>
            <div className="flex items-center space-x-3 opacity-50">
              <RadioGroupItem value="INPAINTING" id="inpainting" disabled />
              <Label htmlFor="inpainting" className="font-normal cursor-not-allowed">
                <span className="flex items-center gap-2">
                  Inpainting
                  <Badge variant="secondary" className="text-xs">
                    Coming Soon
                  </Badge>
                </span>
              </Label>
            </div>
          </RadioGroup>
        </div>

        {method === "BLUR" && (
          <div>
            <div className="flex justify-between mb-2">
              <Label htmlFor="blur-intensity">Blur Intensity: {blurIntensity}</Label>
            </div>
            <Slider
              id="blur-intensity"
              min={1}
              max={50}
              step={1}
              value={[blurIntensity]}
              onValueChange={(vals: number | readonly number[]) => {
                const value = Array.isArray(vals) ? vals[0] : vals;
                onBlurIntensityChange(value);
              }}
            />
          </div>
        )}

        {method === "PIXELATE" && (
          <div>
            <div className="flex justify-between mb-2">
              <Label htmlFor="pixelate-block">Block Size: {pixelateBlockSize}px</Label>
            </div>
            <Slider
              id="pixelate-block"
              min={2}
              max={64}
              step={2}
              value={[pixelateBlockSize]}
              onValueChange={(vals: number | readonly number[]) => {
                const value = Array.isArray(vals) ? vals[0] : vals;
                onPixelateBlockSizeChange(value);
              }}
            />
            {method === "PIXELATE" && (
              <Badge variant="secondary" className="ml-2">
                Best Quality
              </Badge>
            )}
          </div>
        )}

        <div>
          <div className="flex items-center justify-between">
            <Label htmlFor="track-text" className="font-normal">
              Track Text
            </Label>
            <Switch
              id="track-text"
              checked={trackText}
              onCheckedChange={onTrackTextChange}
              disabled
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Automatically track moving text throughout the video
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
