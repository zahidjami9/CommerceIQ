# Sidebar regression retest — 8 December 2026
Source: user-supplied connected-browser result after the focus-restoration patch.

- Dashboard and Products at 390 CSS px: immediately after Escape, before Tab, active element was Open navigation.
- aria-expanded=false; background no longer inert on both pages.
- Shift+Tab wrapped from Close navigation to Sign out; Tab wrapped back on both pages.
- Previously reproduced focus-restoration defect no longer reproduced.

This is a targeted regression pass; it does not certify every route, animation or accessibility criterion.
