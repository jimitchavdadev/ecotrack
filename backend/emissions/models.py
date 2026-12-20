from django.db import models


class ReportingPeriod(models.Model):
    name = models.CharField(max_length=80, unique=True)
    start_date = models.DateField()
    end_date = models.DateField()
    status = models.CharField(max_length=24, default="open")

    def __str__(self) -> str:
        return self.name


class EmissionFactor(models.Model):
    category = models.CharField(max_length=60)
    scope = models.IntegerField()
    unit = models.CharField(max_length=32)
    kg_co2e_per_unit = models.FloatField()
    source_standard = models.CharField(max_length=80, default="GHG Protocol / EPA 2025")
    version = models.CharField(max_length=24, default="v1.0")

    class Meta:
        unique_together = ("category", "unit", "version")


class ActivityRecord(models.Model):
    period = models.ForeignKey(ReportingPeriod, on_delete=models.CASCADE, related_name="activities")
    factor = models.ForeignKey(EmissionFactor, on_delete=models.PROTECT)
    facility = models.CharField(max_length=120)
    quantity = models.FloatField()
    co2e_kg = models.FloatField()
    evidence_ref = models.CharField(max_length=200, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)


class ReductionScenario(models.Model):
    period = models.ForeignKey(ReportingPeriod, on_delete=models.CASCADE, related_name="scenarios")
    name = models.CharField(max_length=120)
    renewable_shift_pct = models.FloatField(default=0.0)
    fleet_electrification_pct = models.FloatField(default=0.0)
    baseline_tonnes = models.FloatField()
    projected_tonnes = models.FloatField()
    created_at = models.DateTimeField(auto_now_add=True)
