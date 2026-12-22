import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DASHBOARD_NAV } from "@components/admin-shell/navigation.ts";
import { BlueprintSectionView } from "@components/admin-shell/blueprint-section-view.tsx";
import {
  PageHeader,
  PageStack,
} from "@components/admin-shell/page-layout.tsx";
import { AuditLogPanel } from "@components/audit-sync/AuditLogPanel.tsx";
import { DataSyncPanel } from "@components/audit-sync/DataSyncPanel.tsx";
import {
  type CollectionScope,
  DashboardPanelHost,
} from "@components/admin-shell/DashboardPanelHost.tsx";
import { HighlightsPanel } from "@components/highlights/HighlightsPanel.tsx";
import { PropertyEditorialPanel } from "@components/property/PropertyEditorialPanel.tsx";
import { InstagramFeedPanel } from "@components/content/InstagramFeedPanel.tsx";
import { UsersAccessPanel } from "@components/users/UsersAccessPanel.tsx";
import { getBlueprintPageBySlug } from "../../../lib/blueprint-nav.ts";
import {
  blueprintRouteFromSegment,
  ROUTE_CAPABILITY,
  routeIdFromSegment,
} from "../../../lib/routes.ts";
import { can, getAdminSession } from "../../../lib/session.ts";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Admin section" };

export default async function SectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;

  // Highlights delivers via the amenities panel with [Property, Outlet, Location, Other] scope
  if (section === "highlights") {
    const session = await getAdminSession();
    if (!session) notFound();

    if (!can(session, ROUTE_CAPABILITY.highlights ?? "edit")) {
      return (
        <div role="alert" className="rounded-md border border-border p-4">
          <h2 className="text-lg font-semibold">Insufficient role</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Your Access session does not include the admin role required for
            Highlights. No content was loaded.
          </p>
        </div>
      );
    }

    return <HighlightsPanel />;
  }

  // Delivered amenities route represents "The Benefits" scoped to [Rooms]
  if (section === "amenities") {
    const session = await getAdminSession();
    if (!session) notFound();

    if (!can(session, ROUTE_CAPABILITY.amenities ?? "edit")) {
      return (
        <div role="alert" className="rounded-md border border-border p-4">
          <h2 className="text-lg font-semibold">Insufficient role</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Your Access session does not include the admin role required for
            Amenities. No content was loaded.
          </p>
        </div>
      );
    }

    const benefitsScope: CollectionScope = {
      slug: "amenities",
      label: "The Benefits",
      filterCategories: ["Rooms"],
    };

    return (
      <PageStack>
        <PageHeader
          breadcrumb={[{ label: "Stay" }, { label: "The Benefits" }]}
          title="The Benefits"
          description="Room and property amenities, category groupings, and D1 icon registry links."
        />
        <DashboardPanelHost route="amenities" collectionScope={benefitsScope} />
      </PageStack>
    );
  }

  const route = routeIdFromSegment(section);
  const blueprintPage = !route ? blueprintRouteFromSegment(section) : null;
  if (!route && !blueprintPage) notFound();

  const session = await getAdminSession();
  if (!session) notFound();

  if (route) {
    const item = DASHBOARD_NAV.find((entry) => entry.id === route);
    if (!item) notFound();

    // Rooms owns its top PageLayoutNav (for the clickable 3-level breadcrumb)
    // and ItemLayoutNav below it, matching Highlights and Locations.
    if (route === "rooms") {
      if (!can(session, ROUTE_CAPABILITY[route])) {
        return (
          <div role="alert" className="rounded-md border border-border p-4">
            <h2 className="text-lg font-semibold">Insufficient role</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Your Access session does not include the admin role required for
              this section. No content was loaded.
            </p>
          </div>
        );
      }
      return <DashboardPanelHost route={route} />;
    }

    const bp = getBlueprintPageBySlug(route);
    const title =
      route === "settings"
        ? "Engine Options"
        : route === "analytics"
          ? "Performance Insights"
          : item.label;
    const breadcrumb = bp
      ? [
          { label: bp.group },
          ...(bp.subgroup ? [{ label: bp.subgroup }] : []),
          { label: title },
        ]
      : [{ label: "Admin" }, { label: title }];

    return (
      <PageStack>
        <PageHeader
          breadcrumb={breadcrumb}
          title={title}
          description={
            route === "settings"
              ? "Configure booking engine features, application settings, and property defaults."
              : item.description
          }
        />
        {can(session, ROUTE_CAPABILITY[route]) ? (
          <DashboardPanelHost route={route} />
        ) : (
          <div role="alert" className="rounded-md border border-border p-4">
            <h2 className="text-lg font-semibold">Insufficient role</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Your Access session does not include the admin role required for
              this section. No content was loaded.
            </p>
          </div>
        )}
      </PageStack>
    );
  }

  if (blueprintPage) {
    const requiredCapability = ROUTE_CAPABILITY[blueprintPage.slug] ?? "read";
    if (!can(session, requiredCapability)) {
      return (
        <div role="alert" className="rounded-md border border-border p-4">
          <h2 className="text-lg font-semibold">Insufficient role</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Your Access session does not include the role required for this
            blueprint section. No content was loaded.
          </p>
        </div>
      );
    }

    if (
      blueprintPage.slug === "locations" ||
      blueprintPage.slug === "buildings"
    ) {
      return <PropertyEditorialPanel entity={blueprintPage.slug} />;
    }
    // COW-163 delivers the real Users & Access console; the Worker remains the
    // authorization boundary and this gate only hides controls.
    if (blueprintPage.slug === "users-access") {
      return <UsersAccessPanel canManage={can(session, "settings")} />;
    }
    // COW-166 delivers the read-only Audit Log and Mews reference Data Sync consoles.
    if (blueprintPage.slug === "audit-log") {
      return <AuditLogPanel />;
    }
    if (blueprintPage.slug === "data-sync") {
      return <DataSyncPanel canTriggerProp={can(session, "settings")} />;
    }

    // COW-160 delivers the curated Instagram feed editor. Slug/shortcode
    // uniqueness, media identity, sanitization and publication are enforced at
    // the Worker; this panel only renders controls and scoped input state.
    if (blueprintPage.slug === "social-feed") {
      return <InstagramFeedPanel />;
    }

    return <BlueprintSectionView page={blueprintPage} />;
  }

  notFound();
}
