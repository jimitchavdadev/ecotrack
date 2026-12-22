# E2E Test Report — EcoTrack

**Test Runner:** Playwright `1.66.1` (headless Chromium `/usr/bin/chromium`)
**Spec:** `frontend/e2e/ecotrack.spec.mjs`
**Orchestrator:** `scripts/run_e2e.sh` (isolated temp SQLite DB, live Django on `:8104`, live Next.js standalone on `:3104`)

## 1. End-to-End Scenarios Verified
1. **Initial Load & Seeded KPIs:** Dashboard renders `35.338 tCO2e` total emissions and seeded `HQ Campus`, `Manufacturing Plant A`, and `Corporate Travel` records.
2. **Unauthenticated Export Guard:** Clicking `Export PDF Report` while signed out surfaces status notice `"Sign in to export CSV or PDF audit reports."` without crashing.
3. **Registration, Reload Persistence, Logout & Login:** Registers a new user via modal/form, reloads page and confirms `Signed in: <user>` persists, signs out, and logs in as seeded `auditor`.
4. **Manual Activity Logging & Reload Persistence:** Logs `"Solar Annex E2E"` (`2000` kWh), verifies visible row, reloads page, confirms persistence from SQLite DB.
5. **Real CSV File Upload Import:** Uploads `upload-sample.csv` (`Depot East,Natural Gas,100,csv-e2e.pdf`) via `<input type="file">`, verifies `"Depot East"` appears in ledger.
6. **Live Search Filtering & Record Deletion:** Searches `"Solar Annex"`, verifies `"Depot East"` hides, clears search, deletes `"Solar Annex E2E"`.
7. **Reduction Scenario Persistence & Cleanup:** Submits `"E2E Net-Zero Plan"`, reloads page, verifies persisted scenario row, captures desktop screenshot, and deletes scenario.
8. **Modals & Period Switching:** Opens `Emission Factors` dialog, closes it; opens `+ New Period`, creates new `FY2026-Q2-*` period, verifies `0 tCO2e`, switches back to `FY2026-Q1`.
9. **Real File Downloads:** Triggers `Export CSV` (asserts `.csv` filename and `"HQ Campus"` content) and `Export PDF Report` (asserts `.pdf` filename and `%PDF-` binary signature).
10. **Responsive Viewports & Zero Errors:** Checks tablet (`768x1024`) and mobile (`375x812`) for `scrollWidth <= clientWidth` (`false` overflow), saves screenshots under `test-results/e2e/`, and asserts `0` console errors, `0` uncaught page errors, and `0` HTTP 5xx responses.

## 2. Captured Screenshots
- `test-results/e2e/desktop-public.png`
- `test-results/e2e/desktop-authenticated.png`
- `test-results/e2e/tablet.png`
- `test-results/e2e/mobile.png`
