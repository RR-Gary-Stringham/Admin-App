"use client";

import Link from "next/link";
import {
  BLUEPRINT_GROUPS,
  type BlueprintPage,
} from "../../lib/blueprint-nav.ts";
import { useRateCardsFlag } from "../../lib/use-engine-options.ts";

/**
 * Quiet secondary index of all blueprint workspace groups below the primary
 * 2×2 home cards. Follows the configurable-rate-cards flag without pill noise.
 */
export function BlueprintGroupsGrid() {
  const { rateCardsEnabled } = useRateCardsFlag();
  const hidden = (page: BlueprintPage) =>
    !rateCardsEnabled && page.featureFlag === "configurable-rate-cards";

  return (
    <section aria-labelledby="all-sections-heading" className="pt-4 text-left">
      <div className="mb-4 border-b border-border/20 pb-2">
        <h2
          id="all-sections-heading"
          className="text-sm font-semibold text-foreground"
        >
          All workspace sections
        </h2>
      </div>

      <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
        {BLUEPRINT_GROUPS.map((group) => {
          const pages = group.pages.filter((page) => !hidden(page));
          const subgroups = (group.subgroups ?? [])
            .map((subgroup) => ({
              ...subgroup,
              pages: subgroup.pages.filter((page) => !hidden(page)),
            }))
            .filter((subgroup) => subgroup.pages.length > 0);
          const allPages = [...pages, ...subgroups.flatMap((s) => s.pages)];

          return (
            <div key={group.id} className="space-y-2">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                  {group.title}
                </h3>
                <span className="text-xs tabular-nums text-muted-foreground/70">
                  {allPages.length}
                </span>
              </div>
              <ul className="space-y-1 text-sm">
                {pages.map((page) => (
                  <li key={page.slug}>
                    <Link
                      href={page.path}
                      className="text-foreground/85 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {page.label}
                    </Link>
                  </li>
                ))}
                {subgroups.flatMap((subgroup) =>
                  subgroup.pages.map((page) => (
                    <li key={page.slug}>
                      <Link
                        href={page.path}
                        className="pl-3 text-[13px] text-muted-foreground transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {page.label}
                      </Link>
                    </li>
                  )),
                )}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}
