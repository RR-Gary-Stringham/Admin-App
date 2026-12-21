"use client";

import { Button } from "@components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@components/ui/dropdown-menu.tsx";
import { PropertySelector } from "@components/ui/property-selector.tsx";
import { Check, ChevronsUpDown, Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as React from "react";
import type { PropertyScope } from "../../lib/blueprint-nav.ts";
import { AdminPropertyProvider } from "../../lib/property-context.tsx";
import { cn } from "../../lib/utils.ts";
import { AdminSidebar } from "./sidebar.tsx";

export interface TenantOption {
  id: string;
  name: string;
  slug: string;
}

export interface AdminShellProps {
  children: React.ReactNode;
  userEmail?: string;
  userName?: string | null;
  userAvatarUrl?: string | null;
  isAdmin?: boolean;
  systemRole?: "system_admin" | "system_support" | null;
  initialPropertyId?: string;
  authorizedPropertyId?: string | null;
  properties?: readonly PropertyScope[];
  tenants?: readonly TenantOption[];
  tenantId?: string;
  isSwitchingDelivered?: boolean;
  onPropertyChange?: (property: PropertyScope) => void;
  onTenantChange?: (tenant: TenantOption) => void;
  className?: string;
}

function getUserInitials(nameOrEmail: string): string {
  const cleaned = nameOrEmail.trim();
  if (!cleaned || cleaned.toLowerCase() === "authenticated") return "UC";
  if (cleaned.includes("@")) {
    const local = cleaned.split("@")[0]?.trim() ?? "";
    const parts = local.split(/[._-]+/).filter(Boolean);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return local.slice(0, 2).toUpperCase() || "UC";
  }
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length >= 2)
    return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
  return cleaned.slice(0, 2).toUpperCase();
}

function formatTenantLabel(tenantId?: string): string {
  if (!tenantId || tenantId === "urban-cowboy") return "Urban Cowboy";
  return tenantId
    .split(/[-_]+/)
    .filter(Boolean)
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join(" ");
}

function UserAvatar({
  displayName,
  email,
  avatarUrl,
}: {
  displayName?: string | null;
  email: string;
  avatarUrl?: string | null;
}) {
  const label = displayName?.trim() || email;
  const initials = getUserInitials(label);
  return (
    <span
      role="img"
      className="inline-flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border/40 bg-card text-xs font-semibold text-foreground"
      title={label}
      aria-label={label}
    >
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt={label}
          className="h-full w-full object-cover"
        />
      ) : (
        initials
      )}
    </span>
  );
}

