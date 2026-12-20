from django.urls import path
from emissions import views

urlpatterns = [
    path("health/", views.health),
    path("auth/login/", views.login),
    path("inventory/", views.inventory_overview),
    path("activities/import/", views.import_csv),
    path("scenarios/simulate/", views.simulate_reduction),
]
