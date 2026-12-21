import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@components/ui/breadcrumb.tsx";
import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { cn } from "../../lib/utils.ts";

type Children = { children: ReactNode; className?: string };

export interface BreadcrumbSegment {
  label: string;
  href?: string;
  onClick?: () => void;
}

export function AdminBreadcrumb({
  items,
}: {
  items: readonly BreadcrumbSegment[];
}) {
  if (!items.length) return null;

  return (
    <Breadcrumb className="font-(family-name:--ap-font-eyebrow) text-xs text-muted-foreground">
      <BreadcrumbList className="gap-1.5 text-xs sm:gap-2">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          const isInteractive =
            !isLast && (Boolean(item.href) || Boolean(item.onClick));
          return (
            <Fragment
              key={item.href ? `${item.label}-${item.href}` : item.label}
            >
              {idx > 0 && (
                <BreadcrumbSeparator className="text-muted-foreground/60">
                  |
                </BreadcrumbSeparator>
              )}
              <BreadcrumbItem>
                {!isInteractive ? (
                  <BreadcrumbPage
                    className={
                      isLast
                        ? "font-semibold text-foreground"
                        : "font-normal text-muted-foreground"
                    }
                  >
                    {item.label}
                  </BreadcrumbPage>
                ) : item.onClick ? (
                  <BreadcrumbLink asChild>
                    <button
                      type="button"
                      onClick={item.onClick}
                      className="cursor-pointer border-0 bg-transparent p-0 font-inherit text-muted-foreground no-underline transition-colors hover:text-foreground focus-visible:outline-none focus-visible:underline"
                    >
                      {item.label}
                    </button>
                  </BreadcrumbLink>
                ) : (
                  <BreadcrumbLink asChild>
                    <Link
                      href={item.href!}
                      className="text-muted-foreground no-underline transition-colors hover:text-foreground focus-visible:outline-none focus-visible:underline"
                    >
                      {item.label}
                    </Link>
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
            </Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}

export function PageStack({ children, className }: Children) {
  return (
    <div
      data-slot="page-stack"
      className={cn("flex min-w-0 flex-col gap-6", className)}
    >
      {children}
    </div>
  );
}

export function PageHeader({
  breadcrumb,
  title,
  description,
  actions,
}: {
  breadcrumb?: readonly BreadcrumbSegment[];
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header
      data-slot="page-header"
      className="flex min-w-0 flex-wrap items-start justify-between gap-4 pb-2"
    >
      <div className="min-w-0 space-y-2">
        {breadcrumb && breadcrumb.length > 0 && (
          <AdminBreadcrumb items={breadcrumb} />
        )}
        <h1 className="break-words font-(family-name:--ap-font-headline) text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          {title}
        </h1>
        {description && (
          <p className="max-w-3xl font-(family-name:--ap-font-body) text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {actions}
        </div>
      )}
    </header>
  );
}

export function CollectionLayout({
  children,
  label,
}: {
  children: ReactNode;
  label: string;
}) {
  return (
    <section
      data-slot="collection-layout"
      aria-label={label}
      className="min-w-0 space-y-4"
    >
      {children}
    </section>
  );
}

export function CollectionToolbar({ children }: Children) {
  return (
    <div
      data-slot="collection-toolbar"
      className="flex min-w-0 flex-wrap items-end gap-3"
    >
      {children}
    </div>
  );
}

export function CollectionGrid({
  children,
  cards,
}: {
  children: ReactNode;
  cards: boolean;
}) {
  return (
    <div
      data-slot="collection-grid"
      className={
        cards
          ? "grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5"
          : "overflow-hidden rounded-xl border border-border/30 divide-y divide-border/20"
      }
    >
      {children}
    </div>
  );
}

export function RecordLayout({
  children,
  split = true,
  className,
}: Children & { split?: boolean }) {
  return (
    <div
      data-slot="record-layout"
      className={cn(
        "grid min-w-0 grid-cols-1 items-start gap-6",
        split && "xl:grid-cols-[minmax(0,2fr)_minmax(220px,1fr)]",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function RecordContext({
  children,
  label,
  split = true,
}: Children & { label: string; split?: boolean }) {
  return (
    <aside
      data-slot="record-context"
      aria-label={label}
      className={
        split ? "min-w-0 space-y-4" : "grid min-w-0 gap-4 md:grid-cols-3"
      }
    >
      {children}
    </aside>
  );
}

export function ConfigurationLayout({ children }: Children) {
  return (
    <div data-slot="configuration-layout" className="grid min-w-0 gap-6">
      {children}
    </div>
  );
}

export function DashboardLayout({ children, className }: Children) {
  return (
    <div
      data-slot="dashboard-layout"
      className={cn("grid min-w-0 gap-6", className)}
    >
      {children}
    </div>
  );
}
