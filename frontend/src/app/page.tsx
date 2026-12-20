"use client";

import { useEffect, useState } from "react";

interface Summary {
  period: string;
  scope1_tonnes: number;
  scope2_tonnes: number;
  scope3_tonnes: number;
  total_tonnes: number;
}

export default function EcoTrackDashboard() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [activities, setActivities] = useState<any[]>([]);
  const [renPct, setRenPct] = useState(40);
  const [evPct, setEvPct] = useState(25);
  const [abated, setAbated] = useState<number | null>(null);

  useEffect(() => {
    fetch("http://localhost:8104/api/v1/inventory/")
      .then((r) => r.json())
      .then((d) => {
        setSummary(d.summary);
        setActivities(d.activities || []);
      })
      .catch(() => {});
  }, []);

  const previewAbatement = () => {
    if (!summary) return;
    const est = summary.scope2_tonnes * (renPct / 100) + summary.scope1_tonnes * 0.4 * (evPct / 100);
    setAbated(Math.round(est * 1000) / 1000);
  };

  return (
    <main style={{ maxWidth: 1180, margin: "0 auto", padding: "1.5rem" }}>
      <header style={{ borderBottom: "1px solid #22352f", paddingBottom: "0.75rem", marginBottom: "1.25rem" }}>
        <h1 style={{ margin: 0, fontSize: "1.4rem", color: "#34d399" }}>EcoTrack — Carbon Accounting</h1>
        <p style={{ margin: "0.25rem 0 0", color: "#93b2a8" }}>
          Auditable Scope 1, 2 &amp; 3 GHG Inventory ({summary?.period || "FY2026-Q1"})
        </p>
      </header>

      {summary && (
        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "0.85rem" }}>
          {[
            ["Total Emissions", `${summary.total_tonnes} tCO2e`],
            ["Scope 1 (Direct)", `${summary.scope1_tonnes} tCO2e`],
            ["Scope 2 (Electricity)", `${summary.scope2_tonnes} tCO2e`],
            ["Scope 3 (Value Chain)", `${summary.scope3_tonnes} tCO2e`],
          ].map(([label, val]) => (
            <article key={label} style={{ background: "#121d1a", border: "1px solid #22352f", borderRadius: 10, padding: "1rem" }}>
              <div style={{ fontSize: "0.82rem", color: "#93b2a8" }}>{label}</div>
              <div style={{ fontSize: "1.55rem", fontWeight: 800, marginTop: "0.25rem" }}>{val}</div>
            </article>
          ))}
        </section>
      )}

      <section style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginTop: "1.25rem" }}>
        <div style={{ background: "#121d1a", border: "1px solid #22352f", borderRadius: 10, padding: "1rem" }}>
          <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>Reduction Scenario Modeler</h2>
          <label style={{ display: "block", marginBottom: "0.6rem" }}>
            Renewable Electricity Shift ({renPct}%)
            <input type="range" min={0} max={100} value={renPct} onChange={(e) => setRenPct(Number(e.target.value))} style={{ width: "100%" }} />
          </label>
          <label style={{ display: "block", marginBottom: "0.75rem" }}>
            Fleet Electrification ({evPct}%)
            <input type="range" min={0} max={100} value={evPct} onChange={(e) => setEvPct(Number(e.target.value))} style={{ width: "100%" }} />
          </label>
          <button onClick={previewAbatement} style={{ background: "#34d399", color: "#052016", border: "none", padding: "0.5rem 1rem", borderRadius: 8, fontWeight: 700, cursor: "pointer" }}>
            Calculate Abatement
          </button>
          {abated !== null && <p style={{ color: "#34d399", fontWeight: 700 }}>Projected Abatement: {abated} tCO2e</p>}
        </div>

        <div style={{ background: "#121d1a", border: "1px solid #22352f", borderRadius: 10, padding: "1rem" }}>
          <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>Auditable Activity Ledger</h2>
          <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "0.5rem" }}>
            {activities.map((a) => (
              <li key={a.id} style={{ background: "#182722", padding: "0.6rem", borderRadius: 8 }}>
                <strong>{a.facility}</strong> · {a.factor__category} (Scope {a.factor__scope})
                <div style={{ fontSize: "0.82rem", color: "#93b2a8" }}>
                  {a.quantity} {a.factor__unit} → {a.co2e_kg} kg CO2e · Evidence: {a.evidence_ref || "N/A"}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}
