import { AirconSchematic3D, MODEL_REGISTRY } from "./schematic3d.js?v=5";
import { lookupErrorCode } from "./errorCodes.js";
import { PHOTO, showPhotoPart } from "./photoGuide.js";
import { verifyStepAccuracy, getCachedVerification } from "./decisionVerifier.js";
import { PracticeLabController } from "./sim/practiceLab.js?v=5";

const photoGuide = document.getElementById("photoGuide");
photoGuide.querySelector(".photo-img").src = PHOTO.src;
photoGuide.querySelector(".photo-credit").innerHTML = PHOTO.credit;

const STORAGE_KEY = "fixlah_gemini_api_key";
let serverKeyAvailable = false;

function hasApiAccess() {
  return Boolean(localStorage.getItem(STORAGE_KEY) || serverKeyAvailable);
}

async function detectServerKey() {
  try {
    const res = await fetch("/api/config", { cache: "no-store" });
    if (res.ok) {
      const cfg = await res.json();
      serverKeyAvailable = Boolean(cfg.serverKeyConfigured);
      updateApiStatus();
    }
  } catch {
    serverKeyAvailable = false;
  }
}

let schematic3d = null;
const schematicContainer = document.getElementById("schematic3d");
const schematic3dPane = document.getElementById("schematic3dPane");
const schematicPartLabel = document.getElementById("schematicPartLabel");
const primaryModelSelect = document.getElementById("primaryModelSelect");
const selectedModelSummary = document.getElementById("selectedModelSummary");
const modelSelect = document.getElementById("modelSelect");
const prevStepBtn = document.getElementById("prevStepBtn");
const nextStepBtn = document.getElementById("nextStepBtn");
const stepCounterText = document.getElementById("stepCounterText");
const startRepairBtn = document.getElementById("startRepairBtn");
const toScreen2Btn = document.getElementById("toScreen2Btn");
const backToScreen1Btn = document.getElementById("backToScreen1Btn");
const backToScreen2Btn = document.getElementById("backToScreen2Btn");
const brandHomeBtn = document.getElementById("brandHomeBtn");
const verifyAllStepsBtn = document.getElementById("verifyAllStepsBtn");
const voiceToggleBtn = document.getElementById("voiceToggleBtn");
const wizStep3 = document.getElementById("wizStep3");

let voiceEnabled = false;
let currentNarrationText = "";
let currentAudio = null;
let speakSeq = 0;
const ttsCache = new Map();

function stopSpeaking() {
  speakSeq++;
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  }
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

function pcmBase64ToWavUrl(base64Pcm, sampleRate = 24000) {
  const bin = atob(base64Pcm);
  const pcmLen = bin.length;
  const buffer = new ArrayBuffer(44 + pcmLen);
  const view = new DataView(buffer);
  const writeStr = (offset, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + pcmLen, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // byte rate (16-bit mono)
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  writeStr(36, "data");
  view.setUint32(40, pcmLen, true);
  const bytes = new Uint8Array(buffer, 44);
  for (let i = 0; i < pcmLen; i++) bytes[i] = bin.charCodeAt(i);
  return URL.createObjectURL(new Blob([buffer], { type: "audio/wav" }));
}

function speakWithBrowserFallback(text) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.rate = 1.0;
  const voices = window.speechSynthesis.getVoices();
  const preferred =
    voices.find((v) => /Samantha|Google US English|Google UK English|Daniel/i.test(v.name)) ||
    voices.find((v) => v.lang?.startsWith("en"));
  if (preferred) utter.voice = preferred;
  window.speechSynthesis.speak(utter);
}

async function speakText(text) {
  currentNarrationText = text || "";
  if (!voiceEnabled || !text) return;
  stopSpeaking();
  const mySeq = speakSeq;

  const apiKey = localStorage.getItem(STORAGE_KEY);
  if (!apiKey && !serverKeyAvailable) {
    speakWithBrowserFallback(text);
    return;
  }

  try {
    let audioUrl = ttsCache.get(text);
    if (!audioUrl) {
      if (voiceToggleBtn) voiceToggleBtn.textContent = "⏳ Voice...";
      const ttsUrl = apiKey
        ? `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${encodeURIComponent(apiKey)}`
        : "/api/tts";
      const res = await fetch(
        ttsUrl,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: `Read this DIY aircon repair instruction clearly and calmly: ${text}` }] }],
            generationConfig: {
              responseModalities: ["AUDIO"],
              speechConfig: {
                voiceConfig: { prebuiltVoiceConfig: { voiceName: "Kore" } }
              }
            }
          })
        }
      );
      if (!res.ok) throw new Error(`TTS HTTP ${res.status}`);
      const json = await res.json();
      const inline = json.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      if (!inline?.data) throw new Error("No audio returned");
      const rateMatch = /rate=(\d+)/.exec(inline.mimeType || "");
      const rate = rateMatch ? Number(rateMatch[1]) : 24000;
      audioUrl = inline.mimeType?.includes("wav")
        ? `data:${inline.mimeType};base64,${inline.data}`
        : pcmBase64ToWavUrl(inline.data, rate);
      ttsCache.set(text, audioUrl);
    }

    if (voiceToggleBtn && voiceEnabled) voiceToggleBtn.textContent = "🔊 Google TTS: On";
    if (mySeq !== speakSeq || !voiceEnabled) return;
    currentAudio = new Audio(audioUrl);
    currentAudio.play().catch(() => speakWithBrowserFallback(text));
  } catch {
    if (voiceToggleBtn && voiceEnabled) voiceToggleBtn.textContent = "🔊 Voice: On";
    if (mySeq === speakSeq && voiceEnabled) speakWithBrowserFallback(text);
  }
}

voiceToggleBtn?.addEventListener("click", () => {
  voiceEnabled = !voiceEnabled;
  voiceToggleBtn.textContent = voiceEnabled ? "🔊 Google TTS: On" : "🔇 Voice: Off";
  voiceToggleBtn.classList.toggle("active", voiceEnabled);
  if (voiceEnabled) {
    speakText(currentNarrationText);
  } else {
    stopSpeaking();
  }
});
const prepView = document.getElementById("prepView");
const activeStepView = document.getElementById("activeStepView");
const horizontalTimeline = document.getElementById("horizontalTimeline");
const focusedStepCard = document.getElementById("focusedStepCard");
const toggleCoverBtn = document.getElementById("toggleCoverBtn");
const toggleExplodeBtn = document.getElementById("toggleExplodeBtn");
const toggleXrayBtn = document.getElementById("toggleXrayBtn");
const resetViewBtn = document.getElementById("resetViewBtn");

const appShell = document.getElementById("appShell");
const wizardContainer = document.getElementById("wizardContainer");
const wizardStepper = document.getElementById("wizardStepper");
const practiceLabSection = document.getElementById("practiceLabSection");
const modeDiagnoseBtn = document.getElementById("modeDiagnoseBtn");
const modePracticeBtn = document.getElementById("modePracticeBtn");
const quickPracticeBtn = document.getElementById("quickPracticeBtn");
const prepPractice3dBtn = document.getElementById("prepPractice3dBtn");

let currentStepIdx = 0; // 0 = Prep, 1..N = Repair steps
let currentStepsData = [];
let currentDiagnosisMeta = { missionKey: "quick_wash", isLeak: false };
let onApiKeySaved = null;

const practiceLab = new PracticeLabController(practiceLabSection, {
  onBackToRepair: () => setAppMode("diagnose")
});

function setAppMode(mode, { practiceMission = "exploded", returnContext = null } = {}) {
  const isPractice = mode === "practice";
  if (isPractice) stopSpeaking();
  modeDiagnoseBtn?.classList.toggle("active", !isPractice);
  modeDiagnoseBtn?.setAttribute("aria-selected", String(!isPractice));
  modePracticeBtn?.classList.toggle("active", isPractice);
  modePracticeBtn?.setAttribute("aria-selected", String(isPractice));

  wizardContainer?.classList.toggle("hidden", isPractice);
  wizardStepper?.classList.toggle("hidden", isPractice);
  practiceLabSection?.classList.toggle("hidden", !isPractice);
  appShell?.classList.toggle("is-practice-mode", isPractice);

  if (isPractice) {
    practiceLab.open({ mode: practiceMission, returnContext });
  }
}

