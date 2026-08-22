import { NextRequest } from 'next/server';
import { objectExists, getObjectSize } from '@/lib/storage';
import { db } from '@/lib/db';
import { errorResponse, successResponse } from '@/lib/api-utils';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { key, fileName, fileSize, mimeType } = body;

    if (!key || !fileName || !fileSize || !mimeType) {
      return errorResponse('Missing required fields: key, fileName, fileSize, mimeType', 400, 'MISSING_FIELDS');
    }

    const exists = await objectExists(key);
    if (!exists) {
      return errorResponse('Uploaded file not found in storage', 404, 'FILE_NOT_FOUND');
    }

    const actualSize = await getObjectSize(key);
    if (actualSize !== null && actualSize !== fileSize) {
      return errorResponse(
        `File size mismatch. Expected ${fileSize} but got ${actualSize}`,
        400,
        'FILE_SIZE_MISMATCH'
      );
    }

    const metadata = {
      duration: 0,
      width: 0,
      height: 0,
      fps: 30,
      codec: 'unknown',
    };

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
    console.error('Upload complete error:', error);
    return errorResponse('Failed to complete upload', 500, 'UPLOAD_COMPLETE_ERROR');
  }
}
