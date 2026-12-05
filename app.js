const STORAGE_KEY = "fixlah_gemini_api_key";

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
        tip: "Never work on the indoor unit with power still connected."
      },
      {
        title: "Open front panel and remove air filters",
        detail: "Lift the front cover from the bottom edges until it clicks open. Slide out both mesh filters.",
        tip: "Wash the filters under running water and let them air-dry while you work."
      },
      {
        title: "Inspect the drain tray under the evaporator coils",
        detail: "Use a flashlight to check for standing water or jelly-like algae buildup in the tray beneath the metal fins.",
        tip: "Soak up excess water gently with a towel."
      },
      {
        title: "Clear the drain pipe outlet",
        detail: "Locate the drain hose exit (usually in the bathroom or outdoor ledge). Use a wet/dry vacuum for 15–20 seconds on the pipe end to suck out the blockage.",
        tip: "Wrap a rag around the vacuum nozzle to create a tight seal."
      },
      {
        title: "Flush and test",
        detail: "Slowly pour a cup of warm water into the indoor drain tray and verify it drains smoothly out the pipe. Reinstall dry filters, close panel, and power on.",
        tip: "Run on Cool mode for 15 minutes to confirm no more dripping."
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
        tip: "Note down the 2-character code (e.g., U4, A6, E7) shown on the remote."
      },
      {
        title: "Perform a hard power reset",
        detail: "Switch off the wall isolator switch for at least 5 full minutes to discharge the inverter capacitors, then switch it back on.",
        tip: "This clears temporary voltage-spike faults."
      },
      {
        title: "Clean clogged air filters",
        detail: "Open the front panel, remove the mesh filters, rinse off dust, dry completely, and reinstall.",
        tip: "Blocked airflow can overheat the indoor fan motor and trigger protection shutdowns."
      },
      {
        title: "Check outdoor unit clearance",
        detail: "Visually inspect the outdoor condenser unit to ensure nothing is blocking the fan or airflow.",
        tip: "Keep at least 30cm clearance around the outdoor unit."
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
        tip: "Wait 3–5 minutes for the outdoor compressor to kick in."
      },
      {
        title: "Clean the indoor mesh filters",
        detail: "Power off, lift the front cover, remove the filters, wash away dust buildup, and dry them before reinserting.",
        tip: "Clean filters every 2–4 weeks in humid climates."
      },
      {
        title: "Listen for the outdoor compressor",
        detail: "Power back on in Cool mode and check if the outdoor condenser fan starts spinning.",
        tip: "If the outdoor unit stays completely silent, it may be a capacitor or refrigerant issue."
      }
    ],
    whenToCallPro:
      "If the outdoor unit runs but air stays warm, or you see frost on the copper pipes, you likely have a refrigerant leak and need a licensed technician."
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

Return ONLY valid JSON matching this exact schema:
{
  "appliance": "string (e.g., Daikin Split-Unit Aircon)",
  "title": "string (concise diagnosis title)",
  "summary": "string (2-3 sentence plain-English explanation of what is likely wrong)",
  "safetyLevel": "Safe DIY" | "Caution" | "Call a Pro",
  "estimatedTime": "string (e.g., 15–20 mins)",
  "difficulty": "Easy" | "Medium" | "Hard",
  "confidence": "High" | "Medium" | "Low",
  "safetyWarnings": ["string"],
  "toolsNeeded": ["string"],
  "steps": [
    {
      "title": "string (short imperative step title)",
      "detail": "string (clear actionable instruction)",
      "tip": "string (optional helpful pro-tip)"
    }
  ],
  "whenToCallPro": "string (clear criteria for when to stop and call a licensed technician)"
}`;

    parts.push({ text: prompt });

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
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
    const span = document.createElement("span");
    span.className = "tool-pill";
    span.textContent = t;
    toolsList.appendChild(span);
  });

  const stepsList = document.getElementById("stepsList");
  stepsList.innerHTML = "";
  const steps = data.steps || [];

  steps.forEach((step, idx) => {
    const li = document.createElement("li");
    li.className = "step-item";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "step-checkbox";
    checkbox.id = `step-${idx}`;

    const content = document.createElement("div");
    content.innerHTML = `
      <div class="step-title">${idx + 1}. ${escapeHtml(step.title)}</div>
      <div class="step-detail">${escapeHtml(step.detail)}</div>
      ${step.tip ? `<div class="step-tip">💡 Tip: ${escapeHtml(step.tip)}</div>` : ""}
    `;

    li.appendChild(checkbox);
    li.appendChild(content);

    li.addEventListener("click", (e) => {
      if (e.target !== checkbox) {
        checkbox.checked = !checkbox.checked;
      }
      li.classList.toggle("done", checkbox.checked);
      updateProgress();
    });

    stepsList.appendChild(li);
  });

  const proBox = document.getElementById("whenToCallPro");
  if (data.whenToCallPro) {
    document.getElementById("proText").textContent = data.whenToCallPro;
    proBox.classList.remove("hidden");
  } else {
    proBox.classList.add("hidden");
  }

  resultSection.classList.remove("hidden");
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
