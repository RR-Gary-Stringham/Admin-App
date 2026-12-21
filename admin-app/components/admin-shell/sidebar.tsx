"use client";

import { Button } from "@components/ui/button";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  ChevronDown,
  ChevronRight,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as React from "react";
import {
  BLUEPRINT_GROUPS,
  type BlueprintGroupDefinition,
  type BlueprintPage,
} from "../../lib/blueprint-nav.ts";
import { useRateCardsFlag } from "../../lib/use-engine-options.ts";
import { cn } from "../../lib/utils.ts";
import { getNavIcon } from "./icons.tsx";

export interface AdminSidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
  triggerRef?: React.RefObject<HTMLButtonElement | null>;
  className?: string;
  systemRole?: "system_admin" | "system_support" | null;
  tenantName?: string;
}

const ORDERED_GROUP_IDS = [
  "the-collection",
  "stay",
  "commercial-engine",
  "eat-and-drink",
  "content-studio",
  "experiences",
  "signals",
  "controls",
] as const;

function sortGroupPages(groupId: string, pages: readonly BlueprintPage[]) {
  const order =
    groupId === "commercial-engine"
      ? ["rates", "targeting", "policies", "upgrades", "add-ons", "recovery"]
      : groupId === "content-studio"
        ? [
            "wordsmith",
            "design-layout",
            "messaging",
            "media",
            "icons",
            "social-feed",
          ]
        : groupId === "controls"
          ? ["users-access", "settings", "data-sync", "audit-log"]
          : [];

  if (!order.length) return [...pages];
  return [...pages].sort((a, b) => {
    const ai = order.indexOf(a.slug);
    const bi = order.indexOf(b.slug);
    return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
  });
}

function getTenantInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return name.slice(0, 2).toUpperCase() || "UC";
}

