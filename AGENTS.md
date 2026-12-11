# renanbez-homepage

Personal 3D voxel diorama homepage for Renan Bez (`renanbez.com`).

## Stack

- **Framework**: Waku (React RSC on Vite)
- **Package manager**: `pnpm`
- **3D**: Blender (`.blend` source + Draco-compressed `.glb` export) rendered with Three.js + React Three Fiber
- **Styling**: Tailwind CSS
- **Content**: MDX

## Scene & Architecture

- The 3D scene is a nighttime voxel cutaway of Renan's L-shaped home office, mounted once in the root layout so navigation never reloads WebGL/WebGPU.
- The 45" curved ultrawide monitor acts as the dynamic hover preview screen (showing the Tower of Babel wallpaper while idle, switching to a preview of the hovered object's destination).
- Pages open inside a terminal-style overlay panel on top of the diorama: `/about`, `/works`, `/books`, `/uses`.
- External links open in a new tab with hover previews on the monitor: Substack (blog) and Letterboxd (movies).
- Interactive scene easter eggs (no dedicated pages): the Porygon plush (Pokemon Champions GM2) and the coffee mug.
- Never commit personal reference photos (`resources/reference/` is gitignored because this repository is public).

## Agent skills

### Issue tracker

GitHub Issues on `rbbalestrin/renanbez-homepage` (via `gh` CLI). See `docs/agents/issue-tracker.md`.

### Domain docs

Single-context (`GLOSSARY.md` and `docs/adr/` at the repo root, created lazily). See `docs/agents/domain.md`.
