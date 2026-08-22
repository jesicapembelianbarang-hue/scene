import { NextRequest } from 'next/server';
import { getVideoMetadata } from '@/lib/video-metadata';
import { errorResponse, successResponse } from '@/lib/api-utils';
import { getPresignedDownloadUrl } from '@/lib/storage';
import fs from 'fs';
import path from 'path';
import os from 'os';
import https from 'https';
import http from 'http';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { key } = body;

    if (!key) {
      return errorResponse('Key is required', 400, 'MISSING_KEY');
    }

    const downloadUrl = await getPresignedDownloadUrl(key, 300);

    const metadata = await getVideoMetadataFromUrl(downloadUrl);

    return successResponse(metadata);
  } catch (error) {
    console.error('Video metadata error:', error);
    return errorResponse('Failed to extract video metadata', 500, 'METADATA_ERROR');
  }
}

import { VideoMetadata } from '@/types/job';

async function getVideoMetadataFromUrl(url: string): Promise<VideoMetadata> {
  return new Promise((resolve, reject) => {
    const client = url.startsWith('https') ? https : http;
    const tempPath = path.join(os.tmpdir(), `metadata_${Date.now()}.mp4`);

    const file = fs.createWriteStream(tempPath);

    client.get(url, (res) => {
      if (res.statusCode !== 200) {
        fs.unlinkSync(tempPath);
        reject(new Error(`Failed to download: ${res.statusCode}`));
        return;
      }

      res.pipe(file);

      file.on('finish', async () => {
        file.close(async (err) => {
          if (err) {
            fs.unlinkSync(tempPath);
            reject(err);
            return;
          }
          try {
            const metadata = await getVideoMetadata(tempPath);
            fs.unlinkSync(tempPath);
            resolve(metadata);
          } catch (error) {
            fs.unlinkSync(tempPath);
            reject(error);
          }
        });
      });
    }).on('error', (err) => {
      fs.unlinkSync(tempPath);
      reject(err);
    });
  });
}
