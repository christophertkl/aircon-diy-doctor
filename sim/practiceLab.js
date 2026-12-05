/**
 * FixLah — Interactive 3D Practice Lab Controller
 * Powers the full-bleed Mitsubishi Electric Starmex hands-on maintenance simulator
 * (Inspect/Exploded + 2-Week Wash + Deep Clean + Leak Fix).
 */
import { PARTS, MISSIONS, TOOLS, SAFETY_RULES } from "./starmexData.js";
import { AirconViewer } from "./starmexViewer.js";

export class PracticeLabController {
  constructor(rootEl, { onBackToRepair } = {}) {
    this.root = rootEl;
    this.onBackToRepair = onBackToRepair || (() => {});

    this.mode = "exploded";
    this.selectedPartId = PARTS[0]?.id || "front_panel";
    this.pinsVisible = true;
    this.xrayMode = false;
    this.dockCollapsed = false;

    this.activeMissionKey = null;
    this.activeMission = null;
    this.currentStepIndex = 0;
    this.completedTargetsInStep = new Set();
    this.activeTool = "hand";
    this.removedParts = new Set();
    this.cleanedParts = new Set();
    this.isolatorOff = false;
    this.pcbProtected = false;
    this.isStepExecuting = false;
    this.initialized = false;
    this.viewer = null;
  }

  ensureInit() {
    if (this.initialized) return;
    this.initialized = true;
    this._cacheDom();
    this._initViewer();
    this._initUI();
    this._initKeyboardShortcuts();
  }

  open({ mode = "exploded", returnContext = null } = {}) {
    this.ensureInit();
    if (this.dom.btnBackToRepair) {
      if (returnContext) {
        this.dom.btnBackToRepair.textContent = `← ${returnContext}`;
        this.dom.btnBackToRepair.classList.remove("hidden");
      } else {
        this.dom.btnBackToRepair.classList.add("hidden");
      }
    }
    this.switchMode(mode, true);
    requestAnimationFrame(() => {
      if (this.viewer && this.dom.viewport) {
        const w = this.dom.viewport.clientWidth;
        const h = this.dom.viewport.clientHeight;
        if (w > 0 && h > 0) {
          this.viewer.camera.aspect = w / h;
          this.viewer.camera.updateProjectionMatrix();
          this.viewer.renderer.setSize(w, h);
        }
      }
    });
  }

  _cacheDom() {
    const q = (id) => this.root.querySelector(`#${id}`);
    this.dom = {
      viewport: q("pl-viewport"),
      toastContainer: q("pl-toast-container"),
      tabs: this.root.querySelectorAll(".pl-segment-tab"),
      btnBackToRepair: q("pl-btn-back-repair"),
      btnTogglePins: q("pl-btn-toggle-pins"),
      btnToggleXray: q("pl-btn-toggle-xray"),
      btnResetCam: q("pl-btn-reset-cam"),
      btnOpenSafety: q("pl-btn-open-safety"),
      infoDock: q("pl-info-dock"),
      btnCollapseDock: q("pl-btn-collapse-dock"),
      panelExploded: q("pl-panel-exploded"),
      panelMission: q("pl-panel-mission"),

      pinsStrip: q("pl-pins-strip"),
      partBadgePin: q("pl-part-badge-pin"),
      partTitleName: q("pl-part-title-name"),
      partCategory: q("pl-part-category"),
      partInterval: q("pl-part-interval"),
      partDiyLevel: q("pl-part-diy-level"),
      partDesc: q("pl-part-desc"),
      partManualNotes: q("pl-part-manual-notes"),
      partSgTip: q("pl-part-sg-tip"),

      missionEyebrow: q("pl-mission-eyebrow"),
      missionTitleText: q("pl-mission-title-text"),
      missionStepIndex: q("pl-mission-step-index"),
      missionStepTotal: q("pl-mission-step-total"),
      missionProgressBar: q("pl-mission-progress-bar"),

      activeStepCard: q("pl-active-step-card"),
      stepToolIcon: q("pl-step-tool-icon"),
      stepToolName: q("pl-step-tool-name"),
      stepTitle: q("pl-step-title"),
      stepInstruction: q("pl-step-instruction"),
      stepWarningBox: q("pl-step-warning-box"),
      stepWarningText: q("pl-step-warning-text"),
      stepSgBox: q("pl-step-sg-box"),
      stepSgText: q("pl-step-sg-text"),
      btnAutoStep: q("pl-btn-auto-step"),
      btnPrevStep: q("pl-btn-prev-step"),
      btnRestartMission: q("pl-btn-restart-mission"),

      missionCompleteCard: q("pl-mission-complete-card"),
      completeTitle: q("pl-complete-title"),
      completeDesc: q("pl-complete-desc"),
      btnNextMissionCta: q("pl-btn-next-mission-cta"),
      btnFinishToExplode: q("pl-btn-finish-to-explode"),
      btnReplayMission: q("pl-btn-replay-mission"),

      dockExplodedControls: q("pl-dock-exploded-controls"),
      dockMissionTray: q("pl-dock-mission-tray"),
      explodeSlider: q("pl-explode-slider"),
      explodeSliderFill: q("pl-explode-slider-fill"),
      explodeValBadge: q("pl-explode-val-badge"),
      btnStartWashCta: q("pl-btn-start-wash-cta"),
      toolButtons: this.root.querySelectorAll(".pl-tool-btn"),
      dockHintText: q("pl-dock-hint-text"),

      safetyBackdrop: q("pl-safety-modal-backdrop"),
      safetyRulesGrid: q("pl-safety-rules-grid"),
      btnCloseSafety: q("pl-btn-close-safety"),
      btnModalGotIt: q("pl-btn-modal-got-it")
    };
  }

