import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { videoProcessingQueue } from '@/lib/queue';
import { VideoJobData } from '@/lib/queue';
import { errorResponse, successResponse } from '@/lib/api-utils';
import { validateJobData } from '@/lib/ffmpeg';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { jobId } = body;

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

    // Update job with processing parameters
    const { selection, method, blurIntensity, pixelateBlockSize, timeRange } = body;

    await db.job.update({
      where: { id: jobId },
      data: {
        method: method || 'BLUR',
        selectionX: selection?.x || 0.3,
        selectionY: selection?.y || 0.1,
        selectionWidth: selection?.width || 0.4,
        selectionHeight: selection?.height || 0.2,
        blurIntensity: blurIntensity,
        pixelateBlockSize: pixelateBlockSize,
        startTime: timeRange?.start || 0,
        endTime: timeRange?.end,
        status: 'QUEUED',
      },
    });

    // Generate output key
    const inputExt = job.inputKey.substring(job.inputKey.lastIndexOf('.'));
    const outputKey = `outputs/${jobId}_output${inputExt}`;

    await db.job.update({
      where: { id: jobId },
      data: { outputKey },
    });

    // Prepare job data for the worker
    const jobData: VideoJobData = {
      jobId: jobId,
      inputKey: job.inputKey,
      outputKey,
      originalName: job.originalName,
      selection: {
        x: selection?.x || 0.3,
        y: selection?.y || 0.1,
        width: selection?.width || 0.4,
        height: selection?.height || 0.2,
      },
      method: method || 'BLUR',
      blurIntensity: blurIntensity,
      pixelateBlockSize: pixelateBlockSize,
      timeRange: {
        start: timeRange?.start || 0,
        end: timeRange?.end,
      },
      videoMeta: {
        duration: job.inputDuration,
        width: parseInt(job.resolution.split('x')[0]),
        height: parseInt(job.resolution.split('x')[1]),
        fps: job.fps,
        codec: job.codec || 'h264',
      },
    };

    const validationError = validateJobData(jobData);
    if (validationError) {
      return errorResponse(validationError, 400, 'VALIDATION_ERROR');
    }

    // Add to queue
    const queueJob = await videoProcessingQueue.add('process-video', jobData, {
      attempts: 3,
      backoff: { type: 'exponential', delay: 5000 },
    });

    return successResponse({
      jobId: jobId,
      queueJobId: queueJob.id,
      status: 'QUEUED',
    });
  } catch (error) {
    console.error('Process job error:', error);
    return errorResponse('Failed to start processing job', 500, 'PROCESS_ERROR');
  }
}
