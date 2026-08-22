import { z } from 'zod';

export const videoMetadataSchema = z.object({
  duration: z.number().positive(),
  width: z.number().positive(),
  height: z.number().positive(),
  fps: z.number().positive(),
  codec: z.string().optional(),
  format: z.string().optional(),
});

export const createJobSchema = z.object({
  jobId: z.string(),
  selection: z.object({
    x: z.number().min(0).max(1),
    y: z.number().min(0).max(1),
    width: z.number().min(0).max(1),
    height: z.number().min(0).max(1),
  }),
  method: z.enum(['BLUR', 'PIXELATE', 'INPAINTING']),
  blurIntensity: z.number().min(1).max(50).optional(),
  pixelateBlockSize: z.number().min(2).max(64).optional(),
  trackText: z.boolean().default(false),
  timeRange: z.object({
    start: z.number().min(0),
    end: z.number().positive().nullable(),
  }),
  videoMeta: videoMetadataSchema.optional(),
});

export const uploadCompleteSchema = z.object({
  key: z.string(),
  fileName: z.string(),
  fileSize: z.number().positive(),
  mimeType: z.string(),
});

export const getPresignedUrlSchema = z.object({
  fileName: z.string().min(1),
  fileSize: z.number().positive(),
  mimeType: z.string(),
});
