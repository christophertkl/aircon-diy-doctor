# AGENTS.md — FixLah (Home DIY Maintenance Simulator)

> Shared instructions for humans and AI coding agents collaborating on this repository during **JustBuildLah**.

## 1. Project Vision & Current Scope
- **Vision:** A repository of interactive home DIY maintenance simulators.
- **Current MVP (Aircon-first):** Users upload or record a photo/video of a broken split-unit aircon (error codes, blinking LEDs, leaks, noises) → Gemini diagnoses the issue → renders an interactive step-by-step repair checklist synced with a **3D schematic**.

## 2. Architecture & File Map
Keep the stack **zero-build** (plain ES modules + CDN Three.js) unless a decision in `DECISIONS.md` explicitly approves a bundler.

- `index.html` — Single-page mobile-first UI (capture/upload, symptom chips, diagnosis card, 3D viewer, repair checklist, API key modal).
- `styles.css` — Dark theme styling and responsive layout.
- `app.js` — Main app logic, Gemini `gemini-3.5-flash-lite` REST call (`responseMimeType: "application/json"`), demo presets, and checklist-to-3D synchronization.
- `schematic3d.js` — Procedural Three.js 3D Split-Unit Aircon model (`AirconSchematic3D`) with named parts:
  `isolator`, `panel`, `filters`, `coils`, `drain_tray`, `drain_pipe`, `louver`, `pcb`, `chassis`.
- `DECISIONS.md` — Collaborative Architecture & Product Decision Log.

## 3. Local Development
No `npm install` required:
```bash
python3 -m http.server 8080
```
Open `http://localhost:8080`.

## 4. Collaboration Rules (Humans & Agents)
1. **Pull before starting:** Always `git pull --rebase origin main` before making edits.
2. **Avoid merge conflicts:** Coordinate who owns which file (`schematic3d.js` vs `app.js` vs new appliance modules) or work on short-lived feature branches (`feat/<name>`).
3. **Log significant choices:** Whenever you change the stack, add a new appliance/model, change the Gemini JSON schema, or alter UX flow, append an entry to `DECISIONS.md`.
4. **Never commit secrets:** Gemini API keys stay in browser `localStorage` (`fixlah_gemini_api_key`) or untracked `.env` files — never hardcode keys in committed files.
5. **Keep Demo Mode working:** Any new appliance or UI feature should include at least one offline demo preset so the pitch works even on flaky event Wi-Fi.