modeDiagnoseBtn?.addEventListener("click", () => setAppMode("diagnose"));
modePracticeBtn?.addEventListener("click", () => setAppMode("practice", { practiceMission: "exploded" }));
quickPracticeBtn?.addEventListener("click", () => setAppMode("practice", { practiceMission: "exploded" }));
prepPractice3dBtn?.addEventListener("click", () => {
  setAppMode("practice", {
    practiceMission: currentDiagnosisMeta.missionKey || "quick_wash",
    returnContext: "Back to Prep & Safety"
  });
});

function showScreen(num) {
  if (num !== 3) stopSpeaking();
  [1, 2, 3].forEach((n) => {
    document.getElementById(`screen${n}`)?.classList.toggle("hidden", n !== num);
  });
  document.querySelectorAll(".wiz-step").forEach((btn) => {
    btn.classList.toggle("active", Number(btn.dataset.screen) === num);
  });
  if (num === 2 && selectedModelSummary) {
    const label = primaryModelSelect.options[primaryModelSelect.selectedIndex]?.text || "";
    selectedModelSummary.textContent = `Model: ${label}`;
  }
}

document.querySelectorAll(".wiz-step").forEach((btn) => {
  btn.addEventListener("click", () => {
    if (!btn.disabled) showScreen(Number(btn.dataset.screen));
  });
});

toScreen2Btn?.addEventListener("click", () => showScreen(2));
backToScreen1Btn?.addEventListener("click", () => showScreen(1));
backToScreen2Btn?.addEventListener("click", () => showScreen(2));
brandHomeBtn?.addEventListener("click", () => {
  hideError();
  setAppMode("diagnose");
  showScreen(1);
});

primaryModelSelect?.addEventListener("change", () => {
  const val = primaryModelSelect.value;
  if (MODEL_REGISTRY[val]) {
    modelSelect.value = val;
    if (schematic3d) {
      const name = schematic3d.setModel(val);
      schematicPartLabel.textContent = `🎯 ${name}`;
    }
  }
});

// Visual pane view switcher (3D / Practice / Photo)
document.querySelectorAll(".view-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    const mode = tab.dataset.view;
    if (mode === "practice") {
      setAppMode("practice", {
        practiceMission: currentDiagnosisMeta.missionKey || "quick_wash",
        returnContext: currentStepIdx > 0 ? `Back to Step ${currentStepIdx}` : "Back to Guided Repair"
      });
      return;
    }
    document.querySelectorAll(".view-tab").forEach((t) => t.classList.toggle("active", t === tab));
    photoGuide.classList.toggle("hidden", mode === "3d");
    schematic3dPane.classList.toggle("hidden", mode === "photo");
    if (mode !== "photo") {
      ensureSchematic();
    }
  });
});

function ensureSchematic() {
  if (!schematic3d && schematicContainer) {
    schematic3d = new AirconSchematic3D(schematicContainer, modelSelect?.value || "mitsubishi-starmex");
  }
  return schematic3d;
}

modelSelect?.addEventListener("change", () => {
  const s = ensureSchematic();
  const name = s.setModel(modelSelect.value);
  schematicPartLabel.textContent = `🎯 ${name}`;
  if (toggleXrayBtn) {
    toggleXrayBtn.classList.toggle("hidden", modelSelect.value !== "mitsubishi-starmex");
  }
});

toggleCoverBtn.addEventListener("click", () => {
  const s = ensureSchematic();
  const open = s.toggleCover();
  toggleCoverBtn.textContent = open ? "Close Cover" : "Open Cover";
  toggleCoverBtn.classList.toggle("active", open);
});

toggleExplodeBtn?.addEventListener("click", () => {
  const s = ensureSchematic();
  const exp = s.toggleExplode();
  toggleExplodeBtn.classList.toggle("active", exp);
  toggleExplodeBtn.textContent = exp ? "Assemble" : "Explode";
});

toggleXrayBtn?.addEventListener("click", () => {
  const s = ensureSchematic();
  const xr = s.toggleXray();
  toggleXrayBtn.classList.toggle("active", xr);
});

resetViewBtn.addEventListener("click", () => {
  const s = ensureSchematic();
  s.resetView();
  toggleCoverBtn.textContent = "Open Cover";
  toggleCoverBtn.classList.remove("active");
  if (toggleExplodeBtn) {
    toggleExplodeBtn.textContent = "Explode";
    toggleExplodeBtn.classList.remove("active");
  }
  toggleXrayBtn?.classList.remove("active");
  const activeName = MODEL_REGISTRY[modelSelect.value]?.name || "Mitsubishi Electric Starmex";
  schematicPartLabel.textContent = `🎯 ${activeName}`;
});

const mediaInput = document.getElementById("mediaInput");
const dropzone = document.getElementById("dropzone");
const dropzoneEmpty = document.getElementById("dropzoneEmpty");
const previewWrapper = document.getElementById("previewWrapper");
const imagePreview = document.getElementById("imagePreview");
const videoPreview = document.getElementById("videoPreview");
const clearMediaBtn = document.getElementById("clearMediaBtn");
const notesInput = document.getElementById("notesInput");
const diagnoseBtn = document.getElementById("diagnoseBtn");
const loadingSpinner = document.getElementById("loadingSpinner");
const errorBanner = document.getElementById("errorBanner");

const apiKeyBtn = document.getElementById("apiKeyBtn");
const apiStatusDot = document.getElementById("apiStatusDot");
const apiModal = document.getElementById("apiModal");
const modalBackdrop = document.getElementById("modalBackdrop");
const apiKeyInput = document.getElementById("apiKeyInput");
const saveApiKeyBtn = document.getElementById("saveApiKeyBtn");
const cancelModalBtn = document.getElementById("cancelModalBtn");

let selectedFile = null;

