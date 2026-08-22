import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { getPresignedDownloadUrl } from '@/lib/storage';
import { errorResponse, successResponse } from '@/lib/api-utils';

export async function GET(request: NextRequest, { params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = await params;

  try {
    const job = await db.job.findUnique({
      where: { id: jobId },
    });

    if (!job) {
      return errorResponse('Job not found', 404, 'JOB_NOT_FOUND');
    }

    if (job.status !== 'COMPLETED') {
      return errorResponse('Job is not completed yet', 400, 'JOB_NOT_COMPLETED');
    }

    if (!job.outputKey) {
      return errorResponse('Result file not found', 404, 'RESULT_NOT_FOUND');
    }

    const downloadUrl = await getPresignedDownloadUrl(job.outputKey, 604800); // 7 days

    return successResponse({
      downloadUrl,
      fileName: job.originalName,
      duration: job.outputDuration || job.inputDuration,
      resolution: job.resolution,
      fps: job.fps,
    });
  } catch (error) {
    console.error('Get result error:', error);
    return errorResponse('Failed to retrieve result', 500, 'INTERNAL_ERROR');
  }
}
