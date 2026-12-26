# Frontend and User Experience — EcoTrack: Organisational Carbon Accounting (EN04)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. Frontend Stack
- Next.js `15.5.31` (App Router, `output: "standalone"`), React 19, TypeScript 5.7.

## 2. Screens & Components
- `frontend/src/app/page.tsx`: Dashboard KPIs, reporting period selector, CSV/PDF export triggers, and alert banner.
- `frontend/src/components/AuthBar.tsx`: Sign In, Registration, and Sign Out bar with token persistence.
- `frontend/src/components/ActivityPanel.tsx`: Scope/category/search filters, manual activity logging form, CSV file/paste uploader, and record deletion.
- `frontend/src/components/ScenarioPanel.tsx`: Reduction scenario modeler, DB persistence, and saved scenarios list.
- `frontend/src/components/ReferenceModals.tsx`: Modals for creating `ReportingPeriod` and inspecting/adding `EmissionFactor`s.

## 3. Accessibility & Responsiveness
- Skip-to-content link, `:focus-visible` outlines, ARIA labels/dialogs/live regions, and responsive single-column stacking under `860px`.
