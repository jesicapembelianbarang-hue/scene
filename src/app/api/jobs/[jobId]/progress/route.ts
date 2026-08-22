import { NextRequest } from 'next/server';
import { db } from '@/lib/db';

export async function GET(request: NextRequest, { params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = await params;

  const stream = new ReadableStream({
    async start(controller) {
      const sendProgress = async () => {
        try {
          const job = await db.job.findUnique({
            where: { id: jobId },
            select: {
              status: true,
              progress: true,
              currentStage: true,
              errorMessage: true,
              outputKey: true,
            },
          });

          if (!job) {
            controller.close();
            return;
          }

          const data = {
            jobId,
            status: job.status,
            progress: job.progress,
            stage: job.currentStage || 'QUEUED',
            message: getStageMessage(job.currentStage || 'QUEUED'),
            timestamp: new Date().toISOString(),
          };

          controller.enqueue(`data: ${JSON.stringify(data)}\n\n`);

          if (job.status === 'COMPLETED' || job.status === 'FAILED' || job.status === 'CANCELLED') {
            controller.close();
            return;
          }

          setTimeout(sendProgress, 2000);
        } catch (error) {
          console.error('Progress stream error:', error);
          controller.close();
        }
      };

      setTimeout(sendProgress, 1000);
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'Transfer-Encoding': 'chunked',
    },
  });
}

function getStageMessage(stage: string): string {
  const messages: Record<string, string> = {
    QUEUED: 'Job is queued and waiting...',
    PROCESSING: 'Processing video...',
    PREPARING: 'Downloading and preparing video...',
    DETECTING: 'Analyzing selected area...',
    REMOVING: 'Removing text from video...',
    ENCODING: 'Encoding video...',
    FINALIZING: 'Finalizing and saving result...',
    COMPLETED: 'Processing complete!',
    FAILED: 'Processing failed',
    CANCELLED: 'Processing cancelled',
  };
  return messages[stage] || 'Processing...';
}
