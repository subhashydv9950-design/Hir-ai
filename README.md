# HIR AI

An independent workspace for planning animated explainer videos.

## Run locally

Run `npm test` for the automated test suite. See [setup and verification](docs/setup.md) for gateway, cloud configuration, and deployment limitations.

1. Install Node.js 20 or newer.
2. Run `npm install`.
3. Run `npm run dev`.
4. Open the local Vite address shown in your terminal.

## Current prototype

- Responsive creative workspace and project starter.
- Topic-to-scene outline generator (local deterministic demo, not a hosted AI model).
- Animated Three.js scene preview with orbiting geometry and lighting.
- Scene selection, editable titles and narration scripts, and adjustable durations.
- Browser autosave for the current workspace, with uploaded scene narration audio persisted separately in IndexedDB.
- Import and export project files as portable JSON.
- Distinct animated geometry for different scene previews.
- Storyboard playback controls with automatic scene advancement based on each scene's duration, plus previous/next navigation.
- Browser-based animated storyboard export to WebM at 1280×720 (16:9) or 720×1280 (9:16), with per-scene progress and optional uploaded narration audio.
- GitHub Actions production-build check.
- Landscape (16:9) and portrait (9:16) project format selection.

## Not implemented yet

The branch includes a hosted AI gateway implementation and optional cloud conversation code. Live provider and database integration are not verified by CI. Advanced multi-track editing and MP4 export are future work. The editor includes browser-based narration playback using the device's available speech voices. Users can optionally upload a separate audio recording for each scene; recordings are persisted in browser IndexedDB across sessions and mixed into WebM export. Browser storage can be cleared by the browser or unavailable in private browsing. The interactive Three.js preview remains a live browser scene.

## Independence and licenses

HIR AI is an original implementation. It does not include copied source code, branding, templates, or assets from other projects. Dependencies are third-party packages and remain subject to their respective licenses.
