import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

type Props<T> = {
  load: (signal: AbortSignal) => Promise<T>;
  children: (value: T) => ReactNode;
};

export default function DashboardData<T>({ load, children }: Props<T>) {
  const [result, setResult] = useState<{ data: T } | { failed: true }>();
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const request = new AbortController();
    load(request.signal).then(data => {
      if (!request.signal.aborted) setResult({ data });
    }).catch(() => {
      if (!request.signal.aborted) setResult({ failed: true });
    });
    return () => request.abort();
  }, [load, retry]);

  if (!result) return <p role="status" className="animate-pulse py-5 text-sm text-slate-500">Đang tải dữ liệu…</p>;
  if ("failed" in result) return (
    <div role="alert" className="flex flex-wrap items-center gap-3 py-4 text-sm">
      Không thể tải dữ liệu.
      <Button variant="outline" onClick={() => { setResult(undefined); setRetry(n => n + 1); }}>
        Thử lại
      </Button>
    </div>
  );
  return children(result.data);
}
