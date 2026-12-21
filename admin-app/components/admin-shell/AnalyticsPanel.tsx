"use client";

import React, { useCallback } from "react";
import type { DashboardApi } from "./api.ts";
import { useDashboardResource } from "./useDashboardResource.ts";
import { EmptyPanel, ErrorPanel, LoadingPanel } from "./states.tsx";

interface AnalyticsMetric {
  day?: string;
  metric: string;
  value: number;
}

export function AnalyticsPanel({ api }: { api: DashboardApi }) {
  const load = useCallback(async () => {
    const res = await api.get<{ items?: AnalyticsMetric[] } | AnalyticsMetric[]>("/api/analytics/summary");
    return Array.isArray(res) ? res : (res?.items ?? []);
  }, [api]);
  const { data, loading, error, reload } = useDashboardResource(load);

  if (loading) return <LoadingPanel label="Loading performance insights" />;
  if (error) return <ErrorPanel message={error} onRetry={reload} />;
  if (!data?.length) return <EmptyPanel message="No performance metrics recorded yet." />;

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {data.map((row, idx) => (
        <div key={`${row.metric}-${idx}`} className="rounded-xl border border-border bg-card p-5 space-y-1">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            {row.metric.replace(/[_-]+/g, " ")}
          </p>
          <p className="text-2xl font-bold tabular-nums text-foreground">
            {new Intl.NumberFormat().format(row.value)}
          </p>
          {row.day && <p className="text-xs text-muted-foreground">{row.day}</p>}
        </div>
      ))}
    </div>
  );
}
