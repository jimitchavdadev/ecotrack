from django.contrib.auth import authenticate
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from emissions.models import ActivityRecord, EmissionFactor, ReductionScenario, ReportingPeriod
from emissions.services import compute_scope_summary, import_activity_csv, seed_default_inventory


@api_view(["GET"])
@permission_classes([AllowAny])
def health(_request):
    return Response({"status": "ok", "service": "ecotrack-api"})


@api_view(["POST"])
@permission_classes([AllowAny])
def login(request):
    user = authenticate(
        username=request.data.get("username", ""),
        password=request.data.get("password", ""),
    )
    if user is None:
        return Response({"detail": "Invalid credentials"}, status=status.HTTP_401_UNAUTHORIZED)
    token, _ = Token.objects.get_or_create(user=user)
    return Response({"token": token.key, "username": user.username})


@api_view(["GET"])
@permission_classes([AllowAny])
def inventory_overview(_request):
    seed_default_inventory()
    period = ReportingPeriod.objects.first()
    summary = compute_scope_summary(period) if period else {}
    activities = list(
        ActivityRecord.objects.select_related("factor")
        .order_by("-created_at")[:25]
        .values("id", "facility", "quantity", "co2e_kg", "evidence_ref", "factor__category", "factor__scope", "factor__unit")
    )
    factors = list(EmissionFactor.objects.values("id", "category", "scope", "unit", "kg_co2e_per_unit", "version"))
    return Response({"summary": summary, "activities": activities, "factors": factors})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def import_csv(request):
    seed_default_inventory()
    period = ReportingPeriod.objects.first()
    csv_text = request.data.get("csv", "")
    if not csv_text.strip():
        return Response({"detail": "csv field is required"}, status=status.HTTP_400_BAD_REQUEST)
    count = import_activity_csv(period, csv_text)
    return Response({"imported": count, "summary": compute_scope_summary(period)}, status=status.HTTP_201_CREATED)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def simulate_reduction(request):
    seed_default_inventory()
    period = ReportingPeriod.objects.first()
    summary = compute_scope_summary(period)
    ren_pct = float(request.data.get("renewable_shift_pct", 0))
    ev_pct = float(request.data.get("fleet_electrification_pct", 0))
    baseline = summary["total_tonnes"]
    reduction = (summary["scope2_tonnes"] * (ren_pct / 100.0)) + (summary["scope1_tonnes"] * 0.4 * (ev_pct / 100.0))
    projected = round(max(0.0, baseline - reduction), 3)
    sc = ReductionScenario.objects.create(
        period=period,
        name=request.data.get("name", "Net-Zero Pathway"),
        renewable_shift_pct=ren_pct,
        fleet_electrification_pct=ev_pct,
        baseline_tonnes=baseline,
        projected_tonnes=projected,
    )
    return Response({
        "id": sc.id,
        "name": sc.name,
        "baseline_tonnes": baseline,
        "projected_tonnes": projected,
        "abated_tonnes": round(baseline - projected, 3),
    }, status=status.HTTP_201_CREATED)
