# Welcome screen and persistent login

The welcome screen keeps the Desktop - 2 cloud background and greeting. Its brand now uses the same BrandContents component as the home sidebar: /tamcam-logo.png, TamCam AI lettering, colors, sizing and subtitle. This follows the user's request to match the home page branding.

SlideToStart uses pointer capture to drag the mascot from left to right. Releasing before 90% resets the handle; completing the drag enters the app once. Clicking the track does not enter. Pointer cancellation resets the handle, and keyboard arrows, End, Enter and Space provide accessible operation. The control uses the same mascot as the home page.

Firebase local persistence restores login after a tab is closed. A new tab shows the welcome screen; completion records entry for that tab and returns to the requested internal page. Reloading an entered page keeps its entry marker. Explicit sign-out remains available. A browser that restores an old sessionStorage can retain the entered marker for a restored tab.

Validation: targeted ESLint, production build and welcome-session tests pass. Browser checks against an isolated preview of the actual shared components verified a short drag resets, full drag completes, track clicks do not complete, and Enter completes. Layout and drag were checked at desktop and 390×844; the mobile document has no horizontal overflow. No new Firebase test account was created for this UI change. The existing real browser login helper now enters through the slider using Enter.