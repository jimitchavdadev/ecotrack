"use client";

import { FormEvent, useState } from "react";
import { createActivity, deleteActivity, importCsvFile, importCsvText } from "../lib/api";
import type { ActivityRecord, AuthUser, EmissionFactor } from "../lib/types";

interface Props {
  periodId: number | null;
  periodStatus: string;
  activities: ActivityRecord[];
  totalActivities: number;
  factors: EmissionFactor[];
  user: AuthUser | null;
  scopeFilter: string;
  categoryFilter: string;
  searchQuery: string;
  onFilterChange: (next: { scope?: string; category?: string; q?: string }) => void;
  onRefresh: () => Promise<void>;
  onNotice: (msg: string, isError?: boolean) => void;
}

const SAMPLE_CSV = "facility,category,quantity,evidence_ref\nWarehouse North,Grid Electricity,12500,meter-mar-2026.csv\n";

export default function ActivityPanel(props: Props) {
  const { periodId, periodStatus, activities, totalActivities, factors, user, scopeFilter, categoryFilter, searchQuery, onFilterChange, onRefresh, onNotice } = props;
  const [drawer, setDrawer] = useState<"none" | "add" | "csv">("none");
  const [facility, setFacility] = useState("");
  const [factorId, setFactorId] = useState<number>(factors[0]?.id || 0);
  const [quantity, setQuantity] = useState("");
  const [evidenceRef, setEvidenceRef] = useState("");
  const [csvText, setCsvText] = useState("");
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  const isLocked = periodStatus !== "open";
  const uniqueCategories = Array.from(new Set(factors.map((f) => f.category)));
  const selectedFactorId = factors.some((f) => f.id === factorId) ? factorId : (factors[0]?.id || 0);

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !periodId || !selectedFactorId) return;
    setBusy(true);
    try {
      await createActivity({ period_id: periodId, factor_id: selectedFactorId, facility: facility.trim(), quantity: Number(quantity), evidence_ref: evidenceRef.trim() }, user.token);
      setFacility("");
      setQuantity("");
      setEvidenceRef("");
      setDrawer("none");
      await onRefresh();
      onNotice("Activity record logged.");
    } catch (err) {
      onNotice(err instanceof Error ? err.message : "Failed to log activity.", true);
    } finally {
      setBusy(false);
    }
  };

  const handleImport = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !periodId) return;
    setBusy(true);
    try {
      const res = csvFile ? await importCsvFile(periodId, csvFile, user.token) : await importCsvText(periodId, csvText, user.token);
      setCsvText("");
      setCsvFile(null);
      setDrawer("none");
      await onRefresh();
      onNotice(`Imported ${res.imported} activity record(s) from CSV.`);
    } catch (err) {
      onNotice(err instanceof Error ? err.message : "CSV import failed.", true);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!user) return;
    setBusy(true);
    try {
      await deleteActivity(id, user.token);
      await onRefresh();
      onNotice("Activity record deleted.");
    } catch (err) {
      onNotice(err instanceof Error ? err.message : "Delete failed.", true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card" aria-labelledby="ledger-heading">
      <div className="toolbar" style={{ marginBottom: "0.75rem" }}>
        <h2 id="ledger-heading" style={{ margin: 0, fontSize: "1.05rem" }}>Auditable Activity Ledger ({totalActivities})</h2>
        {user && !isLocked && (
          <div className="row">
            <button type="button" className="btn btn-sm" onClick={() => setDrawer(drawer === "add" ? "none" : "add")}>+ Log Activity</button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setDrawer(drawer === "csv" ? "none" : "csv")}>Import CSV</button>
          </div>
        )}
      </div>

      {drawer === "add" && user && (
        <form onSubmit={handleAdd} className="subcard" style={{ marginBottom: "0.85rem" }} aria-label="Log Activity Form">
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(155px, 1fr))", gap: "0.55rem" }}>
            <label style={{ fontSize: "0.82rem" }}>Facility<input className="input" required value={facility} onChange={(e) => setFacility(e.target.value)} placeholder="Plant B" /></label>
            <label style={{ fontSize: "0.82rem" }}>Emission Factor
              <select className="input" value={selectedFactorId} onChange={(e) => setFactorId(Number(e.target.value))}>
                {factors.map((f) => <option key={f.id} value={f.id}>{f.category} (S{f.scope}, {f.unit})</option>)}
              </select>
            </label>
            <label style={{ fontSize: "0.82rem" }}>Quantity<input className="input" type="number" step="any" min="0.001" required value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="1500" /></label>
            <label style={{ fontSize: "0.82rem" }}>Evidence Ref<input className="input" value={evidenceRef} onChange={(e) => setEvidenceRef(e.target.value)} placeholder="invoice-mar.pdf" /></label>
          </div>
          <div className="row" style={{ marginTop: "0.6rem" }}>
            <button type="submit" className="btn btn-sm" disabled={busy}>Save Activity</button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setDrawer("none")}>Cancel</button>
          </div>
        </form>
      )}

      {drawer === "csv" && user && (
        <form onSubmit={handleImport} className="subcard" style={{ marginBottom: "0.85rem" }} aria-label="Import CSV Form">
          <label style={{ display: "block", fontSize: "0.82rem", marginBottom: "0.5rem" }}>
            Upload CSV File (columns: facility, category, quantity, evidence_ref)
            <input className="input" type="file" accept=".csv,text/csv" onChange={(e) => setCsvFile(e.target.files?.[0] || null)} />
          </label>
          <label style={{ display: "block", fontSize: "0.82rem", marginBottom: "0.5rem" }}>
            Or Paste CSV Rows
            <textarea className="input" rows={3} value={csvText} onChange={(e) => setCsvText(e.target.value)} placeholder={SAMPLE_CSV} />
          </label>
          <div className="row">
            <button type="submit" className="btn btn-sm" disabled={busy || (!csvFile && !csvText.trim())}>Upload &amp; Import</button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setCsvFile(null); setCsvText(SAMPLE_CSV); }}>Load Sample</button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setDrawer("none")}>Cancel</button>
          </div>
        </form>
      )}

      <div className="row" style={{ marginBottom: "0.75rem" }}>
        {["", "1", "2", "3"].map((sc) => (
          <button key={sc || "all"} type="button" className={`btn btn-sm ${scopeFilter === sc ? "" : "btn-secondary"}`} onClick={() => onFilterChange({ scope: sc })}>
            {sc ? `Scope ${sc}` : "All Scopes"}
          </button>
        ))}
        <select aria-label="Filter by category" className="input" style={{ width: "auto", minWidth: 150 }} value={categoryFilter} onChange={(e) => onFilterChange({ category: e.target.value })}>
          <option value="">All Categories</option>
          {uniqueCategories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <input aria-label="Search activities" className="input" style={{ flex: 1, minWidth: 140 }} value={searchQuery} onChange={(e) => onFilterChange({ q: e.target.value })} placeholder="Search facility or evidence..." />
      </div>

      {activities.length === 0 ? (
        <p style={{ color: "var(--muted)", fontSize: "0.88rem", margin: "0.5rem 0" }}>No activity records match the current filters.</p>
      ) : (
        <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "0.5rem" }}>
          {activities.map((a) => (
            <li key={a.id} className="subcard toolbar">
              <div>
                <strong>{a.facility}</strong> · {a.factor__category} <span className="badge">Scope {a.factor__scope}</span>
                <div style={{ fontSize: "0.82rem", color: "var(--muted)", marginTop: "0.2rem" }}>
                  {a.quantity} {a.factor__unit} → {a.co2e_kg} kg CO2e · Evidence: {a.evidence_ref || "N/A"}
                </div>
              </div>
              {user && !isLocked && (
                <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(a.id)} aria-label={`Delete activity ${a.facility}`}>
                  Delete
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