  _initViewer() {
    this.viewer = new AirconViewer(this.dom.viewport, {
      partsMetadata: PARTS,
      cameraProfile: "fullscreen",
      onPartSelect: (partId) => this._handlePartSelect(partId),
      onTargetComplete: (partId) => this._handleSubTargetComplete(partId, true),
      onTargetTapHint: () => this._showGestureHintToast(),
      onWrongTool: () => this._handleWrongToolAttempt()
    });
    this.viewer.setMode("exploded");
    this.viewer.setExplodeFactor(1.0);
    this.viewer.selectPart(this.selectedPartId);
  }

  _initUI() {
    this.dom.tabs.forEach((tab) => {
      tab.addEventListener("click", () => this.switchMode(tab.dataset.mode));
    });

    this.dom.btnBackToRepair?.addEventListener("click", () => this.onBackToRepair());

    this.dom.explodeSlider.addEventListener("input", (e) => {
      const val = parseFloat(e.target.value);
      this.dom.explodeSliderFill.style.width = `${val}%`;
      this.dom.explodeValBadge.textContent = `${Math.round(val)}%`;
      this.viewer.setExplodeFactor(val / 100);
    });

    this.dom.btnStartWashCta.addEventListener("click", () => this.switchMode("quick_wash"));

    this.dom.btnTogglePins.addEventListener("click", () => {
      this.pinsVisible = !this.pinsVisible;
      this.dom.btnTogglePins.classList.toggle("active", this.pinsVisible);
      this.viewer.setPinsVisible(this.pinsVisible);
    });

    this.dom.btnToggleXray.addEventListener("click", () => {
      this.xrayMode = !this.xrayMode;
      this.dom.btnToggleXray.classList.toggle("active", this.xrayMode);
      this.viewer.setXrayMode(this.xrayMode);
    });

    this.dom.btnResetCam.addEventListener("click", () => this.viewer.resetCamera());

    this.dom.btnOpenSafety.addEventListener("click", () => this._openSafetyModal());
    this.dom.btnCloseSafety.addEventListener("click", () => this._closeSafetyModal());
    this.dom.btnModalGotIt.addEventListener("click", () => this._closeSafetyModal());
    this.dom.safetyBackdrop.addEventListener("click", (e) => {
      if (e.target === this.dom.safetyBackdrop) this._closeSafetyModal();
    });

    this.dom.btnCollapseDock.addEventListener("click", () => {
      this.dockCollapsed = !this.dockCollapsed;
      this.dom.infoDock.classList.toggle("is-collapsed", this.dockCollapsed);
    });

    this.dom.toolButtons.forEach((btn) => {
      btn.addEventListener("click", () => this.setActiveTool(btn.dataset.tool));
    });

    this.dom.btnAutoStep.addEventListener("click", () => this._runDemoForNextTarget());
    this.dom.btnPrevStep.addEventListener("click", () => {
      if (this.currentStepIndex > 0) this.goToStep(this.currentStepIndex - 1);
    });
    this.dom.btnRestartMission.addEventListener("click", () => this.startMission(this.activeMissionKey));
    this.dom.btnNextMissionCta.addEventListener("click", () => this.switchMode("deep_clean"));
    this.dom.btnFinishToExplode.addEventListener("click", () => this.switchMode("exploded"));
    this.dom.btnReplayMission.addEventListener("click", () => this.startMission(this.activeMissionKey));

    this._renderPinsStrip();
    this._renderSafetyRules();
    this._renderPartDetails(this.selectedPartId);
  }

