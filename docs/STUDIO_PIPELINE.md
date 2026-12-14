# Studio pipeline — initial shared contract

Reuse Godot's renderer, resource system, animation rigs, input, audio buses and existing web/native data export. Keep the simulation independent of the scene where practical. The existing private Engine All-in-One repo is a potential consumer, not a source of assets cleared for publication. Do not copy private code into the public game.

- Content: validated JSON, shared catalog draft/round-trip pipeline, native editor.
- Asset inventory: production-inventory.mjs records SHA-256, file size and npm lockfile declarations; provenance approval remains manual.
- QA: engineering-validation, strict endgame, deterministic replay, dungeon report and export workflows.
- Release: build commit, hashes, notices, player guide, QA form; store integrations remain gated.
- Follow-up: reproducible build comparisons, formal SPDX/CycloneDX SBOM, asset-level attribution, versioned migration tests, issue templates, crash diagnostics with opt-in, platform sandbox and real hardware.

The modules are not claimed to be a complete reusable framework. Extract only after two concrete consumers establish the interface.
