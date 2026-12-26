from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from emissions.models import ActivityRecord, EmissionFactor, ReductionScenario
from emissions.serializers import ActivityCreateSerializer, ScenarioSimulateSerializer
from emissions.services import (
    CsvValidationError,
    compute_scope_summary,
    import_activity_csv,
    resolve_period,
    seed_default_inventory,
)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def create_activity(request):
    seed_default_inventory()
    serializer = ActivityCreateSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    data = serializer.validated_data
    period = resolve_period(data.get("period_id"))
    if period is None:
        return Response({"detail": "Reporting period not found."}, status=status.HTTP_404_NOT_FOUND)
    if period.status != "open":
        return Response({"detail": f"Period '{period.name}' is {period.status} and locked."}, status=status.HTTP_409_CONFLICT)
    factor = EmissionFactor.objects.filter(id=data["factor_id"]).first()
    if factor is None:
        return Response({"detail": "Emission factor not found."}, status=status.HTTP_404_NOT_FOUND)
    rec = ActivityRecord.objects.create(
        period=period,
        factor=factor,
        facility=data["facility"],
        quantity=data["quantity"],
        co2e_kg=round(data["quantity"] * factor.kg_co2e_per_unit, 2),
        evidence_ref=data.get("evidence_ref", ""),
    )
    return Response(
        {
            "id": rec.id,
            "facility": rec.facility,
            "quantity": rec.quantity,
            "co2e_kg": rec.co2e_kg,
            "evidence_ref": rec.evidence_ref,
            "factor_id": factor.id,
            "factor__category": factor.category,
            "factor__scope": factor.scope,
            "factor__unit": factor.unit,
            "summary": compute_scope_summary(period),
        },
        status=status.HTTP_201_CREATED,
    )


@api_view(["DELETE"])
@permission_classes([IsAuthenticated])
def delete_activity(_request, pk: int):
    rec = ActivityRecord.objects.select_related("period").filter(id=pk).first()
    if rec is None:
        return Response({"detail": "Activity record not found."}, status=status.HTTP_404_NOT_FOUND)
    if rec.period.status != "open":
        return Response({"detail": f"Period '{rec.period.name}' is {rec.period.status} and locked."}, status=status.HTTP_409_CONFLICT)
    period = rec.period
    rec.delete()
    return Response({"deleted": pk, "summary": compute_scope_summary(period)})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def import_csv(request):
    seed_default_inventory()
    period = resolve_period(request.data.get("period_id") or request.query_params.get("period"))
    if period is None:
        return Response({"detail": "Reporting period not found."}, status=status.HTTP_404_NOT_FOUND)
    if period.status != "open":
        return Response({"detail": f"Period '{period.name}' is {period.status} and locked."}, status=status.HTTP_409_CONFLICT)

    uploaded = request.FILES.get("file")
    if uploaded is not None:
        try:
            csv_text = uploaded.read().decode("utf-8")
        except UnicodeDecodeError:
            return Response({"detail": "Uploaded file must be UTF-8 encoded CSV."}, status=status.HTTP_400_BAD_REQUEST)
    else:
        csv_text = str(request.data.get("csv", ""))

    if not csv_text.strip():
        return Response({"detail": "CSV content or file upload is required."}, status=status.HTTP_400_BAD_REQUEST)
    try:
        count = import_activity_csv(period, csv_text)
    except CsvValidationError as exc:
        return Response({"detail": exc.detail, "errors": exc.errors}, status=status.HTTP_400_BAD_REQUEST)
    return Response({"imported": count, "summary": compute_scope_summary(period)}, status=status.HTTP_201_CREATED)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def simulate_reduction(request):
    seed_default_inventory()
    serializer = ScenarioSimulateSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    data = serializer.validated_data
    period = resolve_period(data.get("period_id"))
    if period is None:
        return Response({"detail": "Reporting period not found."}, status=status.HTTP_404_NOT_FOUND)

    summary = compute_scope_summary(period)
    ren_pct = data["renewable_shift_pct"]
    ev_pct = data["fleet_electrification_pct"]
    baseline = summary["total_tonnes"]
    reduction = (summary["scope2_tonnes"] * (ren_pct / 100.0)) + (summary["scope1_tonnes"] * 0.4 * (ev_pct / 100.0))
    projected = round(max(0.0, baseline - reduction), 3)
    sc = ReductionScenario.objects.create(
        period=period,
        name=data["name"],
        renewable_shift_pct=ren_pct,
        fleet_electrification_pct=ev_pct,
        baseline_tonnes=baseline,
        projected_tonnes=projected,
    )
    return Response({
        "id": sc.id,
        "name": sc.name,
        "renewable_shift_pct": sc.renewable_shift_pct,
        "fleet_electrification_pct": sc.fleet_electrification_pct,
        "baseline_tonnes": baseline,
        "projected_tonnes": projected,
        "abated_tonnes": round(max(0.0, baseline - projected), 3),
        "created_at": sc.created_at,
    }, status=status.HTTP_201_CREATED)


@api_view(["DELETE"])
@permission_classes([IsAuthenticated])
def delete_scenario(_request, pk: int):
    sc = ReductionScenario.objects.filter(id=pk).first()
    if sc is None:
        return Response({"detail": "Scenario not found."}, status=status.HTTP_404_NOT_FOUND)
    sc.delete()
    return Response({"deleted": pk})
