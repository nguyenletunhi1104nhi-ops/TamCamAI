# Welcome screen and persistent login

Implements Figma Desktop - 2 (file dNYEhUv1yo0vi1VnFu1A09, frame 3:4) at /welcome, using exported cloud, mascot and circle assets with locally hosted Telex and Inter fonts. Font licenses are included under public/licenses.

Firebase local persistence restores the signed-in user after closing a tab. Protected pages wait for authentication, then show the welcome screen on a new tab. “Bắt đầu” records entry for the current tab and returns to the requested internal page (dashboard by default). Reloading an entered page does not interrupt the user with the welcome screen. Explicit sign-out remains available.

Validation: welcome-session tests pass for new entry, reload, new tab, user isolation, unavailable storage and safe return paths. Targeted ESLint and production build pass. Browser preview verified at 1440×1024 and 390×844; all four image instances load. Real Firebase sign-in, welcome → dashboard, dashboard reload, close tab → reopen tasks → welcome → tasks passed. Existing browser integration login helper now accepts the welcome step.

Full browser restart and restoration of a browser's previous session were not simulated. A browser that restores sessionStorage can retain the already-entered marker for that restored tab.
