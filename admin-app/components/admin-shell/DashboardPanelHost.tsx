"use client";

import { Building, Sparkles } from "lucide-react";
import { useMemo } from "react";
import { AnalyticsPanel } from "@components/admin-shell/AnalyticsPanel.tsx";
import { EventsCalendarPanel } from "@components/events/EventsCalendarPanel.tsx";
import { IconRegistryPanel } from "@components/content/IconRegistryPanel.tsx";
import {
  DASHBOARD_NAV,
  type DashboardRouteId,
} from "@components/admin-shell/navigation.ts";
import { RoomAmenitiesPanel } from "@components/rooms/RoomAmenitiesPanel.tsx";
import { RoomHotspotsPanel } from "@components/rooms/RoomHotspotsPanel.tsx";
import { WordsmithPanel } from "@components/content/WordsmithPanel.tsx";
import {
  type CollectionScope,
  scopeAmenityApi,
} from "../../lib/amenity-collection.ts";
import { createAdminDashboardApi } from "../../lib/dashboard-api.ts";
import { useAdminProperty } from "../../lib/property-context.tsx";
import { RESOURCE_SECTIONS } from "../../lib/resource-fields.ts";
import { AdminAmenityCreateForm } from "./AdminAmenityCreateForm.tsx";
import { AdminResourcePanel } from "./AdminResourcePanel.tsx";
import { PageStack } from "@components/admin-shell/page-layout.tsx";
import { MediaLibraryPanel } from "@components/content/MediaLibraryPanel.tsx";
import { EventsAdminPanel } from "@components/events/OutletsEventsInsightsPanels.tsx";
import { PoliciesPanel } from "@components/policies/PoliciesPanel.tsx";
import { PolicyLanguagePanel } from "@components/policies/PolicyLanguagePanel.tsx";
import { RateTargetingPanel } from "@components/policies/RateTargetingPanel.tsx";
import { BookingRecoveryAdminPanel } from "@components/recovery/BookingRecoveryAdminPanel.tsx";
import { RoomsEditorPanel } from "@components/rooms/RoomsEditorPanel.tsx";
import { EngineOptionsPanel } from "@components/settings/EngineOptionsPanel.tsx";
import { ThemesAndTypographyPanel } from "@components/themes/ThemesAndTypographyPanel.tsx";

type HostApi = ReturnType<typeof createAdminDashboardApi>;
type PanelComponent = (props: {
  api: HostApi;
  collectionScope?: CollectionScope;
}) => React.JSX.Element;

export type { CollectionScope } from "../../lib/amenity-collection.ts";

/** Reuse the delivered panels verbatim; only the API origin and scope are adapted. */
const REUSED_PANELS: Partial<Record<DashboardRouteId, PanelComponent>> = {
  rooms: ({ api }) => <RoomsEditorPanel api={api} />,
  hotspots: RoomHotspotsPanel,
  amenities: (props) => (
    <RoomAmenitiesPanel {...props} CreateForm={AdminAmenityCreateForm} />
  ),
  icons: IconRegistryPanel,
  media: MediaLibraryPanel,
  wordsmith: WordsmithPanel,
  themes: ({ api }) => <ThemesAndTypographyPanel api={api} />,
  rates: ({ api }) => (
    <PageStack>
      <AdminResourcePanel api={api} section="rates" />
      <RateTargetingPanel api={api} />
    </PageStack>
  ),
  policies: ({ api }) => (
    <PageStack>
      <PolicyLanguagePanel api={api} />
      <PoliciesPanel api={api} />
      <AdminResourcePanel api={api} section="policies" />
    </PageStack>
  ),
  events: ({ api }) => (
    <PageStack>
      <EventsCalendarPanel api={api} />
      <EventsAdminPanel api={api} />
      <AdminResourcePanel api={api} section="events" />
    </PageStack>
  ),
  recovery: ({ api }) => (
    <PageStack>
      <BookingRecoveryAdminPanel api={api} />
      <AdminResourcePanel api={api} section="recovery" />
    </PageStack>
  ),
  analytics: ({ api }) => <AnalyticsPanel api={api} />,
  settings: ({ api }) => <EngineOptionsPanel api={api} />,
};

export function DashboardPanelHost({
  route,
  collectionScope,
}: {
  route: DashboardRouteId;
  collectionScope?: CollectionScope;
}) {
  const { currentProperty, tenantId } = useAdminProperty();
  const rawApi = useMemo(
    () =>
      createAdminDashboardApi({
        locationId: currentProperty.isPortfolio
          ? undefined
          : currentProperty.id,
      }),
    [currentProperty.id, currentProperty.isPortfolio],
  );

  const api = useMemo(
    () => (collectionScope ? scopeAmenityApi(rawApi, collectionScope) : rawApi),
    [rawApi, collectionScope],
  );

  const Panel = REUSED_PANELS[route];
  // Read-only panels and resource sections with verified server filtering are delivered for selected properties.
  const scopedRead = [
    "rooms",
    "media",
    "wordsmith",
    "rates",
    "add-ons",
    "upgrades",
    "recovery",
    "events",
    "analytics",
  ].includes(route);
  if (!currentProperty.id || (!currentProperty.isPortfolio && !scopedRead)) {
    return (
      <section role="status">
        This workflow is unavailable in the selected property scope. Portfolio
        access is required until property-specific ownership is supported.
      </section>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {(collectionScope || (!currentProperty.isPortfolio && route !== "rooms")) && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/25 bg-card px-4 py-2.5 text-xs">
          {collectionScope ? (
            <div className="flex items-center gap-2 text-foreground">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <span className="font-semibold">{collectionScope.label}</span>
              <span className="text-muted-foreground">
                · {collectionScope.filterCategories.join(", ")}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-foreground">
              <Building className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <span className="font-semibold">{currentProperty.name}</span>
            </div>
          )}

          {!currentProperty.isPortfolio && collectionScope && (
            <span className="text-xs text-muted-foreground">
              Property: {currentProperty.shortName}
            </span>
          )}
        </div>
      )}

      {Panel ? (
        <Panel
          key={`${tenantId}:${currentProperty.id}`}
          api={api}
          collectionScope={collectionScope}
        />
      ) : RESOURCE_SECTIONS[route] ? (
        <AdminResourcePanel
          key={`${tenantId}:${currentProperty.id}`}
          api={api}
          section={route}
        />
      ) : (
        <section className="flex flex-col gap-2 rounded-md border border-border p-4">
          <h2 className="text-lg font-semibold">
            {DASHBOARD_NAV.find((entry) => entry.id === route)?.label ?? route}
          </h2>
          <p className="text-sm text-muted-foreground">
            {DASHBOARD_NAV.find((entry) => entry.id === route)?.description ??
              "Admin section"}
            . This section is in the W1.1 parity matrix as a remaining port
            (W1.6); navigation and route protection are already active.
          </p>
        </section>
      )}
    </div>
  );
}
