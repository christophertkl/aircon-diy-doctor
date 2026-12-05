# Collaborative Decision Log (DECISIONS.md)

Track key product, UX, and technical decisions made during **JustBuildLah** so both teammates and AI agents have shared context.

---

## Template for New Decisions
```markdown
## ADR-XXX: <Short Title>
- **Date:** YYYY-MM-DD HH:MM
- **Author(s):** <Name(s)>
- **Status:** Proposed | Accepted | Superseded
- **Context:** Why are we making this decision?
- **Decision:** What did we decide?
- **Consequences / Next Steps:** Trade-offs or follow-ups.
```

---

## ADR-001: Start with Split-Unit Aircons as the First Appliance
- **Date:** 2026-12-05 11:35
- **Author(s):** Team FixLah
- **Status:** Accepted
- **Context:** We want to build a repository of home DIY maintenance simulators, but need a working end-to-end demo within 20 minutes.
- **Decision:** Focus the initial vertical slice on split-unit aircons (leaking water, blinking timer LEDs, warm air/dirty filters) before expanding to washing machines, fridges, or water heaters.
- **Consequences / Next Steps:** Prompts, symptom chips, and 3D schematics are tailored to split-unit aircons first; future appliances can be added as pluggable modules.

## ADR-002: Zero-Build Static Web App + Client-Side Gemini 2.5 Flash
- **Date:** 2026-12-05 11:36
- **Author(s):** Team FixLah
- **Status:** Accepted
- **Context:** Time is tight at the hackathon; `npm install` and backend deployment add friction. We need native video + audio + image understanding.
- **Decision:** Build a zero-build static web app (`index.html`, `styles.css`, `app.js`) that calls the Gemini `gemini-2.5-flash` REST API directly from the browser using a user-supplied key stored in `localStorage`, returning structured JSON (`responseMimeType: "application/json"`). Include offline demo presets for instant testing.
- **Consequences / Next Steps:** Zero setup time for collaborators (`python3 -m http.server 8080`). Video uploads are capped at ~18MB inline base64 (fine for 10–15s clips). If we deploy publicly later, move the API call behind a serverless proxy.

## ADR-003: Procedural Three.js 3D Schematic Synced to Repair Steps
- **Date:** 2026-12-05 11:38
- **Author(s):** Team FixLah
- **Status:** Accepted
- **Context:** Text-only repair steps are harder to follow; a 3D schematic makes the DIY maintenance simulator much clearer and more engaging.
- **Decision:** Embed a procedural Three.js (`esm.sh/three`) 3D Split-Unit Aircon model in `schematic3d.js` with named parts (`isolator`, `panel`, `filters`, `coils`, `drain_tray`, `drain_pipe`, `louver`, `pcb`, `chassis`). Each checklist step carries a `part` tag so clicking a step highlights the component, opens the cover, or slides out the filters automatically.
- **Consequences / Next Steps:** No external `.glb` assets needed for the MVP; easy to swap in higher-detail GLTF/GLB models later if desired.

## ADR-004: Tool Purchase Links & Step-Specific Safety Precautions
- **Date:** 2026-12-05 11:52
- **Author(s):** Team FixLah
- **Status:** Accepted
- **Context:** Users need to know not just what tools are required, but where to quickly buy them, and they need safety warnings attached directly to the specific step where a hazard occurs (electrical, sharp fins, wet/dry vacuum, ladder).
- **Decision:** Extend the Gemini JSON schema and UI so each tool in `toolsNeeded` renders with direct Shopee SG and Amazon SG search links, and each step in `steps` includes a `safetyPrecaution` callout displayed inline.
- **Consequences / Next Steps:** Search URLs guarantee zero broken links without needing a product database; can later be upgraded to curated/affiliate product links.

## ADR-005: Model-Specific 3D Schematic Registry (Mitsubishi Starmex & Daikin iSmileEco)
- **Date:** 2026-12-05 12:05
- **Author(s):** Team FixLah
- **Status:** Accepted
- **Context:** A generic blockout aircon isn't faithful enough for real DIY maintenance; users need model-specific visual cues (front panel contour, branding, LED placement, filter strips).
- **Decision:** Introduce `MODEL_REGISTRY` in `schematic3d.js` starting with `mitsubishi-starmex` and `daikin-ismileeco`, add a `#modelSelect` switcher in the 3D toolbar, and auto-select the matching 3D model when Gemini's diagnosis identifies Daikin or Mitsubishi.
- **Consequences / Next Steps:** Easy to add more brands/models (or swap in `.glb` assets) by adding entries to `MODEL_REGISTRY`.

## ADR-006: Safety Verdict Banner & Verified Error-Code Table
- **Date:** 2026-12-05
- **Author(s):** Team FixLah
- **Status:** Accepted
- **Context:** Judges and users will ask "Is it safe to DIY?" and "Is the AI right about the code?". Gemini can misread or invent an error-code meaning.
- **Decision:** Extend the Gemini JSON schema with `brand`, `errorCode`, `riskReason` and `stopIf`. Show a green/amber/red verdict banner with "stop and call a pro if" signs. Check the code against an offline table copied from official manufacturer pages (`errorCodes.js`); show "Verified" with the official meaning and source link, or "Not verified". Add a Sharp 9-4 demo preset.
- **Consequences / Next Steps:** Only Sharp (41 codes, from global.sharp) is in the table; the Panasonic page refused automated fetch. Add Daikin, Mitsubishi and Panasonic only from official sources, never from memory.

