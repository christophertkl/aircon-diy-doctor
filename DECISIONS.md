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
