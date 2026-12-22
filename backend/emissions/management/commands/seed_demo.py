import os
from django.contrib.auth.models import User
from django.core.management.base import BaseCommand
from emissions.services import seed_default_inventory


class Command(BaseCommand):
    help = "Seed default EcoTrack GHG inventory and local demo auditor account."

    def handle(self, *args, **options) -> None:
        seed_default_inventory()
        username = os.getenv("ECOTRACK_DEMO_USER", "auditor")
        password = os.getenv("ECOTRACK_DEMO_PASSWORD", "AuditPass123!")
        user, created = User.objects.get_or_create(username=username)
        if created:
            user.set_password(password)
            user.save()
            self.stdout.write(self.style.SUCCESS(f"Created demo user '{username}' and seeded inventory."))
        else:
            self.stdout.write(self.style.SUCCESS(f"Inventory verified; demo user '{username}' already exists."))
