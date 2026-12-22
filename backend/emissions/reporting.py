"""CSV and WeasyPrint PDF audit report generation for EcoTrack."""

import csv
import html
import io
from datetime import datetime, timezone
import weasyprint
from emissions.models import ActivityRecord, ReductionScenario, ReportingPeriod
from emissions.services import compute_scope_summary

_FORMULA_PREFIXES = ("=", "+", "-", "@", "\t", "\r")


def sanitize_csv_cell(value: object) -> str:
    text = "" if value is None else str(value)
    if text.startswith(_FORMULA_PREFIXES):
        return f"'{text}"
    return text


def export_inventory_csv(period: ReportingPeriod) -> str:
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(
        ["period", "facility", "category", "scope", "quantity", "unit", "co2e_kg", "evidence_ref", "factor_version"]
    )
    records = (
        ActivityRecord.objects.filter(period=period)
        .select_related("factor")
        .order_by("-created_at", "-id")
    )
    for rec in records:
        writer.writerow([
            sanitize_csv_cell(period.name),
            sanitize_csv_cell(rec.facility),
            sanitize_csv_cell(rec.factor.category),
            rec.factor.scope,
            rec.quantity,
            sanitize_csv_cell(rec.factor.unit),
            rec.co2e_kg,
            sanitize_csv_cell(rec.evidence_ref),
            sanitize_csv_cell(rec.factor.version),
        ])
    return buf.getvalue()


def render_inventory_pdf(period: ReportingPeriod) -> bytes:
    summary = compute_scope_summary(period)
    records = (
        ActivityRecord.objects.filter(period=period)
        .select_related("factor")
        .order_by("-created_at", "-id")[:200]
    )
    scenarios = ReductionScenario.objects.filter(period=period).order_by("-created_at", "-id")[:20]

    activity_rows = "".join(
        f"<tr><td>{html.escape(r.facility)}</td><td>{html.escape(r.factor.category)}</td>"
        f"<td>Scope {r.factor.scope}</td><td>{r.quantity:g} {html.escape(r.factor.unit)}</td>"
        f"<td>{r.co2e_kg:,.2f}</td><td>{html.escape(r.evidence_ref or 'N/A')}</td></tr>"
        for r in records
    ) or "<tr><td colspan='6'>No activity records logged.</td></tr>"

    scenario_rows = "".join(
        f"<tr><td>{html.escape(s.name)}</td><td>{s.renewable_shift_pct:g}%</td>"
        f"<td>{s.fleet_electrification_pct:g}%</td><td>{s.baseline_tonnes:,.3f}</td>"
        f"<td>{s.projected_tonnes:,.3f}</td><td>{max(0.0, s.baseline_tonnes - s.projected_tonnes):,.3f}</td></tr>"
        for s in scenarios
    ) or "<tr><td colspan='6'>No saved reduction scenarios.</td></tr>"

    generated_at = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    report_html = f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8" />
<style>
  body {{ font-family: sans-serif; color: #0f172a; font-size: 11px; margin: 24px; }}
  h1 {{ color: #065f46; font-size: 20px; margin-bottom: 4px; }}
  h2 {{ color: #065f46; font-size: 13px; margin-top: 18px; border-bottom: 1px solid #cbd5e1; padding-bottom: 3px; }}
  .meta {{ color: #475569; margin-bottom: 12px; }}
  .kpis {{ display: flex; gap: 10px; margin: 12px 0; }}
  .kpi {{ border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 12px; flex: 1; }}
  .kpi .lbl {{ font-size: 10px; color: #475569; }}
  .kpi .val {{ font-size: 15px; font-weight: 700; margin-top: 2px; }}
  table {{ width: 100%; border-collapse: collapse; margin-top: 6px; }}
  th, td {{ border: 1px solid #cbd5e1; padding: 5px 6px; text-align: left; }}
  th {{ background: #ecfdf5; color: #065f46; font-weight: 700; }}
</style></head><body>
<h1>EcoTrack — GHG Inventory Audit Report</h1>
<div class="meta">Period: <strong>{html.escape(period.name)}</strong> ({period.start_date} to {period.end_date}) | Status: {html.escape(period.status.upper())} | Generated: {generated_at}</div>
<div class="kpis">
  <div class="kpi"><div class="lbl">Total Emissions</div><div class="val">{summary['total_tonnes']} tCO2e</div></div>
  <div class="kpi"><div class="lbl">Scope 1 (Direct)</div><div class="val">{summary['scope1_tonnes']} tCO2e</div></div>
  <div class="kpi"><div class="lbl">Scope 2 (Electricity)</div><div class="val">{summary['scope2_tonnes']} tCO2e</div></div>
  <div class="kpi"><div class="lbl">Scope 3 (Value Chain)</div><div class="val">{summary['scope3_tonnes']} tCO2e</div></div>
</div>
<h2>Auditable Activity Ledger ({summary['record_count']} records)</h2>
<table><thead><tr><th>Facility</th><th>Category</th><th>Scope</th><th>Quantity</th><th>kg CO2e</th><th>Evidence</th></tr></thead>
<tbody>{activity_rows}</tbody></table>
<h2>Reduction Scenarios</h2>
<table><thead><tr><th>Scenario</th><th>Renewable %</th><th>Fleet EV %</th><th>Baseline (t)</th><th>Projected (t)</th><th>Abated (t)</th></tr></thead>
<tbody>{scenario_rows}</tbody></table>
</body></html>"""
    return weasyprint.HTML(string=report_html).write_pdf()
