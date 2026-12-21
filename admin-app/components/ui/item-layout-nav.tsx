"use client";

import { LayoutGrid, List, Plus, Search } from "lucide-react";
import type * as React from "react";
import { cn } from "../../lib/utils.ts";
import { Button } from "./button.tsx";
import { Input } from "./input.tsx";
import { NativeSelect } from "./native-select.tsx";
import { Switch } from "./switch.tsx";
import { Tabs, TabsList, TabsTrigger } from "./tabs.tsx";
import { InfoTooltip } from "./tooltip.tsx";

export interface ItemLayoutNavTab {
  value: string;
  label: string;
}

export interface ItemLayoutNavFilterOption {
  value: string;
  label: string;
}

export interface ItemLayoutNavFilter {
  id: string;
  ariaLabel: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly ItemLayoutNavFilterOption[];
}

export interface ItemLayoutNavProps {
  /** Reduced-size item heading (ItemLayoutNav intentionally omits breadcrumbs). */
  title: React.ReactNode;
  /** Reduced-size item description. */
  description?: React.ReactNode;
  /** Optional right-aligned Active switch (distinct from Published status). Stacks below on narrow screens. */
  showActiveToggle?: boolean;
  isActive?: boolean;
  onActiveChange?: (checked: boolean) => void;
  activeLabel?: string;
  /** Optional underline tabs (e.g. Details, Photos, Amenities, Policies). */
  showTabs?: boolean;
  tabs?: readonly ItemLayoutNavTab[];
  activeTab?: string;
  onTabChange?: (value: string) => void;
  /** Optional search bar for nested item collections. */
  showSearch?: boolean;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  searchAriaLabel?: string;
  /** Optional dropdown filters. */
  showFilters?: boolean;
  filters?: readonly ItemLayoutNavFilter[];
  /** Optional icon-only Cards / List view toggle. */
  showViewToggle?: boolean;
  viewMode?: "cards" | "list";
  onViewModeChange?: (mode: "cards" | "list") => void;
  /** Optional primary "+ New Item" action. */
  showPrimaryAction?: boolean;
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
  primaryAction?: React.ReactNode;
  toolbarExtras?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}

/**
 * Prebuilt Item Layout Nav (used for an item or nested item-collection inside a menu).
 * Intentionally omits breadcrumbs — the parent PageLayoutNav owns the full breadcrumb trail.
 * Uses a reduced heading and description size, supports an inline right-aligned Active toggle
 * (distinct from Published state) that stacks on smaller screens, plus opt-in slots for
 * tabs, search, filter dropdowns, icon-only Cards/List toggle, and primary action.
 */
export function ItemLayoutNav({
  title,
  description,
  showActiveToggle = false,
  isActive = true,
  onActiveChange,
  activeLabel = "Active",
  showTabs = true,
  tabs,
  activeTab,
  onTabChange,
  showSearch = true,
  searchValue,
  onSearchChange,
  searchPlaceholder = "Search items...",
  searchAriaLabel = "Search items",
  showFilters = true,
  filters = [],
  showViewToggle = true,
  viewMode,
  onViewModeChange,
  showPrimaryAction = true,
  primaryActionLabel,
  onPrimaryAction,
  primaryAction,
  toolbarExtras,
  className,
  children,
}: ItemLayoutNavProps) {
  const renderTabs = showTabs && tabs && tabs.length > 0;
  const renderSearch = showSearch && onSearchChange !== undefined;
  const renderFilters = showFilters && filters.length > 0;
  const renderViewToggle =
    showViewToggle && viewMode !== undefined && onViewModeChange !== undefined;
  const renderPrimaryAction =
    showPrimaryAction &&
    (Boolean(primaryAction) || Boolean(primaryActionLabel));
  const showToolbar =
    renderSearch ||
    renderFilters ||
    renderViewToggle ||
    renderPrimaryAction ||
    Boolean(toolbarExtras);

  return (
    <div
      data-slot="item-layout-nav"
      className={cn("flex min-w-0 flex-col gap-4", className)}
    >
      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-1.5">
          <h2 className="break-words font-(family-name:--ap-font-headline) text-lg font-semibold tracking-tight text-foreground sm:text-xl">
            {title}
          </h2>
          {description ? (
            <InfoTooltip
              content={description}
              label={typeof title === "string" ? title : "item"}
            />
          ) : null}
        </div>

        {showActiveToggle ? (
          <div className="flex shrink-0 items-center gap-2.5">
            <Switch
              checked={isActive}
              onCheckedChange={(next) => onActiveChange?.(next)}
              aria-label={activeLabel}
            />
            <span className="font-(family-name:--ap-font-label) text-sm font-medium text-foreground">
              {activeLabel}
            </span>
          </div>
        ) : null}
      </div>

      {renderTabs ? (
        <Tabs
          value={activeTab}
          defaultValue={activeTab === undefined ? tabs[0]?.value : undefined}
          onValueChange={onTabChange}
          className="w-full"
        >
          <TabsList>
            {tabs.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value}>
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      ) : null}

      {showToolbar ? (
        <div
          data-slot="item-layout-toolbar"
          className="flex min-w-0 flex-wrap items-center gap-3"
        >
          {renderSearch ? (
            <div className="relative min-w-[200px] flex-1">
              <Search
                className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={searchValue ?? ""}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={searchPlaceholder}
                aria-label={searchAriaLabel}
                className="w-full pl-8"
              />
            </div>
          ) : null}

          {renderFilters
            ? filters.map((filter) => (
                <NativeSelect
                  key={filter.id}
                  value={filter.value}
                  onChange={(e) => filter.onChange(e.target.value)}
                  aria-label={filter.ariaLabel}
                  className="w-auto min-w-36"
                >
                  {filter.options.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </NativeSelect>
              ))
            : null}

          {toolbarExtras}

          {renderViewToggle ? (
            <fieldset
              aria-label="View mode toggle"
              className="m-0 border-0 inline-flex items-center rounded-md border border-border bg-transparent p-0.5"
            >
              <Button
                type="button"
                size="icon-sm"
                variant={viewMode === "cards" ? "secondary" : "ghost"}
                aria-label="Cards view"
                aria-pressed={viewMode === "cards"}
                onClick={() => onViewModeChange("cards")}
              >
                <LayoutGrid className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button
                type="button"
                size="icon-sm"
                variant={viewMode === "list" ? "secondary" : "ghost"}
                aria-label="List view"
                aria-pressed={viewMode === "list"}
                onClick={() => onViewModeChange("list")}
              >
                <List className="h-4 w-4" aria-hidden="true" />
              </Button>
            </fieldset>
          ) : null}

          {renderPrimaryAction
            ? (primaryAction ?? (
                <Button
                  type="button"
                  variant="default"
                  onClick={onPrimaryAction}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  {primaryActionLabel}
                </Button>
              ))
            : null}
        </div>
      ) : null}

      {children}
    </div>
  );
}
