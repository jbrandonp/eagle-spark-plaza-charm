# Muse Spaces — import-ready browser client

Use this entry, not the original full-stack app. The React component and all gameplay modules are reused directly. No login, database, Grok runtime, backend, server API or CDN at runtime.

From repository root: npm ci && node scripts/build-muse.mjs. Output dist-muse/index.html is a single HTML file (inline JS/CSS), intended for import or static serving inside a Space if supported. The CI artifact contains the file. Source entry: muse/main.tsx. Do not copy the full-stack scaffolding or regenerate combat. The separate Godot Web package preserves the expanded four-class, ten-floor native campaign, see MUSE_IMPORT.md.

Storage: localStorage with session-memory fallback; export/import text saves if blocked or migrating between devices. V3.8 Canvas source expands the campaign to ten floors, including Vigile and RPG progression. Legacy four-floor saves preserve their campaign scope. The engines have distinct combat implementations and saves. No cross-device sync is assumed.

Meta's public announcement describes generated experiences but does not publish a guaranteed arbitrary-code import format or asset-size/CSP limits. Muse must validate the actual host, not assume Chromium emulation equals an in-app test.
