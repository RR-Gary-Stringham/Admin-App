"use client";

import React, { useCallback } from "react";
import type { DashboardApi } from "./api.ts";
import { useDashboardResource } from "./useDashboardResource.ts";
import { EmptyPanel, ErrorPanel, LoadingPanel } from "./states.tsx";

interface HotspotRecord {
  id: string;
  label?: string;
  roomName?: string;
  amenityName?: string;
  x?: number;
  y?: number;
}

export function RoomHotspotsPanel({ api }: { api: DashboardApi }) {
  const load = useCallback(async () => {
    const res = await api.get<{ items?: HotspotRecord[] } | HotspotRecord[]>("/api/admin/hotspots");
    return Array.isArray(res) ? res : (res?.items ?? []);
  }, [api]);
  const { data, loading, error, reload } = useDashboardResource(load);

  if (loading) return <LoadingPanel label="Loading visual features" />;
  if (error) return <ErrorPanel message={error} onRetry={reload} />;
  if (!data?.length) return <EmptyPanel message="No photo hotspots configured yet." />;

  return (
    <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
      {data.map((hotspot) => (
        <li key={hotspot.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
          <div>
            <p className="font-medium text-foreground">{hotspot.label ?? hotspot.amenityName ?? hotspot.id}</p>
            <p className="text-xs text-muted-foreground">{hotspot.roomName ?? "Room photo"}</p>
          </div>
          <span className="font-mono text-xs text-muted-foreground">
            ({hotspot.x ?? 0}%, {hotspot.y ?? 0}%)
          </span>
        </li>
      ))}
    </ul>
  );
}
