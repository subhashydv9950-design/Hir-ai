# HIR AI

An independent workspace for planning animated explainer videos.

## Run locally

1. Install Node.js 20 or newer.
2. Run `npm install`.
3. Run `npm run dev`.
4. Open the local Vite address shown in your terminal.

## Current prototype

- Responsive creative workspace and project starter.
- Topic-to-scene outline generator (local deterministic demo, not a hosted AI model).
- Animated Three.js scene preview with orbiting geometry and lighting.
- Scene selection, editable titles and narration scripts, and adjustable durations.
- Browser autosave for the current workspace.
- Import and export project files as portable JSON.
- Distinct animated geometry for different scene previews.
- Storyboard playback controls with automatic scene advancement based on each scene's duration, plus previous/next navigation.
- GitHub Actions production-build check.
- Landscape (16:9) and portrait (9:16) project format selection.

## Not implemented yet

Hosted AI script generation, text-to-speech, a full multi-track editor, automated video rendering, and MP4 export are future work. The 3D preview is a live browser scene, not an exported video.

## Independence and licenses

HIR AI is an original implementation. It does not include copied source code, branding, templates, or assets from other projects. Dependencies are third-party packages and remain subject to their respective licenses.
