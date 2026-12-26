from django.core.exceptions import ValidationError
from django.db import models
from django.db.models import F, Q


class ReportingPeriod(models.Model):
    STATUS_CHOICES = [
        ("open", "Open"),
        ("closed", "Closed"),
        ("verified", "Verified"),
    ]

    name = models.CharField(max_length=80, unique=True)
    start_date = models.DateField()
    end_date = models.DateField()
    status = models.CharField(max_length=24, choices=STATUS_CHOICES, default="open")

    class Meta:
        ordering = ["id"]
        constraints = [
            models.CheckConstraint(
                condition=Q(end_date__gte=F("start_date")),
                name="period_end_after_start",
            ),
        ]

    def clean(self) -> None:
        if self.start_date and self.end_date and self.end_date < self.start_date:
            raise ValidationError({"end_date": "End date must be on or after start date."})

    def __str__(self) -> str:
        return self.name


class EmissionFactor(models.Model):
    SCOPE_CHOICES = [
        (1, "Scope 1 (Direct)"),
        (2, "Scope 2 (Electricity)"),
        (3, "Scope 3 (Value Chain)"),
    ]

    category = models.CharField(max_length=60)
    scope = models.IntegerField(choices=SCOPE_CHOICES)
    unit = models.CharField(max_length=32)
    kg_co2e_per_unit = models.FloatField()
    source_standard = models.CharField(max_length=80, default="GHG Protocol / EPA 2025")
    version = models.CharField(max_length=24, default="v1.0")

    class Meta:
        ordering = ["scope", "category", "-version", "id"]
        unique_together = ("category", "unit", "version")
        constraints = [
            models.CheckConstraint(condition=Q(scope__in=[1, 2, 3]), name="factor_valid_scope"),
            models.CheckConstraint(condition=Q(kg_co2e_per_unit__gt=0), name="factor_positive_rate"),
        ]

    def __str__(self) -> str:
        return f"{self.category} (Scope {self.scope}, {self.version})"


class ActivityRecord(models.Model):
    period = models.ForeignKey(ReportingPeriod, on_delete=models.CASCADE, related_name="activities")
    factor = models.ForeignKey(EmissionFactor, on_delete=models.PROTECT)
    facility = models.CharField(max_length=120)
    quantity = models.FloatField()
    co2e_kg = models.FloatField()
    evidence_ref = models.CharField(max_length=200, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "-id"]
        constraints = [
            models.CheckConstraint(
                condition=Q(quantity__gt=0) & Q(co2e_kg__gte=0),
                name="activity_positive_quantity",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.facility} - {self.factor.category} ({self.co2e_kg} kg)"


class ReductionScenario(models.Model):
    period = models.ForeignKey(ReportingPeriod, on_delete=models.CASCADE, related_name="scenarios")
    name = models.CharField(max_length=120)
    renewable_shift_pct = models.FloatField(default=0.0)
    fleet_electrification_pct = models.FloatField(default=0.0)
    baseline_tonnes = models.FloatField()
    projected_tonnes = models.FloatField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "-id"]
        constraints = [
            models.CheckConstraint(
                condition=Q(renewable_shift_pct__gte=0)
                & Q(renewable_shift_pct__lte=100)
                & Q(fleet_electrification_pct__gte=0)
                & Q(fleet_electrification_pct__lte=100),
                name="scenario_pct_bounds",
            ),
            models.CheckConstraint(
                condition=Q(baseline_tonnes__gte=0) & Q(projected_tonnes__gte=0),
                name="scenario_non_negative_tonnes",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.name} ({self.period.name})"
