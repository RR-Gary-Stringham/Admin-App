"use client";

import React, { useCallback } from "react";
import type { DashboardApi } from "./api.ts";
import { useDashboardResource } from "./useDashboardResource.ts";
import { EmptyPanel, ErrorPanel, LoadingPanel } from "./states.tsx";

interface CopyRecord {
  id: string;
  key?: string;
  value?: string;
  scope?: string;
}

export function WordsmithPanel({ api }: { api: DashboardApi }) {
  const load = useCallback(async () => {
    const res = await api.get<{ items?: CopyRecord[] } | CopyRecord[]>("/api/admin/wordsmith");
    return Array.isArray(res) ? res : (res?.items ?? []);
  }, [api]);
  const { data, loading, error, reload } = useDashboardResource(load);

  if (loading) return <LoadingPanel label="Loading copy definitions" />;
  if (error) return <ErrorPanel message={error} onRetry={reload} />;
  if (!data?.length) return <EmptyPanel message="No Wordsmith copy entries found." />;

  return (
    <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
      {data.map((entry) => (
        <li key={entry.id} className="p-4 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-xs font-medium text-foreground">{entry.key ?? entry.id}</span>
            {entry.scope && (
              <span className="rounded bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">
                {entry.scope}
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground">{entry.value ?? "—"}</p>
        </li>
      ))}
    </ul>
  );
}
