"use client";

import { LayoutGrid, List, Plus, Search } from "lucide-react";
import type * as React from "react";
import { cn } from "../../lib/utils.ts";
import {
  AdminBreadcrumb,
  type BreadcrumbSegment,
} from "../admin-shell/page-layout.tsx";
import { Button } from "./button.tsx";
import { Input } from "./input.tsx";
import type {
  ItemLayoutNavFilter,
  ItemLayoutNavTab,
} from "./item-layout-nav.tsx";
import { NativeSelect } from "./native-select.tsx";
import { Tabs, TabsList, TabsTrigger } from "./tabs.tsx";

export interface PageLayoutNavProps {
  /** Top-level breadcrumb trail using | separators (supports 2–3+ levels, e.g. Stay | Rooms | Alpine Bathing Suite). */
  breadcrumb?: readonly BreadcrumbSegment[];
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Optional right-aligned header slot for page-level actions. */
  headerActions?: React.ReactNode;
  /** Optional underline tabs rendered with no horizontal rule. */
  showTabs?: boolean;
  tabs?: readonly ItemLayoutNavTab[];
  activeTab?: string;
  onTabChange?: (value: string) => void;
  /** Optional search bar toggle & state. */
  showSearch?: boolean;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  searchAriaLabel?: string;
  /** Optional dropdown filters toggle & configs. */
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
 * Prebuilt Page Layout / Nav (first/top page of a menu collection).
 * Owns the single top-level breadcrumb trail, full-size headline & description,
 * and opt-in slots for tabs, search, filter dropdowns, icon-only Cards/List toggle,
 * and primary action.
 */
export function PageLayoutNav({
  breadcrumb,
  title,
  description,
  headerActions,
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
}: PageLayoutNavProps) {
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
      data-slot="page-layout-nav"
      className={cn("flex min-w-0 flex-col gap-5", className)}
    >
      <header className="flex min-w-0 flex-wrap items-start justify-between gap-4 pb-1">
        <div className="min-w-0 space-y-2">
          {breadcrumb && breadcrumb.length > 0 ? (
            <AdminBreadcrumb items={breadcrumb} />
          ) : null}
          <h1 className="break-words font-(family-name:--ap-font-headline) text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {title}
          </h1>
          {description ? (
            <p className="max-w-3xl font-(family-name:--ap-font-body) text-sm leading-relaxed text-muted-foreground">
              {description}
            </p>
          ) : null}
        </div>
        {headerActions ? (
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {headerActions}
          </div>
        ) : null}
      </header>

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
          data-slot="page-layout-toolbar"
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
