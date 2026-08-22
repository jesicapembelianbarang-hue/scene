"use client";

import { useRef, useEffect, useState } from "react";

interface VideoPlayerProps {
  videoUrl: string;
  duration: number;
}

export function VideoPlayer({ videoUrl }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleLoadedMetadata = () => {
      setLoaded(true);
    };

    video.addEventListener("loadedmetadata", handleLoadedMetadata);
    return () => {
      video.removeEventListener("loadedmetadata", handleLoadedMetadata);
    };
  }, []);

  return (
    <div className="relative w-full bg-black rounded-lg overflow-hidden">
      {!loaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-900">
          <div className="text-muted-foreground">Loading video...</div>
        </div>
      )}
      <video
        ref={videoRef}
        src={videoUrl}
        controls
        className="w-full h-auto"
        style={{ maxHeight: "70vh", objectFit: "contain" }}
        preload="metadata"
        onLoadedData={() => setLoaded(true)}
      >
        {videoUrl && <source src={videoUrl} type="video/mp4" />}
        Your browser does not support the video tag.
      </video>
    </div>
  );
}
