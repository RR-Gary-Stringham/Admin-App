"use client";

import { Button } from "@components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@components/ui/card.tsx";
import { Input } from "@components/ui/input.tsx";
import { NativeSelect } from "@components/ui/native-select.tsx";
import { StatusBadge } from "@components/ui/status-badge.tsx";
import { Switch } from "@components/ui/switch.tsx";
import { InfoTooltip } from "@components/ui/tooltip.tsx";
import { Check, Copy, Download } from "lucide-react";
import type React from "react";
import { useEffect, useMemo, useState } from "react";
import { createAdminDashboardApi } from "../../lib/dashboard-api.ts";
import { useAdminProperty } from "../../lib/property-context.tsx";

interface TenantOption {
  id: string;
  name: string;
  slug: string;
}

interface ThemeDimensions {
  height: string;
  controlPy: string;
  listHover: string;
  padding: string;
  cardRadius: string;
  cardRadiusMultiplier: string;
  border: string;
  buttonPadding: string;
  buttonRadius: string;
  buttonBorder: string;
  inputPadding: string;
  inputRadius: string;
  inputBorder: string;
}

interface ThemeState {
  dims: ThemeDimensions;
  tokens: Record<string, string>;
}

interface TenantThemeRecord {
  published: ThemeState;
  draft: ThemeState | null;
  history: ThemeState[];
}

const STORAGE_KEY = "admin-tenant-themes-v1";

const DEFAULT_DIMS: ThemeDimensions = {
  height: "10",
  controlPy: "2",
  listHover: "2",
  padding: "9",
  cardRadius: "default",
  cardRadiusMultiplier: "1",
  border: "1px",
  buttonPadding: "4",
  buttonRadius: "default",
  buttonBorder: "1px",
  inputPadding: "3",
  inputRadius: "default",
  inputBorder: "1px",
};

const COLOR_GROUPS = [
  {
    id: "foundation",
    title: "Foundation Colors",
    desc: "Page surfaces, content layers, text and boundaries.",
    tokens: [
      ["--background", "Background"],
      ["--foreground", "Foreground"],
      ["--card", "Card"],
      ["--card-foreground", "Card foreground"],
      ["--popover", "Popover"],
      ["--popover-foreground", "Popover foreground"],
      ["--muted", "Muted"],
      ["--muted-foreground", "Muted foreground"],
      ["--border", "Border"],
    ] as const,
  },
  {
    id: "interactive",
    title: "Interactive Colors",
    desc: "Action hierarchy, form controls, focus and feedback.",
    tokens: [
      ["--primary", "Primary"],
      ["--primary-foreground", "Primary foreground"],
      ["--secondary", "Secondary"],
      ["--secondary-foreground", "Secondary foreground"],
      ["--accent", "Accent"],
      ["--accent-foreground", "Accent foreground"],
      ["--destructive", "Destructive"],
      ["--destructive-foreground", "Destructive foreground"],
      ["--input", "Input"],
      ["--ring", "Ring"],
    ] as const,
  },
  {
    id: "navigation",
    title: "Navigation & Sidebar",
    desc: "Sidebar surfaces, navigation actions and focus states.",
    tokens: [
      ["--sidebar", "Sidebar"],
      ["--sidebar-foreground", "Sidebar foreground"],
      ["--sidebar-primary", "Sidebar primary"],
      ["--sidebar-primary-foreground", "Sidebar primary foreground"],
      ["--sidebar-accent", "Sidebar accent"],
      ["--sidebar-accent-foreground", "Sidebar accent foreground"],
      ["--sidebar-border", "Sidebar border"],
      ["--sidebar-ring", "Sidebar ring"],
    ] as const,
  },
  {
    id: "charts",
    title: "Data Visualization",
    desc: "Five coordinated series colors for charts and dashboards.",
    tokens: [
      ["--chart-1", "Chart 1"],
      ["--chart-2", "Chart 2"],
      ["--chart-3", "Chart 3"],
      ["--chart-4", "Chart 4"],
      ["--chart-5", "Chart 5"],
    ] as const,
  },
] as const;

