import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { errorResponse, successResponse } from '@/lib/api-utils';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '20', 10);
    const offset = parseInt(searchParams.get('offset') || '0', 10);

    const jobs = await db.job.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset,
    });

    return successResponse({
      jobs,
      pagination: {
        limit,
        offset,
        total: jobs.length,
      },
    });
  } catch (error) {
    console.error('List jobs error:', error);
    return errorResponse('Failed to retrieve jobs', 500, 'INTERNAL_ERROR');
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { jobId, selection, method, blurIntensity, pixelateBlockSize, trackText, timeRange } = body;

    if (!jobId) {
      return errorResponse('Job ID is required', 400, 'MISSING_JOB_ID');
    }

    const job = await db.job.findUnique({
      where: { id: jobId },
    });

    if (!job) {
      return errorResponse('Job not found', 404, 'JOB_NOT_FOUND');
    }

    if (job.status !== 'QUEUED') {
      return errorResponse(
        `Job is in ${job.status} status, cannot start processing`,
        400,
        'INVALID_JOB_STATUS'
      );
    }

    await db.job.update({
      where: { id: jobId },
      data: {
        method: method || 'BLUR',
        selectionX: selection.x,
        selectionY: selection.y,
        selectionWidth: selection.width,
        selectionHeight: selection.height,
        blurIntensity: blurIntensity,
        pixelateBlockSize: pixelateBlockSize,
        trackText: trackText || false,
        startTime: timeRange.start || 0,
        endTime: timeRange.end,
        status: 'QUEUED',
      },
    });

    return successResponse({
      jobId: job.id,
      status: job.status,
    });
  } catch (error) {
    console.error('Create job error:', error);
    return errorResponse('Failed to create processing job', 500, 'INTERNAL_ERROR');
  }
}
