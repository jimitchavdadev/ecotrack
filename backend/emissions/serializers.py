import math
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from emissions.models import ActivityRecord, EmissionFactor, ReductionScenario, ReportingPeriod


def _validate_finite(value: float, label: str) -> float:
    if not math.isfinite(value):
        raise serializers.ValidationError(f"{label} must be a finite number.")
    return value


class ReportingPeriodSerializer(serializers.ModelSerializer):
    class Meta:
        model = ReportingPeriod
        fields = ["id", "name", "start_date", "end_date", "status"]

    def validate_name(self, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Period name cannot be blank.")
        return cleaned

    def validate(self, attrs: dict) -> dict:
        start = attrs.get("start_date") or (self.instance.start_date if self.instance else None)
        end = attrs.get("end_date") or (self.instance.end_date if self.instance else None)
        if start and end and end < start:
            raise serializers.ValidationError({"end_date": "End date must be on or after start date."})
        return attrs


class EmissionFactorSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmissionFactor
        fields = ["id", "category", "scope", "unit", "kg_co2e_per_unit", "source_standard", "version"]

    def validate_category(self, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Category cannot be blank.")
        return cleaned

    def validate_unit(self, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Unit cannot be blank.")
        return cleaned

    def validate_kg_co2e_per_unit(self, value: float) -> float:
        _validate_finite(value, "kg_co2e_per_unit")
        if value <= 0:
            raise serializers.ValidationError("Emission factor rate must be greater than zero.")
        return value


class ActivityCreateSerializer(serializers.Serializer):
    period_id = serializers.IntegerField(required=False, allow_null=True)
    factor_id = serializers.IntegerField()
    facility = serializers.CharField(max_length=120)
    quantity = serializers.FloatField()
    evidence_ref = serializers.CharField(max_length=200, required=False, allow_blank=True, default="")

    def validate_facility(self, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Facility cannot be blank.")
        return cleaned

    def validate_quantity(self, value: float) -> float:
        _validate_finite(value, "quantity")
        if value <= 0:
            raise serializers.ValidationError("Quantity must be greater than zero.")
        return value

    def validate_evidence_ref(self, value: str) -> str:
        return value.strip()


class ScenarioSimulateSerializer(serializers.Serializer):
    period_id = serializers.IntegerField(required=False, allow_null=True)
    name = serializers.CharField(max_length=120, required=False, default="Net-Zero Pathway")
    renewable_shift_pct = serializers.FloatField(default=0.0)
    fleet_electrification_pct = serializers.FloatField(default=0.0)

    def validate_name(self, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Scenario name cannot be blank.")
        return cleaned

    def validate_renewable_shift_pct(self, value: float) -> float:
        _validate_finite(value, "renewable_shift_pct")
        if not 0.0 <= value <= 100.0:
            raise serializers.ValidationError("Renewable shift percentage must be between 0 and 100.")
        return value

    def validate_fleet_electrification_pct(self, value: float) -> float:
        _validate_finite(value, "fleet_electrification_pct")
        if not 0.0 <= value <= 100.0:
            raise serializers.ValidationError("Fleet electrification percentage must be between 0 and 100.")
        return value


class RegisterSerializer(serializers.Serializer):
    username = serializers.CharField(min_length=3, max_length=150)
    email = serializers.EmailField(required=False, allow_blank=True, default="")
    password = serializers.CharField(write_only=True)

    def validate_username(self, value: str) -> str:
        cleaned = value.strip()
        if User.objects.filter(username=cleaned).exists():
            raise serializers.ValidationError("Username already exists.")
        return cleaned

    def validate_password(self, value: str) -> str:
        validate_password(value)
        return value
