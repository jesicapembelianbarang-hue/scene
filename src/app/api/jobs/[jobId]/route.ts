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

    return successResponse({ job });
  } catch (error) {
    console.error('Get job error:', error);
    return errorResponse('Failed to retrieve job', 500, 'INTERNAL_ERROR');
  }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = await params;

  try {
    const job = await db.job.findUnique({
      where: { id: jobId },
    });

    if (!job) {
      return errorResponse('Job not found', 404, 'JOB_NOT_FOUND');
    }

    const resultUrl = job.outputKey ? await getPresignedDownloadUrl(job.outputKey) : null;

    return successResponse({
      job,
      resultUrl,
    });
  } catch (error) {
    console.error('Get job result error:', error);
    return errorResponse('Failed to retrieve job result', 500, 'INTERNAL_ERROR');
  }
}
