/**
 * Server-only parameterized Cloudflare D1 write handlers for preview/build
 * testing inside AI Studio local preview mode.
 *
 * - Every SQL statement is parameterized (`?` placeholders) and scoped strictly
 *   to explicit application routes (no arbitrary SQL endpoint).
 * - Clears the shared D1 read cache after every mutation so subsequent reads
 *   reflect persisted rows immediately.
 * - Records key mutations into `audit_logs` so the Audit Log panel shows live
 *   changes.
 */

export type D1Param = string | number | null;
export type D1Row = Record<string, unknown>;

export interface D1WriteResult {
  ok: boolean;
  status: number;
  error?: string;
  changes?: number;
  lastRowId?: number | string | null;
}

export interface D1Driver {
  tenantId: string;
  select(sql: string, params?: D1Param[]): Promise<D1Row[] | null>;
  execute(sql: string, params?: D1Param[]): Promise<D1WriteResult>;
  clearCache(): void;
  json(payload: unknown, status?: number): Response;
}

const PREVIEW_ACTOR = "preview@urbancowboy.local";

function str(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function optStr(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function optNum(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function boolInt(value: unknown, fallback = 1): number {
  if (value === true || value === 1 || value === "1" || value === "true") return 1;
  if (value === false || value === 0 || value === "0" || value === "false") return 0;
  return fallback;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function newId(prefix: string): string {
  const rand = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID().replace(/-/g, "").slice(0, 16)
    : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${rand}`;
}

function safeJsonParse(raw: unknown): Record<string, unknown> | null {
  if (typeof raw !== "string" || !raw.trim()) return null;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

async function readJsonBody(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const parsed = await request.json();
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

async function recordAudit(
  db: D1Driver,
  action: string,
  targetType: string,
  targetId: string,
  label: string,
  extra?: Record<string, unknown>,
) {
  const metadata = JSON.stringify({ label, source: "d1-preview", ...(extra ?? {}) });
  await db.execute(
    "INSERT INTO audit_logs (id, tenant_id, actor, action, target_type, target_id, metadata_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))",
    [newId("aud"), db.tenantId, PREVIEW_ACTOR, action, targetType, targetId, metadata],
  );
}

function fail(db: D1Driver, result: D1WriteResult, fallbackMessage = "d1_write_failed"): Response {
  return db.json(
    {
      error: result.error || fallbackMessage,
      message: result.error || fallbackMessage,
    },
    result.status >= 400 ? result.status : 500,
  );
}

function mapColumnUpdates(
  body: Record<string, unknown>,
  columnMap: Readonly<Record<string, { column: string; type?: "str" | "num" | "bool" }>>,
): { sets: string[]; params: D1Param[] } {
  const sets: string[] = [];
  const params: D1Param[] = [];
  const seen = new Set<string>();
  for (const [bodyKey, spec] of Object.entries(columnMap)) {
    if (!(bodyKey in body) || seen.has(spec.column)) continue;
    seen.add(spec.column);
    const raw = body[bodyKey];
    let val: D1Param;
    if (spec.type === "bool") val = boolInt(raw, 0);
    else if (spec.type === "num") val = optNum(raw);
    else val = optStr(raw);
    sets.push(`${spec.column} = ?`);
    params.push(val);
  }
  return { sets, params };
}

const LOCATION_COLUMN_MAP = {
  name: { column: "name" },
  fullName: { column: "full_name" },
  full_name: { column: "full_name" },
  shortName: { column: "short_name" },
  short_name: { column: "short_name" },
  addressLine1: { column: "address_line_1" },
  address_line_1: { column: "address_line_1" },
  addressLine2: { column: "address_line_2" },
  address_line_2: { column: "address_line_2" },
  city: { column: "city" },
  state: { column: "state" },
  postalCode: { column: "postal_code" },
  postal_code: { column: "postal_code" },
  primaryPhone: { column: "primary_phone" },
  primary_phone: { column: "primary_phone" },
  frontDeskOperationsEmails: { column: "front_desk_operations_emails" },
  reservationsEmail: { column: "reservations_email" },
  salesEmail: { column: "sales_email" },
  generalEmail: { column: "general_email" },
  website: { column: "website" },
  googleMapsUrl: { column: "google_maps_url" },
  instagram: { column: "instagram" },
  instagramHandle: { column: "instagram_handle" },
  facebook: { column: "facebook" },
  tripadvisorUrl: { column: "tripadvisor_url" },
  youtube: { column: "youtube" },
  shortDescription: { column: "short_description" },
  longDescription: { column: "long_description" },
  locationDetails: { column: "location_details" },
  privacyPolicy: { column: "privacy_policy" },
  termsConditions: { column: "terms_conditions" },
  accessibility: { column: "accessibility" },
} as const;

const BUILDING_COLUMN_MAP = {
  name: { column: "name" },
  slug: { column: "slug" },
  subheadline: { column: "subheadline" },
  shortDescription: { column: "short_description" },
  short_description: { column: "short_description" },
  longDescription: { column: "long_description" },
  long_description: { column: "long_description" },
  featureBenefits: { column: "feature_benefits" },
  feature_benefits: { column: "feature_benefits" },
  sortOrder: { column: "sort_order", type: "num" },
  sort_order: { column: "sort_order", type: "num" },
  status: { column: "status" },
} as const;

const ROOM_COLUMN_MAP = {
  name: { column: "name" },
  full_name: { column: "full_name" },
  fullName: { column: "full_name" },
  short_name: { column: "short_name" },
  shortName: { column: "short_name" },
  slug: { column: "slug" },
  short_description: { column: "short_description" },
  shortDescription: { column: "short_description" },
  long_description: { column: "long_description" },
  longDescription: { column: "long_description" },
  benefit_statement: { column: "benefit_statement" },
  benefitStatement: { column: "benefit_statement" },
  building_id: { column: "building_id" },
  buildingId: { column: "building_id" },
  location_id: { column: "location_id" },
  locationId: { column: "location_id" },
  square_feet: { column: "square_feet", type: "num" },
  square_feet_min: { column: "square_feet_min", type: "num" },
  square_feet_max: { column: "square_feet_max", type: "num" },
  number_of_bedrooms: { column: "number_of_bedrooms", type: "num" },
  number_of_beds: { column: "number_of_beds", type: "num" },
  number_of_units: { column: "number_of_units", type: "num" },
  is_suite: { column: "is_suite", type: "bool" },
  is_room: { column: "is_room", type: "bool" },
  component_room: { column: "component_room", type: "bool" },
  active: { column: "active", type: "bool" },
  sort_order: { column: "sort_order", type: "num" },
  bed_type_source_id: { column: "bed_type_source_id" },
  mews_room_category_id: { column: "mews_room_category_id" },
} as const;

async function resolveLocationId(db: D1Driver, input: unknown): Promise<string | null> {
  const raw = optStr(input);
  if (!raw) return null;
  const normalized = raw.replace(/^loc-/, "");
  const rows = await db.select(
    "SELECT id FROM locations WHERE id = ? OR slug = ? LIMIT 1",
    [raw, normalized],
  );
  if (rows && rows.length) return str(rows[0].id);
  const fallback = await db.select("SELECT id FROM locations ORDER BY name ASC LIMIT 1");
  return fallback && fallback.length ? str(fallback[0].id) : null;
}

/**
 * Handle D1-backed mutations and editorial/settings reads in preview mode.
 * Returns null if the route is not handled here (caller falls through to
 * read-only handlers or mock fallback).
 */
export async function handleD1WriteRequest(request: Request, db: D1Driver): Promise<Response | null> {
  const url = new URL(request.url);
  const { pathname } = url;
  const method = request.method.toUpperCase();

  // ── 1. Content Editor Items (Locations, Buildings, Site Settings) ─────────
  if (pathname === "/api/content/editor/items") {
    if (method === "GET") {
      const locParam = url.searchParams.get("location")?.trim() || null;
      const sql = locParam
        ? "SELECT id, tenant_id, portal_name, location_id, kind, slug, status, current_revision_id, group_name, created_at, updated_at FROM content_items WHERE location_id = ? OR location_id IN (SELECT id FROM locations WHERE slug = ?) ORDER BY updated_at DESC"
        : "SELECT id, tenant_id, portal_name, location_id, kind, slug, status, current_revision_id, group_name, created_at, updated_at FROM content_items ORDER BY updated_at DESC";
      const rows = await db.select(sql, locParam ? [locParam, locParam] : []);
      if (!rows) return null;
      return db.json({
        items: rows.map((r) => ({
          id: str(r.id),
          kind: str(r.kind),
          slug: str(r.slug),
          status: str(r.status, "draft"),
          locationId: optStr(r.location_id),
          groupName: optStr(r.group_name),
          portalName: optStr(r.portal_name),
          currentRevisionId: optStr(r.current_revision_id),
          workingRevisionId: optStr(r.current_revision_id),
          updatedAt: optStr(r.updated_at),
        })),
      });
    }

    if (method === "POST") {
      const body = await readJsonBody(request);
      if (!body) return db.json({ error: "invalid_body" }, 400);
      const id = newId("ci");
      const revId = newId("rev");
      const kind = optStr(body.kind) ?? "location_profile";
      const slug = optStr(body.slug) ?? id;
      const locationId = await resolveLocationId(db, body.locationId);
      const groupName = optStr(body.groupName);
      const portalName = optStr(body.portalName);
      const payloadJson = JSON.stringify(body.payload ?? {});

      const resItem = await db.execute(
        "INSERT INTO content_items (id, tenant_id, portal_name, location_id, kind, slug, status, current_revision_id, group_name, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 'draft', ?, ?, datetime('now'), datetime('now'))",
        [id, db.tenantId, portalName, locationId, kind, slug, revId, groupName],
      );
      if (!resItem.ok) return fail(db, resItem);

      const resRev = await db.execute(
        "INSERT INTO content_revisions (id, content_item_id, revision, payload_json, created_by, created_at) VALUES (?, ?, 1, ?, ?, datetime('now'))",
        [revId, id, payloadJson, PREVIEW_ACTOR],
      );
      if (!resRev.ok) return fail(db, resRev);

      await recordAudit(db, "content.draft_created", kind, slug, portalName ?? slug);
      return db.json({ id, revisionId: revId, status: "draft" }, 201);
    }
  }

  const editorPublishMatch = pathname.match(/^\/api\/content\/editor\/items\/([^/]+)\/publish$/);
  if (editorPublishMatch && method === "POST") {
    const itemId = decodeURIComponent(editorPublishMatch[1]);
    const items = await db.select("SELECT * FROM content_items WHERE id = ? LIMIT 1", [itemId]);
    if (!items || !items.length) return db.json({ error: "not_found" }, 404);
    const item = items[0];
    const revs = await db.select(
      "SELECT * FROM content_revisions WHERE content_item_id = ? ORDER BY revision DESC LIMIT 1",
      [itemId],
    );
    const rev = revs?.[0] ?? null;
    const revId = rev ? str(rev.id) : optStr(item.current_revision_id);
    const payload = rev ? safeJsonParse(rev.payload_json) : null;

    if (revId) {
      await db.execute(
        "UPDATE content_revisions SET published_at = datetime('now') WHERE id = ?",
        [revId],
      );
    }
    const upItem = await db.execute(
      "UPDATE content_items SET status = 'published', current_revision_id = ?, updated_at = datetime('now') WHERE id = ?",
      [revId, itemId],
    );
    if (!upItem.ok) return fail(db, upItem);

    // Apply published editorial payload back onto canonical locations / buildings rows
    const kind = str(item.kind);
    const targetSlugOrId = str(item.slug);
    if (payload && kind === "location_profile") {
      const { sets, params } = mapColumnUpdates(payload, LOCATION_COLUMN_MAP);
      if (sets.length) {
        const resLoc = await db.execute(
          `UPDATE locations SET ${sets.join(", ")} WHERE id = ? OR slug = ?`,
          [...params, targetSlugOrId, targetSlugOrId],
        );
        if (!resLoc.ok) return fail(db, resLoc);
      }
    } else if (payload && kind === "building_content") {
      const { sets, params } = mapColumnUpdates(payload, BUILDING_COLUMN_MAP);
      if (sets.length) {
        const resBld = await db.execute(
          `UPDATE buildings SET ${sets.join(", ")} WHERE id = ? OR slug = ?`,
          [...params, targetSlugOrId, targetSlugOrId],
        );
        if (!resBld.ok) return fail(db, resBld);
      }
    }

    await recordAudit(db, "content.published", kind, targetSlugOrId, optStr(item.portal_name) ?? targetSlugOrId);
    return db.json({ ok: true, id: itemId, revisionId: revId, status: "published" });
  }

  const editorItemMatch = pathname.match(/^\/api\/content\/editor\/items\/([^/]+)$/);
  if (editorItemMatch) {
    const itemId = decodeURIComponent(editorItemMatch[1]);
    if (method === "GET") {
      const items = await db.select("SELECT * FROM content_items WHERE id = ? LIMIT 1", [itemId]);
      if (!items || !items.length) return db.json({ error: "not_found" }, 404);
      const item = items[0];
      const revs = await db.select(
        "SELECT * FROM content_revisions WHERE content_item_id = ? ORDER BY revision DESC LIMIT 1",
        [itemId],
      );
      const latest = revs?.[0] ?? null;
      return db.json({
        item: {
          id: str(item.id),
          kind: str(item.kind),
          slug: str(item.slug),
          status: str(item.status, "draft"),
          locationId: optStr(item.location_id),
          currentRevisionId: optStr(item.current_revision_id),
          workingRevisionId: latest ? str(latest.id) : optStr(item.current_revision_id),
        },
        preview: latest ? safeJsonParse(latest.payload_json) : null,
      });
    }

    if (method === "PATCH") {
      const body = await readJsonBody(request);
      if (!body) return db.json({ error: "invalid_body" }, 400);
      const revId = newId("rev");
      const maxRevRows = await db.select(
        "SELECT COALESCE(MAX(revision), 0) AS max_rev FROM content_revisions WHERE content_item_id = ?",
        [itemId],
      );
      const nextRev = (optNum(maxRevRows?.[0]?.max_rev) ?? 0) + 1;
      const payloadJson = JSON.stringify(body.payload ?? {});
      const ins = await db.execute(
        "INSERT INTO content_revisions (id, content_item_id, revision, payload_json, created_by, created_at) VALUES (?, ?, ?, ?, ?, datetime('now'))",
        [revId, itemId, nextRev, payloadJson, PREVIEW_ACTOR],
      );
      if (!ins.ok) return fail(db, ins);
      await db.execute(
        "UPDATE content_items SET updated_at = datetime('now') WHERE id = ?",
        [itemId],
      );
      return db.json({ id: itemId, revisionId: revId, revision: nextRev });
    }
  }

  // ── 2. Wordsmith & Policy Timeline Copy (app_copy) ────────────────────────
  if (pathname === "/api/admin/wordsmith" && method === "PATCH") {
    const body = await readJsonBody(request);
    const entries = Array.isArray(body?.entries) ? body.entries : [];
    for (const raw of entries) {
      if (!raw || typeof raw !== "object") continue;
      const entry = raw as { key?: string; value?: string; reset?: boolean };
      const copyKey = optStr(entry.key);
      if (!copyKey) continue;
      const existing = await db.select(
        "SELECT id, default_text FROM app_copy WHERE copy_key = ? LIMIT 1",
        [copyKey],
      );
      const customText = entry.reset ? null : optStr(entry.value);
      if (existing && existing.length) {
        const res = await db.execute(
          "UPDATE app_copy SET custom_text = ?, updated_at = datetime('now') WHERE id = ?",
          [customText, str(existing[0].id)],
        );
        if (!res.ok) return fail(db, res);
      } else {
        const defaultText = typeof entry.value === "string" ? entry.value : "";
        const res = await db.execute(
          "INSERT INTO app_copy (id, tenant_id, copy_key, group_name, portal_name, description, default_text, custom_text, created_at, updated_at) VALUES (?, ?, ?, 'policy_timeline', ?, NULL, ?, ?, datetime('now'), datetime('now'))",
          [newId("cpy"), db.tenantId, copyKey, copyKey, defaultText, customText],
        );
        if (!res.ok) return fail(db, res);
      }
    }
    await recordAudit(db, "wordsmith.updated", "app_copy", "policy_timeline", "Policy Language");
    const rows = await db.select(
      "SELECT id, copy_key, group_name, portal_name, description, default_text, custom_text, updated_at FROM app_copy ORDER BY group_name ASC, copy_key ASC",
    );
    return db.json({
      ok: true,
      items: (rows ?? []).map((r) => ({ ...r, value: optStr(r.custom_text) ?? str(r.default_text) })),
    });
  }

  // ── 3. Rooms & Sub-resources ──────────────────────────────────────────────
  const roomPublishMatch = pathname.match(/^\/api\/admin\/rooms\/([^/]+)\/publish$/);
  if (roomPublishMatch && method === "POST") {
    const roomId = decodeURIComponent(roomPublishMatch[1]);
    const body = await readJsonBody(request);
    const active = str(body?.state).toLowerCase() === "draft" ? 0 : 1;
    const res = await db.execute("UPDATE room_types SET active = ? WHERE id = ?", [active, roomId]);
    if (!res.ok) return fail(db, res);
    await recordAudit(db, active ? "room.published" : "room.unpublished", "room_type", roomId, roomId);
    return db.json({ ok: true, id: roomId, active });
  }

  const roomAmenitiesMatch = pathname.match(/^\/api\/admin\/rooms\/([^/]+)\/amenities$/);
  if (roomAmenitiesMatch && method === "PUT") {
    const roomId = decodeURIComponent(roomAmenitiesMatch[1]);
    const body = await readJsonBody(request);
    const items = Array.isArray(body?.items) ? body.items : [];
    const delRes = await db.execute("DELETE FROM room_type_amenities WHERE room_type_id = ?", [roomId]);
    if (!delRes.ok) return fail(db, delRes);
    for (let i = 0; i < items.length; i++) {
      const it = items[i] as Record<string, unknown>;
      const amenityId = optStr(it?.amenityId ?? it?.amenity_id ?? it?.id);
      if (!amenityId) continue;
      const ins = await db.execute(
        "INSERT INTO room_type_amenities (room_type_id, amenity_id, display_order, excluded) VALUES (?, ?, ?, ?)",
        [roomId, amenityId, optNum(it.displayOrder) ?? i + 1, boolInt(it.excluded, 0)],
      );
      if (!ins.ok) return fail(db, ins);
    }
    await recordAudit(db, "room.amenities_updated", "room_type", roomId, roomId);
    return db.json({ ok: true, count: items.length });
  }

  const roomPoliciesMatch = pathname.match(/^\/api\/admin\/rooms\/([^/]+)\/policies$/);
  if (roomPoliciesMatch && method === "PUT") {
    const roomId = decodeURIComponent(roomPoliciesMatch[1]);
    const body = await readJsonBody(request);
    const items = Array.isArray(body?.items) ? body.items : [];
    const delRes = await db.execute("DELETE FROM room_type_policies WHERE room_type_id = ?", [roomId]);
    if (!delRes.ok) return fail(db, delRes);
    for (let i = 0; i < items.length; i++) {
      const it = items[i] as Record<string, unknown>;
      const policyId = optStr(it?.policyId ?? it?.policy_id ?? it?.id);
      if (!policyId) continue;
      const ins = await db.execute(
        "INSERT INTO room_type_policies (tenant_id, room_type_id, policy_id, policy_type, display_order) VALUES (?, ?, ?, ?, ?)",
        [db.tenantId, roomId, policyId, optStr(it.policyType ?? it.type_id), optNum(it.displayOrder) ?? i + 1],
      );
      if (!ins.ok) return fail(db, ins);
    }
    await recordAudit(db, "room.policies_updated", "room_type", roomId, roomId);
    return db.json({ ok: true, count: items.length });
  }

  const roomPhotosMatch = pathname.match(/^\/api\/admin\/rooms\/([^/]+)\/photos$/);
  if (roomPhotosMatch && method === "PUT") {
    const roomId = decodeURIComponent(roomPhotosMatch[1]);
    const body = await readJsonBody(request);
    const items = Array.isArray(body?.items) ? body.items : [];
    const delRes = await db.execute(
      "DELETE FROM media_placements WHERE target_table = 'room_types' AND target_id = ?",
      [roomId],
    );
    if (!delRes.ok) return fail(db, delRes);
    for (let i = 0; i < items.length; i++) {
      const it = items[i] as Record<string, unknown>;
      const mediaAssetId = optStr(it?.mediaAssetId ?? it?.media_asset_id);
      if (!mediaAssetId) continue;
      const ins = await db.execute(
        "INSERT INTO media_placements (id, tenant_id, media_asset_id, target_table, target_id, placement_type, alt_text_override, caption_override, display_order, created_at, updated_at) VALUES (?, ?, ?, 'room_types', ?, 'gallery', ?, ?, ?, datetime('now'), datetime('now'))",
        [
          optStr(it.id) ?? newId("mp"),
          db.tenantId,
          mediaAssetId,
          roomId,
          optStr(it.altText),
          optStr(it.caption),
          optNum(it.displayOrder) ?? i + 1,
        ],
      );
      if (!ins.ok) return fail(db, ins);
    }
    await recordAudit(db, "room.photos_updated", "room_type", roomId, roomId);
    return db.json({ ok: true, count: items.length });
  }

  const roomPhysicalMatch = pathname.match(/^\/api\/admin\/rooms\/([^/]+)\/physical-rooms(?:\/([^/]+))?$/);
  if (roomPhysicalMatch) {
    const roomId = decodeURIComponent(roomPhysicalMatch[1]);
    const unitId = roomPhysicalMatch[2] ? decodeURIComponent(roomPhysicalMatch[2]) : null;
    if (method === "POST") {
      const body = await readJsonBody(request);
      const name = optStr(body?.name ?? body?.unitNumber);
      if (!name) return db.json({ error: "name_required" }, 400);
      const roomRow = await db.select("SELECT location_id FROM room_types WHERE id = ? LIMIT 1", [roomId]);
      const locationId = optStr(body?.locationId) ?? optStr(roomRow?.[0]?.location_id) ?? (await resolveLocationId(db, null));
      const id = newId("unit");
      const res = await db.execute(
        "INSERT INTO rooms (tenant_id, location_id, id, room_type_id, name, inventory_kind, mews_resource_id) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [db.tenantId, locationId, id, roomId, name, optStr(body?.inventoryKind) ?? "room", optStr(body?.mewsResourceId)],
      );
      if (!res.ok) return fail(db, res);
      return db.json({ ok: true, id, name }, 201);
    }
    if (method === "DELETE" && unitId) {
      const res = await db.execute("DELETE FROM rooms WHERE id = ? AND room_type_id = ?", [unitId, roomId]);
      if (!res.ok) return fail(db, res);
      return db.json({ ok: true, id: unitId });
    }
  }

  const roomReviewsMatch = pathname.match(/^\/api\/admin\/rooms\/([^/]+)\/reviews(?:\/([^/]+))?$/);
  if (roomReviewsMatch) {
    const roomId = decodeURIComponent(roomReviewsMatch[1]);
    const reviewId = roomReviewsMatch[2] ? decodeURIComponent(roomReviewsMatch[2]) : null;
    if (method === "POST") {
      const body = await readJsonBody(request);
      const id = newId("rev");
      const res = await db.execute(
        "INSERT INTO room_type_reviews (id, tenant_id, room_type_id, review, review_source, review_url, review_date, reviewer_name_or_handle, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))",
        [
          id,
          db.tenantId,
          roomId,
          optStr(body?.review ?? body?.body) ?? "",
          optStr(body?.review_source ?? body?.source),
          optStr(body?.review_url ?? body?.url),
          optStr(body?.review_date ?? body?.date),
          optStr(body?.reviewer_name_or_handle ?? body?.author),
          optStr(body?.status) ?? "published",
        ],
      );
      if (!res.ok) return fail(db, res);
      return db.json({ ok: true, id }, 201);
    }
    if (method === "PATCH" && reviewId) {
      const body = await readJsonBody(request);
      if (!body) return db.json({ error: "invalid_body" }, 400);
      const res = await db.execute(
        "UPDATE room_type_reviews SET review = COALESCE(?, review), review_source = COALESCE(?, review_source), reviewer_name_or_handle = COALESCE(?, reviewer_name_or_handle), status = COALESCE(?, status), updated_at = datetime('now') WHERE id = ? AND room_type_id = ?",
        [
          optStr(body.review ?? body.body),
          optStr(body.review_source ?? body.source),
          optStr(body.reviewer_name_or_handle ?? body.author),
          optStr(body.status),
          reviewId,
          roomId,
        ],
      );
      if (!res.ok) return fail(db, res);
      return db.json({ ok: true, id: reviewId });
    }
    if (method === "DELETE" && reviewId) {
      const res = await db.execute("DELETE FROM room_type_reviews WHERE id = ? AND room_type_id = ?", [reviewId, roomId]);
      if (!res.ok) return fail(db, res);
      return db.json({ ok: true, id: reviewId });
    }
  }

  const roomDetailMatch = pathname.match(/^\/api\/admin\/rooms\/([^/]+)$/);
  if (roomDetailMatch && method === "PATCH") {
    const roomId = decodeURIComponent(roomDetailMatch[1]);
    const body = await readJsonBody(request);
    if (!body) return db.json({ error: "invalid_body" }, 400);
    const { sets, params } = mapColumnUpdates(body, ROOM_COLUMN_MAP);
    if (!sets.length) return db.json({ ok: true, id: roomId });
    const res = await db.execute(
      `UPDATE room_types SET ${sets.join(", ")} WHERE id = ?`,
      [...params, roomId],
    );
    if (!res.ok) return fail(db, res);
    await recordAudit(db, "room.updated", "room_type", roomId, optStr(body.name) ?? roomId);
    const rows = await db.select("SELECT * FROM room_types WHERE id = ? LIMIT 1", [roomId]);
    return db.json({ ok: true, room: rows?.[0] ?? null });
  }

  // ── 4. Amenities & Highlights ─────────────────────────────────────────────
  if (pathname === "/api/admin/amenities-features" && method === "POST") {
    const body = await readJsonBody(request);
    const name = optStr(body?.name);
    if (!name) return db.json({ error: "name_required" }, 400);
    const id = newId("af");
    const slug = optStr(body?.slug) ?? slugify(name);
    const categoryId = optStr(body?.categoryId ?? body?.category_id);
    const typeId = optStr(body?.typeId ?? body?.type_id) ?? "feature";
    const res = await db.execute(
      "INSERT INTO amenities_features (id, tenant_id, category_id, type_id, icon_id, name, full_name, short_name, slug, short_description, long_description, active, sort_order, is_global, auto_include_in_rooms, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))",
      [
        id,
        db.tenantId,
        categoryId,
        typeId,
        optStr(body?.iconId ?? body?.icon_id),
        name,
        optStr(body?.fullName ?? body?.full_name) ?? name,
        optStr(body?.shortName ?? body?.short_name) ?? name,
        slug,
        optStr(body?.shortDescription ?? body?.short_description),
        optStr(body?.longDescription ?? body?.long_description),
        boolInt(body?.active, 1),
        optNum(body?.sortOrder ?? body?.sort_order) ?? 0,
        boolInt(body?.isGlobal ?? body?.is_global, 0),
        boolInt(body?.autoIncludeInRooms ?? body?.auto_include_in_rooms, 0),
      ],
    );
    if (!res.ok) return fail(db, res);
    await recordAudit(db, "amenity.created", "amenities_features", id, name);
    return db.json({ id, name, slug, categoryId, typeId, active: 1 }, 201);
  }

  const amenityMatch = pathname.match(/^\/api\/admin\/amenities-features\/([^/]+)$/);
  if (amenityMatch) {
    const id = decodeURIComponent(amenityMatch[1]);
    if (method === "PATCH" || method === "PUT") {
      const body = await readJsonBody(request);
      if (!body) return db.json({ error: "invalid_body" }, 400);
      const { sets, params } = mapColumnUpdates(body, {
        name: { column: "name" },
        fullName: { column: "full_name" },
        shortName: { column: "short_name" },
        slug: { column: "slug" },
        categoryId: { column: "category_id" },
        category_id: { column: "category_id" },
        typeId: { column: "type_id" },
        type_id: { column: "type_id" },
        iconId: { column: "icon_id" },
        icon_id: { column: "icon_id" },
        shortDescription: { column: "short_description" },
        longDescription: { column: "long_description" },
        active: { column: "active", type: "bool" },
        sortOrder: { column: "sort_order", type: "num" },
        sort_order: { column: "sort_order", type: "num" },
        isGlobal: { column: "is_global", type: "bool" },
      });
      if (sets.length) {
        sets.push("updated_at = datetime('now')");
        const res = await db.execute(
          `UPDATE amenities_features SET ${sets.join(", ")} WHERE id = ?`,
          [...params, id],
        );
        if (!res.ok) return fail(db, res);
      }
      await recordAudit(db, "amenity.updated", "amenities_features", id, optStr(body.name) ?? id);
      const rows = await db.select("SELECT * FROM amenities_features WHERE id = ? LIMIT 1", [id]);
      const row = rows?.[0] ?? null;
      return db.json(row ? { ...row, categoryId: optStr(row.category_id), typeId: optStr(row.type_id) } : { ok: true });
    }
    if (method === "DELETE") {
      await db.execute("DELETE FROM amenity_feature_locations WHERE amenity_feature_id = ?", [id]);
      await db.execute("DELETE FROM room_type_amenities WHERE amenity_id = ?", [id]);
      const res = await db.execute("DELETE FROM amenities_features WHERE id = ?", [id]);
      if (!res.ok) return fail(db, res);
      await recordAudit(db, "amenity.deleted", "amenities_features", id, id);
      return db.json({ ok: true, id });
    }
  }

  // ── 5. Policies ───────────────────────────────────────────────────────────
  if (pathname === "/api/admin/policies" && method === "POST") {
    const body = await readJsonBody(request);
    const name = optStr(body?.name);
    if (!name) return db.json({ error: "name_required" }, 400);
    const id = newId("pol");
    const typeId = optStr(body?.typeId ?? body?.type_id) ?? "rate";
    const res = await db.execute(
      "INSERT INTO policies (id, tenant_id, type_id, name, slug, full_name, short_name, active, sort_order, availability_scope, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, 1, 0, 'unknown', datetime('now'), datetime('now'))",
      [id, db.tenantId, typeId, name, slugify(name), name, name],
    );
    if (!res.ok) return fail(db, res);
    await recordAudit(db, "policy.created", "policy", id, name);
    const rows = await db.select("SELECT * FROM policies WHERE id = ? LIMIT 1", [id]);
    return db.json(rows?.[0] ?? { id, name, type_id: typeId, active: 1 }, 201);
  }

  const policyAvailMatch = pathname.match(/^\/api\/admin\/policies\/([^/]+)\/availability$/);
  if (policyAvailMatch && method === "PUT") {
    const id = decodeURIComponent(policyAvailMatch[1]);
    const body = await readJsonBody(request);
    const scope = str(body?.availabilityScope, "unknown");
    const locationIds = Array.isArray(body?.locationIds) ? (body.locationIds as string[]) : [];
    const up = await db.execute(
      "UPDATE policies SET availability_scope = ?, updated_at = datetime('now') WHERE id = ?",
      [scope, id],
    );
    if (!up.ok) return fail(db, up);
    await db.execute("DELETE FROM location_policies WHERE policy_id = ?", [id]);
    if (scope === "location") {
      for (let i = 0; i < locationIds.length; i++) {
        await db.execute(
          "INSERT INTO location_policies (tenant_id, location_id, policy_id, policy_type, display_order) VALUES (?, ?, ?, 'rate', ?)",
          [db.tenantId, locationIds[i], id, i + 1],
        );
      }
    }
    const rows = await db.select("SELECT * FROM policies WHERE id = ? LIMIT 1", [id]);
    const links = await db.select(
      "SELECT lp.policy_id, lp.location_id, l.name AS location_name FROM location_policies lp LEFT JOIN locations l ON l.id = lp.location_id WHERE lp.policy_id = ?",
      [id],
    );
    return db.json({
      ...(rows?.[0] ?? { id }),
      availability_scope: scope,
      availability_locations: links ?? [],
    });
  }

  const policyMatch = pathname.match(/^\/api\/admin\/policies\/([^/]+)$/);
  if (policyMatch) {
    const id = decodeURIComponent(policyMatch[1]);
    if (method === "GET") {
      const rows = await db.select("SELECT * FROM policies WHERE id = ? LIMIT 1", [id]);
      if (!rows || !rows.length) return db.json({ error: "not_found" }, 404);
      const links = await db.select(
        "SELECT lp.policy_id, lp.location_id, l.name AS location_name FROM location_policies lp LEFT JOIN locations l ON l.id = lp.location_id WHERE lp.policy_id = ?",
        [id],
      );
      const p = rows[0];
      return db.json({
        ...p,
        availability_scope: optStr(p.availability_scope) ?? (links?.length ? "location" : "unknown"),
        availability_locations: links ?? [],
      });
    }
    if (method === "PATCH") {
      const body = await readJsonBody(request);
      if (!body) return db.json({ error: "invalid_body" }, 400);
      const { sets, params } = mapColumnUpdates(body, {
        name: { column: "name" },
        active: { column: "active", type: "bool" },
        sortOrder: { column: "sort_order", type: "num" },
        shortDescription: { column: "short_description" },
        longDescription: { column: "long_description" },
        cancellationPenaltyWindow: { column: "cancellation_penalty_window", type: "num" },
        cancellationPenaltyTimelineId: { column: "cancellation_penalty_timeline_id" },
        cancellationFullForfeitWindow: { column: "cancellation_full_forfeit_window", type: "num" },
        cancellationFullForfeitTimelineId: { column: "cancellation_full_forfeit_timeline_id" },
      });
      if (sets.length) {
        sets.push("updated_at = datetime('now')");
        const res = await db.execute(
          `UPDATE policies SET ${sets.join(", ")} WHERE id = ?`,
          [...params, id],
        );
        if (!res.ok) return fail(db, res);
      }
      await recordAudit(db, "policy.updated", "policy", id, optStr(body.name) ?? id);
      const rows = await db.select("SELECT * FROM policies WHERE id = ? LIMIT 1", [id]);
      return db.json(rows?.[0] ?? { ok: true, id });
    }
    if (method === "DELETE") {
      await db.execute("DELETE FROM location_policies WHERE policy_id = ?", [id]);
      await db.execute("DELETE FROM room_type_policies WHERE policy_id = ?", [id]);
      const res = await db.execute("DELETE FROM policies WHERE id = ?", [id]);
      if (!res.ok) return fail(db, res);
      await recordAudit(db, "policy.deleted", "policy", id, id);
      return db.json({ ok: true, id });
    }
  }

  // ── 6. Outlets ────────────────────────────────────────────────────────────
  if (pathname === "/api/admin/outlets" && method === "POST") {
    const body = await readJsonBody(request);
    const name = optStr(body?.name);
    if (!name) return db.json({ error: "name_required" }, 400);
    const id = newId("out");
    const locationId = await resolveLocationId(db, body?.locationId);
    const res = await db.execute(
      "INSERT INTO outlets (id, tenant_id, location_id, name, outlet_name, short_name, slug, outlet_type_id, short_description, hours_of_operation, address_line_1, city, state, postal_code, latitude, longitude, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))",
      [
        id,
        db.tenantId,
        locationId,
        name,
        name,
        name,
        optStr(body?.slug) ?? slugify(name),
        optStr(body?.outletTypeId),
        optStr(body?.shortDescription),
        optStr(body?.hoursOfOperation),
        optStr(body?.addressLine1),
        optStr(body?.city),
        optStr(body?.state),
        optStr(body?.postalCode),
        optNum(body?.latitude),
        optNum(body?.longitude),
        optStr(body?.status) ?? "published",
      ],
    );
    if (!res.ok) return fail(db, res);
    await recordAudit(db, "outlet.created", "outlet", id, name);
    const rows = await db.select("SELECT * FROM outlets WHERE id = ? LIMIT 1", [id]);
    return db.json({ ok: true, outlet: rows?.[0] ?? { id, name } }, 201);
  }

  const outletMatch = pathname.match(/^\/api\/admin\/outlets\/([^/]+)$/);
  if (outletMatch) {
    const id = decodeURIComponent(outletMatch[1]);
    if (method === "PUT" || method === "PATCH") {
      const body = await readJsonBody(request);
      if (!body) return db.json({ error: "invalid_body" }, 400);
      const { sets, params } = mapColumnUpdates(body, {
        name: { column: "name" },
        slug: { column: "slug" },
        outletTypeId: { column: "outlet_type_id" },
        shortDescription: { column: "short_description" },
        hoursOfOperation: { column: "hours_of_operation" },
        addressLine1: { column: "address_line_1" },
        city: { column: "city" },
        state: { column: "state" },
        postalCode: { column: "postal_code" },
        latitude: { column: "latitude", type: "num" },
        longitude: { column: "longitude", type: "num" },
        status: { column: "status" },
      });
      if (sets.length) {
        sets.push("updated_at = datetime('now')");
        const res = await db.execute(`UPDATE outlets SET ${sets.join(", ")} WHERE id = ?`, [...params, id]);
        if (!res.ok) return fail(db, res);
      }
      await recordAudit(db, "outlet.updated", "outlet", id, optStr(body.name) ?? id);
      const rows = await db.select("SELECT * FROM outlets WHERE id = ? LIMIT 1", [id]);
      return db.json({ ok: true, outlet: rows?.[0] ?? { id } });
    }
    if (method === "DELETE") {
      const res = await db.execute("DELETE FROM outlets WHERE id = ?", [id]);
      if (!res.ok) return fail(db, res);
      await recordAudit(db, "outlet.deleted", "outlet", id, id);
      return db.json({ ok: true, id });
    }
  }

  // ── 7. Events ─────────────────────────────────────────────────────────────
  if (pathname === "/api/admin/events" && method === "POST") {
    const body = await readJsonBody(request);
    const title = optStr(body?.title);
    if (!title) return db.json({ error: "title_required" }, 400);
    const id = newId("evt");
    const locationId = await resolveLocationId(db, body?.locationId);
    const recurrence = body?.recurrenceType
      ? JSON.stringify({ type: body.recurrenceType, weekdays: Array.isArray(body.weekdays) ? body.weekdays : [] })
      : null;
    const res = await db.execute(
      "INSERT INTO events (id, tenant_id, location_id, title, slug, venue_type, venue_name, venue, venue_address, starts_at, recurrence_type, recurrence_rule, display_flag, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))",
      [
        id,
        db.tenantId,
        locationId,
        title,
        optStr(body?.slug) ?? slugify(title),
        optStr(body?.venueType) ?? "custom",
        optStr(body?.venueName),
        optStr(body?.venueName),
        optStr(body?.venueAddress),
        optStr(body?.startsAt),
        optStr(body?.recurrenceType) ?? "one_time",
        recurrence,
        str(body?.status) === "archived" ? 0 : 1,
        optStr(body?.status) ?? "published",
      ],
    );
    if (!res.ok) return fail(db, res);
    await recordAudit(db, "event.created", "event", id, title);
    const rows = await db.select("SELECT * FROM events WHERE id = ? LIMIT 1", [id]);
    return db.json({ ok: true, event: rows?.[0] ?? { id, title } }, 201);
  }

  const eventMatch = pathname.match(/^\/api\/admin\/events\/([^/]+)$/);
  if (eventMatch) {
    const id = decodeURIComponent(eventMatch[1]);
    if (method === "PUT" || method === "PATCH") {
      const body = await readJsonBody(request);
      if (!body) return db.json({ error: "invalid_body" }, 400);
      const { sets, params } = mapColumnUpdates(body, {
        title: { column: "title" },
        slug: { column: "slug" },
        venueType: { column: "venue_type" },
        venueName: { column: "venue_name" },
        venue: { column: "venue" },
        venueAddress: { column: "venue_address" },
        startsAt: { column: "starts_at" },
        endsAt: { column: "ends_at" },
        recurrenceType: { column: "recurrence_type" },
        status: { column: "status" },
        shortDescription: { column: "short_description" },
        longDescription: { column: "long_description" },
      });
      if ("recurrenceType" in body) {
        sets.push("recurrence_rule = ?");
        params.push(JSON.stringify({ type: body.recurrenceType, weekdays: Array.isArray(body.weekdays) ? body.weekdays : [] }));
      }
      if (sets.length) {
        sets.push("updated_at = datetime('now')");
        const res = await db.execute(`UPDATE events SET ${sets.join(", ")} WHERE id = ?`, [...params, id]);
        if (!res.ok) return fail(db, res);
      }
      await recordAudit(db, "event.updated", "event", id, optStr(body.title) ?? id);
      const rows = await db.select("SELECT * FROM events WHERE id = ? LIMIT 1", [id]);
      return db.json({ ok: true, event: rows?.[0] ?? { id } });
    }
    if (method === "DELETE") {
      const res = await db.execute("DELETE FROM events WHERE id = ?", [id]);
      if (!res.ok) return fail(db, res);
      await recordAudit(db, "event.deleted", "event", id, id);
      return db.json({ ok: true, id });
    }
  }

  // ── 8. Themes (rate_card_themes) ──────────────────────────────────────────
  if (pathname === "/api/admin/themes" && method === "POST") {
    const body = await readJsonBody(request);
    const name = optStr(body?.name);
    if (!name) return db.json({ error: "name_required" }, 400);
    const slug = optStr(body?.code ?? body?.slug_name) ?? slugify(name);
    const id = newId("thm");
    const res = await db.execute(
      "INSERT INTO rate_card_themes (id, tenant_id, name, slug_name, button_style, border_options, button_color, text_color, accent_color, card_fill, font_family_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      [
        id,
        db.tenantId,
        name,
        slug,
        optStr(body?.button_style_code),
        optStr(body?.border_style_code),
        optStr(body?.button_color_code),
        optStr(body?.text_color_code),
        optStr(body?.accent_color_code),
        optStr(body?.card_fill_color_code),
        optStr(body?.font_pair_code),
      ],
    );
    if (!res.ok) return fail(db, res);
    await recordAudit(db, "theme.created", "rate_card_theme", id, name);
    return db.json({ ok: true, id, code: slug, name }, 201);
  }

  const themeMatch = pathname.match(/^\/api\/admin\/themes\/([^/]+)$/);
  if (themeMatch && !["lookups", "colors", "fonts", "font-pairs"].includes(themeMatch[1]) && method === "PATCH") {
    const codeOrId = decodeURIComponent(themeMatch[1]);
    const body = await readJsonBody(request);
    if (!body) return db.json({ error: "invalid_body" }, 400);
    const { sets, params } = mapColumnUpdates(body, {
      name: { column: "name" },
      button_style_code: { column: "button_style" },
      border_style_code: { column: "border_options" },
      button_color_code: { column: "button_color" },
      text_color_code: { column: "text_color" },
      accent_color_code: { column: "accent_color" },
      card_fill_color_code: { column: "card_fill" },
      font_pair_code: { column: "font_family_name" },
    });
    if (sets.length) {
      const res = await db.execute(
        `UPDATE rate_card_themes SET ${sets.join(", ")} WHERE id = ? OR slug_name = ?`,
        [...params, codeOrId, codeOrId],
      );
      if (!res.ok) return fail(db, res);
    }
    await recordAudit(db, "theme.updated", "rate_card_theme", codeOrId, optStr(body.name) ?? codeOrId);
    return db.json({ ok: true, code: codeOrId });
  }

  // ── 9. App Settings Registry (app_settings) ───────────────────────────────
  if (pathname === "/api/admin/app-settings") {
    if (method === "GET") {
      const rows = await db.select("SELECT * FROM app_settings ORDER BY group_name ASC, setting_key ASC");
      if (!rows || !rows.length) return null;
      return db.json({ items: rows });
    }
    if (method === "POST") {
      const body = await readJsonBody(request);
      const settingKey = optStr(body?.settingKey ?? body?.setting_key);
      if (!settingKey) return db.json({ error: "setting_key_required" }, 400);
      const id = newId("set");
      const res = await db.execute(
        "INSERT INTO app_settings (id, tenant_id, is_global, setting_key, group_name, portal_name, description, value_type, default_value, value, enabled, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))",
        [
          id,
          db.tenantId,
          boolInt(body?.isGlobal ?? body?.is_global, 1),
          settingKey,
          optStr(body?.groupName ?? body?.group_name) ?? "general",
          optStr(body?.portalName ?? body?.portal_name) ?? settingKey,
          optStr(body?.description),
          optStr(body?.valueType ?? body?.value_type) ?? "string",
          optStr(body?.defaultValue ?? body?.default_value),
          optStr(body?.value),
          boolInt(body?.enabled, 1),
        ],
      );
      if (!res.ok) return fail(db, res);
      const rows = await db.select("SELECT * FROM app_settings WHERE id = ? LIMIT 1", [id]);
      return db.json(rows?.[0] ?? { id, setting_key: settingKey }, 201);
    }
  }

  const appSettingMatch = pathname.match(/^\/api\/admin\/app-settings\/([^/]+)$/);
  if (appSettingMatch) {
    const id = decodeURIComponent(appSettingMatch[1]);
    if (method === "PATCH") {
      const body = await readJsonBody(request);
      if (!body) return db.json({ error: "invalid_body" }, 400);
      const { sets, params } = mapColumnUpdates(body, {
        portalName: { column: "portal_name" },
        portal_name: { column: "portal_name" },
        description: { column: "description" },
        value: { column: "value" },
        defaultValue: { column: "default_value" },
        enabled: { column: "enabled", type: "bool" },
        isGlobal: { column: "is_global", type: "bool" },
      });
      if (sets.length) {
        sets.push("updated_at = datetime('now')");
        const res = await db.execute(`UPDATE app_settings SET ${sets.join(", ")} WHERE id = ?`, [...params, id]);
        if (!res.ok) return fail(db, res);
      }
      const rows = await db.select("SELECT * FROM app_settings WHERE id = ? LIMIT 1", [id]);
      return db.json(rows?.[0] ?? { ok: true, id });
    }
    if (method === "DELETE") {
      const res = await db.execute("DELETE FROM app_settings WHERE id = ?", [id]);
      if (!res.ok) return fail(db, res);
      return db.json({ ok: true, id });
    }
  }

  if (pathname === "/api/admin/system-tenants" && method === "POST") {
    const body = await readJsonBody(request);
    if (!body) return db.json({ error: "invalid_body" }, 400);
    const name = optStr(body.name);
    const slugRaw = optStr(body.slug) ?? (name ? slugify(name) : null);
    const id = optStr(body.id) ?? slugRaw;
    if (!id || !slugRaw || !name) {
      return db.json({ error: "id, slug, and name are required" }, 400);
    }
    const res = await db.execute(
      "INSERT INTO tenants (id, slug, name, created_at) VALUES (?, ?, ?, datetime('now'))",
      [id, slugify(slugRaw), name],
    );
    if (!res.ok) return fail(db, res);
    await recordAudit(db, "tenant_created", "tenant", id, name);
    const rows = await db.select("SELECT id, slug, name, created_at FROM tenants WHERE id = ? LIMIT 1", [id]);
    return db.json(rows?.[0] ?? { id, slug: slugify(slugRaw), name }, 201);
  }

  const systemTenantMatch = pathname.match(/^\/api\/admin\/system-tenants\/([^/]+)$/);
  if (systemTenantMatch && method === "PATCH") {
    const id = decodeURIComponent(systemTenantMatch[1]);
    const body = await readJsonBody(request);
    if (!body) return db.json({ error: "invalid_body" }, 400);
    const { sets, params } = mapColumnUpdates(body, {
      name: { column: "name" },
      slug: { column: "slug" },
    });
    if (sets.length) {
      const res = await db.execute(`UPDATE tenants SET ${sets.join(", ")} WHERE id = ?`, [...params, id]);
      if (!res.ok) return fail(db, res);
      await recordAudit(db, "tenant_updated", "tenant", id, optStr(body.name) ?? id);
    }
    const rows = await db.select("SELECT id, slug, name, created_at FROM tenants WHERE id = ? LIMIT 1", [id]);
    return db.json(rows?.[0] ?? { ok: true, id });
  }

  return null;
}