const DEMO_RESULTS = {
  leak: {
    appliance: "Split-Unit Aircon (Indoor Unit)",
    title: "Clogged Condensate Drain Pipe / Overflowing Drain Pan",
    summary:
      "Water dripping from the indoor aircon unit is most commonly caused by algae, dust, or slime blocking the condensate drain pipe, causing water to back up and overflow the drain tray.",
    safetyLevel: "Safe DIY",
    riskReason: "Only the drain path is involved. No live electrics, refrigerant or outdoor unit work.",
    stopIf: ["You see ice on the coils", "The drain tray is cracked", "Water reaches the PCB on the right side"],
    estimatedTime: "20–30 mins",
    difficulty: "Easy",
    confidence: "High",
    safetyWarnings: [
      "Switch off the aircon at the wall isolator switch before opening the front panel.",
      "Place a towel or bucket underneath the unit to catch spilled water.",
      "Do not spray water directly onto the electronic PCB board on the right side."
    ],
    toolsNeeded: [
      "Microfiber cloth / towel",
      "Small bucket",
      "Wet/dry vacuum (optional)",
      "Soft brush",
      "Warm water + mild soap"
    ],
    steps: [
      {
        title: "Switch off the aircon using the remote",
        detail: "Point your remote at the right-side IR receiver, press Power OFF, and wait ~15 seconds until the indicator LED turns off and the louver closes completely.",
        safetyPrecaution: "Do not flip the wall isolator switch while the compressor is still running at full load; use the remote first.",
        tip: "Waiting ~15 seconds lets the louvers park safely.",
        part: "pcb",
        svgCaption: "Point the remote at the right-side receiver, press Power OFF, and wait until the indicator LED goes dark.",
        refImage: "img/ref-pcb-led.jpg",
        refCaption: "Point the remote at the right-side IR receiver/LED window to power the unit down cleanly before cutting wall power."
      },
      {
        title: "Flip the 20A wall isolator switch OFF",
        detail: "Locate the dedicated aircon isolator switch on the wall beside the unit and flip the red/white rocker switch to OFF.",
        safetyPrecaution: "Confirm all indicator LEDs on the indoor unit are completely dark before touching the casing.",
        tip: "Never open the indoor unit with power connected.",
        part: "isolator"
      },
      {
        title: "Place a towel and bucket directly beneath the unit",
        detail: "Spread a dry towel on the floor or furniture underneath the aircon and set a small bucket below the dripping edge.",
        safetyPrecaution: "Confirm the wall isolator is OFF and keep the floor around your step stool dry to prevent slipping.",
        tip: "Standing water inside the tray can spill as soon as you lift the cover.",
        part: "chassis",
        svgCaption: "Place a dry towel and small bucket directly beneath the indoor unit to catch trapped water."
      },
      {
        title: "Lift the front cover panel until it clicks open",
        detail: "Grip the recessed notches on both the bottom-left and bottom-right edges of the front panel and lift upward until the support arms latch.",
        safetyPrecaution: "Use a stable step stool—never stand on a rolling chair or bed edge.",
        tip: "Lift evenly with both hands so you don't stress the plastic hinges.",
        part: "panel"
      },
      {
        title: "Slide out both mesh air filters",
        detail: "Gently lift the bottom tabs of the left and right mesh filters and pull them downward and out of their tracks.",
        safetyPrecaution: "Avoid brushing your knuckles against the sharp aluminum evaporator fins behind the filters.",
        tip: "Rinse both filters under cool water (<50°C) and leave them drying in the shade.",
        part: "filters"
      },
      {
        title: "Inspect the condensate drain tray with a flashlight",
        detail: "With the wall isolator still OFF, shine a flashlight into the narrow trough directly below the metal coils. Look for standing water or jelly-like algae buildup.",
        safetyPrecaution: "Confirm the wall isolator switch remains OFF, do not touch the sharp aluminum fins, and keep water strictly away from the right-side PCB box.",
        tip: "Gently dab away excess standing water with a dry microfiber cloth.",
        part: "drain_tray",
        refImage: "img/ref-drain-tray-algae.jpg",
        refCaption: "Example of standing water and jelly-like algae/biofilm clogging the condensate drain tray beneath the evaporator coils."
      },
      {
        title: "Locate the drain pipe outlet and seal the vacuum nozzle",
        detail: "Find the PVC/corrugated drain pipe exit (usually in the bathroom floor trap or outdoor ledge). Wrap a damp rag around a wet/dry vacuum nozzle and press it snugly over the pipe end.",
        safetyPrecaution: "Only use a wet/dry rated vacuum—standard dry household vacuums can short-circuit if they suck in water.",
        tip: "A tight rag seal creates enough suction to pull out jelly clogs.",
        part: "drain_pipe"
      },
      {
        title: "Vacuum the drain pipe for 15–20 seconds",
        detail: "Switch on the wet/dry vacuum for 15–20 seconds to pull algae and slime out of the drain line, then check the indoor tray to confirm water has dropped.",
        safetyPrecaution: "If you see ice on the coils or the tray stays full after two vacuum passes, stop and call a technician.",
        tip: "You can optionally pour half a cup of lukewarm water slowly into the left side of the tray (power still OFF) to confirm smooth draining.",
        part: "drain_pipe"
      },
      {
        title: "Reinsert dry filters, close panel, and test Cool mode",
        detail: "With the wall isolator still OFF, slide the completely dry mesh filters back into their tracks, lower the front panel until both sides click shut, then dry your hands, flip the wall isolator ON, and run Cool mode for 15 minutes.",
        safetyPrecaution: "Keep the wall isolator OFF while reinserting filters and closing the panel; ensure your hands and the exterior casing are completely dry before switching power ON.",
        tip: "Check under the unit after 15 minutes to confirm zero dripping.",
        part: "panel",
        closeCover: true,
        motionDesc: "Lowers the front cover panel smoothly down along its top hinges until it clicks closed over the unit.",
        svgCaption: "Lower the front cover evenly until both bottom corners click shut, then switch the wall isolator ON.",
        refImage: "img/starmex-ref.jpg",
        refCaption: "Closed indoor unit with the front panel seated flush on both sides before restoring power."
      }
    ],
    whenToCallPro:
      "If the evaporator coils are covered in ice (indicating low refrigerant) or the drain pan itself is cracked, call a licensed HVAC technician."
  },
  blink: {
    appliance: "Split-Unit Inverter Aircon",
    title: "Blinking Timer / Operation LED (Airflow or Sensor Fault)",
    summary:
      "A blinking green/orange timer light on split-unit aircons (such as Daikin or Mitsubishi) typically signals either a severely restricted filter/airflow issue or a communication/thermistor fault.",
    safetyLevel: "Caution",
    riskReason: "A reset and filter clean are safe. A blinking LED can also mean a compressor or PCB fault, which is not DIY.",
    stopIf: ["The blinking returns right after a 5-minute reset", "You smell burning", "The isolator switch trips"],
    estimatedTime: "15 mins",
    difficulty: "Easy",
    confidence: "Medium",
    safetyWarnings: [
      "Turn off the main isolator switch before touching internal components.",
      "Do not attempt to open the outdoor compressor unit."
    ],
    toolsNeeded: [
      "Aircon remote control",
      "Vacuum cleaner or soft brush",
      "Step stool"
    ],
    steps: [
      {
        title: "Read the exact error code from the remote",
        detail: "Point the remote at the indoor unit, press and hold the 'Cancel' (Daikin) or 'Check' button for 5 seconds until '00' appears, then tap it repeatedly until you hear a long beep.",
        safetyPrecaution: "No need to open the unit—perform this check using the remote control only.",
        tip: "Note down the 2-character code (e.g., U4, A6, E7) shown on the remote.",
        part: "pcb"
      },
      {
        title: "Perform a hard power reset",
        detail: "Switch off the wall isolator switch for at least 5 full minutes to discharge the inverter capacitors, then switch it back on.",
        safetyPrecaution: "Ensure your hands are completely dry before operating the wall isolator switch.",
        tip: "This clears temporary voltage-spike faults.",
        part: "isolator"
      },
      {
        title: "Clean clogged air filters",
        detail: "Switch off the wall isolator, lift the front panel, slide out both mesh filters downward and forward, rinse under cool water (<50°C), dry completely in the shade, and reinstall.",
        safetyPrecaution: "Confirm the wall isolator switch is OFF before opening the front panel, and avoid touching sharp aluminum fins.",
        tip: "Blocked airflow can overheat the indoor fan motor and trigger protection shutdowns.",
        part: "filters"
      },
      {
        title: "Check indoor unit airflow clearance and surroundings",
        detail: "Visually inspect around the indoor unit to ensure curtains, shelves, or obstructions are not blocking the top intake or bottom air outlet.",
        safetyPrecaution: "Visual check only—never open the outdoor condenser unit or touch any wiring.",
        tip: "Keep at least 30 cm of unobstructed clearance around the indoor unit and ensure outdoor airflow is clear from a safe distance.",
        part: "chassis",
        svgCaption: "Ensure at least 30 cm of clear space around the indoor unit's air intake and discharge.",
        refImage: "img/starmex-ref.jpg",
        refCaption: "Closed wall-mounted indoor unit with unobstructed clearance above the top intake and below the bottom discharge."
      }
    ],
    whenToCallPro:
      "If the blinking returns immediately after a 5-minute power reset and the remote shows a compressor or PCB error code (e.g., U0, U4, L5), book a technician."
  },
  warm: {
    appliance: "Split-Unit Aircon",
    title: "Aircon Blowing Warm Air / Weak Cooling",
    summary:
      "When the indoor fan runs normally but the air isn't cold, the most common DIY-fixable causes are wrong remote mode, severely clogged filters, or a tripped outdoor breaker.",
    safetyLevel: "Safe DIY",
    riskReason: "Remote settings and filters are user-serviceable parts.",
    stopIf: ["You see frost on the copper pipes", "The outdoor unit runs but the air stays warm"],
    estimatedTime: "15 mins",
    difficulty: "Easy",
    confidence: "High",
    safetyWarnings: [
      "Turn off the isolator switch before cleaning filters.",
      "Do not touch the thin aluminum fins with bare hands—they are sharp and bend easily."
    ],
    toolsNeeded: ["Aircon remote", "Water & soft brush", "Dry towel"],
    steps: [
      {
        title: "Verify remote control settings and indicator LED",
        detail: "Point the remote at the right-side receiver, confirm the remote is set to 'Cool' (snowflake icon) rather than 'Fan' or 'Dry', set temperature to 22°C or lower, and confirm the green Operation LED is steady.",
        safetyPrecaution: "Adjust settings using the remote control only—do not open the unit or force the motorized louver by hand while powered on.",
        tip: "Wait 3–5 minutes for the outdoor compressor to kick in.",
        part: "pcb",
        svgCaption: "Point the remote at the right-side IR receiver to confirm Cool mode (snowflake) and a steady Operation LED.",
        refImage: "img/ref-pcb-led.jpg",
        refCaption: "Point the aircon remote at the right-side receiver window and verify the steady green Operation LED."
      },
      {
        title: "Clean the indoor mesh filters",
        detail: "Switch off the wall isolator, lift the front cover, slide both mesh filters downward and forward out of their tracks, wash under cool water (<50°C), and dry completely before reinserting.",
        safetyPrecaution: "Confirm the wall isolator switch is OFF before lifting the panel, and avoid brushing your knuckles against sharp metal fins.",
        tip: "Clean filters every 2–4 weeks in humid climates.",
        part: "filters"
      },
      {
        title: "Inspect evaporator coils for frost or heavy dust",
        detail: "With power still OFF, visually inspect the silver aluminum fins behind the filters. If iced over, leave the unit off to thaw and call a technician; if lightly dusty, gently brush vertically with a soft dry brush.",
        safetyPrecaution: "Keep the wall isolator OFF, never touch the sharp aluminum fins with bare hands, and never use chemical coil-cleaning sprays.",
        tip: "Ice on the coils usually means low refrigerant or severely blocked airflow.",
        part: "coils"
      }
    ],
    whenToCallPro:
      "If the outdoor unit runs but air stays warm, or you see frost on the copper pipes, you likely have a refrigerant leak and need a licensed technician."
  },
  sharp: {
    appliance: "Sharp Inverter Split-Unit Aircon",
    brand: "Sharp",
    errorCode: "9-4",
    title: "Error 9-4: 4-Way Valve Error or Gas Leak",
    summary:
      "The unit stopped and the self-diagnosis shows 9-4. Sharp lists this code as a 4-way valve error or a gas (refrigerant) leak. A homeowner can do the power reset and the filter check, but refrigerant work needs a licensed technician.",
    safetyLevel: "Call a Pro",
    riskReason: "A possible refrigerant leak. Refrigerant handling needs a licensed technician and special equipment.",
    stopIf: ["The code returns after one reset", "You hear hissing or see oil stains on the pipe joints"],
    estimatedTime: "10 mins (checks only)",
    difficulty: "Easy",
    confidence: "Medium",
    safetyWarnings: [
      "Do not open the outdoor unit or touch the refrigerant pipe joints.",
      "Switch off at the isolator before you open the front panel."
    ],
    toolsNeeded: ["Aircon remote", "Soft brush"],
    steps: [
      {
        title: "Power off at the isolator and wait over 1 minute",
        detail: "Switch off at the wall isolator. Wait more than 1 minute before you switch on again.",
        safetyPrecaution: "Keep your hands dry when you operate the switch.",
        tip: "Write down the code first so you can tell the technician.",
        part: "isolator"
      },
      {
        title: "Check the air filters and the air inlet and outlet",
        detail: "With the wall isolator OFF, lift the front panel, slide out the mesh filters downward and forward, and check the filters and air inlet/outlet for dust blockages. Rinse under cool water (<50°C) and dry completely before reinserting.",
        safetyPrecaution: "Confirm the wall isolator switch is OFF before opening the front panel, use a stable step stool, and avoid touching sharp aluminum fins.",
        tip: "",
        part: "filters"
      },
      {
        title: "Restart and watch for the code",
        detail: "Switch on and run Cool mode. If 9-4 returns, stop using the unit and book a technician.",
        safetyPrecaution: "Do not keep restarting the unit. Repeated restarts with low refrigerant can damage the compressor.",
        tip: "",
        part: "pcb"
      }
    ],
    whenToCallPro: "If 9-4 returns after one reset, call Sharp service or a licensed aircon technician to check for a refrigerant leak."
  }
};

