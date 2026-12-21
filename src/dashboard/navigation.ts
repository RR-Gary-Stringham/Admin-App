export type DashboardGroupId = "content" | "commercial" | "operations" | "admin";

export type DashboardRouteId =
  | "rooms"
  | "hotspots"
  | "amenities"
  | "icons"
  | "media"
  | "wordsmith"
  | "themes"
  | "rates"
  | "policies"
  | "events"
  | "add-ons"
  | "upgrades"
  | "recovery"
  | "analytics"
  | "settings";

export interface DashboardNavItem {
  readonly id: DashboardRouteId;
  readonly label: string;
  readonly description: string;
  readonly group: DashboardGroupId;
}

export interface DashboardNavGroup {
  readonly id: DashboardGroupId;
  readonly label: string;
}

export const DASHBOARD_NAV_GROUPS: readonly DashboardNavGroup[] = [
  { id: "content", label: "Content" },
  { id: "commercial", label: "Commercial" },
  { id: "operations", label: "Operations" },
  { id: "admin", label: "Admin" },
];

export const DASHBOARD_NAV: readonly DashboardNavItem[] = [
  {
    id: "rooms",
    label: "Rooms",
    description: "Room inventory, visual galleries, max occupancy, bed configs, and room type specifications.",
    group: "content",
  },
  {
    id: "hotspots",
    label: "Visual Features",
    description: "Interactive visual photo hotspots, amenity coordinates, and desktop/mobile medallion tags.",
    group: "content",
  },
  {
    id: "amenities",
    label: "The Benefits",
    description: "Room and property amenities, category groupings, and icon registry links.",
    group: "content",
  },
  {
    id: "icons",
    label: "Icon Library",
    description: "Validated SVG icon registry, symbol keys, and amenity badge associations.",
    group: "content",
  },
  {
    id: "media",
    label: "Media Library",
    description: "Asset library, focal crop points, and architectural photography.",
    group: "content",
  },
  {
    id: "wordsmith",
    label: "Wordsmith",
    description: "System copy definitions with inherited tenant and property overrides.",
    group: "content",
  },
  {
    id: "themes",
    label: "Themes",
    description: "Property color themes, dark/light contrast pairs, and typographic scale.",
    group: "content",
  },
  {
    id: "rates",
    label: "Rates + Offers",
    description: "Direct rate plans, seasonal promotions, minimum night restrictions, and member packaging.",
    group: "commercial",
  },
  {
    id: "policies",
    label: "Policies",
    description: "Cancellation terms, deposit schedules, pet policies, age requirements, and check-in windows.",
    group: "commercial",
  },
  {
    id: "add-ons",
    label: "Extras",
    description: "In-room provisions, welcome beverage packages, firewood bundles, and experiential additions.",
    group: "commercial",
  },
  {
    id: "upgrades",
    label: "Upgrades",
    description: "Post-booking room type upgrade offers, premium suites, and guest upsell journeys.",
    group: "commercial",
  },
  {
    id: "events",
    label: "Events",
    description: "Live music sessions, communal dinners, seasonal gatherings, and residency programming.",
    group: "operations",
  },
  {
    id: "recovery",
    label: "Booking Recovery",
    description: "Abandoned checkout sessions, recovery notification queues, and reservation salvage flows.",
    group: "operations",
  },
  {
    id: "analytics",
    label: "Performance Insights",
    description: "Conversion funnels, lookup velocity, direct booking yield, and ADR tracking.",
    group: "operations",
  },
  {
    id: "settings",
    label: "Engine Options",
    description: "Configure booking engine features, application settings, and property defaults.",
    group: "admin",
  },
];

export function isDashboardRoute(value: string): value is DashboardRouteId {
  return DASHBOARD_NAV.some((item) => item.id === value);
}