  _initKeyboardShortcuts() {
    window.addEventListener("keydown", (e) => {
      if (this.root.classList.contains("hidden")) return;
      if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;
      if (e.key === "1") this.setActiveTool("hand");
      else if (e.key === "2") this.setActiveTool("screwdriver");
      else if (e.key === "3") this.setActiveTool("shield");
      else if (e.key === "4") this.setActiveTool("brush");
      else if (e.key === "r" || e.key === "R") this.viewer?.resetCamera();
      else if (e.key === "x" || e.key === "X") this.dom.btnToggleXray?.click();
      else if (e.key === "p" || e.key === "P") this.dom.btnTogglePins?.click();
      else if (e.key === "Escape") this._closeSafetyModal();
    });
  }

  switchMode(newMode, force = false) {
    if (!force && this.mode === newMode && this.mode !== "exploded") return;
    this.mode = newMode;

    this.dom.tabs.forEach((tab) => {
      const isActive = tab.dataset.mode === newMode;
      tab.classList.toggle("active", isActive);
      tab.setAttribute("aria-selected", String(isActive));
    });

    if (newMode === "exploded") {
      this.dom.panelExploded.style.display = "block";
      this.dom.panelMission.style.display = "none";
      this.dom.dockExplodedControls.style.display = "flex";
      this.dom.dockMissionTray.style.display = "none";

      this.viewer.setMode("exploded");
      this.viewer.setLeaking(false);
      this.viewer.setExplodeFactor(1.0);
      this.dom.explodeSlider.value = "100";
      this.dom.explodeSliderFill.style.width = "100%";
      this.dom.explodeValBadge.textContent = "100%";
      this.viewer.selectPart(this.selectedPartId);
      this._updatePinStripActive(this.selectedPartId);
    } else {
      this.dom.panelExploded.style.display = "none";
      this.dom.panelMission.style.display = "block";
      this.dom.dockExplodedControls.style.display = "none";
      this.dom.dockMissionTray.style.display = "flex";
      this.startMission(newMode);
    }
  }

