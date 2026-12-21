"use client";

import React, { useCallback } from "react";
import type { DashboardApi } from "./api.ts";
import { useDashboardResource } from "./useDashboardResource.ts";
import { EmptyPanel, ErrorPanel, LoadingPanel } from "./states.tsx";

interface IconRecord {
  id: string;
  name?: string;
  key?: string;
  category?: string;
}

export function IconRegistryPanel({ api }: { api: DashboardApi }) {
  const load = useCallback(async () => {
    const res = await api.get<{ items?: IconRecord[] } | IconRecord[]>("/api/admin/icons");
    return Array.isArray(res) ? res : (res?.items ?? []);
  }, [api]);
  const { data, loading, error, reload } = useDashboardResource(load);

  if (loading) return <LoadingPanel label="Loading icon registry" />;
  if (error) return <ErrorPanel message={error} onRetry={reload} />;
  if (!data?.length) return <EmptyPanel message="No icons registered yet." />;

  return (
    <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
      {data.map((icon) => (
        <div key={icon.id} className="rounded-xl border border-border bg-card p-4 space-y-1">
          <p className="text-sm font-medium text-foreground">{icon.name ?? icon.key ?? icon.id}</p>
          <p className="font-mono text-xs text-muted-foreground">{icon.key ?? icon.id}</p>
          {icon.category && <p className="text-[11px] text-muted-foreground">{icon.category}</p>}
        </div>
      ))}
    </div>
  );
}
