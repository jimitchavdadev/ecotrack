"use client";

import { FormEvent, useState } from "react";
import { createFactor, createPeriod } from "../lib/api";
import type { AuthUser, EmissionFactor } from "../lib/types";

interface Props {
  modal: "none" | "period" | "factors";
  factors: EmissionFactor[];
  user: AuthUser | null;
  onClose: () => void;
  onPeriodCreated: (periodId: number) => Promise<void>;
  onRefresh: () => Promise<void>;
  onNotice: (msg: string, isError?: boolean) => void;
}

export default function ReferenceModals({ modal, factors, user, onClose, onPeriodCreated, onRefresh, onNotice }: Props) {
  const [pName, setPName] = useState("");
  const [startDate, setStartDate] = useState("2026-04-01");
  const [endDate, setEndDate] = useState("2026-06-30");
  const [pStatus, setPStatus] = useState("open");

  const [category, setCategory] = useState("");
  const [scope, setScope] = useState("1");
  const [unit, setUnit] = useState("");
  const [rate, setRate] = useState("");
  const [standard, setStandard] = useState("GHG Protocol / EPA 2025");
  const [version, setVersion] = useState("v2026.1");
  const [busy, setBusy] = useState(false);

  if (modal === "none") return null;

  const submitPeriod = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    try {
      const created = await createPeriod({ name: pName.trim(), start_date: startDate, end_date: endDate, status: pStatus }, user.token);
      setPName("");
      await onPeriodCreated(created.id);
      onClose();
      onNotice(`Created reporting period "${created.name}".`);
    } catch (err) {
      onNotice(err instanceof Error ? err.message : "Failed to create period.", true);
    } finally {
      setBusy(false);
    }
  };

  const submitFactor = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    try {
      const created = await createFactor({
        category: category.trim(),
        scope: Number(scope),
        unit: unit.trim(),
        kg_co2e_per_unit: Number(rate),
        source_standard: standard.trim(),
        version: version.trim(),
      }, user.token);
      setCategory("");
      setUnit("");
      setRate("");
      await onRefresh();
      onNotice(`Added emission factor "${created.category}" (${created.version}).`);
    } catch (err) {
      onNotice(err instanceof Error ? err.message : "Failed to add factor.", true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div role="dialog" aria-modal="true" aria-label={modal === "period" ? "Create Reporting Period" : "Emission Factors Registry"} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.72)", display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem", zIndex: 50 }}>
      <div className="card" style={{ maxWidth: 680, width: "100%", maxHeight: "88vh", overflowY: "auto" }}>
        <div className="toolbar" style={{ marginBottom: "0.75rem" }}>
          <h2 style={{ margin: 0, fontSize: "1.1rem" }}>
            {modal === "period" ? "New Reporting Period" : "Versioned Emission Factors"}
          </h2>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>Close</button>
        </div>

        {modal === "period" ? (
          <form onSubmit={submitPeriod} style={{ display: "grid", gap: "0.65rem" }}>
            <label style={{ fontSize: "0.85rem" }}>Period Name<input className="input" required value={pName} onChange={(e) => setPName(e.target.value)} placeholder="FY2026-Q2" /></label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.6rem" }}>
              <label style={{ fontSize: "0.85rem" }}>Start Date<input className="input" type="date" required value={startDate} onChange={(e) => setStartDate(e.target.value)} /></label>
              <label style={{ fontSize: "0.85rem" }}>End Date<input className="input" type="date" required value={endDate} onChange={(e) => setEndDate(e.target.value)} /></label>
            </div>
            <label style={{ fontSize: "0.85rem" }}>Status
              <select className="input" value={pStatus} onChange={(e) => setPStatus(e.target.value)}>
                <option value="open">Open</option>
                <option value="closed">Closed</option>
                <option value="verified">Verified</option>
              </select>
            </label>
            <button type="submit" className="btn" disabled={busy || !user}>{busy ? "Creating..." : "Create Period"}</button>
          </form>
        ) : (
          <div>
            <ul style={{ listStyle: "none", padding: 0, margin: "0 0 1rem", display: "grid", gap: "0.45rem" }}>
              {factors.map((f) => (
                <li key={f.id} className="subcard toolbar">
                  <span><strong>{f.category}</strong> (Scope {f.scope}) · {f.kg_co2e_per_unit} kg CO2e / {f.unit}</span>
                  <span className="badge">{f.version}</span>
                </li>
              ))}
            </ul>
            {user && (
              <form onSubmit={submitFactor} className="subcard" style={{ display: "grid", gap: "0.55rem" }}>
                <strong>Add Emission Factor</strong>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: "0.5rem" }}>
                  <label style={{ fontSize: "0.8rem" }}>Category<input className="input" required value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Diesel Fleet" /></label>
                  <label style={{ fontSize: "0.8rem" }}>Scope
                    <select className="input" value={scope} onChange={(e) => setScope(e.target.value)}>
                      <option value="1">Scope 1</option><option value="2">Scope 2</option><option value="3">Scope 3</option>
                    </select>
                  </label>
                  <label style={{ fontSize: "0.8rem" }}>Unit<input className="input" required value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="liters" /></label>
                  <label style={{ fontSize: "0.8rem" }}>kg CO2e/unit<input className="input" type="number" step="any" min="0.0001" required value={rate} onChange={(e) => setRate(e.target.value)} placeholder="2.68" /></label>
                  <label style={{ fontSize: "0.8rem" }}>Standard<input className="input" value={standard} onChange={(e) => setStandard(e.target.value)} /></label>
                  <label style={{ fontSize: "0.8rem" }}>Version<input className="input" value={version} onChange={(e) => setVersion(e.target.value)} /></label>
                </div>
                <button type="submit" className="btn btn-sm" disabled={busy}>Add Factor</button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
