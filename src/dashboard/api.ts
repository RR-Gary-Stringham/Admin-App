export type QueryParams = Record<string, string | number | boolean | null | undefined>;

export class DashboardApiError extends Error {
  status: number;
  code: string | null;

  constructor(message: string, status: number, code: string | null = null) {
    super(message);
    this.name = "DashboardApiError";
    this.status = status;
    this.code = code;
  }
}

export interface DashboardApi {
  get<T = unknown>(path: string, params?: QueryParams): Promise<T>;
  post<T = unknown>(path: string, body?: unknown): Promise<T>;
  put<T = unknown>(path: string, body?: unknown): Promise<T>;
  patch<T = unknown>(path: string, body?: unknown): Promise<T>;
  delete<T = unknown>(path: string): Promise<T>;
  del<T = unknown>(path: string): Promise<T>;
  getAdminAmenities<T = unknown>(): Promise<T[]>;
  getAdminMediaPage<T = unknown>(params?: QueryParams): Promise<{ items: T[]; nextCursor: string | null; hasMore: boolean }>;
  getAdminMediaItem<T = unknown>(id: string): Promise<T>;
  createAdminMedia<T = unknown>(body: unknown): Promise<T>;
  replaceAdminMediaVersion<T = unknown>(id: string, body: unknown): Promise<T>;
  retireAdminMedia<T = unknown>(id: string, body?: unknown): Promise<T>;
  createEditorItem<T = unknown>(body: unknown): Promise<T>;
  saveEditorDraft<T = unknown>(itemId: string, body: unknown): Promise<T>;
  publishEditorItem<T = unknown>(itemId: string): Promise<T>;
}

function buildUrl(path: string, params?: QueryParams, locationId?: string): string {
  const [basePath, existingQuery] = path.split("?");
  const search = new URLSearchParams(existingQuery ?? "");
  if (locationId && !search.has("locationId") && !search.has("location")) {
    search.set("locationId", locationId);
  }
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== "") {
        search.set(key, String(value));
      }
    }
  }
  const qs = search.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

async function requestJson<T>(
  method: string,
  url: string,
  body?: unknown,
): Promise<T> {
  const headers: Record<string, string> = {
    accept: "application/json",
  };
  let payload: string | undefined;
  if (body !== undefined) {
    headers["content-type"] = "application/json";
    payload = JSON.stringify(body);
  }
  const response = await fetch(url, {
    method,
    headers,
    body: payload,
    credentials: "same-origin",
    cache: "no-store",
  });
  const text = await response.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = { message: text };
    }
  }
  if (!response.ok) {
    const rec = parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {};
    const code = typeof rec.error === "string" ? rec.error : null;
    const message =
      (typeof rec.message === "string" && rec.message) ||
      code ||
      `Request failed (${response.status})`;
    throw new DashboardApiError(message, response.status, code);
  }
  return parsed as T;
}

export function createDashboardApi(options?: { locationId?: string }): DashboardApi {
  const locationId = options?.locationId;

  const get = <T = unknown>(path: string, params?: QueryParams) =>
    requestJson<T>("GET", buildUrl(path, params, locationId));
  const post = <T = unknown>(path: string, body?: unknown) =>
    requestJson<T>("POST", buildUrl(path, undefined, locationId), body);
  const put = <T = unknown>(path: string, body?: unknown) =>
    requestJson<T>("PUT", buildUrl(path, undefined, locationId), body);
  const patch = <T = unknown>(path: string, body?: unknown) =>
    requestJson<T>("PATCH", buildUrl(path, undefined, locationId), body);
  const del = <T = unknown>(path: string) =>
    requestJson<T>("DELETE", buildUrl(path, undefined, locationId));

  return {
    get,
    post,
    put,
    patch,
    delete: del,
    del,
    async getAdminAmenities<T = unknown>() {
      const res = await get<{ items?: T[] } | T[]>("/api/admin/amenities-features");
      if (Array.isArray(res)) return res;
      return Array.isArray(res?.items) ? res.items : [];
    },
    getAdminMediaPage<T = unknown>(params?: QueryParams) {
      return get<{ items: T[]; nextCursor: string | null; hasMore: boolean }>("/api/admin/media", params);
    },
    getAdminMediaItem<T = unknown>(id: string) {
      return get<T>(`/api/admin/media/${encodeURIComponent(id)}`);
    },
    createAdminMedia<T = unknown>(body: unknown) {
      return post<T>("/api/admin/media", body);
    },
    replaceAdminMediaVersion<T = unknown>(id: string, body: unknown) {
      return post<T>(`/api/admin/media/${encodeURIComponent(id)}/versions`, body);
    },
    retireAdminMedia<T = unknown>(id: string, body?: unknown) {
      return post<T>(`/api/admin/media/${encodeURIComponent(id)}/retire`, body);
    },
    createEditorItem<T = unknown>(body: unknown) {
      return post<T>("/api/content/editor/items", body);
    },
    saveEditorDraft<T = unknown>(itemId: string, body: unknown) {
      return patch<T>(`/api/content/editor/items/${encodeURIComponent(itemId)}`, body);
    },
    publishEditorItem<T = unknown>(itemId: string) {
      return post<T>(`/api/content/editor/items/${encodeURIComponent(itemId)}/publish`, {});
    },
  };
}
