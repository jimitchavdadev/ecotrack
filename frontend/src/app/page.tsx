"use client";

import { useCallback, useEffect, useState } from "react";
import ActivityPanel from "../components/ActivityPanel";
import AuthBar from "../components/AuthBar";
import ReferenceModals from "../components/ReferenceModals";
import ScenarioPanel from "../components/ScenarioPanel";
import { downloadReport, fetchInventory, fetchMe } from "../lib/api";
import type { AuthUser, InventoryResponse } from "../lib/types";

export default function EcoTrackDashboard() {
  const [data, setData] = useState<InventoryResponse | null>(null);
  const [periodId, setPeriodId] = useState<number | null>(null);
  const [scope, setScope] = useState("");
  const [category, setCategory] = useState("");
  const [query, setQuery] = useState("");
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ text: string; isError: boolean } | null>(null);
  const [modal, setModal] = useState<"none" | "period" | "factors">("none");

  const showNotice = useCallback((text: string, isError = false) => {
    setNotice({ text, isError });
  }, []);

  const loadInventory = useCallback(async (overridePeriod?: number | null) => {
    try {
      const pid = overridePeriod !== undefined ? overridePeriod : periodId;
      const res = await fetchInventory({ periodId: pid, scope, category, q: query });
      setData(res);
      if (pid === null) setPeriodId(res.active_period_id);
    } catch (err) {
      showNotice(err instanceof Error ? err.message : "Failed to load inventory.", true);
    } finally {
      setLoading(false);
    }
  }, [periodId, scope, category, query, showNotice]);

  useEffect(() => {
    const token = localStorage.getItem("ecotrack_token");
    if (!token) return;
    fetchMe(token)
      .then((me) => setUser({ username: me.username, token }))
      .catch(() => {
        localStorage.removeItem("ecotrack_token");
        localStorage.removeItem("ecotrack_user");
      });
  }, []);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  const handleExport = async (kind: "csv" | "pdf") => {
    if (!user || !data) {
      showNotice("Sign in to export CSV or PDF audit reports.", true);
      return;
    }
    try {
      await downloadReport(kind, data.active_period_id, user.token);
      showNotice(`Downloaded ${kind.toUpperCase()} report for ${data.summary.period}.`);
    } catch (err) {
      showNotice(err instanceof Error ? err.message : "Export failed.", true);
    }
  };

  const summary = data?.summary ?? null;

  return (
    <main id="main-content" className="container">
      <AuthBar
        user={user}
        periodName={summary?.period || "FY2026-Q1"}
        onAuthChange={setUser}
        onNotice={showNotice}
      />

      <section className="card toolbar" style={{ marginBottom: "1rem" }} aria-label="Reporting Controls">
        <div className="row">
          <label style={{ fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "0.45rem" }}>
            Period:
            <select
              aria-label="Reporting Period"
              className="input"
              style={{ width: "auto" }}
              value={periodId ?? data?.active_period_id ?? ""}
              onChange={(e) => setPeriodId(Number(e.target.value))}
            >
              {(data?.periods || []).map((p) => (
                <option key={p.id} value={p.id}>{p.name} ({p.status})</option>
              ))}
            </select>
          </label>
          {user && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setModal("period")}>
              + New Period
            </button>
          )}
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setModal("factors")}>
            Emission Factors ({data?.factors.length ?? 0})
          </button>
        </div>

        <div className="row">
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleExport("csv")}>
            Export CSV
          </button>
          <button type="button" className="btn btn-sm" onClick={() => handleExport("pdf")}>
            Export PDF Report
          </button>
        </div>
      </section>

      {notice && (
        <div className={notice.isError ? "alert-error" : "alert-ok"} role="status" aria-live="polite">
          {notice.text}
        </div>
      )}

      {loading && !summary ? (
        <p style={{ color: "var(--muted)" }}>Loading GHG inventory...</p>
      ) : summary && (
        <section className="kpi-grid" aria-label="Emissions Summary">
          {[
            ["Total Emissions", `${summary.total_tonnes} tCO2e`],
            ["Scope 1 (Direct)", `${summary.scope1_tonnes} tCO2e`],
            ["Scope 2 (Electricity)", `${summary.scope2_tonnes} tCO2e`],
            ["Scope 3 (Value Chain)", `${summary.scope3_tonnes} tCO2e`],
          ].map(([label, val]) => (
            <article key={label} className="card">
              <div style={{ fontSize: "0.82rem", color: "var(--muted)" }}>{label}</div>
              <div style={{ fontSize: "1.5rem", fontWeight: 800, marginTop: "0.25rem" }}>{val}</div>
            </article>
          ))}
        </section>
      )}

      <div className="main-grid">
        <ScenarioPanel
          summary={summary}
          scenarios={data?.scenarios || []}
          user={user}
          onRefresh={() => loadInventory()}
          onNotice={showNotice}
        />
        <ActivityPanel
          periodId={data?.active_period_id ?? null}
          periodStatus={summary?.status || "open"}
          activities={data?.activities || []}
          totalActivities={data?.total_activities ?? 0}
          factors={data?.factors || []}
          user={user}
          scopeFilter={scope}
          categoryFilter={category}
          searchQuery={query}
          onFilterChange={(next) => {
            if (next.scope !== undefined) setScope(next.scope);
            if (next.category !== undefined) setCategory(next.category);
            if (next.q !== undefined) setQuery(next.q);
          }}
          onRefresh={() => loadInventory()}
          onNotice={showNotice}
        />
      </div>

      <ReferenceModals
        modal={modal}
        factors={data?.factors || []}
        user={user}
        onClose={() => setModal("none")}
        onPeriodCreated={async (pid) => { setPeriodId(pid); await loadInventory(pid); }}
        onRefresh={() => loadInventory()}
        onNotice={showNotice}
      />
    </main>
  );
}
