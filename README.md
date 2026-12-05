# FixLah — Home DIY Maintenance Simulator (Aircon MVP)

> **⚠️ Briefing for Humans & AI Agents**
> - **Restricted Contributors:** Only the two co-creators (the repo owner and their collaborator) are authorized to make changes to this repository. External contributions or unsolicited modifications are not accepted at this time.
> - **Nascent Stage:** This project is an early-stage prototype being built live at **JustBuildLah**. Architecture, scope, and UI are intentionally lightweight and fluid so the two creators can rapidly experiment and shape the direction.
> - **Before making any edits:** Read [`AGENTS.md`](./AGENTS.md) for codebase conventions and [`DECISIONS.md`](./DECISIONS.md) for the collaborative decision log.

## What This Is
A growing repository of interactive **home DIY maintenance simulators**, starting with **split-unit aircons**:
- Upload or record a **photo or video** of a malfunctioning aircon (error codes, blinking LEDs, leaks, noises).
- **Gemini (`gemini-3.5-flash-lite`)** diagnoses the issue and generates a structured repair guide.
- An interactive **3D Split-Unit Aircon Schematic** (Three.js) syncs with the step-by-step checklist—highlighting the exact part, opening the cover, and sliding out filters as you go.

## Quick Start (Zero-Build)
```bash
git clone https://github.com/christophertkl/aircon-diy-doctor.git
cd aircon-diy-doctor
python3 -m http.server 8080
```
Open **http://localhost:8080** in your browser.
- Use the built-in **Demo** buttons to test immediately without an API key.
- Click **API Key** in the top-right to add a Gemini API key (stored locally in your browser only) for live photo/video diagnostics.
