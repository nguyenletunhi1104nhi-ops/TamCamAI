# Dashboard responsive layout and content density

## Breakpoints and available content width

- App Layout, Sidebar CSS and MainLayout's desktop-menu listener now agree on 1200px. Below that viewport width the 240px sidebar is an overlay drawer, including landscape tablets at 1024px. Above it the sidebar occupies its own column. Main content retains a 1280px maximum width.
- Dashboard has a named inline-size container. Its layout queries use the width remaining after navigation, padding and the scrollbar, rather than viewport utility classes such as `xl:grid-cols-3`.
- KPI cards use one column below 260px of content, two normally, and four only when the container reaches 600px. This avoids narrow forced columns and a three-plus-one orphan layout.
- Content stacks below 680px; above that width two independent stacks use the available width. Above 940px the main stack receives more space. Independent stacks prevent the shorter Today schedule card from leaving a large gap before suggestions.
- Header actions also follow the header container: search is hidden below 800px of header content and the profile button below 580px. Long greeting names wrap; the profile label truncates while keeping the avatar stable.
- Escape closes the navigation drawer and restores focus after the main region is no longer inert. Resizing an open drawer into desktop mode closes its overlay.

## Density and mobile Task Card

- Shared DashboardSection standardizes headings, optional descriptions and right-hand actions without additional decorative inner cards.
- Dashboard gaps are 12–16px, panels use 16px padding and KPI cards 12px. Empty schedule/upcoming messages no longer have a large nested colored container. Schedule rows use simple separators.
- Task title and category wrap naturally, including strings without spaces. Priority, deadline, status and progress remain available. On very narrow content, the smaller decorative icon stays beside the title while the progress indicator moves to the metadata row.
- Task cards remain native links to existing details; hover, focus-visible and active feedback remain in CSS. Links and buttons retain appropriate touch sizes. Metadata uses 12–13px text, body text 14–15px; headings are not reduced to tiny labels to make things fit.
- The progress chart stays 220px tall, with explicit axis width and inner margins so its day labels and data points retain breathing room.

## Suggestions and source transparency

The previous Dashboard component did not request AI results: it derived suggestions from deadlines, priority and task state. It is now labelled **Gợi ý công việc**, with an explicit rule-based source description. It does not claim a successful AI analysis or create an AI result placeholder.

- An explicit button opens the existing AI chat for actual AI interaction.
- The main suggestion is visible; supplementary rationale is in a native expandable details element. Decorative mascot and nested pink card have been removed.
- Loading, sync error with retry, no-task empty state and completed-only state are handled separately. Cached or failed data does not produce a confident suggestion.
- Active tasks with an old start date but no deadline receive a review-plan message, rather than the false claim that no work remains.

## Browser verification

Tested in the in-app Chromium browser against an isolated Firebase Hosting preview using local fixture adapters. The preview has sample tasks, events and a deliberately long display name; it does not connect to the user's Firestore or execute writes. Height was 900px for the width matrix.

| Viewport width | Dashboard content width | Navigation | KPI columns | Content columns | Horizontal overflow / clipped task titles |
| --- | --- | --- | --- | --- | --- |
| 320 | 281 | Drawer | 2 | 1 | None |
| 375 | 336 | Drawer | 2 | 1 | None |
| 390 | 351 | Drawer | 2 | 1 | None |
| 430 | 391 | Drawer | 2 | 1 | None |
| 768 | 721 | Drawer | 4 | 2 | None |
| 1024 | 977 | Drawer | 4 | 2 | None |
| 1280 | 985 | Sidebar | 4 | 2 | None |
| 1440 | 1145 | Sidebar | 4 | 2 | None |
| 1920 | 1280 | Sidebar | 4 | 2 | None |

Additional checks:

- No overlapping Dashboard panels in the matrix. At two-column sizes, the schedule-to-suggestions gap is 16px regardless of the task list height.
- At a 1440px viewport with Dashboard constrained to a **460px parent**, it correctly falls back to two KPI columns and one content column without overflow. This verifies container-based behavior independently of viewport width.
- Enter on a task card opens the existing detail route. Escape closes the drawer and restores focus to `app-menu-toggle`. Changing 1024px → 1280px while the drawer is open removes the overlay and main-region inert state.
- The notification panel stays within the 320px viewport. Expanded suggestion rationale does not overflow. Empty, loading, error and completed-only fixtures display their corresponding messages without horizontal overflow.
- Visual review at 320px, 768px and 1440px, including a long task title without spaces. No browser console errors in the full fixture.
- Targeted ESLint, production build, `test:dashboard-sync` and `test:task-onboarding` passed. The shared-state regression test also covers the new suggestion states and retry behavior.

## Delivery boundaries

Source changes and a short-lived preview are complete. The production Hosting site and Render services were not deployed during this change. The preview expires after one day and intentionally uses sample data; final production release should use the normal clean release process to avoid including unrelated workspace changes.
