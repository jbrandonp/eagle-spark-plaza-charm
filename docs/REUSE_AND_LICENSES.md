# Reuse and licensing register

This repository is public, but there is no top-level license. Public access
does not by itself grant permission to redistribute third-party content.
Do not bulk-copy the platform scaffold into Engine All-in-One.

| Component | Evidence | Reuse decision |
| --- | --- | --- |
| generate2dmap | .grok/skills/generate2dmap/SOURCE.md and LICENSE | MIT upstream, preserve notices; check modifications |
| generate2dsprite | .grok/skills/generate2dsprite/SOURCE.md and LICENSE | MIT upstream, preserve notices; check modifications |
| video2dsprite | .grok/skills/video2dsprite/SOURCE.md and LICENSE | MIT upstream, preserve notices; check modifications |
| building-games, controls, design-ui, threejs | No individual license identified in repository tree | Read for architecture review; do not redistribute text or scripts without permission |
| auth, neon, xai-api, imagine-grok-build, PWA/preview infrastructure | Platform-specific interfaces and environment assumptions | Keep isolated; do not assume endpoints or tools are available elsewhere |
| Game source and specification | No top-level license identified | Owner to decide licensing before external distribution |

The three MIT source records identify agent-sprite-forge
(https://github.com/0x0funky/agent-sprite-forge), revision
53dce6055984c610d833e77887939cbd0fb1c92b. The upstream and bundled notices
must be checked before copying adaptations. Prefer the upstream licensed
version when building a portable module.

## Portable engineering patterns
- Data-driven combat and deterministic tests.
- Input direction checks from camera basis.
- Asset approval gates: no generation before gameplay passes.
- Browser QA and independent test runner, adapted to the target toolchain.
- Separate simulation, rendering, UI and persistence.

No files have been copied to another repository. License verification here
is an inventory based on the bundled SOURCE.md and tree, not legal clearance.
