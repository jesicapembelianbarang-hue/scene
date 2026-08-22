"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Job } from "@/types/job";
import { ResultViewer } from "@/components/video-remover/ResultViewer";
import { ProgressModal } from "@/components/video-remover/ProgressModal";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, AlertCircle } from "lucide-react";
import Link from "next/link";

export default function JobDetailPage() {
  const params = useParams<{ jobId: string }>();
  const jobId = params?.jobId;
  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);

  const router = useRouter();

  useEffect(() => {
    if (!jobId) return;

    const fetchJob = async () => {
      try {
        const response = await fetch(`/api/jobs/${jobId}`);
        if (!response.ok) throw new Error("Failed to fetch job");
        const data = await response.json();
        setJob(data.data.job);
      } catch (error) {
        console.error("Error fetching job:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchJob();

    const interval = setInterval(fetchJob, 3000);
    return () => clearInterval(interval);
  }, [jobId]);

  if (loading) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Loading job...</p>
      </div>
    );
  }

  if (!job) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center">
            <AlertCircle className="w-8 h-8 mx-auto mb-2 text-destructive" />
            <p>Job not found</p>
            <Link href="/dashboard/history">
              <Button variant="link" className="mt-2">
                <ArrowLeft className="w-4 h-4 mr-1" />
                Back to History
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    );
  }

  const handleReset = () => {
    router.push("/dashboard/remover");
  };

  if (job.status === "COMPLETED" && job.outputKey) {
    return (
      <div className="space-y-6">
        <Link href="/dashboard/history">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="w-4 h-4 mr-1" />
            Back to History
          </Button>
        </Link>
        <ResultViewer job={job} onReset={handleReset} />
      </div>
    );
  }

  if (job.status === "PROCESSING" || job.status === "QUEUED") {
    return (
      <div className="space-y-6">
        <Link href="/dashboard/history">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="w-4 h-4 mr-1" />
            Back to History
          </Button>
        </Link>
        <ProgressModal
          job={job}
          open={true}
        />
      </div>
    );
  }

  if (job.status === "FAILED") {
    return (
      <div className="space-y-6">
        <Link href="/dashboard/history">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="w-4 h-4 mr-1" />
            Back to History
          </Button>
        </Link>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <AlertCircle className="w-12 h-12 mx-auto mb-4 text-destructive" />
              <h3 className="text-xl font-bold mb-2">Processing Failed</h3>
              <p className="text-muted-foreground mb-4">
                {job.errorMessage || "An error occurred during processing"}
              </p>
              <Link href="/dashboard/remover">
                <Button>Process Another Video</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return null;
}
