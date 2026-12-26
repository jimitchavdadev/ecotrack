import re
from django.db import connection
from django.db.models import Q
from django.http import HttpResponse
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from emissions.models import ActivityRecord, EmissionFactor, ReductionScenario, ReportingPeriod
from emissions.reporting import export_inventory_csv, render_inventory_pdf
from emissions.serializers import EmissionFactorSerializer, ReportingPeriodSerializer
from emissions.services import compute_scope_summary, resolve_period, seed_default_inventory


def _safe_filename(name: str) -> str:
    return re.sub(r"[^A-Za-z0-9._-]+", "-", name).strip("-") or "period"


@api_view(["GET"])
@permission_classes([AllowAny])
def health(_request):
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
            cursor.fetchone()
    except Exception:
        return Response({"status": "error", "database": "unavailable"}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
    return Response({"status": "ok", "database": "ok", "service": "ecotrack-api"})


@api_view(["GET"])
@permission_classes([AllowAny])
def inventory_overview(request):
    seed_default_inventory()
    period = resolve_period(request.query_params.get("period"))
    if period is None:
        return Response({"detail": "Reporting period not found."}, status=status.HTTP_404_NOT_FOUND)

    qs = ActivityRecord.objects.filter(period=period).select_related("factor")
    scope_param = request.query_params.get("scope", "").strip()
    if scope_param:
        if scope_param not in {"1", "2", "3"}:
            return Response({"detail": "scope must be 1, 2, or 3."}, status=status.HTTP_400_BAD_REQUEST)
        qs = qs.filter(factor__scope=int(scope_param))
    category_param = request.query_params.get("category", "").strip()
    if category_param:
        qs = qs.filter(factor__category__iexact=category_param)
    q_param = request.query_params.get("q", "").strip()
    if q_param:
        qs = qs.filter(
            Q(facility__icontains=q_param)
            | Q(evidence_ref__icontains=q_param)
            | Q(factor__category__icontains=q_param)
        )

    total_activities = qs.count()
    activities = list(
        qs.order_by("-created_at", "-id")[:100].values(
            "id", "facility", "quantity", "co2e_kg", "evidence_ref",
            "factor_id", "factor__category", "factor__scope", "factor__unit", "created_at",
        )
    )
    periods = list(ReportingPeriod.objects.order_by("id").values("id", "name", "start_date", "end_date", "status"))
    factors = list(
        EmissionFactor.objects.values("id", "category", "scope", "unit", "kg_co2e_per_unit", "source_standard", "version")
    )
    scenarios = [
        {
            "id": s.id,
            "name": s.name,
            "renewable_shift_pct": s.renewable_shift_pct,
            "fleet_electrification_pct": s.fleet_electrification_pct,
            "baseline_tonnes": s.baseline_tonnes,
            "projected_tonnes": s.projected_tonnes,
            "abated_tonnes": round(max(0.0, s.baseline_tonnes - s.projected_tonnes), 3),
            "created_at": s.created_at,
        }
        for s in ReductionScenario.objects.filter(period=period).order_by("-created_at", "-id")[:25]
    ]
    return Response({
        "summary": compute_scope_summary(period),
        "active_period_id": period.id,
        "periods": periods,
        "activities": activities,
        "total_activities": total_activities,
        "factors": factors,
        "scenarios": scenarios,
    })


@api_view(["GET", "POST"])
@permission_classes([AllowAny])
def periods_view(request):
    seed_default_inventory()
    if request.method == "GET":
        return Response(ReportingPeriodSerializer(ReportingPeriod.objects.all(), many=True).data)
    if not request.user or not request.user.is_authenticated:
        return Response({"detail": "Authentication credentials were not provided."}, status=status.HTTP_401_UNAUTHORIZED)
    serializer = ReportingPeriodSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    period = serializer.save()
    return Response(ReportingPeriodSerializer(period).data, status=status.HTTP_201_CREATED)


@api_view(["GET", "POST"])
@permission_classes([AllowAny])
def factors_view(request):
    seed_default_inventory()
    if request.method == "GET":
        return Response(EmissionFactorSerializer(EmissionFactor.objects.all(), many=True).data)
    if not request.user or not request.user.is_authenticated:
        return Response({"detail": "Authentication credentials were not provided."}, status=status.HTTP_401_UNAUTHORIZED)
    serializer = EmissionFactorSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    factor = serializer.save()
    return Response(EmissionFactorSerializer(factor).data, status=status.HTTP_201_CREATED)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def export_csv(request):
    seed_default_inventory()
    period = resolve_period(request.query_params.get("period"))
    if period is None:
        return Response({"detail": "Reporting period not found."}, status=status.HTTP_404_NOT_FOUND)
    payload = export_inventory_csv(period)
    resp = HttpResponse(payload, content_type="text/csv; charset=utf-8")
    resp["Content-Disposition"] = f'attachment; filename="ecotrack-{_safe_filename(period.name)}.csv"'
    return resp


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def export_pdf(request):
    seed_default_inventory()
    period = resolve_period(request.query_params.get("period"))
    if period is None:
        return Response({"detail": "Reporting period not found."}, status=status.HTTP_404_NOT_FOUND)
    pdf_bytes = render_inventory_pdf(period)
    resp = HttpResponse(pdf_bytes, content_type="application/pdf")
    resp["Content-Disposition"] = f'attachment; filename="ecotrack-{_safe_filename(period.name)}-audit-report.pdf"'
    return resp