function updateApiStatus() {
  const key = localStorage.getItem(STORAGE_KEY);
  if (key || serverKeyAvailable) {
    apiStatusDot.classList.remove("dot-warn");
    apiStatusDot.classList.add("dot-ok");
  } else {
    apiStatusDot.classList.remove("dot-ok");
    apiStatusDot.classList.add("dot-warn");
  }
}

function openModal() {
  apiKeyInput.value = localStorage.getItem(STORAGE_KEY) || "";
  apiModal.classList.remove("hidden");
  apiKeyInput.focus();
}

function closeModal() {
  apiModal.classList.add("hidden");
}

apiKeyBtn.addEventListener("click", openModal);
modalBackdrop.addEventListener("click", closeModal);
cancelModalBtn.addEventListener("click", closeModal);
saveApiKeyBtn.addEventListener("click", () => {
  const val = apiKeyInput.value.trim();
  if (val) {
    localStorage.setItem(STORAGE_KEY, val);
  } else {
    localStorage.removeItem(STORAGE_KEY);
  }
  updateApiStatus();
detectServerKey();
  closeModal();
  if (typeof onApiKeySaved === "function") onApiKeySaved();
});

// File handling
function handleFile(file) {
  if (!file) return;
  if (file.size > 18 * 1024 * 1024) {
    showError("File is larger than 18MB. Please trim the video to ~10–15 seconds or take a photo.");
    return;
  }
  hideError();
  selectedFile = file;
  const url = URL.createObjectURL(file);

  dropzoneEmpty.classList.add("hidden");
  previewWrapper.classList.remove("hidden");

  if (file.type.startsWith("video/")) {
    imagePreview.classList.add("hidden");
    videoPreview.src = url;
    videoPreview.classList.remove("hidden");
  } else {
    videoPreview.classList.add("hidden");
    imagePreview.src = url;
    imagePreview.classList.remove("hidden");
  }
}

mediaInput.addEventListener("change", (e) => handleFile(e.target.files[0]));

dropzone.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropzone.classList.add("dragover");
});

dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));

dropzone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropzone.classList.remove("dragover");
  if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
});

clearMediaBtn.addEventListener("click", (e) => {
  e.preventDefault();
  e.stopPropagation();
  selectedFile = null;
  mediaInput.value = "";
  imagePreview.src = "";
  videoPreview.src = "";
  previewWrapper.classList.add("hidden");
  dropzoneEmpty.classList.remove("hidden");
});

