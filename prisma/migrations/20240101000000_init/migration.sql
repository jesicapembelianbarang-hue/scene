-- CreateEnum
CREATE TYPE "Method" AS ENUM ('BLUR', 'PIXELATE', 'INPAINTING');

-- CreateEnum
CREATE TYPE "Status" AS ENUM ('QUEUED', 'PROCESSING', 'COMPLETED', 'FAILED', 'CANCELLED');

-- CreateTable
CREATE TABLE "Job" (
    "id" TEXT NOT NULL,
    "originalName" TEXT NOT NULL,
    "inputKey" TEXT NOT NULL,
    "outputKey" TEXT,
    "inputDuration" REAL NOT NULL,
    "outputDuration" REAL,
    "resolution" TEXT NOT NULL,
    "fps" REAL NOT NULL,
    "codec" TEXT,
    "fileSize" INTEGER NOT NULL,
    "method" "Method" NOT NULL DEFAULT 'BLUR',
    "trackText" BOOLEAN NOT NULL DEFAULT false,
    "selectionX" REAL NOT NULL,
    "selectionY" REAL NOT NULL,
    "selectionWidth" REAL NOT NULL,
    "selectionHeight" REAL NOT NULL,
    "startTime" REAL NOT NULL DEFAULT 0,
    "endTime" REAL,
    "blurIntensity" INTEGER,
    "pixelateBlockSize" INTEGER,
    "status" "Status" NOT NULL DEFAULT 'QUEUED',
    "progress" INTEGER NOT NULL DEFAULT 0,
    "currentStage" TEXT,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "Job_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Job_status_idx" ON "Job"("status");

-- CreateIndex
CREATE INDEX "Job_createdAt_idx" ON "Job"("createdAt");

-- CreateIndex
CREATE INDEX "Job_originalName_idx" ON "Job"("originalName");
