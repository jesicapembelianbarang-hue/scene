"use client";

import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, FileVideo, X, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatFileSize } from "@/lib/utils";
import { Job } from "@/types/job";

interface VideoUploaderProps {
  onUploadComplete: (job: Job, videoUrl: string, file: File) => void;
}

const SUPPORTED_FORMATS = ["mp4", "mov", "webm", "avi"];
const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB

export function VideoUploader({ onUploadComplete }: VideoUploaderProps) {
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const selectedFile = acceptedFiles[0];
    if (!selectedFile) return;

    setError(null);

    const extension = selectedFile.name.split(".").pop()?.toLowerCase();
    if (!extension || !SUPPORTED_FORMATS.includes(extension)) {
      setError(`Unsupported format. Supported: MP4, MOV, WEBM, AVI`);
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setError(`File size exceeds 100MB limit`);
      return;
    }

    setFile(selectedFile);
  }, []);

  const { getRootProps, getInputProps, fileRejections } = useDropzone({
    onDrop,
    accept: {
      "video/mp4": [".mp4"],
      "video/quicktime": [".mov"],
      "video/webm": [".webm"],
      "video/x-msvideo": [".avi"],
    },
    maxFiles: 1,
    multiple: false,
  });

  const handleUpload = async () => {
    if (!file) return;

    setIsUploading(true);
    setUploadProgress(0);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("video", file);

      setUploadProgress(20);

      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      setUploadProgress(60);

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || "Upload failed");
      }

      const data = await response.json();
      setUploadProgress(100);

      const job: Job = {
        id: data.data.jobId,
        originalName: file.name,
        inputKey: "",
        inputDuration: data.data.metadata.duration,
        resolution: `${data.data.metadata.width}x${data.data.metadata.height}`,
        fps: data.data.metadata.fps,
        codec: data.data.metadata.codec,
        fileSize: file.size,
        method: "BLUR",
        status: "QUEUED",
        progress: 0,
        selectionX: 0.3,
        selectionY: 0.1,
        selectionWidth: 0.4,
        selectionHeight: 0.2,
        startTime: 0,
        trackText: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const videoUrl = URL.createObjectURL(file);

      onUploadComplete(job, videoUrl, file);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
      console.error("Upload error:", err);
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemoveFile = () => {
    setFile(null);
    setError(null);
    setUploadProgress(0);
  };

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="space-y-4">
          {!file && (
            <div
              {...getRootProps()}
              className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-all
                ${"border-border hover:border-primary/50"}`}
            >
              <input {...getInputProps()} />
              <div className="flex flex-col items-center gap-4">
                <div className="p-4 bg-accent rounded-full">
                  <Upload className="w-8 h-8 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-lg font-semibold">Drag & Drop video di sini</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    atau klik untuk memilih file
                  </p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap justify-center gap-2 text-xs text-muted-foreground">
                {SUPPORTED_FORMATS.map((fmt) => (
                  <span key={fmt} className="px-2 py-1 bg-secondary rounded">
                    {fmt.toUpperCase()}
                  </span>
                ))}
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Maximum file size: {formatFileSize(MAX_FILE_SIZE)}
              </p>
            </div>
          )}

          {fileRejections && fileRejections.length > 0 && (
            <div className="text-sm text-destructive">
              {fileRejections[0].errors[0]?.message}
            </div>
          )}

          {error && (
            <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg text-sm text-destructive">
              {error}
            </div>
          )}

          {file && !isUploading && (
            <div className="flex items-center justify-between p-4 bg-accent rounded-lg">
              <div className="flex items-center gap-3">
                <FileVideo className="w-8 h-8 text-primary" />
                <div>
                  <p className="font-medium">{file.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {formatFileSize(file.size)}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button onClick={handleRemoveFile} variant="ghost" size="sm">
                  <X className="w-4 h-4" />
                </Button>
                <Button onClick={handleUpload} size="sm">
                  <Check className="w-4 h-4 mr-1" />
                  Upload & Continue
                </Button>
              </div>
            </div>
          )}

          {isUploading && file && (
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span>Uploading {file.name}</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="w-full bg-secondary rounded-full h-2">
                <div
                  className="bg-primary h-2 rounded-full transition-all"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
