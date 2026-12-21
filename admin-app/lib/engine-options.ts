export type EngineOptionValue = boolean | string;

export const CONFIGURABLE_RATE_CARDS_KEY = "configurable-rate-cards";
export const ENGINE_OPTIONS_CHANGE_EVENT = "uc:engine-options-changed";

export const LAYOUT_OPTIONS = ["card", "photo"] as const;
export type LayoutOption = (typeof LAYOUT_OPTIONS)[number];

export interface EngineOptionDefinition {
  settingKey: string;
  groupName: string;
  portalName: string;
  description: string;
  valueType: "boolean" | "string";
  defaultValue: EngineOptionValue;
  isGlobal: boolean;
}

export const ENGINE_OPTION_DEFINITIONS: readonly EngineOptionDefinition[] = [
  {
    settingKey: CONFIGURABLE_RATE_CARDS_KEY,
    groupName: "Design & Merchandising",
    portalName: "Configurable Rate Cards & Themes",
    description: "Enable schema-driven rate card layouts and property color theme customization.",
    valueType: "boolean",
    defaultValue: true,
    isGlobal: true,
  },
  {
    settingKey: "booking-layout-mode",
    groupName: "Booking Journey",
    portalName: "Guest Booking Layout",
    description: "Choose between classic card results or photo-led journey layout.",
    valueType: "string",
    defaultValue: "card",
    isGlobal: false,
  },
  {
    settingKey: "enable-event-dates-quick-select",
    groupName: "Booking Journey",
    portalName: "Event Dates Quick Selection",
    description: "Show upcoming live event date chips inside the booking search bar.",
    valueType: "boolean",
    defaultValue: false,
    isGlobal: false,
  },
  {
    settingKey: "enable-room-matcher",
    groupName: "Discovery",
    portalName: "Room Matcher",
    description: "Offer the guided travel-party and vibe matching flow alongside room browsing.",
    valueType: "boolean",
    defaultValue: true,
    isGlobal: false,
  },
  {
    settingKey: "enable-booking-recovery",
    groupName: "Commercial",
    portalName: "Booking Recovery Prompts",
    description: "Allow abandoned checkout sessions to trigger configured recovery workflows.",
    valueType: "boolean",
    defaultValue: false,
    isGlobal: true,
  },
];

export function notifyEngineOptionsChanged(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(ENGINE_OPTIONS_CHANGE_EVENT));
  }
}
