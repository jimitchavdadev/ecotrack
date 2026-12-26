import pytest
from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.test import APIClient
from emissions.models import ActivityRecord, ReportingPeriod


@pytest.mark.django_db
def test_inventory_csv_import_and_reduction_scenario():
    User.objects.create_user(username="auditor", password="AuditPass123!")
    client = APIClient()

    ov = client.get("/api/v1/inventory/")
    assert ov.status_code == 200
    assert ov.data["summary"]["total_tonnes"] > 0

    login = client.post("/api/v1/auth/login/", {"username": "auditor", "password": "AuditPass123!"}, format="json")
    assert login.status_code == 200
    client.credentials(HTTP_AUTHORIZATION=f"Token {login.data['token']}")

    csv_data = "facility,category,quantity,evidence_ref\nWarehouse B,Grid Electricity,10000,bill-feb.pdf\n"
    imp = client.post("/api/v1/activities/import/", {"csv": csv_data}, format="json")
    assert imp.status_code == 201
    assert imp.data["imported"] == 1

    sim = client.post(
        "/api/v1/scenarios/simulate/",
        {"name": "2030 Solar PPA", "renewable_shift_pct": 50, "fleet_electrification_pct": 30},
        format="json",
    )
    assert sim.status_code == 201
    assert sim.data["abated_tonnes"] > 0


@pytest.mark.django_db
def test_health_and_auth_lifecycle():
    client = APIClient()
    health = client.get("/api/v1/health/")
    assert health.status_code == 200
    assert health.data["database"] == "ok"

    bad_reg = client.post("/api/v1/auth/register/", {"username": "u1", "password": "123"}, format="json")
    assert bad_reg.status_code == 400

    reg = client.post("/api/v1/auth/register/", {"username": "analyst1", "email": "a@example.com", "password": "StrongPass123!"}, format="json")
    assert reg.status_code == 201
    token = reg.data["token"]

    client.credentials(HTTP_AUTHORIZATION=f"Token {token}")
    me = client.get("/api/v1/auth/me/")
    assert me.status_code == 200
    assert me.data["username"] == "analyst1"

    out = client.post("/api/v1/auth/logout/")
    assert out.status_code == 200
    assert client.get("/api/v1/auth/me/").status_code == 401


@pytest.mark.django_db
def test_activity_crud_filtering_and_period_locking():
    User.objects.create_user(username="auditor", password="AuditPass123!")
    client = APIClient()
    ov = client.get("/api/v1/inventory/")
    factor_id = ov.data["factors"][0]["id"]
    period_id = ov.data["active_period_id"]

    login = client.post("/api/v1/auth/login/", {"username": "auditor", "password": "AuditPass123!"}, format="json")
    client.credentials(HTTP_AUTHORIZATION=f"Token {login.data['token']}")

    bad = client.post("/api/v1/activities/", {"period_id": period_id, "factor_id": factor_id, "facility": "X", "quantity": -10}, format="json")
    assert bad.status_code == 400

    created = client.post(
        "/api/v1/activities/",
        {"period_id": period_id, "factor_id": factor_id, "facility": "Solar Annex", "quantity": 500, "evidence_ref": "inv-99.pdf"},
        format="json",
    )
    assert created.status_code == 201
    act_id = created.data["id"]

    filtered = client.get("/api/v1/inventory/?q=Solar")
    assert filtered.status_code == 200
    assert filtered.data["total_activities"] == 1
    assert filtered.data["activities"][0]["facility"] == "Solar Annex"

    deleted = client.delete(f"/api/v1/activities/{act_id}/")
    assert deleted.status_code == 200
    assert not ActivityRecord.objects.filter(id=act_id).exists()

    closed = ReportingPeriod.objects.create(name="FY2025-Q4", start_date="2025-10-01", end_date="2025-12-31", status="closed")
    locked_res = client.post(
        "/api/v1/activities/",
        {"period_id": closed.id, "factor_id": factor_id, "facility": "HQ", "quantity": 10},
        format="json",
    )
    assert locked_res.status_code == 409


@pytest.mark.django_db
def test_csv_multipart_and_validation_errors():
    User.objects.create_user(username="auditor", password="AuditPass123!")
    client = APIClient()
    login = client.post("/api/v1/auth/login/", {"username": "auditor", "password": "AuditPass123!"}, format="json")
    client.credentials(HTTP_AUTHORIZATION=f"Token {login.data['token']}")

    bad_csv = "facility,category,quantity\nHQ,Unknown Factor,100\n"
    assert client.post("/api/v1/activities/import/", {"csv": bad_csv}, format="json").status_code == 400

    neg_csv = "facility,category,quantity\nHQ,Grid Electricity,-5\n"
    assert client.post("/api/v1/activities/import/", {"csv": neg_csv}, format="json").status_code == 400

    missing_cols = "facility,quantity\nHQ,100\n"
    assert client.post("/api/v1/activities/import/", {"csv": missing_cols}, format="json").status_code == 400

    upload = SimpleUploadedFile("batch.csv", b"facility,category,quantity,evidence_ref\nDepot C,Natural Gas,200,\n", content_type="text/csv")
    ok = client.post("/api/v1/activities/import/", {"file": upload}, format="multipart")
    assert ok.status_code == 201
    assert ok.data["imported"] == 1
    rec = ActivityRecord.objects.get(facility="Depot C")
    assert rec.evidence_ref == ""
