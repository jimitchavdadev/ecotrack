# Security Audit — EcoTrack

**Scope:** Backend (`backend/config/`, `backend/emissions/`), Frontend (`frontend/src/`), configuration, and export pipelines.

## 1. Findings & Mitigations Verified
| Check | Baseline Risk | Post-Remediation Control | Status |
|---|---|---|---|
| Secret Key & Debug Posture | Static dev key accepted when `DEBUG=false` | Raises `ImproperlyConfigured` if `DEBUG=false` with missing/dev `SECRET_KEY`; sets secure cookie/frame/nosniff flags | Mitigated |
| Host & CORS Allowlists | `ALLOWED_HOSTS = ["*"]`, `CORS_ALLOW_ALL_ORIGINS = True` | Env-driven `DJANGO_ALLOWED_HOSTS` & `CORS_ALLOWED_ORIGINS` defaulting to localhost/127.0.0.1 | Mitigated |
| Authentication & RBAC | No `DEFAULT_PERMISSION_CLASSES`, no logout/revocation | Default `IsAuthenticated`; write/export endpoints enforce `Token` auth (`401` tested); `/auth/logout/` deletes token | Mitigated |
| Password Policy | Only `create_user` existed in tests | `AUTH_PASSWORD_VALIDATORS` enforced in `RegisterSerializer` (`400` on weak passwords) | Mitigated |
| Rate Limiting | Unthrottled login & API endpoints | DRF `AnonRateThrottle` (`300/min`) and `UserRateThrottle` (`600/min`) | Mitigated |
| SQL Injection | Django ORM used | Parameterized ORM queries throughout; `health` runs static `SELECT 1` | Safe |
| CSV Formula Injection | No CSV export existed | `sanitize_csv_cell()` prefixes `=`, `+`, `-`, `@`, `\t`, `\r` with `'` | Mitigated |
| PDF / HTML Injection | No PDF export existed | `render_inventory_pdf()` wraps all user strings with `html.escape()` before WeasyPrint rendering | Mitigated |
| DoS / Oversized CSV | Unbounded `pd.read_csv()` | 2 MB byte limit and 5,000-row cap in `import_activity_csv()` | Mitigated |
| Frontend Token Storage | N/A | Token stored in `localStorage` for SPA usability; documented as trade-off for production | Accepted (Low) |

## 2. Automated Security Test Coverage
`backend/emissions/test_security_and_exports.py` verifies `401` rejection on all 7 protected write/export endpoints, `400` rejection on out-of-bounds/non-numeric inputs, CSV formula neutralization (`'=CMD('calc')`), and valid WeasyPrint `%PDF-` binary generation with escaped `<script>` tags.
