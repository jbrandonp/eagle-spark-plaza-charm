# Shadows of the Abyss — Muse-first

This is the source repository for an original French-language offline ARPG. **[Muse integration instructions](MUSE_IMPORT.md)** are the current delivery contract. The verified compiled delivery is [muse-ready/](muse-ready/) in the same main branch. Use the full 3D package whenever the Space supports WebAssembly, WebGL 2 and same-origin assets; otherwise use the self-contained original 4-floor Canvas reference.

The single branch `main` contains both the complete source and verified distribution. The current development track adds Vigile, the optional fourth act, crafted sets, optional floor contracts, native save transfers and responsive Web controls. The Godot and Canvas rules intentionally differ in native-only content; their save formats are not interchangeable. Steam and external stores are out of scope for Muse.

- Import: [MUSE_IMPORT.md](MUSE_IMPORT.md); prefer `muse-ready/space/` once its new acceptance gate publishes it, not the entire source tree.
- Current scope and evidence: [Muse roadmap](docs/MUSE_V37.md).
- Run source audit: `node scripts/audit-muse.mjs source`.
- Build Canvas: `npm ci && node scripts/build-muse.mjs`.
- Full package: verified Godot 4.4.1 single-threaded Web Compatibility export (CI).
- CI: engineering, endgame, Muse portability. Green automation is not physical-device or Meta-app acceptance.

Historical production documents remain for traceability. The Muse scope supersedes their Steam/store-related suggestions.