export function AdminShell({
  children,
  userEmail = "Authenticated",
  userName = null,
  userAvatarUrl = null,
  isAdmin = false,
  systemRole = null,
  initialPropertyId = "all",
  authorizedPropertyId = null,
  properties,
  tenants = [],
  tenantId,
  isSwitchingDelivered = false,
  onPropertyChange,
  onTenantChange,
  className,
}: AdminShellProps) {
  const [mobileNavOpen, setMobileNavOpen] = React.useState(false);
  const [activeTenantId, setActiveTenantId] = React.useState(
    tenantId ?? tenants[0]?.id ?? "urban-cowboy",
  );
  const menuTriggerRef = React.useRef<HTMLButtonElement | null>(null);
  const pathname = usePathname();
  const isHomeRoute = pathname === "/";

  const activeTenant = tenants.find((t) => t.id === activeTenantId);
  const tenantName =
    activeTenant?.name ?? formatTenantLabel(activeTenantId || tenantId);
  const canSwitchTenants =
    (systemRole === "system_admin" || systemRole === "system_support") &&
    tenants.length > 1;

  React.useEffect(() => {
    if (pathname) {
      setMobileNavOpen(false);
    }
  }, [pathname]);

  React.useEffect(() => {
    if (tenantId) setActiveTenantId(tenantId);
  }, [tenantId]);

  return (
    <AdminPropertyProvider
      initialPropertyId={initialPropertyId}
      authorizedPropertyId={authorizedPropertyId}
      properties={properties}
      tenantId={activeTenantId}
      canEdit={isAdmin}
      isSwitchingDelivered={isSwitchingDelivered}
      onPropertyChange={onPropertyChange}
    >
      <div
        className={cn("min-h-screen bg-background text-foreground", className)}
      >
        <a
          href="#admin-main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:border focus:border-border focus:bg-background focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:shadow-md"
        >
          Skip to main content
        </a>

        {isHomeRoute ? (
          /* Wireframe Home Layout (#blueprintHome): clean 64px top header, no sidebar clutter */
          <div className="flex min-h-screen flex-col">
            <header className="flex h-16 shrink-0 items-center justify-between border-b border-border/25 bg-background px-5 sm:px-8">
              <div className="mx-auto flex w-full max-w-300 items-center justify-between gap-4">
                <Link
                  href="/"
                  className="whitespace-nowrap text-[17px] font-semibold tracking-tight text-foreground transition-opacity hover:opacity-80"
                >
                  {tenantName}
                </Link>
                <div className="flex items-center gap-4 shrink-0">
                  <UserAvatar
                    displayName={userName}
                    email={userEmail}
                    avatarUrl={userAvatarUrl}
                  />
                  <form action="/api/auth/logout" method="post">
                    <button
                      type="submit"
                      className="whitespace-nowrap text-sm font-medium text-foreground transition-opacity hover:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      Sign out
                    </button>
                  </form>
                </div>
              </div>
            </header>

            <main
              id="admin-main"
              tabIndex={-1}
              className="mx-auto w-full max-w-250 flex-1 px-6 pt-[clamp(48px,8vh,96px)] pb-20 outline-none"
            >
              {children}
            </main>
          </div>
        ) : (
          /* Wireframe Workspace Layout: collapsible sidebar + clean 72px topline + 1600px workspace */
          <div className="flex min-h-screen min-w-0">
            <AdminSidebar
              isOpen={mobileNavOpen}
              onClose={() => setMobileNavOpen(false)}
              triggerRef={menuTriggerRef}
              systemRole={systemRole}
              tenantName={tenantName}
            />

            <div className="flex min-w-0 flex-1 flex-col">
              <header className="sticky top-0 z-30 flex h-18 shrink-0 items-center justify-between gap-3 border-b border-border/25 bg-background px-4 sm:px-7 lg:px-10 min-w-0">
                <div className="flex min-w-0 items-center gap-3">
                  <Button
                    ref={menuTriggerRef}
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Open navigation menu"
                    aria-expanded={mobileNavOpen}
                    aria-controls="mobile-navigation-drawer"
                    onClick={() => setMobileNavOpen(true)}
                    className="lg:hidden shrink-0"
                  >
                    <Menu className="h-4 w-4" />
                  </Button>

                  {canSwitchTenants && (
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <Button
                            type="button"
                            variant="ghost"
                            aria-label={`Tenant: ${tenantName}`}
                            className="flex h-9 items-center gap-2 px-2.5 text-sm font-semibold text-foreground"
                          />
                        }
                      >
                        <span className="truncate">{tenantName}</span>
                        <ChevronsUpDown
                          className="h-3.5 w-3.5 shrink-0 opacity-50"
                          aria-hidden="true"
                        />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent
                        align="start"
                        className="w-55 p-1.5"
                      >
                        <DropdownMenuLabel className="text-[11px] uppercase tracking-wider text-muted-foreground">
                          Tenant
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        {tenants.map((tenant) => {
                          const selected = tenant.id === activeTenantId;
                          return (
                            <DropdownMenuItem
                              key={tenant.id}
                              onClick={() => {
                                setActiveTenantId(tenant.id);
                                onTenantChange?.(tenant);
                              }}
                              className={cn(
                                "flex cursor-pointer items-center justify-between gap-2 px-2 py-2 text-xs",
                                selected &&
                                  "bg-accent font-medium text-accent-foreground",
                              )}
                            >
                              <span className="truncate">{tenant.name}</span>
                              {selected && (
                                <Check
                                  className="h-4 w-4 shrink-0 text-primary"
                                  aria-hidden="true"
                                />
                              )}
                            </DropdownMenuItem>
                          );
                        })}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-3 min-w-0">
                  <PropertySelector />
                  <UserAvatar
                    displayName={userName}
                    email={userEmail}
                    avatarUrl={userAvatarUrl}
                  />
                </div>
              </header>

              <main
                id="admin-main"
                tabIndex={-1}
                className="mx-auto w-full max-w-[1600px] min-w-0 flex-1 px-4 py-6 sm:px-7 lg:px-10 lg:pt-[34px] lg:pb-[86px] outline-none"
              >
                {children}
              </main>
            </div>
          </div>
        )}
      </div>
    </AdminPropertyProvider>
  );
}