const FONT_TOKENS = [
  ["--font-display", "Display font"],
  ["--font-sans", "Sans font"],
  ["--font-serif", "Serif font"],
  ["--font-mono", "Mono font"],
] as const;

const FONT_ROLE_MAPPINGS = [
  ["--ap-font-body", "var(--font-sans)"],
  ["--ap-font-headline", "var(--font-display)"],
  ["--ap-font-subheading", "var(--font-serif)"],
  ["--ap-font-button", "var(--font-serif)"],
  ["--ap-font-label", "var(--font-serif)"],
  ["--ap-font-eyebrow", "var(--font-mono)"],
  ["--ap-font-number", "var(--font-mono)"],
] as const;

const ALL_TOKEN_KEYS = [
  ...COLOR_GROUPS.flatMap((g) => g.tokens.map(([k]) => k)),
  ...FONT_TOKENS.map(([k]) => k),
];

const RADIUS_OPTIONS = [
  ["none", "None"],
  ["sm", "Small"],
  ["md", "Medium"],
  ["default", "Default"],
  ["lg", "Large"],
  ["xl", "Extra Large"],
  ["round", "Round"],
] as const;

const BUTTON_RADIUS_OPTIONS = RADIUS_OPTIONS.filter(([v]) => v !== "round");

const SPACE_HEIGHT_OPTIONS = ["8", "9", "10", "11", "12", "13.5", "14", "16"];
const CONTROL_PY_OPTIONS = ["0", "1", "2", "3", "4"];
const LIST_HOVER_OPTIONS = ["2", "3", "4"];
const CARD_PADDING_OPTIONS = [
  "0",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "12",
];
const CONTROL_PADDING_OPTIONS = ["0", "2", "3", "4", "5", "6", "8"];
const MULTIPLIER_OPTIONS = ["1", "1.5", "2", "3", "4"];
const BORDER_WIDTH_OPTIONS = ["0px", "1px", "2px", "3px"];

function radiusExpr(v: string): string {
  switch (v) {
    case "round":
      return "9999px";
    case "none":
      return "0px";
    case "sm":
      return "0.25rem";
    case "md":
      return "0.375rem";
    case "lg":
      return "0.5rem";
    case "xl":
      return "0.75rem";
    default:
      return "var(--radius)";
  }
}

function spaceExpr(v: string): string {
  return `calc(var(--spacing) * ${Number(v)})`;
}

function buildAppProperties(dims: ThemeDimensions): Record<string, string> {
  const cardRadius =
    dims.cardRadius === "none" ||
    dims.cardRadius === "round" ||
    dims.cardRadiusMultiplier === "1"
      ? radiusExpr(dims.cardRadius)
      : `calc(${radiusExpr(dims.cardRadius)} * ${Number(dims.cardRadiusMultiplier)})`;

  return {
    "--ap-control-height": spaceExpr(dims.height),
    "--ap-control-py": spaceExpr(dims.controlPy),
    "--ap-list-hover-multiplier": dims.listHover,
    "--ap-card-padding": spaceExpr(dims.padding),
    "--ap-card-radius": cardRadius,
    "--ap-card-border-width": dims.border,
    "--ap-button-padding": spaceExpr(dims.buttonPadding),
    "--ap-button-radius": radiusExpr(dims.buttonRadius),
    "--ap-button-border-width": dims.buttonBorder,
    "--ap-input-padding": spaceExpr(dims.inputPadding),
    "--ap-input-radius": radiusExpr(dims.inputRadius),
    "--ap-input-border-width": dims.inputBorder,
  };
}

function generateThemeCss(state: ThemeState): string {
  const lines: string[] = [];
  for (const [k, v] of Object.entries(buildAppProperties(state.dims))) {
    lines.push(`  ${k}: ${v};`);
  }
  for (const [k, v] of Object.entries(state.tokens)) {
    const trimmed = v.trim();
    if (trimmed) lines.push(`  ${k}: ${trimmed};`);
  }
  for (const [k, v] of FONT_ROLE_MAPPINGS) {
    lines.push(`  ${k}: ${v};`);
  }
  return `:root {\n${lines.join("\n")}\n}`;
}

