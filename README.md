# Video Text Remover

A web application for removing text from videos using blur or pixelate effects. Built with Next.js, FFmpeg, and PostgreSQL.

## Features

- **Video Upload**: Drag & drop or click to upload video files (MP4, MOV, WEBM, AVI)
- **Video Preview**: Play uploaded videos in-browser before processing
- **Text Area Selection**: Draw a rectangle over text areas to remove
- **Removal Methods**: 
  - Blur (adjustable intensity)
  - Pixelate (adjustable block size)
  - Inpainting (coming soon)
- **Timeline**: Choose processing range (full video or custom time range)
- **Motion Tracking**: Automatic text tracking (coming soon)
- **Background Processing**: FFmpeg processing runs in background with real-time progress
- **Result Preview & Download**: Preview and download the processed video
- **History**: View past jobs with status, method, and metadata
- **Dark/Light Mode**: Modern UI with theme toggle

## Tech Stack

- **Frontend**: Next.js 14+ with App Router, TypeScript, shadcn/ui, Tailwind CSS
- **Backend**: Next.js API Routes, Node.js
- **Video Processing**: FFmpeg (Docker included)
- **Database**: PostgreSQL (Prisma ORM)
- **Queue**: BullMQ with Redis
- **Storage**: Cloudflare R2 (S3-compatible) / Local filesystem for dev
- **Deployment**: Docker, Railway

## Prerequisites

Before running the application, ensure you have the following:

1. **Docker and Docker Compose** (recommended for local development)
2. **Node.js 20+** (if running without Docker)
3. **FFmpeg** installed (if not using Docker)
4. **PostgreSQL** database
5. **Redis** for job queue
6. **Cloudflare R2** credentials (for production, local filesystem for dev)

## Quick Start with Docker

### 1. Clone and Setup

```bash
git clone <your-repo-url>
cd video-text-remover

# Copy environment example and configure
cp .env.example .env.local
```

### 2. Start with Docker Compose

```bash
cd docker
docker-compose up -d
```

This starts:
- PostgreSQL on port 5432
- Redis on port 6379
- MinIO (S3-compatible storage for local dev) on port 9000/9001
- Next.js app on port 3000
- FFmpeg worker

### 3. Access the Application

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Manual Setup (Without Docker)

### 1. Install dependencies

```bash
npm install
```

### 2. Set up the database

```bash
# Start PostgreSQL (via Docker or locally)
docker run --name postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=video_text_remover -p 5432:5432 -d postgres:16-alpine

# Run migrations
npx prisma migrate dev

# Or push schema directly (for development)
npx prisma db push
```

### 3. Start Redis

```bash
docker run --name redis -p 6379:6379 -d redis:7-alpine
```

### 4. Configure environment

```bash
cp .env.example .env.local
# Edit .env.local with your credentials
```

### 5. Run development servers

```bash
# Terminal 1: Next.js dev server
npm run dev

# Terminal 2: FFmpeg worker
npm run worker
```

