"""Auditable carbon accounting calculations, CSV import, and scenario modeling."""

import io
import pandas as pd
from django.db import transaction
from emissions.models import ActivityRecord, EmissionFactor, ReportingPeriod


def seed_default_inventory() -> None:
    if ReportingPeriod.objects.exists():
        return
    period = ReportingPeriod.objects.create(
        name="FY2026-Q1", start_date="2026-01-01", end_date="2026-03-31", status="open"
    )
    f_elec = EmissionFactor.objects.create(
        category="Grid Electricity", scope=2, unit="kWh", kg_co2e_per_unit=0.385, version="v2026.1"
    )
    f_gas = EmissionFactor.objects.create(
        category="Natural Gas", scope=1, unit="therms", kg_co2e_per_unit=5.3, version="v2026.1"
    )
    f_travel = EmissionFactor.objects.create(
        category="Business Air Travel", scope=3, unit="km", kg_co2e_per_unit=0.148, version="v2026.1"
    )
    samples = [
        ("HQ Campus", f_elec, 42000.0, "utility-bill-jan.pdf"),
        ("Manufacturing Plant A", f_gas, 3100.0, "gas-invoice-q1.pdf"),
        ("Corporate Travel", f_travel, 18500.0, "travel-ledger-q1.csv"),
    ]
    for fac, factor, qty, ev in samples:
        ActivityRecord.objects.create(
            period=period,
            factor=factor,
            facility=fac,
            quantity=qty,
            co2e_kg=round(qty * factor.kg_co2e_per_unit, 2),
            evidence_ref=ev,
        )


def compute_scope_summary(period: ReportingPeriod) -> dict:
    records = ActivityRecord.objects.filter(period=period).select_related("factor")
    by_scope = {1: 0.0, 2: 0.0, 3: 0.0}
    for r in records:
        by_scope[r.factor.scope] = by_scope.get(r.factor.scope, 0.0) + r.co2e_kg
    total_kg = sum(by_scope.values())
    return {
        "period": period.name,
        "scope1_tonnes": round(by_scope[1] / 1000.0, 3),
        "scope2_tonnes": round(by_scope[2] / 1000.0, 3),
        "scope3_tonnes": round(by_scope[3] / 1000.0, 3),
        "total_tonnes": round(total_kg / 1000.0, 3),
        "record_count": records.count(),
    }


@transaction.atomic
def import_activity_csv(period: ReportingPeriod, csv_text: str) -> int:
    df = pd.read_csv(io.StringIO(csv_text))
    created = 0
    for _, row in df.iterrows():
        factor = EmissionFactor.objects.filter(category=str(row["category"])).first()
        if factor is None:
            continue
        qty = float(row["quantity"])
        ActivityRecord.objects.create(
            period=period,
            factor=factor,
            facility=str(row["facility"]),
            quantity=qty,
            co2e_kg=round(qty * factor.kg_co2e_per_unit, 2),
            evidence_ref=str(row.get("evidence_ref", "")),
        )
        created += 1
    return created