function readRecords(): Record<string, TenantThemeRecord> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeRecords(records: Record<string, TenantThemeRecord>): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota errors in preview.
  }
}

function emptyState(): ThemeState {
  return { dims: { ...DEFAULT_DIMS }, tokens: {} };
}

function stateEquals(a: ThemeState, b: ThemeState): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function ThemeTokensPanel() {
  const api = useMemo(() => createAdminDashboardApi(), []);
  const propertyCtx = useAdminProperty();
  const tenantId = propertyCtx.tenantId || "urban-cowboy";
  const [tenants, setTenants] = useState<TenantOption[]>([
    { id: "urban-cowboy", name: "Urban Cowboy", slug: "urban-cowboy" },
  ]);
  const [records, setRecords] = useState<Record<string, TenantThemeRecord>>({});
  const [recordsLoaded, setRecordsLoaded] = useState(false);
  const [current, setCurrent] = useState<ThemeState>(emptyState);
  const [computedTokens, setComputedTokens] = useState<Record<string, string>>(
    {},
  );
  const [expandedPreviews, setExpandedPreviews] = useState<
    Record<string, boolean>
  >({});
  const [switchChecked, setSwitchChecked] = useState(true);
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const style = getComputedStyle(document.documentElement);
    const snapshot: Record<string, string> = {};
    for (const key of ALL_TOKEN_KEYS) {
      snapshot[key] = style.getPropertyValue(key).trim();
    }
    setComputedTokens(snapshot);

    const saved = readRecords();
    setRecords(saved);
    setRecordsLoaded(true);
  }, []);

  // Re-sync displayed values whenever the global top-nav tenant changes.
  useEffect(() => {
    if (!recordsLoaded) return;
    const rec = records[tenantId];
    setCurrent(
      rec ? structuredClone(rec.draft ?? rec.published) : emptyState(),
    );
    setNotice("");
  }, [tenantId, recordsLoaded, records]);

  useEffect(() => {
    let active = true;
    void api
      .get<{ items: TenantOption[] }>("/api/admin/system-tenants")
      .then((res) => {
        if (!active || !Array.isArray(res.items) || !res.items.length) return;
        setTenants(res.items);
      })
      .catch(() => {
        // Keep default Urban Cowboy tenant when unreachable.
      });
    return () => {
      active = false;
    };
  }, [api]);

  const activeRecord: TenantThemeRecord = useMemo(
    () =>
      records[tenantId] ?? {
        published: emptyState(),
        draft: null,
        history: [],
      },
    [records, tenantId],
  );

  // Sync preview CSS custom properties live onto documentElement for live inspection.
  useEffect(() => {
    const root = document.documentElement;
    const appProps = buildAppProperties(current.dims);
    for (const [k, v] of Object.entries(appProps)) {
      root.style.setProperty(k, v);
    }
    for (const key of ALL_TOKEN_KEYS) {
      const override = current.tokens[key]?.trim();
      if (override) {
        root.style.setProperty(key, override);
      } else {
        root.style.removeProperty(key);
      }
    }
  }, [current]);

  const baseline = activeRecord.draft ?? activeRecord.published;
  const hasUnsaved = !stateEquals(current, baseline);
  const statusLabel = `${activeRecord.draft ? "Published, Draft Pending" : "Published"}${
    hasUnsaved ? " · Unsaved changes" : ""
  }`;

  const cssOutput = useMemo(() => generateThemeCss(current), [current]);
  const selectedTenant = tenants.find((t) => t.id === tenantId) ?? tenants[0];

  function updateDim<K extends keyof ThemeDimensions>(
    key: K,
    value: ThemeDimensions[K],
  ) {
    setNotice("");
    setCurrent((prev) => ({ ...prev, dims: { ...prev.dims, [key]: value } }));
  }

  function updateToken(token: string, value: string) {
    setNotice("");
    setCurrent((prev) => {
      const nextTokens = { ...prev.tokens };
      if (!value.trim()) {
        delete nextTokens[token];
      } else {
        nextTokens[token] = value;
      }
      return { ...prev, tokens: nextTokens };
    });
  }

  function persistRecord(nextRec: TenantThemeRecord, message: string) {
    const nextRecords = { ...records, [tenantId]: nextRec };
    setRecords(nextRecords);
    writeRecords(nextRecords);
    setNotice(message);
  }

  function handleReset() {
    setCurrent(emptyState());
    setNotice("Reset to default blueprint values (unsaved).");
  }

  function handleSaveDraft(sectionLabel?: string) {
    persistRecord(
      { ...activeRecord, draft: structuredClone(current) },
      sectionLabel
        ? `${sectionLabel} saved to draft for ${selectedTenant?.name ?? tenantId}.`
        : `Draft saved locally for ${selectedTenant?.name ?? tenantId}.`,
    );
  }

  function handlePublish() {
    const nextPublished = structuredClone(current);
    persistRecord(
      {
        published: nextPublished,
        draft: null,
        history: [
          ...activeRecord.history,
          structuredClone(activeRecord.published),
        ],
      },
      "Theme published locally for this tenant.",
    );
  }

  function handleDiscard() {
    const nextRec: TenantThemeRecord = { ...activeRecord, draft: null };
    persistRecord(nextRec, "Pending draft discarded.");
    setCurrent(structuredClone(activeRecord.published));
  }

  function handleRollback() {
    if (!activeRecord.history.length) return;
    const historyCopy = [...activeRecord.history];
    const previous = historyCopy.pop();
    if (!previous) return;
    persistRecord(
      { published: previous, draft: null, history: historyCopy },
      "Rolled back to previous published theme.",
    );
    setCurrent(structuredClone(previous));
  }

  async function handleCopyCss() {
    try {
      await navigator.clipboard.writeText(cssOutput);
      setCopied(true);
      setNotice("Generated CSS copied to clipboard.");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setNotice("Unable to copy automatically — select the CSS block to copy.");
    }
  }

  function handleExportCss() {
    const blob = new Blob([generateThemeCss(activeRecord.published)], {
      type: "text/css",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${tenantId}-theme.css`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function toggleGroupPreview(id: string) {
    setExpandedPreviews((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  const previewCardStyle: React.CSSProperties = {
    padding: spaceExpr(current.dims.padding),
    borderRadius: buildAppProperties(current.dims)["--ap-card-radius"],
    borderWidth: current.dims.border,
  };
  const previewButtonStyle: React.CSSProperties = {
    height: spaceExpr(current.dims.height),
    paddingInline: spaceExpr(current.dims.buttonPadding),
    borderRadius: radiusExpr(current.dims.buttonRadius),
    borderWidth: current.dims.buttonBorder,
  };
  const previewInputStyle: React.CSSProperties = {
    height: spaceExpr(current.dims.height),
    paddingInline: spaceExpr(current.dims.inputPadding),
    borderRadius: radiusExpr(current.dims.inputRadius),
    borderWidth: current.dims.inputBorder,
  };

  return (
    <div className="flex flex-col gap-6">
      {notice && (
        <div
          role="status"
          className="rounded-md border border-border bg-card px-4 py-2.5 text-sm"
        >
          {notice}
        </div>
      )}

      {/* Live Preview + Dimension Controls */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(280px,1fr)]">
        {/* Live Preview Canvas */}
        <Card className="flex flex-col">
          <CardHeader>
            <div className="flex items-center gap-1.5">
              <CardTitle className="text-base">Live Theme Preview</CardTitle>
              <InfoTooltip
                label="Live Theme Preview"
                content="Updates immediately from Application, Card, Button, Input, Color, and Font tokens."
              />
            </div>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col items-center justify-center gap-5 rounded-b-xl bg-muted/40 p-8">
            <Card
              className="w-full max-w-md shadow-xs"
              style={previewCardStyle}
            >
              <CardContent className="grid gap-4 p-0">
                <div className="space-y-1">
                  <strong className="block text-base font-semibold">
                    {selectedTenant?.name ?? "Urban Cowboy"} · Example Card
                  </strong>
                  <p className="text-sm text-muted-foreground">
                    Preview how spacing, radius, and border widths apply to live
                    surfaces.
                  </p>
                </div>
                <Input
                  aria-label="Example input"
                  placeholder="Input preview"
                  style={previewInputStyle}
                />
                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    type="button"
                    variant="default"
                    style={previewButtonStyle}
                  >
                    Primary
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    style={previewButtonStyle}
                  >
                    Secondary
                  </Button>
                  <Switch
                    checked={switchChecked}
                    onCheckedChange={setSwitchChecked}
                    aria-label="Example switch"
                    className="ml-auto"
                  />
                </div>
              </CardContent>
            </Card>
          </CardContent>
        </Card>

        {/* Dimension & Shape Selectors */}
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 space-y-0">
            <div className="flex items-center gap-1.5">
              <CardTitle className="text-base">
                Layout &amp; Shape Tokens
              </CardTitle>
              <InfoTooltip
                label="Layout & Shape Tokens"
                content="Application spacing scale (--spacing) and shared corner radii (--radius)."
              />
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => handleSaveDraft("Layout & Shape Tokens")}
            >
              Save
            </Button>
          </CardHeader>
          <CardContent className="grid gap-6">
            <section className="grid gap-3">
              <h4 className="text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                Application
              </h4>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
                <label className="grid gap-1.5 text-sm">
                  <span>Control height</span>
                  <NativeSelect
                    value={current.dims.height}
                    onChange={(e) => updateDim("height", e.target.value)}
                  >
                    {SPACE_HEIGHT_OPTIONS.map((v) => (
                      <option
                        key={v}
                        value={v}
                      >{`${v}× (${Number(v) * 4}px)`}</option>
                    ))}
                  </NativeSelect>
                </label>
                <label className="grid gap-1.5 text-sm">
                  <span>Control vertical padding</span>
                  <NativeSelect
                    value={current.dims.controlPy}
                    onChange={(e) => updateDim("controlPy", e.target.value)}
                  >
                    {CONTROL_PY_OPTIONS.map((v) => (
                      <option
                        key={v}
                        value={v}
                      >{`${v}× (${Number(v) * 4}px)`}</option>
                    ))}
                  </NativeSelect>
                </label>
                <label className="grid gap-1.5 text-sm">
                  <span>List-context hover multiplier</span>
                  <NativeSelect
                    value={current.dims.listHover}
                    onChange={(e) => updateDim("listHover", e.target.value)}
                  >
                    {LIST_HOVER_OPTIONS.map((v) => (
                      <option key={v} value={v}>{`${v}×`}</option>
                    ))}
                  </NativeSelect>
                </label>
              </div>
            </section>

            <section className="grid gap-3 border-t border-border/60 pt-4">
              <h4 className="text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                Cards
              </h4>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1.5 text-sm">
                  <span>Padding</span>
                  <NativeSelect
                    value={current.dims.padding}
                    onChange={(e) => updateDim("padding", e.target.value)}
                  >
                    {CARD_PADDING_OPTIONS.map((v) => (
                      <option
                        key={v}
                        value={v}
                      >{`${v}× (${Number(v) * 4}px)`}</option>
                    ))}
                  </NativeSelect>
                </label>
                <label className="grid gap-1.5 text-sm">
                  <span>Card radius</span>
                  <NativeSelect
                    value={current.dims.cardRadius}
                    onChange={(e) => updateDim("cardRadius", e.target.value)}
                  >
                    {RADIUS_OPTIONS.map(([val, label]) => (
                      <option key={val} value={val}>
                        {label}
                      </option>
                    ))}
                  </NativeSelect>
                </label>
                <label className="grid gap-1.5 text-sm">
                  <span>Radius multiplier</span>
                  <NativeSelect
                    value={current.dims.cardRadiusMultiplier}
                    onChange={(e) =>
                      updateDim("cardRadiusMultiplier", e.target.value)
                    }
                  >
                    {MULTIPLIER_OPTIONS.map((v) => (
                      <option key={v} value={v}>{`${v}×`}</option>
                    ))}
                  </NativeSelect>
                </label>
                <label className="grid gap-1.5 text-sm">
                  <span>Border width</span>
                  <NativeSelect
                    value={current.dims.border}
                    onChange={(e) => updateDim("border", e.target.value)}
                  >
                    {BORDER_WIDTH_OPTIONS.map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </NativeSelect>
                </label>
              </div>
            </section>

            <section className="grid gap-3 border-t border-border/60 pt-4">
              <h4 className="text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                Buttons
              </h4>
              <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-2">
                <label className="grid gap-1.5 text-sm">
                  <span>Horizontal padding</span>
                  <NativeSelect
                    value={current.dims.buttonPadding}
                    onChange={(e) => updateDim("buttonPadding", e.target.value)}
                  >
                    {CONTROL_PADDING_OPTIONS.map((v) => (
                      <option
                        key={v}
                        value={v}
                      >{`${v}× (${Number(v) * 4}px)`}</option>
                    ))}
                  </NativeSelect>
                </label>
                <label className="grid gap-1.5 text-sm">
                  <span>Button radius</span>
                  <NativeSelect
                    value={current.dims.buttonRadius}
                    onChange={(e) => updateDim("buttonRadius", e.target.value)}
                  >
                    {BUTTON_RADIUS_OPTIONS.map(([val, label]) => (
                      <option key={val} value={val}>
                        {label}
                      </option>
                    ))}
                  </NativeSelect>
                </label>
                <label className="grid gap-1.5 text-sm">
                  <span>Border width</span>
                  <NativeSelect
                    value={current.dims.buttonBorder}
                    onChange={(e) => updateDim("buttonBorder", e.target.value)}
                  >
                    {BORDER_WIDTH_OPTIONS.map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </NativeSelect>
                </label>
              </div>
            </section>

            <section className="grid gap-3 border-t border-border/60 pt-4">
              <h4 className="text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                Inputs
              </h4>
              <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-2">
                <label className="grid gap-1.5 text-sm">
                  <span>Horizontal padding</span>
                  <NativeSelect
                    value={current.dims.inputPadding}
                    onChange={(e) => updateDim("inputPadding", e.target.value)}
                  >
                    {CONTROL_PADDING_OPTIONS.map((v) => (
                      <option
                        key={v}
                        value={v}
                      >{`${v}× (${Number(v) * 4}px)`}</option>
                    ))}
                  </NativeSelect>
                </label>
                <label className="grid gap-1.5 text-sm">
                  <span>Form field radius</span>
                  <NativeSelect
                    value={current.dims.inputRadius}
                    onChange={(e) => updateDim("inputRadius", e.target.value)}
                  >
                    {RADIUS_OPTIONS.map(([val, label]) => (
                      <option key={val} value={val}>
                        {label}
                      </option>
                    ))}
                  </NativeSelect>
                </label>
                <label className="grid gap-1.5 text-sm">
                  <span>Border width</span>
                  <NativeSelect
                    value={current.dims.inputBorder}
                    onChange={(e) => updateDim("inputBorder", e.target.value)}
                  >
                    {BORDER_WIDTH_OPTIONS.map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </NativeSelect>
                </label>
              </div>
            </section>
          </CardContent>
        </Card>
      </div>

      {/* Theme Action Bar with Status Indicator */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <StatusBadge role="status" label={statusLabel} />

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" onClick={handleReset}>
            Reset to defaults
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={!activeRecord.draft}
            onClick={handleDiscard}
          >
            Discard draft
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={!activeRecord.history.length}
            onClick={handleRollback}
          >
            Rollback
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => handleSaveDraft()}
          >
            Save draft
          </Button>
          <Button type="button" variant="default" onClick={handlePublish}>
            Publish theme
          </Button>
        </div>
      </div>

      {/* Theme Color System (4 grouped sections with collapsible previews) */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-1.5">
            <CardTitle>Theme Color System</CardTitle>
            <InfoTooltip
              label="Theme Color System"
              content="Edit semantic color tokens by purpose. Each group includes a focused component preview."
            />
          </div>
        </CardHeader>
        <CardContent className="grid gap-6">
          {COLOR_GROUPS.map((group) => {
            const isOpen = Boolean(expandedPreviews[group.id]);
            return (
              <section
                key={group.id}
                className="grid gap-4 rounded-lg border border-border/80 bg-background/40 p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5">
                    <h4 className="font-semibold">{group.title}</h4>
                    <InfoTooltip label={group.title} content={group.desc} />
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      aria-expanded={isOpen}
                      onClick={() => toggleGroupPreview(group.id)}
                    >
                      {isOpen ? "Hide preview" : "Preview"}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleSaveDraft(group.title)}
                    >
                      Save
                    </Button>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {group.tokens.map(([key, label]) => {
                    const effectiveColor =
                      current.tokens[key]?.trim() || computedTokens[key] || "";
                    return (
                      <label key={key} className="grid gap-1.5 text-sm">
                        <span className="flex items-center justify-between gap-2">
                          <span className="font-medium">{label}</span>
                          <code className="text-[11px] text-muted-foreground">
                            {key}
                          </code>
                        </span>
                        <div className="flex items-center gap-2">
                          <span
                            className="h-9 w-9 shrink-0 rounded-md border border-border"
                            style={{
                              backgroundColor: effectiveColor || undefined,
                            }}
                            aria-hidden="true"
                          />
                          <Input
                            type="text"
                            aria-label={`${label} (${key})`}
                            placeholder={computedTokens[key] || key}
                            value={current.tokens[key] ?? ""}
                            onChange={(e) => updateToken(key, e.target.value)}
                            className="font-mono text-xs"
                          />
                        </div>
                      </label>
                    );
                  })}
                </div>

                {isOpen && (
                  <div className="rounded-md border border-dashed border-border bg-muted/30 p-4">
                    {group.id === "foundation" && (
                      <div className="grid gap-3 rounded-md bg-background p-4">
                        <strong className="text-sm">Page surface</strong>
                        <div className="rounded-md border border-border bg-card p-3 text-sm text-card-foreground">
                          Card surface{" "}
                          <span className="text-muted-foreground">
                            Secondary text
                          </span>
                        </div>
                        <div className="rounded-md border border-border bg-popover p-3 text-sm text-popover-foreground">
                          Popover surface
                        </div>
                      </div>
                    )}
                    {group.id === "interactive" && (
                      <div className="flex flex-wrap items-center gap-3">
                        <Button type="button" variant="default">
                          Primary action
                        </Button>
                        <Button type="button" variant="secondary">
                          Secondary
                        </Button>
                        <Button type="button" variant="destructive">
                          Destructive
                        </Button>
                        <Button type="button" variant="outline">
                          Outline
                        </Button>
                        <Input
                          className="max-w-xs"
                          placeholder="Input and focus preview"
                          aria-label="Interactive token preview"
                        />
                      </div>
                    )}
                    {group.id === "navigation" && (
                      <div className="flex max-w-xs flex-col gap-1 rounded-md border border-sidebar-border/40 bg-sidebar p-3 text-sidebar-foreground">
                        <strong className="px-2 pb-1 text-sm">
                          {selectedTenant?.name ?? "Urban Cowboy"}
                        </strong>
                        <span className="rounded-md bg-sidebar-primary px-2 py-1.5 text-sm font-medium text-sidebar-primary-foreground">
                          Overview
                        </span>
                        <span className="rounded-md px-2 py-1.5 text-sm hover:bg-sidebar-accent hover:text-sidebar-accent-foreground">
                          Rooms
                        </span>
                        <span className="rounded-md px-2 py-1.5 text-sm hover:bg-sidebar-accent hover:text-sidebar-accent-foreground">
                          Policies
                        </span>
                      </div>
                    )}
                    {group.id === "charts" && (
                      <div className="grid grid-cols-5 gap-3">
                        {([1, 2, 3, 4, 5] as const).map((n) => (
                          <div
                            key={n}
                            className="flex flex-col items-center gap-1.5 text-xs"
                          >
                            <span
                              className="h-10 w-full rounded-md border border-border/50"
                              style={{ backgroundColor: `var(--chart-${n})` }}
                            />
                            <span className="text-muted-foreground">
                              Chart {n}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </CardContent>
      </Card>

      {/* Theme Fonts + Application Font Mappings */}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 space-y-0">
          <div className="flex items-center gap-1.5">
            <CardTitle>Theme Fonts</CardTitle>
            <InfoTooltip
              label="Theme Fonts"
              content="Map the four theme font families and review how they feed the seven application font roles."
            />
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => handleSaveDraft("Theme Fonts")}
          >
            Save
          </Button>
        </CardHeader>
        <CardContent className="grid gap-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FONT_TOKENS.map(([key, label]) => (
              <label key={key} className="grid gap-1.5 text-sm">
                <span className="font-medium">{label}</span>
                <Input
                  type="text"
                  placeholder={computedTokens[key] || key}
                  value={current.tokens[key] ?? ""}
                  onChange={(e) => updateToken(key, e.target.value)}
                  className="font-mono text-xs"
                />
              </label>
            ))}
          </div>

          <div className="grid gap-3 border-t border-border/60 pt-4">
            <h4 className="text-sm font-semibold">Application Role Mapping</h4>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {FONT_ROLE_MAPPINGS.map(([appToken, themeToken]) => (
                <div
                  key={appToken}
                  className="flex flex-col gap-0.5 rounded-md border border-border bg-background/60 px-3 py-2 text-xs"
                >
                  <code className="font-semibold">{appToken}</code>
                  <code className="text-muted-foreground">{themeToken}</code>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-4 rounded-lg border border-border bg-background/50 p-5 md:grid-cols-2">
            <div className="space-y-1">
              <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                Display
              </span>
              <h3 className="text-2xl font-semibold tracking-tight">
                The Forest is Your Sanctuary
              </h3>
              <p className="text-xs text-muted-foreground">
                Display typography preview
              </p>
            </div>
            <div className="space-y-1">
              <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                Body
              </span>
              <p className="text-sm leading-relaxed">
                Thoughtful hospitality begins with a clear, readable guest
                experience across every screen and touchpoint.
              </p>
            </div>
            <div className="space-y-1">
              <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                Subheading
              </span>
              <p className="text-lg font-medium">Stay a little longer</p>
            </div>
            <div className="space-y-2">
              <span className="block font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                Button / Label / Eyebrow / Number
              </span>
              <div className="flex flex-wrap items-center gap-3">
                <Button type="button" variant="outline" size="sm">
                  Explore rooms
                </Button>
                <span className="font-mono text-xs text-muted-foreground">
                  ROOM DETAILS · 0123456789
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Generated Theme CSS */}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <CardTitle className="text-base">Generated theme CSS</CardTitle>
            <InfoTooltip
              label="Generated theme CSS"
              content={`Preview changes are stored locally per tenant under ${STORAGE_KEY}.`}
            />
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleCopyCss()}
            >
              {copied ? (
                <Check className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Copy className="h-4 w-4" aria-hidden="true" />
              )}
              {copied ? "Copied" : "Copy CSS"}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleExportCss}
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Export published CSS
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <pre className="max-h-96 overflow-auto rounded-lg border border-border bg-muted/40 p-4 font-mono text-xs leading-relaxed">
            {cssOutput}
          </pre>
        </CardContent>
      </Card>
    </div>
  );
}