export function AdminSidebar({
  isOpen = false,
  onClose,
  triggerRef,
  className,
  systemRole = null,
  tenantName = "Urban Cowboy",
}: AdminSidebarProps) {
  const pathname = usePathname();
  const currentSlug = pathname ? pathname.replace(/^\//, "").split("/")[0] : "";
  const [collapsed, setCollapsed] = React.useState(false);

  const { rateCardsEnabled } = useRateCardsFlag();
  const isFlagHiddenPage = (page: BlueprintPage) =>
    !rateCardsEnabled && page.featureFlag === "configurable-rate-cards";

  const [expandedSubgroups, setExpandedSubgroups] = React.useState<
    Record<string, boolean>
  >({
    "design-layout-subgroup": false,
  });

  const toggleSubgroup = (subgroupId: string) => {
    setExpandedSubgroups((prev) => ({
      ...prev,
      [subgroupId]: !prev[subgroupId],
    }));
  };

  const orderedGroups = ORDERED_GROUP_IDS.flatMap((id) =>
    BLUEPRINT_GROUPS.filter((group) => group.id === id),
  );

  const renderPageLink = (
    page: BlueprintPage,
    isCollapsed: boolean,
    isNested = false,
  ) => {
    const isActive = currentSlug === page.slug || pathname === page.path;
    const Icon = getNavIcon(page.iconName);

    return (
      <li key={page.slug}>
        <Link
          href={page.path}
          onClick={onClose}
          title={page.label}
          aria-label={page.label}
          aria-current={isActive ? "page" : undefined}
          className={cn(
            "flex min-h-9 items-center rounded-md text-[13px] font-(family-name:--ap-font-label) transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
            isCollapsed
              ? "justify-center px-2 py-2"
              : cn("px-2.5 py-1.5", isNested && "pl-6 text-[12.5px]"),
            isActive
              ? "bg-sidebar-primary font-medium text-sidebar-primary-foreground"
              : "text-sidebar-foreground/85 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
          )}
        >
          {isCollapsed && (
            <Icon className="h-4 w-4 shrink-0 opacity-80" aria-hidden="true" />
          )}
          {!isCollapsed && <span className="truncate">{page.label}</span>}
        </Link>
      </li>
    );
  };

  const renderGroup = (
    group: BlueprintGroupDefinition,
    idPrefix: "desktop" | "mobile",
    isCollapsed: boolean,
  ) => {
    const visiblePages = sortGroupPages(group.id, group.pages).filter(
      (page) =>
        !isFlagHiddenPage(page) &&
        !(
          group.id === "controls" &&
          page.slug === "audit-log" &&
          systemRole === "system_admin"
        ),
    );
    if (!visiblePages.length) return null;

    return (
      <div
        key={group.id}
        className={cn(isCollapsed ? "py-2 first:pt-1" : "pt-7 first:pt-2")}
      >
        {isCollapsed ? (
          <div
            className="mx-1 mb-2 border-t border-sidebar-border/25 first:hidden"
            aria-hidden="true"
          />
        ) : (
          <div className="px-2.5 pb-2 text-[11px] font-bold uppercase tracking-[0.06em] text-muted-foreground font-(family-name:--ap-font-subheading)">
            {group.title}
          </div>
        )}

        <ul className="space-y-0.5">
          {visiblePages.map((page) => {
            if (page.slug !== "design-layout") {
              return renderPageLink(page, isCollapsed);
            }

            const children =
              group.subgroups?.flatMap((subgroup) =>
                subgroup.pages.filter((child) => !isFlagHiddenPage(child)),
              ) ?? [];
            const subId = `${idPrefix}-design-layout-subgroup`;
            const isSubExpanded =
              !isCollapsed &&
              (Boolean(expandedSubgroups["design-layout-subgroup"]) ||
                children.some((child) => child.slug === currentSlug));
            const isActive = currentSlug === page.slug;

            if (isCollapsed) {
              return (
                <React.Fragment key={page.slug}>
                  {renderPageLink(page, true)}
                  {children.map((child) => renderPageLink(child, true, true))}
                </React.Fragment>
              );
            }

            return (
              <li key={page.slug}>
                <div className="flex items-center gap-0.5">
                  <Link
                    href={page.path}
                    onClick={onClose}
                    title={page.label}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "flex min-h-[36px] min-w-0 flex-1 items-center rounded-md px-2.5 py-1.5 text-[13px] font-(family-name:--ap-font-label) transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
                      isActive
                        ? "bg-sidebar-primary font-medium text-sidebar-primary-foreground"
                        : "text-sidebar-foreground/85 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                    )}
                  >
                    <span className="truncate">{page.label}</span>
                  </Link>
                  {children.length > 0 && (
                    <button
                      type="button"
                      aria-label="Toggle Design + Layout pages"
                      aria-controls={subId}
                      aria-expanded={isSubExpanded}
                      onClick={() => toggleSubgroup("design-layout-subgroup")}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
                    >
                      {isSubExpanded ? (
                        <ChevronDown className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5" />
                      )}
                    </button>
                  )}
                </div>
                {isSubExpanded && children.length > 0 && (
                  <ul id={subId} className="mt-0.5 space-y-0.5">
                    {children.map((child) =>
                      renderPageLink(child, false, true),
                    )}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    );
  };

  const renderNavContent = (
    idPrefix: "desktop" | "mobile",
    isCollapsed: boolean,
  ) => (
    <div className="flex h-full flex-col">
      {/* Brand Header */}
      <div
        className={cn(
          "flex h-[72px] shrink-0 items-center border-b border-sidebar-border/20",
          isCollapsed ? "justify-center px-2" : "justify-between px-4",
        )}
      >
        <Link
          href="/"
          onClick={onClose}
          title={tenantName}
          aria-label={`${tenantName} Admin home`}
          className="flex min-w-0 items-center text-sidebar-foreground transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
        >
          {isCollapsed ? (
            <span className="font-mono text-xs font-semibold tracking-wider">
              {getTenantInitials(tenantName)}
            </span>
          ) : (
            <span className="truncate text-[17px] font-semibold tracking-tight">
              {tenantName}
            </span>
          )}
        </Link>

        {onClose && idPrefix === "mobile" && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Desktop Collapse Toggle */}
      {idPrefix === "desktop" && (
        <div
          className={cn(
            "flex shrink-0 pt-3 pb-1",
            isCollapsed ? "justify-center px-2" : "justify-end px-3",
          )}
        >
          <button
            type="button"
            id="sidebarToggle"
            aria-expanded={!isCollapsed}
            aria-controls="desktop-admin-navigation"
            aria-label={
              isCollapsed ? "Expand navigation" : "Collapse navigation"
            }
            title={isCollapsed ? "Expand navigation" : "Collapse navigation"}
            onClick={() => setCollapsed((prev) => !prev)}
            className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-md bg-transparent px-2.5 text-xs font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
          >
            {isCollapsed ? (
              <PanelLeftOpen className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <>
                <PanelLeftClose className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Collapse</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Navigation Groups */}
      <nav
        id={`${idPrefix}-admin-navigation`}
        aria-label={`${idPrefix === "mobile" ? "Mobile" : "Desktop"} Admin navigation`}
        className={cn(
          "min-h-0 flex-1 overflow-y-auto overflow-x-hidden py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          isCollapsed ? "px-2" : "px-3",
        )}
      >
        {orderedGroups.map((group) =>
          renderGroup(group, idPrefix, isCollapsed),
        )}

        {systemRole === "system_admin" && (
          <div className={cn(isCollapsed ? "py-2" : "pt-7")}>
            {isCollapsed ? (
              <div
                className="mx-1 mb-2 border-t border-sidebar-border/25"
                aria-hidden="true"
              />
            ) : (
              <div className="px-2.5 pb-2 text-[11px] font-bold uppercase tracking-[0.06em] text-muted-foreground font-(family-name:--ap-font-subheading)">
                System Administration
              </div>
            )}
            <ul className="space-y-0.5">
              {[
                { href: "/tenants", label: "Tenants", icon: "Building2" },
                {
                  href: "/system-access",
                  label: "System Users & Access",
                  icon: "Users",
                },
                { href: "/audit-log", label: "Audit Logs", icon: "History" },
                {
                  href: "/component-library",
                  label: "Component Library",
                  icon: "LayoutGrid",
                },
              ].map((item) => {
                const Icon = getNavIcon(item.icon);
                const isActive =
                  pathname === item.href ||
                  pathname?.startsWith(`${item.href}/`);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onClose}
                      title={item.label}
                      aria-label={item.label}
                      aria-current={isActive ? "page" : undefined}
                      className={cn(
                        "flex min-h-[36px] items-center rounded-md text-[13px] font-(family-name:--ap-font-label) transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
                        isCollapsed
                          ? "justify-center px-2 py-2"
                          : "px-2.5 py-1.5",
                        isActive
                          ? "bg-sidebar-primary font-medium text-sidebar-primary-foreground"
                          : "text-sidebar-foreground/85 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                      )}
                    >
                      {isCollapsed && (
                        <Icon
                          className="h-4 w-4 shrink-0 opacity-80"
                          aria-hidden="true"
                        />
                      )}
                      {!isCollapsed && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </nav>

      {/* Sign out Footer */}
      <div
        className={cn(
          "mt-auto shrink-0 border-t border-sidebar-border/20 py-3",
          isCollapsed ? "px-2" : "px-3",
        )}
      >
        <form action="/api/auth/logout" method="post">
          <button
            type="submit"
            title="Sign out"
            aria-label="Sign out"
            className={cn(
              "flex min-h-[36px] w-full items-center rounded-md text-[13px] font-medium font-(family-name:--ap-font-label) text-sidebar-foreground/85 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
              isCollapsed ? "justify-center px-2 py-2" : "px-2.5 py-1.5",
            )}
          >
            {isCollapsed && (
              <LogOut
                className="h-4 w-4 shrink-0 opacity-80"
                aria-hidden="true"
              />
            )}
            {!isCollapsed && <span className="truncate">Sign out</span>}
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Collapsible Sidebar */}
      <aside
        className={cn(
          "hidden shrink-0 border-r border-sidebar-border/25 bg-sidebar text-sidebar-foreground transition-[width] duration-200 lg:block",
          collapsed ? "w-[72px]" : "w-[222px]",
          className,
        )}
      >
        <div className="sticky top-0 h-screen">
          {renderNavContent("desktop", collapsed)}
        </div>
      </aside>

      {/* Mobile Drawer Sheet */}
      <DialogPrimitive.Root
        open={isOpen}
        onOpenChange={(open) => {
          if (!open) onClose?.();
        }}
      >
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs transition-opacity data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 lg:hidden" />
          <DialogPrimitive.Content
            id="mobile-navigation-drawer"
            aria-describedby={undefined}
            onCloseAutoFocus={(e) => {
              e.preventDefault();
              triggerRef?.current?.focus();
            }}
            className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] border-r border-sidebar-border/25 bg-sidebar text-sidebar-foreground shadow-2xl transition ease-in-out duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left outline-none lg:hidden"
          >
            <DialogPrimitive.Title className="sr-only">
              Mobile Navigation Drawer
            </DialogPrimitive.Title>
            {renderNavContent("mobile", false)}
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </>
  );
}
