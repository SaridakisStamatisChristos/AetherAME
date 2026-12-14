# Campaign F — integrated workstation

Run `npm start` with Node.js 22+ and visit http://127.0.0.1:8787. No package installation, network service or GPU is necessary. A modern browser with BigInt, ES modules, Web Workers and localStorage is required.

F1: eleven engine modes call the same public APIs as the CLI. A dedicated worker isolates bounded computation from UI; cancellation and 30-second timeout terminate/recreate it and restore the last completed session. No HTML injection: all mathematical text is rendered with textContent, and SVG attributes come from bounded numeric preview data.

F2: approximate geometry plots with equal axis scale, proof nodes with dependency references, complete exact JSON certificates, experiment summaries and graph claim inspection. Plots are not mathematical evidence.

F3: localStorage persists the latest 30 request descriptors and a bounded knowledge graph. Imported sessions replay graph evidence; request history is not trusted proof. Export manually when browser storage fails or is cleared. Single-tab/single-writer use is recommended. Graph size limits apply.

F4: session and graph JSON import/export; graph format shared with the CLI and Node snapshot store; separate result export. Import replaces the session or graph after verification. No cloud. The loopback server has an exact asset allowlist, restrictive CSP, no CORS, and rejects non-loopback Host headers. Historical HTML is not served.

F5: release version 1.0.0, four-runner regression matrix, integrated engine/session/server tests, and documented limits. A separate real-Chrome smoke job uses the runner-installed browser and native Node WebSocket/CDP (no npm dependencies). It exercises six engines, SVG and proof views, storage reload, cancellation, real file import, forged-graph rejection and text rendering. Browser smoke qualification is limited to the tested Chromium environment; other browser engines require separate testing. Final release requires actual green evidence. The browser readiness marker is set only after worker initialization completes.
