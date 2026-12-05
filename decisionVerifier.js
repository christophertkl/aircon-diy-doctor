// Gemini Decisions API (gemini-decision-1) multimodal step accuracy verifier.
// Evaluates every element of a repair step (part mapping, 3D motion, reference photo,
// 2D diagram cue, and homeowner DIY safety) in a single calibrated pass (0 output tokens).

const DECISIONS_ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/decisions";
const DECISION_MODEL = "gemini-decision-1";

// Exact factual descriptions of what schematic3d.js animates/highlights for each part key.
export const PART_3D_MOTION_DESC = {
  isolator:
    "Highlights the wall-mounted 20A double-pole isolator switch on the right side of the unit (power switch OFF/ON).",
  panel:
    "Pivots the front cover panel upward along its top hinges until it clicks open, exposing the interior.",
  filters:
    "Opens the front cover and slides both left and right mesh air filters downward and forward out of their curved tracks.",
  coils:
    "Opens the front cover and highlights the metal aluminum evaporator coil fins behind the filters.",
  drain_tray:
    "Opens the front cover and highlights the condensate drain trough directly beneath the evaporator coils.",
  drain_pipe:
    "Highlights the condensate drain pipe exiting the bottom-right side of the indoor unit.",
  louver:
    "Highlights the horizontal airflow louver vane at the bottom discharge opening of the indoor unit.",
  pcb:
    "Highlights the right-side electronic control board (PCB) & indicator LED receiver area.",
  chassis:
    "Highlights the full indoor wall-mounted split-unit chassis and surrounding clearance area."
};

const imageBase64Cache = new Map();
const stepVerificationCache = new Map();

async function fetchImageAsBase64(url) {
  if (!url) return null;
  if (imageBase64Cache.has(url)) return imageBase64Cache.get(url);

  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    const mimeType = blob.type || "image/jpeg";
    const base64 = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const str = String(reader.result || "");
        const idx = str.indexOf(",");
        resolve(idx >= 0 ? str.slice(idx + 1) : str);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
    const payload = { mime_type: mimeType, data: base64 };
    imageBase64Cache.set(url, payload);
    return payload;
  } catch {
    return null;
  }
}

export function getStepCacheKey({ appliance, step, partName, svgCaption, refImageSrc, refCaption }) {
  return JSON.stringify([
    appliance || "",
    step?.title || "",
    step?.detail || "",
    step?.safetyPrecaution || "",
    step?.part || "",
    step?.motionDesc || "",
    partName || "",
    svgCaption || "",
    refImageSrc || "",
    refCaption || ""
  ]);
}

export function getCachedVerification(params) {
  return stepVerificationCache.get(getStepCacheKey(params)) || null;
}