// Demo buttons (model-aware for accuracy)
document.querySelectorAll(".btn-demo").forEach((btn) => {
  btn.addEventListener("click", () => {
    hideError();
    const demoKey = btn.dataset.demo;
    const base = structuredClone(DEMO_RESULTS[demoKey]);
    const selected = primaryModelSelect?.value || "mitsubishi-starmex";

    if (demoKey === "blink" && selected === "mitsubishi-starmex") {
      base.appliance = "Mitsubishi Electric Starmex (MSXY-FN/FP)";
      base.brand = "Mitsubishi Electric";
      base.steps[0] = {
        title: "Check that the Easy-Clean horizontal vane is firmly clicked shut",
        detail: "On Mitsubishi Starmex units, a loose or unseated horizontal vane triggers a safety lockout and blinking green Operation LED. Gently push the vane clasps until they click.",
        safetyPrecaution: "Switch off the wall isolator before adjusting the vane clasps.",
        tip: "Also count the number of blinks between 2.5-second pauses (or press the remote's CHECK button) to record the fault code.",
        part: "louver"
      };
    } else if (demoKey === "blink" && selected === "daikin-ismileeco") {
      base.appliance = "Daikin iSmileEco (CTKM25/35)";
      base.brand = "Daikin";
    }
    renderResult(base);
  });
});

function showError(msg) {
  errorBanner.textContent = msg;
  errorBanner.classList.remove("hidden");
}

function hideError() {
  errorBanner.classList.add("hidden");
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      const base64 = result.split(",")[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

diagnoseBtn.addEventListener("click", async () => {
  hideError();

  const apiKey = localStorage.getItem(STORAGE_KEY);
  if (!apiKey && !serverKeyAvailable) {
    openModal();
    showError("Please add your Gemini API key first (or click one of the Demo buttons below).");
    return;
  }

  if (!selectedFile && !notesInput.value.trim()) {
    showError("Please upload a photo/video on Screen 1, enter notes/error code, or pick one of the Common Problems above.");
    return;
  }

  setLoading(true);

  try {
    const parts = [];

    if (selectedFile) {
      const base64Data = await fileToBase64(selectedFile);
      parts.push({
        inline_data: {
          mime_type: selectedFile.type || "image/jpeg",
          data: base64Data
        }
      });
    }

    const selectedModelLabel =
      primaryModelSelect?.options[primaryModelSelect.selectedIndex]?.text || "Not specified";
    const notesText = notesInput.value.trim() || "None provided";

    const prompt = `You are an expert home DIY HVAC / Aircon maintenance technician.
Analyze the provided photo/video (including any visible error codes, blinking LEDs, leaks, ice, dirty filters, or sounds in the video) and the user's selected model and notes.

User-selected aircon model: ${selectedModelLabel}
User notes / error code: ${notesText}

Use "Call a Pro" for any refrigerant, compressor, outdoor-unit internal, or live-electrical work.
STRICT SAFETY & ACCURACY GUARDRAILS:
- ACCURACY FIRST: Never guess or fabricate a brand, model, or error code if it is not clearly legible in the photo/video or stated by the user—leave "brand" or "errorCode" empty ("") and set "confidence" to "Low", asking the user for a clearer close-up.
- Never invent an error-code definition from memory; if unsure, say so explicitly and advise checking the official model manual.
- NEVER instruct the user to unscrew electrical/PCB covers, touch wiring, open the outdoor condenser unit, handle refrigerant pipes, or use chemical coil-cleaning sprays.
- Always instruct switching OFF the dedicated wall isolator switch before opening the front cover or touching any internal part.
- GRANULARITY: Break the repair into 6 to 9 atomic, bite-sized micro-steps (ONE single physical action per step — e.g. separate "turn off remote", "flip wall isolator OFF", "lift front panel", "slide out filters", "rinse filters", "reinstall & test" into distinct steps rather than bundling them).
- Keep DIY steps strictly limited to homeowner-safe actions (isolator reset, remote settings, mesh filter washing under 50°C, visual inspection, and external drain-hose vacuuming with a wet/dry vacuum).

Return ONLY valid JSON matching this exact schema:
{
  "appliance": "string (e.g., Daikin Split-Unit Aircon)",
  "title": "string (concise diagnosis title)",
  "summary": "string (2-3 sentence plain-English explanation of what is likely wrong)",
  "brand": "string (aircon brand if visible or stated, else empty)",
  "errorCode": "string (error code exactly as shown on the display or remote, else empty)",
  "safetyLevel": "Safe DIY" | "Caution" | "Call a Pro",
  "riskReason": "string (one sentence: why this safety level)",
  "stopIf": ["string (a sign that means stop DIY now and call a technician)"],
  "estimatedTime": "string (e.g., 15–20 mins)",
  "difficulty": "Easy" | "Medium" | "Hard",
  "confidence": "High" | "Medium" | "Low",
  "safetyWarnings": ["string"],
  "toolsNeeded": [
    {
      "name": "string (tool or supply name)",
      "searchQuery": "string (concise product search query for buying it online)"
    }
  ],
  "steps": [
    {
      "title": "string (short imperative step title)",
      "detail": "string (clear actionable instruction)",
      "safetyPrecaution": "string (specific safety precaution for THIS step, e.g., electrical, sharp fins, ladder, or water hazard)",
      "tip": "string (optional helpful pro-tip)",
      "part": "isolator" | "panel" | "filters" | "coils" | "drain_tray" | "drain_pipe" | "louver" | "pcb" | "chassis"
    }
  ],
  "whenToCallPro": "string (clear criteria for when to stop and call a licensed technician)"
}`;

    parts.push({ text: prompt });

    const diagnoseUrl = apiKey
      ? `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`
      : "/api/diagnose";
    const response = await fetch(
      diagnoseUrl,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.3
          }
        })
      }
    );

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.error?.message || `Gemini API error (${response.status})`);
    }

    const data = await response.json();
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) throw new Error("No response returned from Gemini.");

    const parsed = JSON.parse(rawText);
    renderResult(parsed);
  } catch (err) {
    showError(`Diagnosis failed: ${err.message}`);
  } finally {
    setLoading(false);
  }
});

function setLoading(isLoading) {
  diagnoseBtn.disabled = isLoading;
  loadingSpinner.classList.toggle("hidden", !isLoading);
  diagnoseBtn.querySelector(".btn-text").textContent = isLoading
    ? "Analyzing aircon..."
    : "🔍 Run Custom AI Diagnosis";
}

