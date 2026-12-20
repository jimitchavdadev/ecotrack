# Database and Data Model — EcoTrack: Organisational Carbon Accounting (EN04)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. Database Technology
- Infrastructure images: Local relational / file datastore

## 2. Detected Entities / Tables
- `ReportingPeriod`
- `EmissionFactor`
- `ActivityRecord`
- `ReductionScenario`

## 3. Entity Relationship Diagram
```mermaid
erDiagram
    ReportingPeriod {
        int id PK
    }
    EmissionFactor {
        int id PK
    }
    ActivityRecord {
        int id PK
    }
    ReductionScenario {
        int id PK
    }
```

## 4. Migrations & Seed Data
- Schema creation and seed data are executed during service startup or via project migration commands documented in `DEVELOPMENT_AND_SETUP.md`.
