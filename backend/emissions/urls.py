from django.urls import path
from emissions import auth_views, mutation_views, views

urlpatterns = [
    path("health/", views.health),
    path("auth/login/", auth_views.login),
    path("auth/register/", auth_views.register),
    path("auth/logout/", auth_views.logout),
    path("auth/me/", auth_views.me),
    path("inventory/", views.inventory_overview),
    path("inventory/export/csv/", views.export_csv),
    path("inventory/export/pdf/", views.export_pdf),
    path("periods/", views.periods_view),
    path("factors/", views.factors_view),
    path("activities/", mutation_views.create_activity),
    path("activities/<int:pk>/", mutation_views.delete_activity),
    path("activities/import/", mutation_views.import_csv),
    path("scenarios/simulate/", mutation_views.simulate_reduction),
    path("scenarios/<int:pk>/", mutation_views.delete_scenario),
]