function renderResult(data) {
  document.getElementById("applianceTag").textContent = data.appliance || "Aircon";
  document.getElementById("diagnosisTitle").textContent = data.title || "Diagnosis";
  document.getElementById("diagnosisSummary").textContent = data.summary || "";
  document.getElementById("estTime").textContent = data.estimatedTime || "15 mins";
  document.getElementById("difficulty").textContent = data.difficulty || "Easy";
  document.getElementById("confidence").textContent = data.confidence || "Medium";

  const safetyBadge = document.getElementById("safetyBadge");
  const level = data.safetyLevel || "Caution";
  safetyBadge.textContent = level;
  safetyBadge.className = "safety-badge";
  if (level.toLowerCase().includes("safe")) {
    safetyBadge.classList.add("safety-safe");
  } else if (level.toLowerCase().includes("pro")) {
    safetyBadge.classList.add("safety-pro");
  } else {
    safetyBadge.classList.add("safety-caution");
  }

  const verdict = document.getElementById("verdictBox");
  const vClass = level.toLowerCase().includes("safe") ? "verdict-green" : level.toLowerCase().includes("pro") ? "verdict-red" : "verdict-amber";
  const vHead = vClass === "verdict-green" ? "🟢 You can do this yourself" : vClass === "verdict-red" ? "🔴 Call a technician" : "🟡 Do the safe checks, then decide";
  verdict.className = `verdict-box ${vClass}`;
  verdict.innerHTML = `<div class="verdict-head">${vHead}</div>
    ${data.riskReason ? `<p class="verdict-reason">${escapeHtml(data.riskReason)}</p>` : ""}
    ${(data.stopIf || []).length ? `<div class="verdict-stop"><strong>Stop and call a pro if:</strong><ul>${data.stopIf.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul></div>` : ""}`;

  const codeBox = document.getElementById("errorCodeBox");
  const hit = lookupErrorCode(data.brand, data.errorCode);
  if (hit.status === "verified") {
    codeBox.className = "code-box code-verified";
    codeBox.innerHTML = `<span class="code-badge">✅ Verified code ${escapeHtml(hit.brand)} ${escapeHtml(hit.code)}</span>
      <p><strong>Manufacturer meaning:</strong> ${escapeHtml(hit.meaning)}</p>
      <p class="code-firstaid">${escapeHtml(hit.firstAid)}</p>
      <a href="${hit.source}" target="_blank" rel="noopener">Official ${escapeHtml(hit.brand)} code list</a>`;
  } else if (hit.status === "unknown") {
    codeBox.className = "code-box code-unknown";
    codeBox.innerHTML = `<span class="code-badge">⚠️ Code ${escapeHtml(hit.code)} not verified</span>
      <p>${hit.brandCovered ? "This code is not in the official table we hold for this brand. Check the code again on the display." : "We do not hold an official table for this brand yet. Check the code in your unit's manual."}</p>`;
  } else {
    codeBox.className = "code-box hidden";
    codeBox.innerHTML = "";
  }

  const safetyList = document.getElementById("safetyList");
  safetyList.innerHTML = "";
  (data.safetyWarnings || []).forEach((w) => {
    const li = document.createElement("li");
    li.textContent = w;
    safetyList.appendChild(li);
  });

  const toolsList = document.getElementById("toolsList");
  toolsList.innerHTML = "";
  (data.toolsNeeded || []).forEach((t) => {
    const name = typeof t === "string" ? t : t.name;
    const query = encodeURIComponent(typeof t === "string" ? t : t.searchQuery || t.name);
    const span = document.createElement("span");
    span.className = "tool-pill";
    span.innerHTML = `
      <span>${escapeHtml(name)}</span>
      <span class="tool-buy-links">
        <a class="tool-buy-link" href="https://shopee.sg/search?keyword=${query}" target="_blank" rel="noopener">Shopee</a>
        <a class="tool-buy-link" href="https://www.amazon.sg/s?k=${query}" target="_blank" rel="noopener">Amazon</a>
      </span>
    `;
    toolsList.appendChild(span);
  });

  const steps = data.steps || [];
  currentStepsData = steps;
  currentStepIdx = 0;

  const PART_NAMES = {
    isolator: "Isolator Switch",
    panel: "Front Panel",
    filters: "Air Filters",
    coils: "Evaporator Coils",
    drain_tray: "Drain Tray",
    drain_pipe: "Drain Pipe",
    louver: "Air Louver",
    pcb: "PCB & LED",
    chassis: "Indoor Unit"
  };

  wizStep3.disabled = false;
  setAppMode("diagnose");
  showScreen(3);

  const diagText = `${data.title || ""} ${data.summary || ""}`.toLowerCase();
  const isLeakDiag = /leak|drip|drain|overflow|water/.test(diagText);
  const isDeepDiag = /blink|led|coil|slime|algae|sensor|timer/.test(diagText) && !isLeakDiag;
  currentDiagnosisMeta = {
    isLeak: isLeakDiag,
    missionKey: isLeakDiag ? "leak_fix" : isDeepDiag ? "deep_clean" : "quick_wash"
  };

  const applianceLower = (data.appliance || primaryModelSelect?.value || "").toLowerCase();
  if (applianceLower.includes("daikin")) {
    modelSelect.value = "daikin-ismileeco";
  } else if (applianceLower.includes("sharp")) {
    modelSelect.value = "sharp-inverter";
  } else if (applianceLower.includes("mitsubishi") || applianceLower.includes("starmex")) {
    modelSelect.value = "mitsubishi-starmex";
  }
  if (toggleXrayBtn) {
    toggleXrayBtn.classList.toggle("hidden", modelSelect.value !== "mitsubishi-starmex");
  }

  const STEP_VISUALS = {
    isolator: {
      caption: "Flip the 20A wall isolator rocker DOWN to OFF until the indicator light goes out.",
      svg: `<svg viewBox="0 0 64 48" fill="none"><rect x="14" y="6" width="36" height="36" rx="5" stroke="#94a3b8" stroke-width="2" fill="#ffffff"/><rect x="26" y="14" width="12" height="20" rx="2" fill="#dc2626"/><path d="M56 14v18m0 0-5-5m5 5 5-5" stroke="#0284c7" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`
    },
    panel: {
      caption: "Lift the front panel gently from both bottom corners until it clicks open.",
      svg: `<svg viewBox="0 0 64 48" fill="none"><rect x="8" y="18" width="48" height="20" rx="3" stroke="#94a3b8" stroke-width="2" fill="#ffffff"/><path d="M10 18l8-10h28l8 10" stroke="#0284c7" stroke-width="2" fill="#e0f2fe"/><path d="M32 34V12m0 0-5 5m5-5 5 5" stroke="#0284c7" stroke-width="2.2" stroke-linecap="round"/></svg>`
    },
    filters: {
      caption: "Slide both mesh filters outward, rinse under cool water (<50°C), and dry in the shade.",
      svg: `<svg viewBox="0 0 64 48" fill="none"><rect x="10" y="10" width="20" height="26" rx="2" stroke="#0284c7" stroke-width="2" fill="#e0f2fe"/><path d="M14 14v18M20 14v18M26 14v18M12 18h16M12 24h16M12 30h16" stroke="#0284c7" stroke-width="1"/><path d="M36 23h18m0 0-5-5m5 5-5 5" stroke="#059669" stroke-width="2.4" stroke-linecap="round"/></svg>`
    },
    coils: {
      caption: "Inspect behind the filters—never touch the sharp aluminum fins with bare hands.",
      svg: `<svg viewBox="0 0 64 48" fill="none"><rect x="10" y="10" width="44" height="28" rx="3" stroke="#94a3b8" stroke-width="2" fill="#f8fafc"/><path d="M16 14v20M22 14v20M28 14v20M34 14v20M40 14v20M46 14v20" stroke="#64748b" stroke-width="1.8"/><circle cx="50" cy="12" r="6" fill="#d97706"/><path d="M50 9v3.5M50 14.5v.5" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round"/></svg>`
    },
    drain_tray: {
      caption: "Shine a flashlight into the bottom trough; keep water strictly away from the right-side PCB.",
      svg: `<svg viewBox="0 0 64 48" fill="none"><path d="M10 26h44v8a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4v-8z" stroke="#0284c7" stroke-width="2" fill="#e0f2fe"/><path d="M20 12l4 8m8-10v10m12-8-4 8" stroke="#d97706" stroke-width="2.2" stroke-linecap="round"/></svg>`
    },
    drain_pipe: {
      caption: "Seal a wet/dry vacuum nozzle with a rag over the drain pipe exit for 15–20 seconds.",
      svg: `<svg viewBox="0 0 64 48" fill="none"><path d="M12 10v20a6 6 0 0 0 6 6h14" stroke="#64748b" stroke-width="5" stroke-linecap="round"/><path d="M36 36h18m-6-5 6 5-6 5" stroke="#0284c7" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`
    },
    louver: {
      caption: "Verify Cool mode (snowflake) and ensure the horizontal vanes click firmly into place.",
      svg: `<svg viewBox="0 0 64 48" fill="none"><rect x="8" y="10" width="48" height="14" rx="3" stroke="#94a3b8" stroke-width="2" fill="#ffffff"/><path d="M12 28h40" stroke="#0284c7" stroke-width="3" stroke-linecap="round"/><path d="M22 33l-3 7m13-7v7m10-7 3 7" stroke="#0284c7" stroke-width="2" stroke-linecap="round"/></svg>`
    },
    pcb: {
      caption: "Point the remote at the right-side LED window and note the blink pattern or error code.",
      svg: `<svg viewBox="0 0 64 48" fill="none"><rect x="12" y="10" width="16" height="28" rx="3" stroke="#94a3b8" stroke-width="2" fill="#ffffff"/><circle cx="20" cy="20" r="2.5" fill="#0284c7"/><path d="M34 20c3-3 3 9 0 6m6-9c4-4 4 14 0 10" stroke="#0284c7" stroke-width="2" stroke-linecap="round"/><circle cx="52" cy="24" r="4" fill="#059669"/></svg>`
    },
    chassis: {
      caption: "Check overall airflow clearance (at least 30 cm clear around the unit).",
      svg: `<svg viewBox="0 0 64 48" fill="none"><rect x="12" y="14" width="40" height="20" rx="3" stroke="#0284c7" stroke-width="2" fill="#ffffff"/><path d="M8 24H3m58 0h-5M32 6v5m0 26v5" stroke="#64748b" stroke-width="2" stroke-linecap="round"/></svg>`
    }
  };

  const PART_REF_IMAGES = {
    isolator: {
      src: "img/ref-isolator-off.jpg",
      caption: "20A DP Aircon wall isolator switch flipped OFF with indicator light completely dark."
    },
    panel: {
      src: "img/ref-panel-lift.jpg",
      caption: "Lift the front cover evenly from both bottom edges until the hinges latch open."
    },
    filters: {
      src: "img/ref-filters-slide.jpg",
      caption: "Grip both bottom tabs and slide the curved mesh filter downward and forward out of its track."
    },
    coils: {
      src: "img/ref-coils-fins.jpg",
      caption: "Silver aluminum evaporator fins behind the filters—inspect for heavy dust or ice without touching bare fins."
    },
    drain_tray: {
      src: "img/ref-drain-tray-algae.jpg",
      caption: "Example of standing water and jelly-like algae/biofilm clogging the condensate drain tray beneath the evaporator coils."
    },
    drain_pipe: {
      src: "img/ref-drain-vacuum.jpg",
      caption: "Wrap a damp microfiber rag tightly around a wet/dry vacuum nozzle to seal it over the PVC drain pipe outlet."
    },
    louver: {
      src: "img/ref-louver-vane.jpg",
      caption: "Check that the horizontal airflow louver vane parks cleanly and clicks firmly into its pivot clasp."
    },
    pcb: {
      src: "img/ref-pcb-led.jpg",
      caption: "Point the remote at the right-side IR receiver and observe the green Operation LED blink pattern."
    },
    chassis: {
      src: "img/ref-chassis-towel.jpg",
      caption: "Place a dry microfiber towel and small bucket directly beneath the indoor unit before opening the panel."
    }
  };

  const stepVerifications = new Map();

  function buildVerifyPayload(stepNum) {
    const step = steps[stepNum - 1];
    const visual = STEP_VISUALS[step?.part] || STEP_VISUALS.chassis;
    return {
      appliance: data.appliance || primaryModelSelect?.options[primaryModelSelect.selectedIndex]?.text || "Split-Unit Aircon",
      step,
      stepIndex: stepNum,
      totalSteps: steps.length,
      partName: PART_NAMES[step?.part] || step?.part || "Indoor Unit",
      svgCaption: step?.svgCaption || visual.caption,
      refImageSrc: step?.refImage || PART_REF_IMAGES[step?.part]?.src || "",
      refCaption: step?.refCaption || PART_REF_IMAGES[step?.part]?.caption || ""
    };
  }

  function updateVerifyAllBtnLabel() {
    if (!verifyAllStepsBtn) return;
    let verified = 0;
    let done = 0;
    let flagged = 0;
    for (let i = 1; i <= steps.length; i++) {
      const v = stepVerifications.get(i);
      if (v && v.status) {
        done++;
        if (v.status === "verified") verified++;
        if (v.status === "flagged") flagged++;
      }
    }
    if (done === 0) {
      verifyAllStepsBtn.textContent = "🛡️ Verify All";
      verifyAllStepsBtn.classList.remove("active");
    } else if (done === steps.length) {
      verifyAllStepsBtn.textContent =
        flagged > 0
          ? `🚫 ${verified}/${steps.length} Verified`
          : verified === steps.length
            ? `✅ ${verified}/${steps.length} Verified`
            : `⚠️ ${verified}/${steps.length} Verified`;
      verifyAllStepsBtn.classList.add("active");
    } else {
      verifyAllStepsBtn.textContent = `🛡️ Verified ${done}/${steps.length}`;
    }
  }

  function renderAccuracyGateHtml(stepNum) {
    if (!hasApiAccess()) {
      return `<div id="stepAccuracyGate" class="accuracy-gate accuracy-gate-idle">
        <button type="button" class="accuracy-gate-btn" data-action="open-key">
          <span>🛡️ Accuracy Gate (Decisions API)</span>
          <span class="accuracy-gate-hint">Add Gemini API key to verify</span>
        </button>
      </div>`;
    }

    const state = stepVerifications.get(stepNum) || getCachedVerification(buildVerifyPayload(stepNum));
    if (!state || state.loading) {
      return `<div id="stepAccuracyGate" class="accuracy-gate accuracy-gate-loading">
        <div class="accuracy-gate-btn" style="cursor:default;">
          <span>⏳ Checking step accuracy (Gemini Decisions API)...</span>
          <span class="accuracy-gate-hint">5 elements</span>
        </div>
      </div>`;
    }

    if (state.error) {
      return `<div id="stepAccuracyGate" class="accuracy-gate accuracy-gate-warning">
        <button type="button" class="accuracy-gate-btn" data-action="retry-verify">
          <span>⚠️ Accuracy check failed: ${escapeHtml(state.error)}</span>
          <span class="accuracy-gate-hint">Click to retry</span>
        </button>
      </div>`;
    }

    const pct = typeof state.avgProb === "number" ? `${Math.round(state.avgProb * 100)}%` : "";
    const statusMap = {
      verified: { cls: "accuracy-gate-verified", label: `✅ Decisions API Verified${pct ? ` (${pct})` : ""}` },
      warning: { cls: "accuracy-gate-warning", label: `⚠️ Minor Mismatch Detected${pct ? ` (${pct})` : ""}` },
      flagged: { cls: "accuracy-gate-flagged", label: `🚫 Accuracy / Safety Flag${pct ? ` (${pct})` : ""}` }
    };
    const meta = statusMap[state.status] || statusMap.warning;
    const checksHtml = (state.checks || [])
      .map((c) => {
        const pStr = typeof c.prob === "number" ? `${Math.round(c.prob * 100)}%` : "—";
        return `<div class="accuracy-check-item ${c.passed ? "accuracy-check-pass" : "accuracy-check-fail"}">
          <span>${c.passed ? "✓" : "✕"} ${escapeHtml(c.label)}</span>
          <span class="accuracy-check-score">${pStr}</span>
        </div>`;
      })
      .join("");

    const openAttr = state.status === "flagged" || state.status === "warning" ? " open" : "";
    return `<details id="stepAccuracyGate" class="accuracy-gate ${meta.cls}"${openAttr}>
      <summary>
        <span>${meta.label}</span>
        <span class="accuracy-gate-hint">${state.hasRefImage ? "Multimodal · " : ""}Details ▾</span>
      </summary>
      <div class="accuracy-checks">${checksHtml}</div>
    </details>`;
  }

  function bindAccuracyGateEvents(stepNum) {
    const gate = document.getElementById("stepAccuracyGate");
    if (!gate) return;
    gate.querySelector('[data-action="open-key"]')?.addEventListener("click", () => openModal());
    gate.querySelector('[data-action="retry-verify"]')?.addEventListener("click", () => {
      stepVerifications.delete(stepNum);
      verifySingleStep(stepNum);
    });
  }

  function refreshActiveStepGate(stepNum) {
    if (currentStepIdx !== stepNum) return;
    const existing = document.getElementById("stepAccuracyGate");
    if (!existing) return;
    const wrapper = document.createElement("div");
    wrapper.innerHTML = renderAccuracyGateHtml(stepNum);
    existing.replaceWith(wrapper.firstElementChild);
    bindAccuracyGateEvents(stepNum);
  }

  async function verifySingleStep(stepNum) {
    const apiKey = localStorage.getItem(STORAGE_KEY);
    if ((!apiKey && !serverKeyAvailable) || stepNum < 1 || stepNum > steps.length) return;

    const payload = buildVerifyPayload(stepNum);
    const cached = getCachedVerification(payload);
    if (cached) {
      stepVerifications.set(stepNum, cached);
      renderHorizontalTimeline();
      updateVerifyAllBtnLabel();
      refreshActiveStepGate(stepNum);
      return;
    }

    const prev = stepVerifications.get(stepNum);
    if (prev?.loading) return;

    stepVerifications.set(stepNum, { loading: true });
    refreshActiveStepGate(stepNum);

    try {
      const result = await verifyStepAccuracy({ apiKey, useServerProxy: serverKeyAvailable, ...payload });
      stepVerifications.set(stepNum, result);
    } catch (err) {
      stepVerifications.set(stepNum, { error: err.message || "Request failed" });
    }

    renderHorizontalTimeline();
    updateVerifyAllBtnLabel();
    refreshActiveStepGate(stepNum);
  }

  if (verifyAllStepsBtn) {
    verifyAllStepsBtn.onclick = async () => {
      if (!hasApiAccess()) {
        openModal();
        return;
      }
      verifyAllStepsBtn.disabled = true;
      verifyAllStepsBtn.textContent = `⏳ Verifying ${steps.length} steps...`;
      await Promise.allSettled(steps.map((_, idx) => verifySingleStep(idx + 1)));
      verifyAllStepsBtn.disabled = false;
      updateVerifyAllBtnLabel();
    };
  }

  function renderHorizontalTimeline() {
    horizontalTimeline.innerHTML = "";
    const labels = ["Prep", ...steps.map((_, i) => `Step ${i + 1}`)];
    labels.forEach((lbl, i) => {
      if (i > 0) {
        const conn = document.createElement("span");
        conn.className = "ht-connector" + (i <= currentStepIdx ? " done" : "");
        horizontalTimeline.appendChild(conn);
      }
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ht-node" + (i === currentStepIdx ? " active" : i < currentStepIdx ? " done" : "");
      const v = i > 0 ? stepVerifications.get(i) : null;
      const dotHtml = v?.status ? `<span class="ht-acc-dot ht-acc-${v.status}" title="Decisions API: ${v.status}"></span>` : "";
      btn.innerHTML = `${i < currentStepIdx ? "✓ " : ""}${lbl}${dotHtml}`;
      btn.addEventListener("click", () => goToStep(i));
      horizontalTimeline.appendChild(btn);
    });
  }

  function goToStep(idx) {
    currentStepIdx = Math.max(0, Math.min(idx, steps.length));
    renderHorizontalTimeline();

    if (currentStepIdx === 0) {
      prepView.classList.remove("hidden");
      activeStepView.classList.add("hidden");
      const prepSpeech = `Prep and safety overview. ${data.title || ""}. ${data.riskReason || ""} Review the safety warnings and tools needed, then tap Start Guided Repair when ready.`;
      speakText(prepSpeech);
      return;
    }

    prepView.classList.add("hidden");
    activeStepView.classList.remove("hidden");

    const step = steps[currentStepIdx - 1];
    const s3d = ensureSchematic();
    s3d.setModel(modelSelect.value);
    s3d.setLeaking(currentDiagnosisMeta.isLeak && currentStepIdx < steps.length);
    if (step?.part) {
      const label = s3d.focusPart(step.part, { closeCover: Boolean(step.closeCover) });
      schematicPartLabel.textContent = `🎯 ${label}`;
      showPhotoPart(photoGuide, step.part);
      toggleCoverBtn.textContent = s3d.isCoverOpen ? "Close Cover" : "Open Cover";
      toggleCoverBtn.classList.toggle("active", s3d.isCoverOpen);
    }

    const partBadge =
      step.part && PART_NAMES[step.part]
        ? `<span class="step-part-badge">🧊 ${PART_NAMES[step.part]}</span>`
        : "";
    const visual = STEP_VISUALS[step.part] || STEP_VISUALS.chassis;

    const refSrc = step.refImage || PART_REF_IMAGES[step.part]?.src;
    const refCap = step.refCaption || PART_REF_IMAGES[step.part]?.caption;

    const refImgHtml = refSrc
      ? `<div class="step-ref-box">
          <div class="step-ref-label">👁️ What to look for</div>
          <img class="step-ref-img" src="${escapeHtml(refSrc)}" alt="${escapeHtml(refCap || step.title)}" />
          ${refCap ? `<p class="step-ref-caption">${escapeHtml(refCap)}</p>` : ""}
        </div>`
      : "";

    focusedStepCard.innerHTML = `
      <div class="focused-step-kicker">Step ${currentStepIdx} of ${steps.length} <button type="button" id="replayStepAudioBtn" class="btn-mini" style="margin-left:8px;">🔊 Read Aloud</button></div>
      <div class="focused-step-title">${escapeHtml(step.title)}${partBadge}</div>
      <div class="step-detail">${escapeHtml(step.detail)}</div>
      ${refImgHtml}
      <div class="step-visual-cue">${visual.svg}<div class="step-visual-caption">${escapeHtml(step.svgCaption || visual.caption)}</div></div>
      ${step.safetyPrecaution ? `<div class="step-safety">⚠️ <strong>Safety:</strong> ${escapeHtml(step.safetyPrecaution)}</div>` : ""}
      ${step.tip ? `<div class="step-tip">💡 Tip: ${escapeHtml(step.tip)}</div>` : ""}
      ${renderAccuracyGateHtml(currentStepIdx)}
    `;

    bindAccuracyGateEvents(currentStepIdx);
    if (hasApiAccess() && !stepVerifications.get(currentStepIdx)?.status) {
      verifySingleStep(currentStepIdx);
    }

    const stepSpeech = [
      `Step ${currentStepIdx} of ${steps.length}: ${step.title}.`,
      step.detail,
      step.safetyPrecaution ? `Safety warning: ${step.safetyPrecaution}` : ""
    ]
      .filter(Boolean)
      .join(" ");

    speakText(stepSpeech);

    document.getElementById("replayStepAudioBtn")?.addEventListener("click", () => {
      voiceEnabled = true;
      voiceToggleBtn.textContent = "🔊 Voice: On";
      voiceToggleBtn.classList.add("active");
      speakText(stepSpeech);
    });

    stepCounterText.textContent = `Step ${currentStepIdx} of ${steps.length}`;
    prevStepBtn.textContent = currentStepIdx === 1 ? "← Prep" : "← Previous";
    nextStepBtn.textContent = currentStepIdx === steps.length ? "✓ Done (Back to Prep)" : "Next Step →";
  }

  onApiKeySaved = () => {
    if (currentStepIdx >= 1) {
      refreshActiveStepGate(currentStepIdx);
      verifySingleStep(currentStepIdx);
    }
  };

  updateVerifyAllBtnLabel();

  startRepairBtn.onclick = () => goToStep(1);
  prevStepBtn.onclick = () => goToStep(currentStepIdx - 1);
  nextStepBtn.onclick = () => {
    if (currentStepIdx >= steps.length) {
      goToStep(0);
    } else {
      goToStep(currentStepIdx + 1);
    }
  };

  goToStep(0);

  const proBox = document.getElementById("whenToCallPro");
  if (data.whenToCallPro) {
    document.getElementById("proText").textContent = data.whenToCallPro;
    proBox.classList.remove("hidden");
  } else {
    proBox.classList.add("hidden");
  }
}

function updateTimelineProgress(stepNum, total) {
  document.getElementById("progressText").textContent = `Step ${stepNum} / ${total}`;
  const pct = total ? Math.round((stepNum / total) * 100) : 0;
  document.getElementById("progressBarFill").style.width = `${pct}%`;
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

updateApiStatus();
detectServerKey();
