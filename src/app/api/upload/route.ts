import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { errorResponse, successResponse } from '@/lib/api-utils';
import { getVideoMetadata } from '@/lib/video-metadata';
import { validateFileType, MAX_FILE_SIZE } from '@/lib/utils';
import { writeFileSync, unlinkSync, existsSync } from 'fs';
import { join } from 'path';
import os from 'os';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';

const isLocalDev = !process.env.R2_ACCOUNT_ID;

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('video') as File;

    if (!file) {
      return errorResponse('No video file provided', 400, 'MISSING_FILE');
    }

    const fileName = file.name;
    const fileSize = file.size;
    const mimeType = file.type;

    if (!validateFileType(fileName, mimeType)) {
      return errorResponse(
        'Invalid file type. Supported: MP4, MOV, WEBM, AVI',
        400,
        'INVALID_FILE_TYPE'
      );
    }

    if (fileSize > MAX_FILE_SIZE) {
      return errorResponse(
        `File size exceeds maximum of ${Math.round(MAX_FILE_SIZE / 1024 / 1024)}MB`,
        400,
        'FILE_TOO_LARGE'
      );
    }

    const tempId = uuidv4();
    const ext = fileName.substring(fileName.lastIndexOf('.'));
    const tempPath = join(os.tmpdir(), `upload_${tempId}${ext}`);
    const buffer = await file.arrayBuffer();
    writeFileSync(tempPath, Buffer.from(buffer));

    let metadata;
    try {
      metadata = await getVideoMetadata(tempPath);
    } catch (metaError) {
      console.warn('Could not extract metadata, using defaults:', metaError);
      metadata = {
        duration: 0,
        width: 0,
        height: 0,
        fps: 30,
        codec: 'unknown',
        format: 'unknown',
      };
    }

    const key = `uploads/${tempId}_${Date.now()}${ext}`;

    if (isLocalDev) {
      const uploadsDir = join(process.cwd(), 'uploads');
      if (!existsSync(uploadsDir)) {
        fs.mkdirSync(uploadsDir, { recursive: true });
      }
      const uploadPath = join(uploadsDir, `${tempId}${ext}`);
      fs.copyFileSync(tempPath, uploadPath);
      unlinkSync(tempPath);
    } else {
      const { getPresignedUploadUrl } = await import('@/lib/storage');
      const presignedUrl = await getPresignedUploadUrl(key, mimeType);
      
      const uploadRes = await fetch(presignedUrl.uploadUrl, {
        method: 'PUT',
        body: buffer,
        headers: { 'Content-Type': mimeType },
      });

      if (!uploadRes.ok) {
        unlinkSync(tempPath);
        return errorResponse('Failed to upload file to storage', 500, 'UPLOAD_FAILED');
      }
      unlinkSync(tempPath);
    }

    const job = await db.job.create({
      data: {
        originalName: fileName,
        inputKey: key,
        inputDuration: metadata.duration,
        resolution: `${metadata.width}x${metadata.height}`,
        fps: metadata.fps,
        codec: metadata.codec,
        fileSize: fileSize,
        status: 'QUEUED',
        selectionX: 0.3,
        selectionY: 0.1,
        selectionWidth: 0.4,
        selectionHeight: 0.2,
      },
    });

    return successResponse({
      jobId: job.id,
      metadata,
    });
  } catch (error) {
    console.error('Upload error:', error);
    return errorResponse('Failed to upload video', 500, 'UPLOAD_ERROR');
  }
}
