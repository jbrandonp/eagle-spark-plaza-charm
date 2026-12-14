# Muse V3.8 — host-specific packaging

Based on the user-supplied Muse import report (14 December 2026), package the unchanged Godot executable into 5,000,000-byte pieces, verify every piece and the original full SHA-256, serve from assets/full/, extract bundled Canvas script and CSS, and present a launcher with device diagnostics, progress and an explicit fallback. No external runtime requests. Return control occupies its own strip outside the game viewport. The raw verified packages remain preserved.

Release gate: original Chromium/WebKit and Godot tests plus dedicated Space-shaped package tests with corrupted chunk rejection, both Canvas browser profiles, two native runs. The real Muse host and physical devices still require acceptance. No claim of clearing Meta's risk policies.

Canvas now ports the fourth class, native-derived additional floors and lore, 20-tier progression, bestiary, contracts, specializations, forge and set bonuses. This is a separate 2D simulation with adapted boss behavior; action-only balance and exhaustive mechanical parity are not claimed. Existing four-floor saves retain their original scope. Still open: shared save migration, physical GPU/audio/multitouch, professional art, dependency vulnerability remediation. Keep the existing safe distribution until every package gate passes.
