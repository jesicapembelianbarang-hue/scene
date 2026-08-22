import { db } from '@/lib/db';
import { errorResponse, successResponse } from '@/lib/api-utils';

export async function POST(_request: Request, { params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = await params;

  try {
    const job = await db.job.findUnique({
      where: { id: jobId },
    });

    if (!job) {
      return errorResponse('Job not found', 404, 'JOB_NOT_FOUND');
    }

    if (job.status === 'COMPLETED') {
      return successResponse({ jobId, message: 'Job already completed' });
    }

    if (job.status === 'PROCESSING' || job.status === 'QUEUED') {
      // In a real app, would cancel the BullMQ job here
      await db.job.update({
        where: { id: jobId },
        data: {
          status: 'CANCELLED',
          completedAt: new Date(),
        },
      });
      return successResponse({ jobId, message: 'Job cancelled' });
    }

    return errorResponse('Job cannot be cancelled', 400, 'INVALID_STATUS');
  } catch (error) {
    console.error('Cancel job error:', error);
    return errorResponse('Failed to cancel job', 500, 'INTERNAL_ERROR');
  }
}
