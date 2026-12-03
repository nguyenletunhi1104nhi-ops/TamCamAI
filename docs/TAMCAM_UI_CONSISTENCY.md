# Shared interface foundations

Updated 2026-12-03. This change keeps the existing pink TamCam identity and standardizes its application across the app.

## Shared styles

- `src/styles/global.css` defines the brand pink scale, pale page background, white surfaces, neutral borders, text colors and subtle card shadow.
- `.ui-panel`: 20px corner radius and 24px padding; 16px radius and 18px padding on small screens. Intentional edge-to-edge panels use `p-0`.
- `.ui-stack`: 24px vertical spacing, 18px on small screens.
- `.ui-button`: minimum height 44px, 12px corners, 14px semibold text; primary, secondary, danger and icon variants. `Button` supports normal buttons and internal links.
- `.ui-input`: 44px minimum height, 12px corners and the shared border/focus style.
- `Card` provides the shared panel surface. Semantic status colors and compact task rows remain distinct from primary actions.

## Application frame

- All authenticated routes use the same maximum content width, outer spacing, header and navigation.
- Navigation and page titles use Vietnamese names. Task detail/edit and document-analysis routes receive appropriate titles.
- The header's decorative search placeholder was replaced by a working link to the task search page.
- The sidebar scrolls within short screens. Below 1024px it becomes a menu with backdrop, close control, Escape handling and inactive main content while open.
- Repeated page-title/search blocks were removed from Create Task; the shared header carries the page title. Upload has a section heading instead of a duplicate page heading.
- Cards and primary actions were migrated across Dashboard, Tasks, Calendar, Upload, Analytics, Profile, Settings, task forms/details and chat review surfaces.
- Profile name/email wrap on small screens. The calendar board scrolls horizontally as a single unit when there is insufficient width for seven days.

## Validation

- ESLint on `src`: passed.
- Production build: passed.
- Calendar interaction component tests: passed.
- Task onboarding, notification lifecycle, sync state, quick actions and personalized greeting tests: passed. The icon mock was updated for the new menu icon.
- Chat refactor smoke check: passed. AI review UX checks: 8/8 passed. Chat.jsx changes are limited to presentation classes; no broad decomposition was performed.
- Isolated Firebase Hosting preview reviewed in browser: Dashboard, Calendar, Upload and Chat at desktop size; Calendar, Profile and Create Task at 390×844.
- Mobile menu opened, closed with Escape, and navigated to another route. Profile and Create Task content had equal scroll/client widths (351px), without horizontal overflow.
- The preview expires automatically after one day. No backend permissions or Firestore rules were changed for this UI work.

The preview review checks layout and navigation. Real-service upload/Q&A/calendar verification remains documented separately in `TAMCAM_PUBLIC_DEPLOYMENT_REPORT.md` and `TAMCAM_CALENDAR_INTERACTIONS_REPORT.md`.
