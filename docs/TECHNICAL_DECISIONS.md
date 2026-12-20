# Technical Decisions — EcoTrack: Organisational Carbon Accounting (EN04)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## Recorded Architectural & Implementation Decisions
# Architectural Decisions
- **ADR-001**: Versioned `EmissionFactor` records ensure historical auditability when EPA/DEFRA factors update.

- Local Docker networking uses `docker-compose.host.yml` alongside `docker-compose.yml` on hosts where bridge `veth` creation is restricted.