## ADR-007: Real-Photo Part Locator Beside the 3D Schematic
- **Date:** 2026-12-05
- **Author(s):** Team FixLah
- **Status:** Accepted
- **Context:** The 3D model shows where a part is, but it does not look like a real unit. Users need to match the step to their own aircon.
- **Decision:** Show a CC BY-SA 4.0 photo of a real wall split unit (Wikimedia Commons, Dinkun Chen) under the 3D model. Each step circles its part: a solid red circle for visible parts, a dashed amber circle for parts behind the cover, and a text note for the isolator (not on the unit). Credits are in `img/CREDITS.md` and under the photo.
- **Consequences / Next Steps:** No free photo shows the inside parts (filters, coils, drain tray, PCB). Replace them with the team's own photos of an open unit. Do not use manufacturer or shop photos.

## ADR-008: Strict Accuracy Standard for Diagrams, 3D Animations, and Reference Images
- **Date:** 2026-12-05 12:58
- **Author(s):** Team FixLah
- **Status:** Accepted
- **Context:** Inaccurate visuals (wrong brand photo, uncalibrated hotspot circles, or 3D animations moving parts in the wrong direction such as filters sliding upward instead of downward) actively mislead users during DIY maintenance and undermine trust.
- **Decision:** Enforce a strict accuracy standard across the repo (`AGENTS.md` Rule #6): reference images must match the exact model, hotspot coordinates must be visually verified on the image, 3D animations and SVG cues must match real physical removal/assembly directions, and error codes must be verified against official manufacturer tables or flagged as unverified.
- **Consequences / Next Steps:** Any new appliance or model added to the repo must pass a visual & motion accuracy check before being merged to `main`.

## ADR-009: Gemini Decisions API (`gemini-decision-1`) Multimodal Per-Step Accuracy Gate
- **Date:** 2026-12-05 14:15
- **Author(s):** Team FixLah
- **Status:** Accepted
- **Context:** To enforce ADR-008 dynamically on both AI-generated diagnoses and preset repair guides, we need a fast, calibrated, zero-output-token check that verifies every element of each repair step (instruction text, mapped `part`, 3D schematic motion, close-up reference photo, 2D SVG cue caption, and homeowner DIY safety).
- **Decision:** Add `decisionVerifier.js` calling `POST https://generativelanguage.googleapis.com/v1beta/decisions` with `model: "gemini-decision-1"` and multimodal input (step text + 3D motion spec + base64 close-up reference photo). Evaluate 5 calibrated `noul` checks (`part_match`, `motion_accurate`, `photo_matches_step`, `svg_caption_accurate`, `homeowner_safe`) plus an `overall_accuracy` `score` rubric in a single pass, with in-memory caching, per-step collapsible accuracy badges, and a `Verify All` batch action that puts green/amber/red status dots on the horizontal timeline.
- **Consequences / Next Steps:** Works automatically when a Gemini API key is configured in `localStorage`, and degrades gracefully to a prompt pill in offline demo mode without blocking the user.

## ADR-010: Unified Bright Design System & Interactive 3D Mitsubishi Starmex Practice Lab
- **Date:** 2026-12-05 15:35
- **Author(s):** Silas & Team FixLah
- **Status:** Accepted
- **Context:** The original dark-themed FixLah UI and view-only 3D schematic made hands-on DIY motions harder to practice before touching a real aircon. We built a high-fidelity, zero-build Three.js Mitsubishi Electric Starmex (MSXY-FN10VE) simulator with physical pull resistance, 3D tools, localized scrubbing, X-Ray, unobstructed Exploded View, animated water leaks, and strictly verified inside-out reassembly.
- **Decision:** Standardise the entire FixLah UI to the clean, bright light-glass design language (`#eef3f8` studio canvas, crisp white glass cards, `#0f172a` ink, `#0284c7` sky accent, bright daylight 3D studio for Daikin/Sharp as well). Add a shared `sim/` module (`starmexModel.js`, `starmexViewer.js`, `starmexData.js`, `practiceLab.js`) that powers both (1) the upgraded Mitsubishi Starmex `🧊 3D` view inside Screen 3 (with `Open Cover`, `Explode`, `X-Ray`, and live 3D leak drips mapped from FixLah's 9 part keys) and (2) the full interactive **🛠️ Practice 3D** simulator (`Inspect`, `2-Week Wash`, `Deep Clean`, `Leak Fix`) reachable both from the topbar and directly from Screen 3 (`Prep` and `Active Step`). Update `Dockerfile` to copy `sim/`.
- **Consequences / Next Steps:** Zero build step and offline demo mode remain intact; `decisionVerifier.js`, `errorCodes.js`, `photoGuide.js`, Daikin, and Sharp continue working seamlessly. Future appliances can plug into the same Practice Lab pattern.
