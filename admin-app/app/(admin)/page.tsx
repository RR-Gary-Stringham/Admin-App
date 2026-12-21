import Link from "next/link";
import { BlueprintGroupsGrid } from "@components/admin-shell/blueprint-groups-grid.tsx";
import { Button } from "@components/ui/button.tsx";
import { getAdminSession, publicSession } from "../../lib/session.ts";

export const dynamic = "force-dynamic";

function firstNameFromEmail(email?: string | null): string | null {
  if (!email) return null;
  const local = email.split("@")[0]?.trim() ?? "";
  if (
    !local ||
    local.includes("preview") ||
    local.toLowerCase() === "authenticated"
  ) {
    return null;
  }
  const token = local.split(/[._-]+/)[0] ?? "";
  if (!token || token.length < 2) return null;
  return token[0].toUpperCase() + token.slice(1).toLowerCase();
}

export default async function AdminHome() {
  const session = await getAdminSession();
  const viewer = session ? publicSession(session) : null;
  const firstName = firstNameFromEmail(viewer?.email);

  return (
    <section className="flex flex-col gap-14 text-center">
      {/* Centered Welcome & Primary Actions (Wireframe v18 #blueprintHome) */}
      <div className="mx-auto flex max-w-170 flex-col items-center">
        <h1 className="text-[clamp(2rem,4.5vw,3.25rem)] font-semibold leading-[1.08] tracking-tight text-foreground">
          {firstName ? `Welcome back, ${firstName}.` : "Welcome back."}
        </h1>
        <p className="mt-5 max-w-150 text-[17px] leading-relaxed text-muted-foreground">
          Manage your collection, curate the guest experience and optimize your
          commercial strategy.
        </p>

<div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <Button
            render={<Link href="/locations" />}
            nativeButton={false}
            variant="default"
            size="lg"
          >
            Manage collection
          </Button>
          <Button
            render={<Link href="/settings" />}
            nativeButton={false}
            variant="outline"
            size="lg"
          >
            Booking settings
          </Button>
        </div>
      </div>

      {/* 2×2 Primary Domain Cards */}
      <div className="grid grid-cols-1 gap-6 text-left md:grid-cols-2">
        <article className="flex flex-col justify-between gap-5 rounded-xl border border-border/30 bg-card p-8 sm:p-9">
          <div className="space-y-2.5">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              The Collection
            </h2>
            <p className="text-[15px] leading-relaxed text-muted-foreground">
              Manage properties, locations and accommodation details.
            </p>
          </div>
          <div>
            <Link
              href="/locations"
              className="inline-flex items-center text-sm font-semibold text-foreground transition-opacity hover:underline hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Explore collection →
            </Link>
          </div>
        </article>

        <article className="flex flex-col justify-between gap-5 rounded-xl border border-border/30 bg-card p-8 sm:p-9">
          <div className="space-y-2.5">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              Stay
            </h2>
            <p className="text-[15px] leading-relaxed text-muted-foreground">
              Curate rooms, benefits and guest-facing content.
            </p>
          </div>
          <div>
            <Link
              href="/rooms"
              className="inline-flex items-center text-sm font-semibold text-foreground transition-opacity hover:underline hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Manage stay →
            </Link>
          </div>
        </article>

        <article className="flex flex-col justify-between gap-5 rounded-xl border border-border/30 bg-card p-8 sm:p-9">
          <div className="space-y-2.5">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              Commercial Engine
            </h2>
            <p className="text-[15px] leading-relaxed text-muted-foreground">
              Manage rates, offers, policies and booking configuration.
            </p>
          </div>
          <div>
            <Link
              href="/rates"
              className="inline-flex items-center text-sm font-semibold text-foreground transition-opacity hover:underline hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Explore commercial →
            </Link>
          </div>
        </article>

        <article className="flex flex-col justify-between gap-5 rounded-xl border border-border/30 bg-card p-8 sm:p-9">
          <div className="space-y-2.5">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              Signals
            </h2>
            <p className="text-[15px] leading-relaxed text-muted-foreground">
              Understand commercial performance and guest behavior through
              actionable insights.
            </p>
          </div>
          <div className="flex flex-col items-start gap-2">
            <Link
              href="/analytics"
              className="inline-flex items-center text-sm font-semibold text-foreground transition-opacity hover:underline hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Performance Insights →
            </Link>
            <Link
              href="/guest-behavior"
              className="inline-flex items-center text-sm font-semibold text-foreground transition-opacity hover:underline hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Guest Behavior →
            </Link>
          </div>
        </article>
      </div>

      {/* Quiet Directory for Remaining Workspace Groups */}
      <BlueprintGroupsGrid />
    </section>
  );
}
