# DSH Music Widget · plugin runtime

This folder is the DSH host/client bundle. See the repository root `README.md` for features, installation, build and troubleshooting.

Runtime entry points:

- `index.js` — DSH host routes, helper lifecycle, floating-window bridge.
- `client.js` — sidebar UI, panel/system adapters, lyrics, settings.
- `float-window.ps1` / `float-window.exe` — native always-on-top player.
- `helper.ps1` — Windows GSMTC / CoreAudio bridge.
