import { AirconSchematic3D, MODEL_REGISTRY } from "./schematic3d.js";
import { lookupErrorCode } from "./errorCodes.js";
import { PHOTO, showPhotoPart } from "./photoGuide.js";

const photoGuide = document.getElementById("photoGuide");
photoGuide.querySelector(".photo-img").src = PHOTO.src;
photoGuide.querySelector(".photo-credit").innerHTML = PHOTO.credit;

const STORAGE_KEY = "fixlah_gemini_api_key";

let schematic3d = null;
const schematicContainer = document.getElementById("schematic3d");
const schematic3dPane = document.getElementById("schematic3dPane");
const schematicPartLabel = document.getElementById("schematicPartLabel");
const primaryModelSelect = document.getElementById("primaryModelSelect");
const modelSelect = document.getElementById("modelSelect");
const prevStepBtn = document.getElementById("prevStepBtn");
const nextStepBtn = document.getElementById("nextStepBtn");
const toggleCoverBtn = document.getElementById("toggleCoverBtn");
const toggleExplodeBtn = document.getElementById("toggleExplodeBtn");
const resetViewBtn = document.getElementById("resetViewBtn");

let currentStepIdx = 0;
let currentStepsData = [];

primaryModelSelect?.addEventListener("change", () => {
  const val = primaryModelSelect.value;
  if (val === "daikin-ismileeco" || val === "mitsubishi-starmex") {
    modelSelect.value = val;
    if (schematic3d) {
      const name = schematic3d.setModel(val);
      schematicPartLabel.textContent = `🎯 ${name}`;
    }
  }
});

// Visual pane view switcher (Photo / 3D / Both)
document.querySelectorAll(".view-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    const mode = tab.dataset.view;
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
});

toggleCoverBtn.addEventListener("click", () => {
  const s = ensureSchematic();
  const open = s.toggleCover();
  toggleCoverBtn.textContent = open ? "Close Cover" : "Open Cover";
  toggleCoverBtn.classList.toggle("active", open);
});

toggleExplodeBtn.addEventListener("click", () => {
  const s = ensureSchematic();
  const exp = s.toggleExplode();
  toggleExplodeBtn.textContent = exp ? "Assemble" : "Explode View";
  toggleExplodeBtn.classList.toggle("active", exp);
  if (exp) {
    toggleCoverBtn.textContent = "Close Cover";
    toggleCoverBtn.classList.add("active");
  }
});

resetViewBtn.addEventListener("click", () => {
  const s = ensureSchematic();
  s.resetView();
  toggleCoverBtn.textContent = "Open Cover";
  toggleCoverBtn.classList.remove("active");
  toggleExplodeBtn.textContent = "Explode View";
  toggleExplodeBtn.classList.remove("active");
  schematicPartLabel.textContent = "🎯 Full Split-Unit Aircon";
});

const mediaInput = document.getElementById("mediaInput");
const dropzone = document.getElementById("dropzone");
const dropzoneEmpty = document.getElementById("dropzoneEmpty");
const previewWrapper = document.getElementById("previewWrapper");
const imagePreview = document.getElementById("imagePreview");
const videoPreview = document.getElementById("videoPreview");
const clearMediaBtn = document.getElementById("clearMediaBtn");
const symptomChips = document.querySelectorAll(".chip");
const notesInput = document.getElementById("notesInput");
const diagnoseBtn = document.getElementById("diagnoseBtn");
const loadingSpinner = document.getElementById("loadingSpinner");
const errorBanner = document.getElementById("errorBanner");
const resultSection = document.getElementById("resultSection");

const apiKeyBtn = document.getElementById("apiKeyBtn");
const apiStatusDot = document.getElementById("apiStatusDot");
const apiModal = document.getElementById("apiModal");
const modalBackdrop = document.getElementById("modalBackdrop");
const apiKeyInput = document.getElementById("apiKeyInput");
const saveApiKeyBtn = document.getElementById("saveApiKeyBtn");
const cancelModalBtn = document.getElementById("cancelModalBtn");