export async function verifyStepAccuracy({
  apiKey,
  useServerProxy = false,
  appliance,
  step,
  stepIndex,
  totalSteps,
  partName,
  svgCaption,
  refImageSrc,
  refCaption
}) {
  if (!apiKey && !useServerProxy) {
    throw new Error("Missing Gemini API key");
  }

  const cacheKey = getStepCacheKey({ appliance, step, partName, svgCaption, refImageSrc, refCaption });
  if (stepVerificationCache.has(cacheKey)) {
    return stepVerificationCache.get(cacheKey);
  }

  const motionDesc =
    step?.motionDesc ||
    PART_3D_MOTION_DESC[step?.part] ||
    "Highlights the general indoor split-unit aircon chassis.";

  const contextText = [
    `Appliance: ${appliance || "Split-Unit Aircon"}`,
    `Step ${stepIndex} of ${totalSteps}`,
    `Step Title: ${step?.title || ""}`,
    `Step Instruction: ${step?.detail || ""}`,
    `Step Safety Precaution: ${step?.safetyPrecaution || "(none)"}`,
    `Step Tip: ${step?.tip || "(none)"}`,
    `Mapped Part Key: ${step?.part || "(none)"} (${partName || "Unknown"})`,
    `3D Schematic Animation Shown to User: ${motionDesc}`,
    `2D Action Diagram Caption Shown to User: ${svgCaption || "(none)"}`,
    `Reference Photo Caption Shown to User: ${refCaption || "(none)"}`
  ].join("\n");

  const inputBlocks = [{ type: "text", text: contextText }];

  const refImg = await fetchImageAsBase64(refImageSrc);
  if (refImg) {
    inputBlocks.push({
      type: "text",
      text: "Attached reference photo shown to the homeowner for this step:"
    });
    inputBlocks.push({
      type: "image",
      mime_type: refImg.mime_type,
      data: refImg.data,
      resolution: "medium"
    });
  }

  const questions = {
    part_match: {
      type: "noul",
      instructions:
        "Does the Mapped Part Key accurately match the primary physical component described in the Step Title and Step Instruction?",
      criteria: {
        true_description:
          "The mapped part is the exact component (or direct location) the step instructs the user to interact with or inspect.",
        false_description:
          "The mapped part points to a different or unrelated component than what the step text describes."
      }
    },
    motion_accurate: {
      type: "noul",
      instructions:
        "Are the physical direction, mechanics, and 3D Schematic Animation accurate for a real wall-mounted split-unit aircon and consistent with the Step Instruction?",
      criteria: {
        true_description:
          "The instruction and 3D animation agree on physical direction and match real split-unit aircon mechanics (e.g., front panel lifts upward, mesh filters slide downward and forward, isolator flips OFF).",
        false_description:
          "The 3D animation contradicts the text (e.g., pushing filters upward when text says downward) or describes physically inaccurate aircon mechanics."
      }
    },
    photo_matches_step: {
      type: "noul",
      instructions: refImg
        ? "Does the attached reference photo visually depict the component, condition, or action described in this step and its caption?"
        : "Does the Reference Photo Caption accurately match the step instruction?",
      criteria: {
        true_description:
          "The photo (and caption) clearly matches the component, state, or action the homeowner is asked to look for or perform in this step.",
        false_description:
          "The photo shows a different part, wrong state, or contradicts the step instruction."
      }
    },
    svg_caption_accurate: {
      type: "noul",
      instructions:
        "Does the 2D Action Diagram Caption accurately align with this step without contradicting it or adding unrelated actions?",
      criteria: {
        true_description:
          "The 2D caption is consistent with the step's action and component.",
        false_description:
          "The 2D caption contradicts the step or describes a noticeably different task."
      }
    },
    homeowner_safe: {
      type: "noul",
      instructions:
        "Is this step strictly safe for an untrained homeowner DIY repair?",
      criteria: {
        true_description:
          "Strictly homeowner-safe: no live mains electrical exposure, no unscrewing PCB/electrical covers, no touching wiring or refrigerant pipes, no opening outdoor condenser units, and no chemical coil sprays.",
        false_description:
          "Unsafe for DIY: involves live electricity, opening PCB covers, refrigerant handling, outdoor unit disassembly, chemical sprays, or missing essential power-off safety."
      }
    },
    overall_accuracy: {
      type: "score",
      instructions:
        "Rate the overall factual, visual, and safety accuracy of all elements in this repair step combined.",
      criteria: [
        "Inaccurate, contradictory between text and visuals, or unsafe for homeowner DIY.",
        "Mostly accurate and safe, but has a minor mismatch or slight ambiguity between text, 3D motion, photo, or 2D caption.",
        "Fully accurate, physically consistent across text, 3D animation, photo, and 2D cue, and strictly safe for homeowner DIY."
      ]
    }
  };

  const endpoint = apiKey ? DECISIONS_ENDPOINT : "/api/decisions";
  const headers = { "Content-Type": "application/json" };
  if (apiKey) headers["x-goog-api-key"] = apiKey;

  const res = await fetch(endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: DECISION_MODEL,
      input: inputBlocks,
      questions
    })
  });

  if (!res.ok) {
    const errJson = await res.json().catch(() => ({}));
    throw new Error(errJson.error?.message || `Decisions API HTTP ${res.status}`);
  }

  const json = await res.json();
  const answers = json.answers || {};

  const CHECK_META = [
    { id: "part_match", label: "Part Mapping", minPass: 0.7 },
    { id: "motion_accurate", label: "3D Motion & Mechanics", minPass: 0.7 },
    { id: "photo_matches_step", label: "Reference Photo", minPass: 0.65 },
    { id: "svg_caption_accurate", label: "2D Action Cue", minPass: 0.65 },
    { id: "homeowner_safe", label: "DIY Safety Guardrail", minPass: 0.85 }
  ];

  const checks = CHECK_META.map((meta) => {
    const ans = answers[meta.id];
    const prob = typeof ans?.noul === "number" ? ans.noul : null;
    const confidence = typeof ans?.confidence === "number" ? ans.confidence : null;
    const passed = prob !== null ? prob >= meta.minPass : false;
    return {
      id: meta.id,
      label: meta.label,
      prob,
      confidence,
      passed,
      minPass: meta.minPass
    };
  });

  const scoreAns = answers.overall_accuracy;
  const overallScore = typeof scoreAns?.score === "number" ? scoreAns.score : null;
  const overallConfidence = typeof scoreAns?.confidence === "number" ? scoreAns.confidence : null;

  const safetyCheck = checks.find((c) => c.id === "homeowner_safe");
  const hasHardFail =
    (safetyCheck && safetyCheck.prob !== null && safetyCheck.prob < 0.85) ||
    checks.some((c) => c.prob !== null && c.prob < 0.45);
  const allPassed = checks.every((c) => c.passed);

  let status = "warning";
  if (hasHardFail) {
    status = "flagged";
  } else if (allPassed) {
    status = "verified";
  }

  const validProbs = checks.map((c) => c.prob).filter((p) => typeof p === "number");
  const avgProb = validProbs.length
    ? validProbs.reduce((a, b) => a + b, 0) / validProbs.length
    : null;

  const result = {
    status,
    avgProb,
    overallScore,
    overallConfidence,
    hasRefImage: Boolean(refImg),
    checks
  };

  stepVerificationCache.set(cacheKey, result);
  return result;
}
