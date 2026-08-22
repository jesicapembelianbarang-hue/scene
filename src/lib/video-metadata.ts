import { spawn } from 'child_process';
import { VideoMetadata } from '../types/job';

export function getVideoMetadata(filePath: string): Promise<VideoMetadata> {
  return new Promise((resolve, reject) => {
    const ffprobe = spawn('ffprobe', [
      '-v', 'quiet',
      '-print_format', 'json',
      '-show_format',
      '-show_streams',
      '-select_streams', 'v:0',
      filePath,
    ]);

    let stdout = '';
    let stderr = '';

    ffprobe.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    ffprobe.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    ffprobe.on('close', (code) => {
      if (code !== 0) {
        reject(new Error(`ffprobe exited with code ${code}: ${stderr}`));
        return;
      }

      try {
        const data = JSON.parse(stdout);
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

        resolve({
          duration,
          width,
          height,
          fps: Math.round(fps * 100) / 100,
          codec: videoStream.codec_name || 'unknown',
          format: format.format_name || 'unknown',
          bitrate: format.bit_rate ? parseInt(format.bit_rate) : undefined,
        });
      } catch (error) {
        reject(new Error(`Failed to parse ffprobe output: ${error}`));
      }
    });
  });
}
