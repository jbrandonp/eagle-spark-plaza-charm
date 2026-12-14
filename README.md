# Shadows of the Abyss — START HERE FOR META MUSE SPACES

Source branch: engineering/stabilization. Keep this repository as source of truth. Do not redesign, simplify or rewrite the rules, visual identity or French text.

## Choose a compatible target (in order)
1. Full campaign: use the **muse-godot-full-campaign** artifact from the latest successful Muse Space portability workflow. The verified `distribution/muse-space/full/` directory will also be published if both native checks pass and files fit GitHub limits. Import the whole static directory as one Space if the actual host permits JavaScript, WebAssembly, WebGL 2 and same-origin assets. Keep index.html, index.js, index.wasm, index.pck and generated companion files together, including notices. Single-threaded Compatibility export, no backend, no COOP/COEP requirement. Serve via HTTP(S), do not open as file://. Full native progression (8 floors, 20 tiers, 9 specializations, forge, journal, bestiary and local achievements); touch controls in expedition, landscape recommended on phone. The original 3D assets, audio, simulation and data are reused.
2. If the Space cannot run WebAssembly/WebGL or import multiple files, use the **muse-canvas-single-file** artifact, or the prebuilt index.html in branch distribution/muse-space after both browser checks pass. This is the original Canvas 2D game with 4 floors and existing shared mechanics; do not pretend native-only additions are present. It is self-contained, no runtime CDN, package installs, server, secrets, database or authentication. Portrait, landscape, touch and mouse/keyboard layouts. In a source-based host run npm ci && node scripts/build-muse.mjs from the repository root.
3. If inline script/module policy prohibits the single file, keep muse/index.html, muse/main.tsx, muse/space.css and existing src/game and src/components/abyss-game.tsx plus src/styles.css; build using muse/vite.config.mts without inlining, and mount the existing AbyssGame. Use only a verified official host storage adapter if needed. Do not invent SDK methods or use Grok/Neon/Auth scaffolding.
4. If the host cannot support either executable format, report the exact blocked feature. Do not replace the game with a screenshot, mockup or drastically simplified mini-game. A user-approved hosted link is a fallback, not proof it runs in Muse.

## Acceptance inside Muse
- Launch, select all 3 classes, move, attack, cast, dodge, interact, loot, inspect inventory, skills, map, save, reload, resume.
- Desktop keyboard AZERTY/QWERTY and mouse; mobile actual multitouch and orientation change. Canvas fallback includes text export/import of save; Godot uses its Web user:// storage (confirm persistence after Space reopening). Saves across the 2 engines are NOT interchangeable.
- Repeat on PC and physical mobile within Muse. Verify WebGL/WASM support, asset sizes, sandbox restrictions, visibility, audio unlock, storage persistence and no network/console errors. Test progression and full endgame in full native mode. Record two separate pass reports with screenshots, exact platform and limitations. CI Chromium/WebKit and software WebGL are not actual Muse.
- No permissions, account access, paid service, external publishing or telemetry required. Do not upload private Engine All-in-One code or change main.

## Prompt to Muse
"Create a playable Space called Shadows of the Abyss using this repository, following MUSE_IMPORT.md exactly. Prefer the verified full Godot Web package if supported; otherwise use the verified self-contained Canvas index.html. Reuse the compiled game and its source without rewriting it. Make the game usable inside the Space on mobile and PC, preserve all supported gameplay and assets, adapt only the host integration where necessary. Test twice on both form factors and report concrete limitations rather than claiming success for untested features."

Full package not published for this commit; consult the Godot QA job.
