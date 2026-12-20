import pytest
from django.contrib.auth.models import User
from rest_framework.test import APIClient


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
