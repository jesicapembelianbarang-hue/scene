import { useEffect, useState } from "react";
import { Job } from "@/types/job";

interface UseJobPollingResult {
  data: Job | null;
  isLoading: boolean;
  error: string | null;
}

export function useJobPolling(jobId?: string): UseJobPollingResult {
  const [data, setData] = useState<Job | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!jobId) return;

     let isMounted = true;

    const fetchData = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await fetch(`/api/jobs/${jobId}`);
        if (!response.ok) {
          throw new Error("Failed to fetch job status");
        }
        const result = await response.json();
        if (isMounted) {
          setData(result.data.job);
        }
      } catch (err) {
        if (isMounted) {
          setError(err instanceof Error ? err.message : "Unknown error");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchData();

    // Polling interval - only if job is not complete/failed
    const intervalId = setInterval(fetchData, 3000);

    return () => {
      isMounted = false;
      clearInterval(intervalId);
    };
  }, [jobId]);

  return { data, isLoading, error };
}
