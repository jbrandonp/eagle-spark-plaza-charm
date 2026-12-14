# Native candidate & hardware acceptance

The unsigned Windows/Linux candidate workflow validates the source, exports embedded PCK binaries, hashes the executables, starts the actual exported expedition on Linux and Windows CI VMs, and uploads the bundle plus logs. A VM headless launch is not a GPU, driver, input or human test.

## Physical benchmark (Windows PowerShell)
Extract the candidate artifact into a normal folder. Run:
```powershell
.\shadows-of-the-abyss.exe --resolution 1920x1080 -- --benchmark
```
For Linux, make the binary executable and use the same arguments. Use normal renderer settings and close other heavy applications. The game starts a deterministic action-only benchmark on seed 12, discards the first 2 seconds, measures 30 seconds, and exits. No normal save is touched. Report: Godot user data folder under `Shadows of the Abyss/benchmarks/last.json`; Windows normally `%APPDATA%/Godot/app_userdata/Shadows of the Abyss/benchmarks/last.json`. Set `--benchmark-output=path` after the separator for a custom path. The report includes measured frame time, p95/p99, FPS, draw calls, reported memory, adapter, renderer and resolution. A 60 FPS target means p95 frame time around 16.7 ms or less; VSync and frame caps affect interpretation.

## Human playtest
At least 30 attempts with 3 classes, 5 seeds, safe/vow; plus Act II–III, one challenge, all nine advanced paths, equipment crafting, save/reload and controller. Record difficulty, input comfort, warning clarity, art and audio listening, actual device/driver, resolution, settings, and benchmark JSON. Do not equate bot victories or software rendering with human acceptance.

## Distribution
GitHub Actions artifacts are unsigned test candidates only, not a public store release. Steam/itch distribution requires the owner's account, legal/license and store assets review, final product acceptance, pricing, signing decisions and explicit publishing steps. No store credentials are included. Keep main protected until these gates are accepted.
