import { VideoJobData } from './queue';

export interface VideoMetadata {
  duration: number;
  width: number;
  height: number;
  fps: number;
  codec: string;
  bitrate: number;
  format: string;
}

const ALLOWED_METHODS = ['BLUR', 'PIXELATE', 'INPAINTING'];

export function validateJobData(data: VideoJobData): string | null {
  if (!data.jobId || !data.inputKey || !data.outputKey) {
    return 'Missing required job data';
  }

  if (!ALLOWED_METHODS.includes(data.method)) {
    return `Invalid method: ${data.method}`;
  }

  const sel = data.selection;
  if (sel.x < 0 || sel.x > 1 || sel.y < 0 || sel.y > 1 || sel.width <= 0 || sel.width > 1 || sel.height <= 0 || sel.height > 1) {
    return 'Invalid selection coordinates (must be between 0 and 1)';
  }

  if (sel.x + sel.width > 1 || sel.y + sel.height > 1) {
    return 'Selection area exceeds video boundaries';
  }

  if (data.timeRange.start < 0) {
    return 'Start time cannot be negative';
  }

  if (data.timeRange.end !== null && data.timeRange.end <= data.timeRange.start) {
    return 'End time must be greater than start time';
  }

  if (data.timeRange.end !== null && data.videoMeta && data.timeRange.end > data.videoMeta.duration) {
    return 'End time exceeds video duration';
  }

  if (data.method === 'BLUR' && data.blurIntensity !== undefined) {
    if (data.blurIntensity < 1 || data.blurIntensity > 50) {
      return 'Blur intensity must be between 1 and 50';
    }
  }

  if (data.method === 'PIXELATE' && data.pixelateBlockSize !== undefined) {
    if (data.pixelateBlockSize < 2 || data.pixelateBlockSize > 64) {
      return 'Pixelate block size must be between 2 and 64';
    }
  }

  return null;
}

export function buildBlurFilter(data: VideoJobData): string {
  const { selection, blurIntensity } = data;
  const intensity = blurIntensity || 10;

  const scaledW = Math.max(2, Math.round(selection.width * data.videoMeta.width));
  const scaledH = Math.max(2, Math.round(selection.height * data.videoMeta.height));
  const cropX = Math.round(selection.x * data.videoMeta.width);
  const cropY = Math.round(selection.y * data.videoMeta.height);

  const enableExpr =
    data.timeRange.end !== null
      ? `:enable='between(t,${data.timeRange.start.toFixed(3)},${data.timeRange.end.toFixed(3)})'`
      : '';

  const blurRadius = Math.min(intensity * 2, 40);

  return `[0:v]crop=${scaledW}:${scaledH}:${cropX}:${cropY},boxblur=${blurRadius}:${blurRadius}[blurred];[0:v][blurred]overlay=${cropX}:${cropY}${enableExpr}`;
}

export function buildPixelateFilter(data: VideoJobData): string {
  const { selection, pixelateBlockSize } = data;
  const blockSize = pixelateBlockSize || 8;

  const cropW = Math.max(1, Math.round(selection.width * data.videoMeta.width));
  const cropH = Math.max(1, Math.round(selection.height * data.videoMeta.height));
  const cropX = Math.round(selection.x * data.videoMeta.width);
  const cropY = Math.round(selection.y * data.videoMeta.height);

  const scaledW = Math.max(2, Math.floor(cropW / blockSize));
  const scaledH = Math.max(2, Math.floor(cropH / blockSize));

  const enableExpr =
    data.timeRange.end !== null
      ? `:enable='between(t,${data.timeRange.start.toFixed(3)},${data.timeRange.end.toFixed(3)})'`
      : '';

  return `[0:v]crop=${cropW}:${cropH}:${cropX}:${cropY},scale=${scaledW}:${scaledH}:flags=neighbor,scale=${cropW}:${cropH}:flags=neighbor[pixelated];[0:v][pixelated]overlay=${cropX}:${cropY}${enableExpr}`;
}

export function buildFFmpegCommand(inputPath: string, outputPath: string, data: VideoJobData): string[] {
  let filterComplex: string;

  switch (data.method) {
    case 'BLUR':
      filterComplex = buildBlurFilter(data);
      break;
    case 'PIXELATE':
      filterComplex = buildPixelateFilter(data);
      break;
    case 'INPAINTING':
      throw new Error('Inpainting not yet implemented for MVP');
    default:
      throw new Error(`Unknown method: ${data.method}`);
  }

  const fps = data.videoMeta.fps || 30;
  const roundedFps = Math.round(fps);

  return [
    '-y',
    '-i', inputPath,
    '-filter_complex', filterComplex,
    '-map', '0:v:0',
    '-map', '0:a:0',
    '-c:v', 'libx264',
    '-preset', 'medium',
    '-crf', '23',
    '-c:a', 'copy',
    '-pix_fmt', 'yuv420p',
    '-r', roundedFps.toString(),
    '-movflags', '+faststart',
    outputPath,
  ];
}

export function buildFfprobeCommand(inputPath: string): string[] {
  return [
    '-v', 'quiet',
    '-print_format', 'json',
    '-show_format',
    '-show_streams',
    '-select_streams', 'v:0',
    inputPath,
  ];
}

export function parseVideoMetadata(ffprobeOutput: string): VideoMetadata {
  const data = JSON.parse(ffprobeOutput);
  const format = data.format || {};
  const streams = data.streams || [];
  const videoStream = streams.find((s: { codec_type?: string }) => s.codec_type === 'video') || {};

  const duration = parseFloat(format.duration) || parseFloat(videoStream.duration) || 0;
  const width = videoStream.width || 0;
  const height = videoStream.height || 0;

  let fps = 30;
  const rateStr = videoStream.r_frame_rate || videoStream.avg_frame_rate;
  if (rateStr) {
    const parts = rateStr.split('/');
    if (parts.length === 2) {
      const num = parseFloat(parts[0]);
      const den = parseFloat(parts[1]);
      if (den !== 0 && !isNaN(num) && !isNaN(den)) {
        fps = num / den;
      }
    }
  }

  if (isNaN(fps) || fps === 0 || fps > 120) {
    fps = 30;
  }

  return {
    duration,
    width,
    height,
    fps: Math.round(fps * 100) / 100,
    codec: videoStream.codec_name || 'unknown',
    bitrate: parseInt(format.bit_rate) || 0,
    format: format.format_name || 'unknown',
  };
}

export { ALLOWED_METHODS };
