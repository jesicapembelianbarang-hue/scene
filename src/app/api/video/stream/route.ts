import { NextRequest } from 'next/server';
import { readFileSync, statSync, existsSync } from 'fs';
import { join } from 'path';
import { getPresignedDownloadUrl } from '@/lib/storage';

const isLocalDev = !process.env.R2_ACCOUNT_ID;

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const file = searchParams.get('file');

  if (!file) {
    return new Response('File not specified', { status: 400 });
  }

  try {
    if (isLocalDev) {
      const filePath = join(process.cwd(), 'uploads', file.split('/').pop() || file);
      
      if (!existsSync(filePath) && !existsSync(join(process.cwd(), 'uploads', file))) {
        return new Response('File not found', { status: 404 });
      }
      
      const stat = statSync(filePath);
      const range = request.headers.get('range');
      
      if (range) {
        const parts = range.replace(/bytes=/, "").split("-");
        const start = parseInt(parts[0], 10);
        const end = parts[1] ? parseInt(parts[1], 10) : stat.size - 1;
        const chunkSize = (end - start) + 1;
        const file = readFileSync(filePath);
        const chunk = file.subarray(start, end + 1);
        
        return new Response(chunk, {
          status: 206,
          headers: {
            'Content-Range': `bytes ${start}-${end}/${stat.size}`,
            'Accept-Ranges': 'bytes',
            'Content-Length': chunkSize.toString(),
            'Content-Type': 'video/mp4',
          },
        });
      }
      
      const fileBuffer = readFileSync(filePath);
      return new Response(fileBuffer, {
        headers: {
          'Content-Type': 'video/mp4',
          'Accept-Ranges': 'bytes',
          'Content-Length': stat.size.toString(),
        },
      });
    }

    // Production: stream from R2
    const downloadUrl = await getPresignedDownloadUrl(file, 3600);
    return Response.redirect(downloadUrl);
  } catch (error) {
    console.error('Stream error:', error);
    return new Response('Error reading file', { status: 500 });
  }
}
