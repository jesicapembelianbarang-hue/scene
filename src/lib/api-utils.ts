import { NextRequest, NextResponse } from 'next/server';

export type ApiResponse<T = unknown> = T;

export function successResponse<T>(data: T, status: number = 200) {
  return NextResponse.json({ success: true, data }, { status });
}

export function errorResponse(message: string, status: number = 400, code: string = 'BAD_REQUEST') {
  return NextResponse.json(
    { success: false, error: message, code },
    { status }
  );
}

export function getRequestInfo(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown';
  const userAgent = request.headers.get('user-agent') || 'unknown';
  return { ip, userAgent };
}
