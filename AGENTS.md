# AGENTS.md — FixLah (Home DIY Maintenance Simulator)

> Shared instructions for humans and AI coding agents collaborating on this repository during **JustBuildLah**.

## 1. Project Vision & Current Scope
- **Vision:** A repository of interactive home DIY maintenance simulators.
- **Current MVP (Aircon-first):** Users upload or record a photo/video of a broken split-unit aircon (error codes, blinking LEDs, leaks, noises) → Gemini diagnoses the issue → renders an interactive step-by-step repair checklist synced with a **3D schematic**.

## 2. Architecture & File Map
Keep the stack **zero-build** (plain ES modules + CDN Three.js) unless a decision in `DECISIONS.md` explicitly approves a bundler.

- `index.html` — Zero-scroll 3-screen mobile-first wizard (`1. Model` → `2. Problem` → `3. Guided Repair` with horizontal timeline, Prep view, focused 1-step view, 3D/Photo toggle, and API key modal).
- `styles.css` — Dark theme styling, wizard stepper, horizontal timeline, and responsive layout.
- `app.js` — Main app logic, Gemini `gemini-3.5-flash-lite` REST call (`responseMimeType: "application/json"`), brand-aware granular demo presets, per-step inline SVG action cues, close-up "What to look for" reference photos, Google Gemini Native TTS (`gemini-2.5-flash-preview-tts` with browser `speechSynthesis` fallback), and per-step/batch Decisions API accuracy UI.
- `decisionVerifier.js` — Multimodal Gemini Decisions API (`gemini-decision-1`, `POST /v1beta/decisions`) verifier checking 5 calibrated accuracy/safety dimensions per step (part mapping, 3D motion, reference photo, 2D cue caption, DIY safety).
- `schematic3d.js` — Procedural Three.js 3D Model Registry (`MODEL_REGISTRY`: Mitsubishi Electric Starmex & Daikin iSmileEco) with named parts:
  `isolator`, `panel`, `filters`, `coils`, `drain_tray`, `drain_pipe`, `louver`, `pcb`, `chassis`.
- `photoGuide.js` — Real-photo part locator with calibrated hotspot circles synced to each repair step.
- `errorCodes.js` — Verified official manufacturer error-code lookup table (Sharp & Daikin).
- `img/` — Reference images (`starmex-ref.jpg` plus 9 per-part close-ups `ref-*.jpg`) and `CREDITS.md`.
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
6. **Diagrams, 3D motions, and reference images MUST be physically accurate:**
   - Every reference photo/illustration must match the **exact selected brand & model** (never substitute a different brand or decades-old unit).
   - Every hotspot circle (`photoGuide.js`) must be visually inspected and calibrated against the actual image file.
   - Every 3D animation (`schematic3d.js`) and inline SVG cue (`app.js`) must match the real-world physical motion described in the text (e.g., split-unit mesh filters slide **downward and forward** out of their angled tracks, front panels lift upward from the bottom corners).
   - Never guess or fabricate error-code meanings—only cite verified official manufacturer tables (`errorCodes.js`) or explicitly mark codes as unverified.
