export interface VideoMetadata {
  duration: number;
  width: number;
  height: number;
  fps: number;
  codec: string;
  format: string;
  bitrate?: number;
}

export interface SelectionArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TimeRange {
  start: number;
  end: number | null;
}

export type RemovalMethod = 'BLUR' | 'PIXELATE' | 'INPAINTING';

export interface JobData {
  jobId: string;
  inputKey: string;
  outputKey: string;
  originalName: string;
  selection: SelectionArea;
  method: RemovalMethod;
  blurIntensity?: number;
  pixelateBlockSize?: number;
  trackText?: boolean;
  timeRange: TimeRange;
  videoMeta: VideoMetadata;
}

export type JobStatus = 'QUEUED' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';

export interface JobProgress {
  stage: 'UPLOADING' | 'PREPARING' | 'DETECTING' | 'REMOVING' | 'ENCODING' | 'FINALIZING';
  progress: number;
  message: string;
}

export interface Job {
  id: string;
  originalName: string;
  inputKey: string;
  outputKey?: string;
  inputDuration: number;
  outputDuration?: number;
  resolution: string;
  fps: number;
  codec?: string;
  fileSize: number;
  method: RemovalMethod;
  trackText?: boolean;
  selectionX: number;
  selectionY: number;
  selectionWidth: number;
  selectionHeight: number;
  startTime: number;
  endTime?: number | null;
  blurIntensity?: number;
  pixelateBlockSize?: number;
  status: JobStatus;
  progress: number;
  currentStage?: string;
  errorMessage?: string;
  createdAt: Date;
  updatedAt: Date;
  completedAt?: Date;
}
