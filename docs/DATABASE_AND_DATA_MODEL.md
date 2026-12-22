# Database and Data Model — EcoTrack: Organisational Carbon Accounting (EN04)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. Database Technology
- Default local/test engine: SQLite (`backend/db.sqlite3` or `DATABASE_URL=sqlite:///...`).
- Production option: PostgreSQL via `DATABASE_URL=postgres://...` (`psycopg`).

## 2. Domain Models & Constraints (`emissions/models.py`)
- `ReportingPeriod` (`name` unique, `start_date`, `end_date`, `status` in `open`/`closed`/`verified`, check `end_date >= start_date`)
- `EmissionFactor` (`category`, `scope` in `1,2,3`, `unit`, `kg_co2e_per_unit > 0`, `source_standard`, `version`; unique `(category, unit, version)`)
- `ActivityRecord` (`period` FK CASCADE, `factor` FK PROTECT, `facility`, `quantity > 0`, `co2e_kg >= 0`, `evidence_ref`, `created_at`)
- `ReductionScenario` (`period` FK CASCADE, `name`, `renewable_shift_pct` 0..100, `fleet_electrification_pct` 0..100, `baseline_tonnes >= 0`, `projected_tonnes >= 0`, `created_at`)

## 3. Migrations
- `0001_initial.py`: Initial schema creation.
- `0002_alter_activityrecord_options_and_more.py`: Ordering, field choices, and database `CheckConstraint`s.
