import type { SiteSettings } from "../types/site-settings.ts";

export interface SiteSettingField {
  key: keyof SiteSettings;
  label: string;
}

export const SITE_SETTING_FIELDS: readonly SiteSettingField[] = [
  { key: "productionLayout", label: "Guest booking layout" },
  { key: "demoLayout", label: "Studio default layout" },
  { key: "multiRoomLayout", label: "Multi Room View layout" },
  { key: "enableDemoEngine", label: "Enable studio demo engine" },
  { key: "enableEventDatesQuickSelection", label: "Enable event dates quick selection" },
  { key: "enableFeatureSection", label: "Enable feature highlights section" },
];

export function hasUnsavedChanges(
  draft: SiteSettings,
  working: SiteSettings | null,
): boolean {
  if (!working) return false;
  return SITE_SETTING_FIELDS.some(({ key }) => draft[key] !== working[key]);
}