Visit [http://localhost:3000](http://localhost:3000) to use the application.

## API Endpoints

### Upload
- `POST /api/upload` - Upload a video file (multipart form data)

### Jobs
- `POST /api/jobs` - Update job configuration (selection, method, time range)
- `POST /api/jobs/process` - Start processing a job (adds to queue)
- `GET /api/jobs` - List all jobs (paginated)
- `GET /api/jobs/[jobId]` - Get job details
- `POST /api/jobs/[jobId]/cancel` - Cancel a processing job
- `GET /api/jobs/[jobId]/progress` - SSE endpoint for real-time progress updates
- `GET /api/jobs/[jobId]/result` - Get download URL for completed job

### Health
- `GET /api/health` - Health check endpoint

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | - |
| `REDIS_URL` | Redis connection string | `redis://localhost:6379` |
| `R2_ACCOUNT_ID` | Cloudflare R2 account ID (for production) | - |
| `R2_ACCESS_KEY_ID` | Cloudflare R2 access key | - |
| `R2_SECRET_ACCESS_KEY` | Cloudflare R2 secret key | - |
| `R2_BUCKET_NAME` | R2 bucket name | `video-text-remover` |
| `R2_PUBLIC_URL` | R2 public URL (optional) | - |
| `MAX_FILE_SIZE` | Max upload size in bytes | `104857600` (100MB) |
| `NEXTAUTH_URL` | Next.js URL | `http://localhost:3000` |
| `NEXT_PUBLIC_APP_URL` | Public app URL | `http://localhost:3000` |

## FFmpeg Filters

The application uses the following FFmpeg filters:

### Blur
Uses the `boxblur` filter with a crop overlay approach:
```bash
ffmpeg -i input.mp4 -filter_complex "[0:v]crop=W:H:X:Y,boxblur=R:R[blurred];[0:v][blurred]overlay=X:Y" -c:a copy output.mp4
```

### Pixelate
Uses scale down/up with nearest neighbor for pixelation:
```bash
ffmpeg -i input.mp4 -filter_complex "[0:v]crop=W:H:X:Y,scale=w:h:flags=neighbor,scale=W:H:flags=neighbor[pixelated];[0:v][pixelated]overlay=X:Y" -c:a copy output.mp4
```

## Database Schema

The application uses a single `Job` table to track processing jobs:

```prisma
model Job {
  id              String   @id @default(cuid())
  originalName    String
  inputKey        String
  outputKey       String?
  inputDuration   Float
  outputDuration  Float?
  resolution      String
  fps             Float
  codec           String?
  fileSize        Int
  method          Method   @default(BLUR)
  trackText       Boolean  @default(false)
  selectionX      Float    // Normalized coordinates (0-1)
  selectionY      Float
  selectionWidth   Float
  selectionHeight  Float
  startTime       Float    @default(0)
  endTime         Float?
  blurIntensity   Int?
  pixelateBlockSize Int?
  status          Status   @default(QUEUED)
  progress        Int      @default(0)
  currentStage    String?
  errorMessage    String?
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  completedAt     DateTime?
}
```

## Deployment to Railway

### 1. Create a Railway project

```bash
railway init
```

### 2. Add services

```bash
railway link
railway up
```

Add PostgreSQL and Redis plugins:
```bash
railway add --plugin postgresql
railway add --plugin redis
```

### 3. Set environment variables

In the Railway dashboard, set:
- `R2_ACCOUNT_ID`
- `R2_ACCESS_KEY_ID`
- `R2_SECRET_ACCESS_KEY`
- `R2_BUCKET_NAME`
- `R2_PUBLIC_URL`
- `MAX_FILE_SIZE`

### 4. Deploy

```bash
railway up --service web
railway up --service worker
```

## Project Structure

```
video-text-remover/
├── docker/
│   ├── Dockerfile
│   ├── docker-compose.yml          # Local dev
│   └── docker-compose.prod.yml     # Production
├── prisma/
│   ├── schema.prisma
│   └── migrations/
├── src/
│   ├── app/
│   │   ├── (dashboard)/
│   │   │   ├── remover/
│   │   │   │   ├── page.tsx        # Main editor page
│   │   │   │   └── [jobId]/page.tsx
│   │   │   ├── history/page.tsx
│   │   │   ├── settings/page.tsx
│   │   │   └── layout.tsx
│   │   ├── api/
│   │   │   ├── upload/route.ts
│   │   │   ├── jobs/route.ts
│   │   │   ├── jobs/[jobId]/*
│   │   │   └── video/*
│   │   └── layout.tsx, globals.css
│   ├── components/
│   │   ├── video-remover/
│   │   ├── layout/
│   │   ├── history/
│   │   └── ui/
│   ├── lib/
│   ├── hooks/
│   ├── types/
│   └── workers/
├── workers/
├── .env.example
├── railway.json
└── package.json
```

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start Next.js dev server |
| `npm run worker` | Start FFmpeg processing worker |
| `npm run dev:all` | Start both dev server and worker |
| `npm run build` | Build for production |
| `npm run start` | Start production server |
| `npm run start:all` | Start both production server and worker |
| `npm run db:push` | Push schema to database |
| `npm run db:migrate` | Run migrations |
| `npm run db:studio` | Open Prisma Studio |
| `npm run lint` | Run linter |
| `npm run typecheck` | Run TypeScript type check |

## Development

### File Processing Flow

1. User uploads video → `POST /api/upload` (multipart form data)
2. Server saves to storage (local or R2) and runs `ffprobe` to extract metadata
3. Creates a Job record in PostgreSQL with `QUEUED` status
4. User selects area, method, and time range
5. User clicks "Remove Text" → `POST /api/jobs/process`
6. API adds job to BullMQ queue
7. Worker picks up job and:
   - Downloads input file from storage
   - Runs FFmpeg with appropriate filters
   - Uploads output file to storage
   - Updates job status to `COMPLETED`
8. Frontend polls for progress via SSE
9. User previews result and downloads

### Security

- File type validation (extension + magic bytes)
- File size limits (100MB default)
- FFmpeg parameters are server-side only (no user input in command)
- Temp files are cleaned up after processing
- Presigned URLs expire after 1 hour

### Error Handling

- User-friendly error messages
- No stack traces exposed to users
- Detailed logging on server side
- Graceful fallbacks for unsupported operations

## License

MIT
