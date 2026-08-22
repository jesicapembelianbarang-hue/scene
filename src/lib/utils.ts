import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { extname } from "path"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function sanitizeFilename(filename: string): string {
  return filename
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/\.\.+/g, ".")
    .substring(0, 255)
}

export function generateUniqueKey(originalName: string): string {
  const sanitized = sanitizeFilename(originalName)
  const ext = extname(sanitized)
  const baseName = sanitized.replace(ext, "")
  const timestamp = Date.now()
  const random = Math.random().toString(36).substring(2, 8)
  return `uploads/${timestamp}_${random}_${baseName}${ext}`
}

export const ALLOWED_EXTENSIONS = [".mp4", ".mov", ".webm", ".avi"]
export const ALLOWED_MIME_TYPES = [
  "video/mp4",
  "video/quicktime",
  "video/webm",
  "video/x-msvideo",
  "application/octet-stream",
]

export function validateFileType(filename: string, mimeType?: string): boolean {
  const ext = extname(filename).toLowerCase()
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return false
  }

  if (mimeType && !ALLOWED_MIME_TYPES.includes(mimeType)) {
    return false
  }

  return true
}

export const MAX_FILE_SIZE = parseInt(process.env.MAX_FILE_SIZE || "104857600", 10)

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B"
  const k = 1024
  const sizes = ["B", "KB", "MB", "GB"]
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
}

export function formatTime(seconds: number): string {
  const hrs = Math.floor(seconds / 3600)
  const mins = Math.floor((seconds % 3600) / 60)
  const secs = Math.floor(seconds % 60)

  if (hrs > 0) {
    return `${hrs}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
  }
  return `${mins}:${secs.toString().padStart(2, "0")}`
}

export function formatDuration(seconds: number): string {
  return formatTime(seconds)
}
