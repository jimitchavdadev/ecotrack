"""Auditable carbon accounting calculations, CSV import, and period helpers."""

import io
import math
import pandas as pd
from django.db import transaction
from django.db.models import Count, Sum
from emissions.models import ActivityRecord, EmissionFactor, ReportingPeriod

MAX_CSV_BYTES = 2 * 1024 * 1024
MAX_CSV_ROWS = 5000


class CsvValidationError(Exception):
    def __init__(self, detail: str, errors: list[dict] | None = None):
        super().__init__(detail)
        self.detail = detail
        self.errors = errors or []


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


def resolve_period(period_id: int | str | None = None) -> ReportingPeriod | None:
    if period_id is not None and str(period_id).strip() != "":
        try:
            pid = int(period_id)
        except (TypeError, ValueError):
            return None
        return ReportingPeriod.objects.filter(id=pid).first()
    return ReportingPeriod.objects.order_by("id").first()


def compute_scope_summary(period: ReportingPeriod) -> dict:
    grouped = (
        ActivityRecord.objects.filter(period=period)
        .values("factor__scope")
        .annotate(total_kg=Sum("co2e_kg"), count=Count("id"))
    )
    by_scope = {1: 0.0, 2: 0.0, 3: 0.0}
    record_count = 0
    for row in grouped:
        scope = row["factor__scope"]
        by_scope[scope] = float(row["total_kg"] or 0.0)
        record_count += int(row["count"] or 0)
    total_kg = sum(by_scope.values())
    return {
        "period": period.name,
        "period_id": period.id,
        "status": period.status,
        "scope1_tonnes": round(by_scope[1] / 1000.0, 3),
        "scope2_tonnes": round(by_scope[2] / 1000.0, 3),
        "scope3_tonnes": round(by_scope[3] / 1000.0, 3),
        "total_tonnes": round(total_kg / 1000.0, 3),
        "record_count": record_count,
    }


@transaction.atomic
def import_activity_csv(period: ReportingPeriod, csv_text: str) -> int:
    if len(csv_text.encode("utf-8")) > MAX_CSV_BYTES:
        raise CsvValidationError("CSV payload exceeds 2 MB limit.")
    try:
        df = pd.read_csv(io.StringIO(csv_text), dtype={"facility": str, "category": str, "evidence_ref": str})
    except (pd.errors.EmptyDataError, pd.errors.ParserError, UnicodeDecodeError, ValueError) as exc:
        raise CsvValidationError(f"Malformed CSV data: {exc}") from exc

    df.columns = [str(c).strip() for c in df.columns]
    missing = {"facility", "category", "quantity"} - set(df.columns)
    if missing:
        raise CsvValidationError(f"Missing required CSV columns: {', '.join(sorted(missing))}")
    if len(df) == 0:
        raise CsvValidationError("CSV contains no data rows.")
    if len(df) > MAX_CSV_ROWS:
        raise CsvValidationError(f"CSV exceeds maximum of {MAX_CSV_ROWS} rows.")

    factors_by_cat: dict[str, EmissionFactor] = {}
    for factor in EmissionFactor.objects.order_by("-version", "-id"):
        factors_by_cat.setdefault(factor.category.strip().lower(), factor)

    errors: list[dict] = []
    records: list[ActivityRecord] = []
    for idx, row in df.iterrows():
        row_num = int(idx) + 2
        raw_fac = row.get("facility")
        facility = "" if pd.isna(raw_fac) else str(raw_fac).strip()
        raw_cat = row.get("category")
        category = "" if pd.isna(raw_cat) else str(raw_cat).strip()
        if not facility:
            errors.append({"row": row_num, "error": "facility is required"})
            continue
        factor = factors_by_cat.get(category.lower())
        if factor is None:
            errors.append({"row": row_num, "error": f"Unknown emission factor category '{category}'"})
            continue
        try:
            qty = float(row["quantity"])
        except (TypeError, ValueError):
            errors.append({"row": row_num, "error": "quantity must be numeric"})
            continue
        if not math.isfinite(qty) or qty <= 0:
            errors.append({"row": row_num, "error": "quantity must be a finite positive number"})
            continue
        raw_ev = row.get("evidence_ref", "")
        evidence_ref = "" if pd.isna(raw_ev) else str(raw_ev).strip()[:200]
        records.append(
            ActivityRecord(
                period=period,
                factor=factor,
                facility=facility[:120],
                quantity=qty,
                co2e_kg=round(qty * factor.kg_co2e_per_unit, 2),
                evidence_ref=evidence_ref,
            )
        )

    if errors:
        raise CsvValidationError("CSV validation failed.", errors=errors[:25])
    ActivityRecord.objects.bulk_create(records)
    return len(records)
