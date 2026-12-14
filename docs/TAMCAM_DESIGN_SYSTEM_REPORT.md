# TamCam AI design-system consistency

## Direction and tokens

The existing React/Tailwind application now uses neutral gray page backgrounds, white cards, subtle borders, restrained shadows and pink for identity, primary actions, selected navigation and relevant emphasis. Calendar Mobile remains a reference for compact hierarchy, rather than a copied iOS interface. No product modules or new backend capabilities were introduced.

`src/styles/tokens.css` extends the existing `--app-*` contract. `global.css`, Dashboard and Calendar reuse these tokens. Tailwind's existing pink/gray/shadow utilities refer to the same palette and elevations.

| Foundation | Values / intent |
| --- | --- |
| Brand | `#ec4899`, retained for TamCam identity |
| Primary action | `#db2777`, hover `#be185d`; readable white action text |
| Secondary | Slate `#475569`, white/subtle neutral surfaces |
| Page / card | `#f7f8fa` / `#ffffff` |
| Border / text / muted | `#e5e7eb` / `#1f2937` / `#6b7280` |
| Semantic accents | Green success, amber warning and red danger retain meaning |
| Typography | Existing Inter/system stack; body 14px, metadata 12–13px, section 17px, page heading 24px |
| Spacing | 4, 8, 12, 16, 20, 24, 32px |
| Radius | 8px small elements, 12px controls, 16px cards; circular avatars/date markers remain circular |
| Shadow | Subtle card elevation and one restrained raised/modal elevation |
| Icons | Lucide; metadata 14px, buttons 18px, section icons 20px; consistent 1.8 stroke |
| Motion | 150ms controls, 180ms navigation; reduced-motion support remains |

`UI_BREAKPOINTS` centralizes the JS thresholds. CSS media/container conditions retain literal values because custom properties cannot be used in those conditions. Navigation remains a drawer below 1200px; Calendar's compact mode uses 640px. Dashboard and header queries use actual container width. These serve different space requirements and are intentionally not forced to share one viewport threshold.

## Component review and reuse

| Component | Result |
| --- | --- |
| Button / Icon Button | Existing Button variants retained; shared focus, active, disabled, sizes and primary/secondary/danger tokens. Task Detail actions reuse Button. Chat mobile keeps a labelled new-conversation icon control when space is tight. |
| Card / Stats Card | Existing Card and `ui-panel` retained, with shared border, radius and shadow. Stats use semantic Lucide icons rather than emoji keys. |
| Task Card | Compact Dashboard and detailed list variants remain separate because they present different information. Both reuse status/priority badges and display-label mappings. |
| Section Header | A small shared SectionHeader now serves Dashboard, Upload, Analytics, Settings and Task Detail sections. Title, description, icon, right action and spacing follow one structure. |
| Status / Priority Badge | Shared presentation components avoid repeating tone and label maps. Unknown priorities use a neutral style rather than implying low priority. |
| Input | Existing FormInput/FormSelect retained; shared control/focus tokens. Only option labels are translated; submitted values remain unchanged. |
| Modal | Existing calendar and chat review flows retain their behavior; card radius, border and raised shadow are aligned. No generic modal framework added. |
| Empty / Loading / Error | StateMessage reuses common presentation with appropriate status/alert roles, retry action and a reduced-motion-aware skeleton. Existing TaskSyncError delegates to it. Inline form validation remains local. |
| Tooltip | Existing native title help retained, with explicit accessible names for icon-only actions. Essential task metadata remains visible instead of being hidden exclusively in tooltips. No custom tooltip framework added. |
| Progress | Existing accessible progress bars/indicators retained. Different ring and chart use cases are not forced into one abstraction. |

Large information panels no longer rely on pink fills. Task Detail checklist/reminder sections no longer create unnecessary white cards inside their parent card. Colored badges, warnings, success states, avatars and selected controls retain purposeful accents.

## Icons and language

- Existing Feather imports were mapped to Lucide equivalents while retaining local aliases to minimize unrelated code churn. Decoration-only emoji in upload guidance, document icons and task creation panels were replaced with meaningful icons.
- No i18n framework was present. `uiLabels.js` provides a small presentation mapping for existing category/status/settings labels; it does not replace database values or translate user content.
- UI labels use Tổng quan, Công việc, Danh sách công việc, Hạn hoàn thành, Chung, Đã hoàn thành, Đang chờ, Đang thực hiện, Lịch, Thống kê, Hồ sơ and Cài đặt. Dynamic Dashboard/Analytics wording and analysis labels were reviewed as well as JSX text.
- User-entered titles, document contents, AI responses, API/model identifiers, routes, field names and stored enum values are not rewritten. In particular `General`, `Study`, `Completed` and setting values remain valid data values even when the controls show Vietnamese labels.
- Profile's counters read the existing shared task-state normalization, so legacy and canonical statuses are presented consistently without modifying saved records.
- The document continuation panel is labelled as guidance rather than implying an implemented analysis-history module. Rule-based insights do not claim an AI cloud result.

## Validation

- Targeted ESLint and production build passed.
- Existing Dashboard synchronization, task onboarding, Calendar interaction, chat smoke and AI action review suites passed.
- Added checks verify that translated select labels preserve submitted values, unknown user labels remain intact, shared badges display Vietnamese, primary/danger/success actions support at least 4.5:1 white-text contrast, and CSS/JS navigation thresholds agree.
- An AST comparison against the before-change workspace preserved **193 API/data-write/query/navigation/control-value contracts across 84 existing JSX files**. This check includes request calls and form values, rather than relying only on a successful build.
- Browser review covered 11 existing screens/views at 320px, 768px and 1440px: Dashboard, Task List, Task Detail, Calendar, Chat chrome/messages, Upload, AI Analysis, Analysis Result, Analytics, Profile and Settings. The 33 checks showed no horizontal page overflow and no remaining requested English UI terms in the fixture content. Calendar Mobile and Dashboard Desktop were visually compared.
- Chat visual review uses its actual extracted chrome/message components with sample messages; it does not claim a live AI response. Other views use fixture adapters for auth/Firestore and sample analysis data. Writes are disabled in the preview; Analysis Result's existing auto-save attempt is intentionally blocked by the adapter.

The isolated Hosting preview expires after one day. Production Hosting and Render were not deployed during this change. No real account, document, calendar event or task was changed by browser verification.