let selectedFile = null;
let selectedSymptoms = new Set();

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
        title: "Power off at the isolator switch",
        detail: "Turn off the aircon using the remote, then flip the dedicated wall isolator switch off.",
        safetyPrecaution: "Verify the indoor unit LED is completely off before touching any panel or internal part.",
        tip: "Never work on the indoor unit with power still connected.",
        part: "isolator"
      },
      {
        title: "Open front panel and remove air filters",
        detail: "Lift the front cover from the bottom edges until it clicks open. Slide out both mesh filters.",
        safetyPrecaution: "Use a stable step stool—never stand on a rolling chair or wet floor.",
        tip: "Wash the filters under running water and let them air-dry while you work.",
        part: "filters"
      },
      {
        title: "Inspect the drain tray under the evaporator coils",
        detail: "Use a flashlight to check for standing water or jelly-like algae buildup in the tray beneath the metal fins.",
        safetyPrecaution: "Avoid touching the sharp aluminum evaporator fins and keep water away from the right-side PCB.",
        tip: "Soak up excess water gently with a towel.",
        part: "drain_tray"
      },
      {
        title: "Clear the drain pipe outlet",
        detail: "Locate the drain hose exit (usually in the bathroom or outdoor ledge). Use a wet/dry vacuum for 15–20 seconds on the pipe end to suck out the blockage.",
        safetyPrecaution: "Only use a wet/dry rated vacuum—standard dry vacuums can short-circuit if they suck in water.",
        tip: "Wrap a rag around the vacuum nozzle to create a tight seal.",
        part: "drain_pipe"
      },
      {
        title: "Test drain flow gently & reassemble",
        detail: "With power still OFF, slowly pour at most half a cup of lukewarm water onto the left/center of the drain tray (away from the right-side PCB) and verify it exits the drain pipe. Reinstall dry filters, close the panel, and power on.",
        safetyPrecaution: "Stop pouring immediately if water backs up. Keep water strictly away from the right-side PCB, and ensure hands and casing are completely dry before switching the isolator back on.",
        tip: "Run on Cool mode for 15 minutes to confirm no more dripping.",
        part: "panel"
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
        tip: "Note down the 2-character code (e.g., U4, A6, E7) shown on the remote.",
        part: "pcb"
      },
      {
        title: "Perform a hard power reset",
        detail: "Switch off the wall isolator switch for at least 5 full minutes to discharge the inverter capacitors, then switch it back on.",
        tip: "This clears temporary voltage-spike faults.",
        part: "isolator"
      },
      {
        title: "Clean clogged air filters",
        detail: "Open the front panel, remove the mesh filters, rinse off dust, dry completely, and reinstall.",
        tip: "Blocked airflow can overheat the indoor fan motor and trigger protection shutdowns.",
        part: "filters"
      },
      {
        title: "Check outdoor unit clearance",
        detail: "Visually inspect the outdoor condenser unit to ensure nothing is blocking the fan or airflow.",
        tip: "Keep at least 30cm clearance around the outdoor unit.",
        part: "chassis"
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
        title: "Verify remote control settings",
        detail: "Check that the remote is set to 'Cool' (snowflake icon), not 'Fan' or 'Dry', and set the temperature to 22°C or lower.",
        tip: "Wait 3–5 minutes for the outdoor compressor to kick in.",
        part: "louver"
      },
      {
        title: "Clean the indoor mesh filters",
        detail: "Power off, lift the front cover, remove the filters, wash away dust buildup, and dry them before reinserting.",
        tip: "Clean filters every 2–4 weeks in humid climates.",
        part: "filters"
      },
      {
        title: "Inspect evaporator coils for frost or heavy dust",
        detail: "Look behind the filters at the metal fins. If dusty, gently brush vertically; if iced over, leave the unit off to thaw.",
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
        detail: "Open the front panel and check the filters and the air inlet and outlet for blockages. Clean them if they are dusty.",
        safetyPrecaution: "Use a stable step stool.",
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
  if (key) {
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
  closeModal();
});

