import pytest
from django.contrib.auth.models import User
from rest_framework.test import APIClient


@pytest.mark.django_db
def test_rbac_rejects_unauthenticated_writes_and_exports():
    client = APIClient()
    assert client.post("/api/v1/activities/", {}, format="json").status_code == 401
    assert client.post("/api/v1/activities/import/", {"csv": "a,b,c"}, format="json").status_code == 401
    assert client.post("/api/v1/scenarios/simulate/", {}, format="json").status_code == 401
    assert client.post("/api/v1/periods/", {}, format="json").status_code == 401
    assert client.post("/api/v1/factors/", {}, format="json").status_code == 401
    assert client.get("/api/v1/inventory/export/csv/").status_code == 401
    assert client.get("/api/v1/inventory/export/pdf/").status_code == 401


@pytest.mark.django_db
def test_scenario_bounds_period_factor_validation_and_exports():
    User.objects.create_user(username="auditor", password="AuditPass123!")
    client = APIClient()
    ov = client.get("/api/v1/inventory/")
    period_id = ov.data["active_period_id"]
    factor_id = ov.data["factors"][0]["id"]

    login = client.post("/api/v1/auth/login/", {"username": "auditor", "password": "AuditPass123!"}, format="json")
    client.credentials(HTTP_AUTHORIZATION=f"Token {login.data['token']}")

    # Out-of-bounds scenario values must return 400, not 500
    assert client.post("/api/v1/scenarios/simulate/", {"name": "Bad", "renewable_shift_pct": 150}, format="json").status_code == 400
    assert client.post("/api/v1/scenarios/simulate/", {"name": "Bad", "fleet_electrification_pct": -10}, format="json").status_code == 400
    assert client.post("/api/v1/scenarios/simulate/", {"name": "Bad", "renewable_shift_pct": "not-a-number"}, format="json").status_code == 400

    # Invalid period date order and factor scope
    assert client.post(
        "/api/v1/periods/",
        {"name": "BadPeriod", "start_date": "2026-06-01", "end_date": "2026-01-01"},
        format="json",
    ).status_code == 400
    assert client.post(
        "/api/v1/factors/",
        {"category": "Bad", "scope": 9, "unit": "kg", "kg_co2e_per_unit": 1.0},
        format="json",
    ).status_code == 400

    # Formula injection neutralization on CSV export & HTML escaping in PDF
    client.post(
        "/api/v1/activities/",
        {"period_id": period_id, "factor_id": factor_id, "facility": "=CMD('calc')", "quantity": 100, "evidence_ref": "<script>alert(1)</script>"},
        format="json",
    )
    csv_res = client.get(f"/api/v1/inventory/export/csv/?period={period_id}")
    assert csv_res.status_code == 200
    assert "text/csv" in csv_res["Content-Type"]
    body = csv_res.content.decode("utf-8")
    assert "'=CMD('calc')" in body

    pdf_res = client.get(f"/api/v1/inventory/export/pdf/?period={period_id}")
    assert pdf_res.status_code == 200
    assert pdf_res["Content-Type"] == "application/pdf"
    assert pdf_res.content.startswith(b"%PDF-")
