"use client";

import { FormEvent, useState } from "react";
import { deleteScenario, simulateScenario } from "../lib/api";
import type { AuthUser, ReductionScenario, Summary } from "../lib/types";

interface Props {
  summary: Summary | null;
  scenarios: ReductionScenario[];
  user: AuthUser | null;
  onRefresh: () => Promise<void>;
  onNotice: (msg: string, isError?: boolean) => void;
}

export default function ScenarioPanel({ summary, scenarios, user, onRefresh, onNotice }: Props) {
  const [name, setName] = useState("2030 Solar & EV Pathway");
  const [renPct, setRenPct] = useState(40);
  const [evPct, setEvPct] = useState(25);
  const [previewAbated, setPreviewAbated] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const calcLocal = () => {
    if (!summary) return 0;
    const est = summary.scope2_tonnes * (renPct / 100) + summary.scope1_tonnes * 0.4 * (evPct / 100);
    return Math.round(est * 1000) / 1000;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const est = calcLocal();
    setPreviewAbated(est);
    if (!user || !summary) {
      onNotice("Preview calculated locally. Sign in to persist scenarios to the database.");
      return;
    }
    setBusy(true);
    try {
      const saved = await simulateScenario({
        period_id: summary.period_id,
        name: name.trim() || "Net-Zero Pathway",
        renewable_shift_pct: renPct,
        fleet_electrification_pct: evPct,
      }, user.token);
      setPreviewAbated(saved.abated_tonnes);
      await onRefresh();
      onNotice(`Saved scenario "${saved.name}" (${saved.abated_tonnes} tCO2e abated).`);
    } catch (err) {
      onNotice(err instanceof Error ? err.message : "Failed to save scenario.", true);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!user) return;
    setBusy(true);
    try {
      await deleteScenario(id, user.token);
      await onRefresh();
      onNotice("Scenario deleted.");
    } catch (err) {
      onNotice(err instanceof Error ? err.message : "Failed to delete scenario.", true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card" aria-labelledby="scenario-heading">
      <h2 id="scenario-heading" style={{ marginTop: 0, fontSize: "1.05rem" }}>Reduction Scenario Modeler</h2>
      <form onSubmit={handleSubmit}>
        <label style={{ display: "block", marginBottom: "0.65rem", fontSize: "0.86rem" }}>
          Scenario Name
          <input className="input" type="text" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} required />
        </label>
        <label style={{ display: "block", marginBottom: "0.6rem", fontSize: "0.86rem" }}>
          Renewable Electricity Shift ({renPct}%)
          <input type="range" min={0} max={100} value={renPct} onChange={(e) => setRenPct(Number(e.target.value))} style={{ width: "100%" }} />
        </label>
        <label style={{ display: "block", marginBottom: "0.75rem", fontSize: "0.86rem" }}>
          Fleet Electrification ({evPct}%)
          <input type="range" min={0} max={100} value={evPct} onChange={(e) => setEvPct(Number(e.target.value))} style={{ width: "100%" }} />
        </label>
        <button type="submit" className="btn" disabled={busy || !summary}>
          {busy ? "Saving..." : user ? "Calculate & Save Scenario" : "Calculate Abatement"}
        </button>
      </form>

      {previewAbated !== null && (
        <p style={{ color: "var(--accent)", fontWeight: 700, marginBottom: "0.5rem" }}>
          Projected Abatement: {previewAbated} tCO2e
        </p>
      )}

      <div style={{ marginTop: "1rem", borderTop: "1px solid var(--border)", paddingTop: "0.75rem" }}>
        <h3 style={{ margin: "0 0 0.5rem", fontSize: "0.92rem", color: "var(--muted)" }}>
          Saved Scenarios ({scenarios.length})
        </h3>
        {scenarios.length === 0 ? (
          <p style={{ margin: 0, fontSize: "0.84rem", color: "var(--muted)" }}>No scenarios saved for this period yet.</p>
        ) : (
          <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "0.5rem" }}>
            {scenarios.map((sc) => (
              <li key={sc.id} className="subcard toolbar">
                <div>
                  <strong style={{ fontSize: "0.88rem" }}>{sc.name}</strong>
                  <div style={{ fontSize: "0.78rem", color: "var(--muted)" }}>
                    Ren {sc.renewable_shift_pct}% · EV {sc.fleet_electrification_pct}% → {sc.projected_tonnes} tCO2e (abated {sc.abated_tonnes} t)
                  </div>
                </div>
                {user && (
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(sc.id)} aria-label={`Delete scenario ${sc.name}`}>
                    Delete
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
