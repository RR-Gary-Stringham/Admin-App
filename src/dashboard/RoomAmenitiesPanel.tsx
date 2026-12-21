"use client";

import React, { useCallback, useState } from "react";
import type { DashboardApi } from "./api.ts";
import { useDashboardResource } from "./useDashboardResource.ts";
import { EmptyPanel, ErrorPanel, LoadingPanel } from "./states.tsx";

export interface AmenityCreateFormProps {
  api: DashboardApi;
  collectionScope?: {
    readonly slug: string;
    readonly label: string;
    readonly filterCategories: readonly string[];
  };
  onCreated: (id: string) => void;
}

interface AmenityRecord {
  id: string;
  name?: string;
  slug?: string;
  categoryId?: string;
  typeId?: string;
  description?: string | null;
}

export function RoomAmenitiesPanel({
  api,
  collectionScope,
  CreateForm,
}: {
  api: DashboardApi;
  collectionScope?: AmenityCreateFormProps["collectionScope"];
  CreateForm?: React.ComponentType<AmenityCreateFormProps>;
}) {
  const [showCreate, setShowCreate] = useState(false);
  const load = useCallback(() => api.getAdminAmenities<AmenityRecord>(), [api]);
  const { data, loading, error, reload } = useDashboardResource(load);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          {collectionScope ? `${collectionScope.label} catalog` : "Amenities & features catalog"}
        </p>
        {CreateForm && (
          <button
            type="button"
            onClick={() => setShowCreate((prev) => !prev)}
            className="rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium hover:bg-accent"
          >
            {showCreate ? "Hide form" : "Add feature"}
          </button>
        )}
      </div>

      {showCreate && CreateForm && (
        <CreateForm
          api={api}
          collectionScope={collectionScope}
          onCreated={() => {
            setShowCreate(false);
            reload();
          }}
        />
      )}

      {loading ? (
        <LoadingPanel label="Loading amenities" />
      ) : error ? (
        <ErrorPanel message={error} onRetry={reload} />
      ) : !data?.length ? (
        <EmptyPanel message="No amenities found in this collection scope." />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((item) => (
            <div key={item.id} className="rounded-xl border border-border bg-card p-4 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-foreground">{item.name ?? item.id}</h3>
                {item.categoryId && (
                  <span className="rounded bg-muted px-2 py-0.5 text-[10px] font-medium uppercase text-muted-foreground">
                    {item.categoryId}
                  </span>
                )}
              </div>
              {item.description && (
                <p className="text-xs text-muted-foreground">{item.description}</p>
              )}
              <p className="font-mono text-[11px] text-muted-foreground">{item.slug ?? item.id}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
