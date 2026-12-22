import type { EmissionFactor, InventoryResponse, ReductionScenario, ReportingPeriod } from "./types";

export function getApiBase(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (configured) return configured.replace(/\/$/, "");
  if (typeof window !== "undefined") {
    const host = window.location.hostname || "localhost";
    return `http://${host}:8104/api/v1`;
  }
  return "http://localhost:8104/api/v1";
}

function extractError(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== "object") return fallback;
  const obj = payload as Record<string, unknown>;
  if (typeof obj.detail === "string") {
    if (Array.isArray(obj.errors) && obj.errors.length > 0) {
      const first = obj.errors[0] as Record<string, unknown>;
      return `${obj.detail} Row ${first.row ?? "?"}: ${first.error ?? ""}`;
    }
    return obj.detail;
  }
  const parts: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    if (Array.isArray(v) && v.length > 0) parts.push(`${k}: ${String(v[0])}`);
    else if (typeof v === "string") parts.push(`${k}: ${v}`);
  }
  return parts.length > 0 ? parts.join(" | ") : fallback;
}

async function apiFetch<T>(path: string, options: RequestInit = {}, token?: string | null): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (token) headers.set("Authorization", `Token ${token}`);
  if (!(options.body instanceof FormData) && options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const res = await fetch(`${getApiBase()}${path}`, { ...options, headers });
  if (!res.ok) {
    let data: unknown = null;
    try { data = await res.json(); } catch { /* ignore */ }
    throw new Error(extractError(data, `Request failed (${res.status})`));
  }
  return res.json() as Promise<T>;
}

export async function fetchInventory(params: {
  periodId?: number | null;
  scope?: string;
  category?: string;
  q?: string;
}): Promise<InventoryResponse> {
  const qs = new URLSearchParams();
  if (params.periodId) qs.set("period", String(params.periodId));
  if (params.scope) qs.set("scope", params.scope);
  if (params.category) qs.set("category", params.category);
  if (params.q) qs.set("q", params.q);
  const query = qs.toString();
  return apiFetch<InventoryResponse>(`/inventory/${query ? `?${query}` : ""}`);
}

export const loginUser = (username: string, password: string) =>
  apiFetch<{ token: string; username: string }>("/auth/login/", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });

export const registerUser = (username: string, email: string, password: string) =>
  apiFetch<{ token: string; username: string }>("/auth/register/", {
    method: "POST",
    body: JSON.stringify({ username, email, password }),
  });

export const logoutUser = (token: string) =>
  apiFetch<{ detail: string }>("/auth/logout/", { method: "POST" }, token);

export const fetchMe = (token: string) =>
  apiFetch<{ username: string; email: string }>("/auth/me/", {}, token);

export const createActivity = (
  payload: { period_id: number; factor_id: number; facility: string; quantity: number; evidence_ref: string },
  token: string
) => apiFetch("/activities/", { method: "POST", body: JSON.stringify(payload) }, token);

export const deleteActivity = (id: number, token: string) =>
  apiFetch(`/activities/${id}/`, { method: "DELETE" }, token);

export const importCsvText = (periodId: number, csv: string, token: string) =>
  apiFetch<{ imported: number }>("/activities/import/", {
    method: "POST",
    body: JSON.stringify({ period_id: periodId, csv }),
  }, token);

export const importCsvFile = (periodId: number, file: File, token: string) => {
  const form = new FormData();
  form.append("period_id", String(periodId));
  form.append("file", file);
  return apiFetch<{ imported: number }>("/activities/import/", { method: "POST", body: form }, token);
};

export const simulateScenario = (
  payload: { period_id: number; name: string; renewable_shift_pct: number; fleet_electrification_pct: number },
  token: string
) => apiFetch<ReductionScenario>("/scenarios/simulate/", { method: "POST", body: JSON.stringify(payload) }, token);

export const deleteScenario = (id: number, token: string) =>
  apiFetch(`/scenarios/${id}/`, { method: "DELETE" }, token);

export const createPeriod = (
  payload: { name: string; start_date: string; end_date: string; status: string },
  token: string
) => apiFetch<ReportingPeriod>("/periods/", { method: "POST", body: JSON.stringify(payload) }, token);

export const createFactor = (
  payload: { category: string; scope: number; unit: string; kg_co2e_per_unit: number; source_standard: string; version: string },
  token: string
) => apiFetch<EmissionFactor>("/factors/", { method: "POST", body: JSON.stringify(payload) }, token);

export async function downloadReport(kind: "csv" | "pdf", periodId: number, token: string): Promise<void> {
  const res = await fetch(`${getApiBase()}/inventory/export/${kind}/?period=${periodId}`, {
    headers: { Authorization: `Token ${token}` },
  });
  if (!res.ok) {
    let data: unknown = null;
    try { data = await res.json(); } catch { /* ignore */ }
    throw new Error(extractError(data, `Export failed (${res.status})`));
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = kind === "csv" ? `ecotrack-period-${periodId}.csv` : `ecotrack-period-${periodId}-audit-report.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