  _renderPinsStrip() {
    this.dom.pinsStrip.innerHTML = "";
    PARTS.forEach((part) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "pin-chip";
      chip.dataset.partId = part.id;
      chip.textContent = String(part.pinNumber);
      chip.title = `${part.pinNumber}. ${part.shortName}`;
      chip.addEventListener("click", () => {
        this.selectedPartId = part.id;
        this.viewer.selectPart(part.id);
        this._renderPartDetails(part.id);
        this._updatePinStripActive(part.id);
      });
      this.dom.pinsStrip.appendChild(chip);
    });
    this._updatePinStripActive(this.selectedPartId);
  }

  _updatePinStripActive(partId) {
    this.dom.pinsStrip.querySelectorAll(".pin-chip").forEach((chip) => {
      chip.classList.toggle("active", chip.dataset.partId === partId);
    });
  }

  _renderPartDetails(partId) {
    const part = PARTS.find((p) => p.id === partId);
    if (!part) return;
    this.dom.partBadgePin.textContent = `#${part.pinNumber}`;
    this.dom.partTitleName.textContent = part.name;
    this.dom.partCategory.textContent = part.category;
    this.dom.partInterval.textContent = part.maintenanceInterval;
    this.dom.partDiyLevel.textContent = part.diyLevel;
    this.dom.partDesc.textContent = part.description;
    this.dom.partManualNotes.textContent = part.manualNotes;
    this.dom.partSgTip.textContent = part.sgTip;
  }

  _handlePartSelect(partId) {
    if (this.mode === "exploded") {
      if (!partId) return;
      this.selectedPartId = partId;
      this._renderPartDetails(partId);
      this._updatePinStripActive(partId);
    } else if (partId) {
      const step = this.activeMission?.steps[this.currentStepIndex];
      if (step) {
        this.showToast(`Follow the cyan 3D arrow — ${step.gesture?.cue || step.title}`, "info", "👉");
      }
    }
  }

  startMission(missionKey) {
    const mission = MISSIONS[missionKey];
    if (!mission) return;

    this.activeMissionKey = missionKey;
    this.activeMission = mission;
    this.currentStepIndex = 0;
    this.completedTargetsInStep.clear();
    this.removedParts.clear();
    this.cleanedParts.clear();
    this.isolatorOff = false;
    this.pcbProtected = false;
    this.isStepExecuting = false;

    this.dom.missionEyebrow.textContent =
      missionKey === "quick_wash"
        ? "MISSION 1 · BASIC DIY"
        : missionKey === "leak_fix"
          ? "MISSION 3 · LEAK FIX"
          : "MISSION 2 · DEEP DIY";
    this.dom.missionTitleText.textContent = mission.title;
    this.dom.missionStepTotal.textContent = String(mission.steps.length);
    this.dom.activeStepCard.style.display = "flex";
    this.dom.missionCompleteCard.style.display = "none";

    this.viewer.setMode("mission");
    this.setActiveTool("hand", true);
    this._syncCurrentStepUIAndViewer(true);
  }

  goToStep(stepIndex) {
    if (!this.activeMission) return;
    const clamped = Math.max(0, Math.min(stepIndex, this.activeMission.steps.length - 1));
    this.currentStepIndex = clamped;
    this.completedTargetsInStep.clear();
    this._recomputeStateUpTo(clamped);
    this.dom.activeStepCard.style.display = "flex";
    this.dom.missionCompleteCard.style.display = "none";
    this._syncCurrentStepUIAndViewer(true);
  }

  _recomputeStateUpTo(targetIndex) {
    this.removedParts.clear();
    this.cleanedParts.clear();
    this.isolatorOff = false;
    this.pcbProtected = false;

    for (let i = 0; i < targetIndex; i++) {
      const s = this.activeMission.steps[i];
      (s.targets || []).forEach((tid) => this._applySingleTargetEffect(s.actionType, tid));
    }
  }

  _applySingleTargetEffect(actionType, targetId) {
    switch (actionType) {
      case "flip_isolator_off":
        this.isolatorOff = true;
        break;
      case "flip_isolator_on":
        this.isolatorOff = false;
        break;
      case "remove":
      case "remove_each":
        this.removedParts.add(targetId);
        break;
      case "protect_pcb":
        this.pcbProtected = true;
        break;
      case "unprotect_pcb":
        this.pcbProtected = false;
        break;
      case "scrub_each":
        this.cleanedParts.add(targetId);
        break;
      case "reassemble_each":
        this.removedParts.delete(targetId);
        break;
      case "reassemble_all":
        this.pcbProtected = false;
        this.removedParts.delete(targetId);
        break;
    }
  }

  _getRemainingTargets(step) {
    return (step.targets || []).filter((t) => !this.completedTargetsInStep.has(t));
  }

  _syncCurrentStepUIAndViewer(updateCamera = false) {
    const step = this.activeMission?.steps[this.currentStepIndex];
    if (!step) return;

    const remaining = this._getRemainingTargets(step);
    const total = step.targets.length;
    const doneCount = total - remaining.length;

    this.dom.missionStepIndex.textContent = String(this.currentStepIndex + 1);
    const pct = ((this.currentStepIndex + doneCount / Math.max(1, total)) / this.activeMission.steps.length) * 100;
    this.dom.missionProgressBar.style.width = `${Math.min(100, pct)}%`;

    const toolMeta = TOOLS.find((t) => t.id === step.requiredTool) || TOOLS[0];
    this.dom.stepToolIcon.textContent = toolMeta.icon;
    this.dom.stepToolName.textContent = toolMeta.name;

    this.dom.stepTitle.textContent = total > 1 ? `${step.title} (${doneCount}/${total})` : step.title;
    this.dom.stepInstruction.textContent = step.instruction;

    if (step.warning) {
      this.dom.stepWarningBox.style.display = "block";
      this.dom.stepWarningText.textContent = step.warning;
    } else {
      this.dom.stepWarningBox.style.display = "none";
    }

    if (step.sgTip) {
      this.dom.stepSgBox.style.display = "block";
      this.dom.stepSgText.textContent = step.sgTip;
    } else {
      this.dom.stepSgBox.style.display = "none";
    }

    this.dom.btnPrevStep.disabled = this.currentStepIndex === 0;
    const nextTargetId = remaining[0];
    const activeGestureCue =
      (step.targetGestures && nextTargetId && step.targetGestures[nextTargetId]?.cue) ||
      step.gesture?.cue ||
      `Use ${toolMeta.name}`;
    this.dom.dockHintText.textContent = activeGestureCue;

    const isLeaking = Boolean(this.activeMission?.hasActiveLeak) && !this.cleanedParts.has("nozzle_drain_pan");

    this.viewer.setActiveTool(this.activeTool);
    this.viewer.applyMissionState({
      removedParts: Array.from(this.removedParts),
      cleanedParts: Array.from(this.cleanedParts),
      activeTargets: remaining,
      gesture: step.gesture,
      targetGestures: step.targetGestures || null,
      requiredTool: step.requiredTool,
      actionType: step.actionType,
      highlightWarningPartId: step.highlightWarningPartId,
      pcbProtected: this.pcbProtected,
      isolatorOff: this.isolatorOff,
      isLeaking,
      cameraPreset: updateCamera ? step.cameraPreset : null
    });
  }

  setActiveTool(toolId, silent = false) {
    this.activeTool = toolId;
    if (this.viewer) this.viewer.setActiveTool(toolId);

    this.dom.toolButtons.forEach((btn) => {
      const isCur = btn.dataset.tool === toolId;
      btn.classList.toggle("active", isCur);
      btn.setAttribute("aria-checked", String(isCur));
      btn.classList.remove("pulse-suggest");
    });

    if (!silent) {
      const tool = TOOLS.find((t) => t.id === toolId);
      if (tool) this.showToast(`Equipped: ${tool.icon} ${tool.name}`, "info", tool.icon);
    }
  }

  _showGestureHintToast() {
    const step = this.activeMission?.steps[this.currentStepIndex];
    if (!step) return;
    this.showToast(`Hold & drag: ${step.gesture?.cue || step.instruction}`, "info", "✋");
  }

  _handleWrongToolAttempt() {
    const step = this.activeMission?.steps[this.currentStepIndex];
    if (!step) return;
    this.showToast(step.wrongToolMsg || "Select the required tool in the bottom tray.", "error", "⚠️");
    const correctBtn = Array.from(this.dom.toolButtons).find((b) => b.dataset.tool === step.requiredTool);
    if (correctBtn) correctBtn.classList.add("pulse-suggest");
  }

  _runDemoForNextTarget() {
    if (!this.activeMission || this.isStepExecuting) return;
    const step = this.activeMission.steps[this.currentStepIndex];
    const remaining = this._getRemainingTargets(step);
    if (!remaining.length) return;

    const nextTarget = remaining[0];
    this.setActiveTool(step.requiredTool, true);
    this.viewer.playDemoToolAction(step.requiredTool, nextTarget);
    this._handleSubTargetComplete(nextTarget, false);
  }

  _handleSubTargetComplete(partId, fromManualDrag) {
    if (!this.activeMission || this.isStepExecuting) return;
    const step = this.activeMission.steps[this.currentStepIndex];
    if (!step || this.completedTargetsInStep.has(partId)) return;

    this.completedTargetsInStep.add(partId);
    this._applySingleTargetEffect(step.actionType, partId);

    const remaining = this._getRemainingTargets(step);
    const total = step.targets.length;
    const doneCount = total - remaining.length;

    if (remaining.length > 0) {
      this.showToast(`Done (${doneCount}/${total}) — continue to next target`, "success", "✓");
      this._syncCurrentStepUIAndViewer(false);
      return;
    }

    this.isStepExecuting = true;
    this._syncCurrentStepUIAndViewer(false);
    this.showToast(fromManualDrag ? `Completed: ${step.title}` : `Demo: ${step.title}`, "success", "✨");

    setTimeout(() => {
      this.isStepExecuting = false;
      if (this.currentStepIndex + 1 < this.activeMission.steps.length) {
        this.currentStepIndex++;
        this.completedTargetsInStep.clear();
        this._syncCurrentStepUIAndViewer(true);
      } else {
        this._showMissionComplete();
      }
    }, 780);
  }

  _showMissionComplete() {
    this.dom.activeStepCard.style.display = "none";
    this.dom.missionCompleteCard.style.display = "flex";
    this.dom.missionProgressBar.style.width = "100%";

    if (this.activeMissionKey === "quick_wash") {
      this.dom.completeTitle.textContent = "2-Week Filter Wash Complete!";
      this.dom.completeDesc.textContent =
        "Your Mitsubishi Starmex filters are clean, panel clicked shut, and 20A power restored.";
      this.dom.btnNextMissionCta.style.display = "inline-flex";
    } else if (this.activeMissionKey === "leak_fix") {
      this.dom.completeTitle.textContent = "Water Leak Stopped!";
      this.dom.completeDesc.textContent =
        "Condensate jelly plug cleared from the drain trough, unit reassembled in order, and running dry with zero drips.";
      this.dom.btnNextMissionCta.style.display = "none";
    } else {
      this.dom.completeTitle.textContent = "Deep 6-Month Clean Complete!";
      this.dom.completeDesc.textContent =
        "Coils brushed, drain pan jelly cleared, horizontal vane aligned to the stepping motor, and power restored.";
      this.dom.btnNextMissionCta.style.display = "none";
    }
    this.showToast("Mission Complete!", "success", "🏆");
  }

  showToast(message, type = "info", icon = "ℹ️") {
    const toast = document.createElement("div");
    toast.className = `pl-toast ${type === "error" ? "toast-error" : type === "success" ? "toast-success" : ""}`;
    toast.innerHTML = `<span class="toast-icon">${icon}</span><span class="toast-text">${message}</span>`;
    this.dom.toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.classList.add("toast-out");
      setTimeout(() => toast.remove(), 240);
    }, 2800);
  }

  _renderSafetyRules() {
    this.dom.safetyRulesGrid.innerHTML = "";
    SAFETY_RULES.forEach((rule) => {
      const card = document.createElement("div");
      card.className = "safety-rule-card";
      card.innerHTML = `
        <span class="rule-icon">${rule.icon}</span>
        <div>
          <h3 class="rule-title">${rule.title}</h3>
          <p class="rule-desc">${rule.rule}</p>
        </div>
      `;
      this.dom.safetyRulesGrid.appendChild(card);
    });
  }

  _openSafetyModal() {
    this.dom.safetyBackdrop.style.display = "flex";
    this.dom.safetyBackdrop.setAttribute("aria-hidden", "false");
  }

  _closeSafetyModal() {
    this.dom.safetyBackdrop.style.display = "none";
    this.dom.safetyBackdrop.setAttribute("aria-hidden", "true");
  }
}
