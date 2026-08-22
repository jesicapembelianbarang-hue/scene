"use client";

import { Job } from "@/types/job";
import { formatTime, formatFileSize } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Play, Download, AlertCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface HistoryTableProps {
  jobs: Job[];
}

export function HistoryTable({ jobs }: HistoryTableProps) {
  const router = useRouter();

  const getStatusColor = (status: string) => {
    switch (status) {
      case "QUEUED":
        return "secondary";
      case "PROCESSING":
        return "default";
      case "COMPLETED":
        return "default";
      case "FAILED":
        return "destructive";
      case "CANCELLED":
        return "outline";
      default:
        return "secondary";
    }
  };

  const handlePreview = (job: Job) => {
    if (job.status === "COMPLETED") {
      router.push(`/dashboard/remover/${job.id}`);
    } else {
      router.push("/dashboard/remover");
    }
  };

  const handleDownload = async (job: Job) => {
    if (!job.outputKey) return;
    const response = await fetch(`/api/jobs/${job.id}/result`);
    const data = await response.json();
    window.open(data.data.downloadUrl, "_blank");
  };

  const handleDelete = async (job: Job) => {
    // In a real app, this would call an API to delete the job
    console.log("Delete job:", job.id);
  };

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Date</TableHead>
          <TableHead>Duration</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Method</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {jobs.map((job) => (
          <TableRow key={job.id}>
            <TableCell>
              <div className="font-medium">{job.originalName}</div>
              <div className="text-sm text-muted-foreground">
                {formatFileSize(job.fileSize)}
              </div>
            </TableCell>
            <TableCell>
              {new Date(job.createdAt).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </TableCell>
            <TableCell>{formatTime(job.inputDuration)}</TableCell>
            <TableCell>
              <Badge variant={getStatusColor(job.status)}>
                {job.status}
              </Badge>
            </TableCell>
            <TableCell>
              <Badge variant="outline">
                {job.method.replace("_", " ")}
              </Badge>
            </TableCell>
            <TableCell className="text-right">
              <div className="flex justify-end gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  title="Preview"
                  onClick={() => handlePreview(job)}
                >
                  <Play className="w-4 h-4" />
                </Button>
                {job.status === "COMPLETED" && job.outputKey && (
                  <Button
                    variant="ghost"
                    size="sm"
                    title="Download"
                    onClick={() => handleDownload(job)}
                  >
                    <Download className="w-4 h-4" />
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  title="Delete"
                  onClick={() => handleDelete(job)}
                >
                  <AlertCircle className="w-4 h-4" />
                </Button>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