// Symptom chips
symptomChips.forEach((chip) => {
  chip.addEventListener("click", () => {
    const symptom = chip.dataset.symptom;
    if (selectedSymptoms.has(symptom)) {
      selectedSymptoms.delete(symptom);
      chip.classList.remove("active");
    } else {
      selectedSymptoms.add(symptom);
      chip.classList.add("active");
    }
  });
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

// Demo buttons
document.querySelectorAll(".btn-demo").forEach((btn) => {
  btn.addEventListener("click", () => {
    hideError();
    const demoKey = btn.dataset.demo;
    renderResult(DEMO_RESULTS[demoKey]);
    resultSection.scrollIntoView({ behavior: "smooth" });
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
  if (!apiKey) {
    openModal();
    showError("Please add your Gemini API key first (or click one of the Demo buttons below).");
    return;
  }

  if (!selectedFile && selectedSymptoms.size === 0 && !notesInput.value.trim()) {
    showError("Please upload/take a photo or video of your aircon, or describe the symptoms.");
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

    const symptomsText = Array.from(selectedSymptoms).join(", ") || "None selected";
    const notesText = notesInput.value.trim() || "None provided";

    const prompt = `You are an expert home DIY HVAC / Aircon maintenance technician.
Analyze the provided photo/video (including any visible error codes, blinking LEDs, leaks, ice, dirty filters, or sounds in the video) and the user's notes.

User-selected symptoms: ${symptomsText}
User notes / model: ${notesText}

Use "Call a Pro" for any refrigerant, compressor, outdoor-unit internal, or live-electrical work.
STRICT SAFETY GUARDRAILS:
- NEVER instruct the user to unscrew electrical/PCB covers, touch wiring, open the outdoor condenser unit, handle refrigerant pipes, or use chemical coil-cleaning sprays.
- Always instruct switching OFF the dedicated wall isolator switch before opening the front cover or touching any internal part.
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

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`,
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
    resultSection.scrollIntoView({ behavior: "smooth" });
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
    : "🔍 Diagnose & Generate Fix Guide";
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

  const stepsList = document.getElementById("stepsList");
  stepsList.innerHTML = "";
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

  resultSection.classList.remove("hidden");
  const s3d = ensureSchematic();
  const applianceLower = (data.appliance || primaryModelSelect?.value || "").toLowerCase();
  if (applianceLower.includes("daikin")) {
    modelSelect.value = "daikin-ismileeco";
    s3d.setModel("daikin-ismileeco");
  } else if (applianceLower.includes("mitsubishi") || applianceLower.includes("starmex")) {
    modelSelect.value = "mitsubishi-starmex";
    s3d.setModel("mitsubishi-starmex");
  }

  function activateStep(idx) {
    const items = document.querySelectorAll(".step-item");
    if (!items.length) return;
    currentStepIdx = Math.max(0, Math.min(idx, items.length - 1));
    items.forEach((el, i) => el.classList.toggle("active-step", i === currentStepIdx));
    const step = currentStepsData[currentStepIdx];
    if (step?.part) {
      const label = s3d.focusPart(step.part);
      schematicPartLabel.textContent = `🎯 ${label}`;
      showPhotoPart(photoGuide, step.part);
      if (s3d.isCoverOpen) {
        toggleCoverBtn.textContent = "Close Cover";
        toggleCoverBtn.classList.add("active");
      }
    }
  }

  prevStepBtn.onclick = () => activateStep(currentStepIdx - 1);
  nextStepBtn.onclick = () => activateStep(currentStepIdx + 1);

  steps.forEach((step, idx) => {
    const li = document.createElement("li");
    li.className = "step-item" + (idx === 0 ? " active-step" : "");

    const node = document.createElement("span");
    node.className = "timeline-node";
    node.textContent = String(idx + 1);

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "step-checkbox";
    checkbox.id = `step-${idx}`;

    const partBadge =
      step.part && PART_NAMES[step.part]
        ? `<span class="step-part-badge">🧊 ${PART_NAMES[step.part]}</span>`
        : "";

    const content = document.createElement("div");
    content.innerHTML = `
      <div class="step-title">${escapeHtml(step.title)}${partBadge}</div>
      <div class="step-detail">${escapeHtml(step.detail)}</div>
      ${step.safetyPrecaution ? `<div class="step-safety">⚠️ <strong>Safety:</strong> ${escapeHtml(step.safetyPrecaution)}</div>` : ""}
      ${step.tip ? `<div class="step-tip">💡 Tip: ${escapeHtml(step.tip)}</div>` : ""}
    `;

    li.appendChild(node);
    li.appendChild(checkbox);
    li.appendChild(content);

    checkbox.addEventListener("change", () => {
      li.classList.toggle("done", checkbox.checked);
      node.textContent = checkbox.checked ? "✓" : String(idx + 1);
      updateProgress();
    });

    li.addEventListener("click", (e) => {
      activateStep(idx);
      if (e.target !== checkbox) {
        checkbox.checked = !checkbox.checked;
        li.classList.toggle("done", checkbox.checked);
        node.textContent = checkbox.checked ? "✓" : String(idx + 1);
        updateProgress();
      }
    });

    stepsList.appendChild(li);
  });

  if (steps.length) {
    activateStep(0);
  } else {
    s3d.resetView();
  }

  const proBox = document.getElementById("whenToCallPro");
  if (data.whenToCallPro) {
    document.getElementById("proText").textContent = data.whenToCallPro;
    proBox.classList.remove("hidden");
  } else {
    proBox.classList.add("hidden");
  }

  updateProgress();
}

function updateProgress() {
  const checkboxes = document.querySelectorAll(".step-checkbox");
  const total = checkboxes.length;
  const done = Array.from(checkboxes).filter((c) => c.checked).length;
  document.getElementById("progressText").textContent = `${done} / ${total} done`;
  const pct = total ? Math.round((done / total) * 100) : 0;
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
