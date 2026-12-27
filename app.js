const state = {
  connected: true,
  containerHeight: 26,
  waterLevel: 74,
  distance: 8.4,
  pumpOn: false,
  autoMode: true,
  cupDetected: false,
  guardEnabled: true,
  locked: false,
  lowWarningActive: false,
  lastUpdated: "Now",
  activityCollapsed: false,
  activityLog: [
    { message: "Dashboard started and ESP32 connection is online.", type: "success", time: "Now", count: 1 },
  ],
};

const elements = {
  navLinks: document.querySelectorAll(".nav-list a"),
  pages: document.querySelectorAll(".dashboard > .page"),
  dashboard: document.querySelector(".dashboard"),
  pageTitle: document.querySelector(".topbar h2"),
  connectionDot: document.querySelector("#connectionDot"),
  connectBtn: document.querySelector("#connectBtn"),
  refreshBtn: document.querySelector("#refreshBtn"),
  emergencyStopBtn: document.querySelector("#emergencyStopBtn"),
  lastUpdatedText: document.querySelector("#lastUpdatedText"),
  deviceIp: document.querySelector("#deviceIp"),
  heroStatus: document.querySelector("#heroStatus"),
  waterPercentText: document.querySelector("#waterPercentText"),
  pumpStateText: document.querySelector("#pumpStateText"),
  modeText: document.querySelector("#modeText"),
  safetyLockText: document.querySelector("#safetyLockText"),
  safetyGuardText: document.querySelector("#safetyGuardText"),
  safetyAccessText: document.querySelector("#safetyAccessText"),
  tankWater: document.querySelector("#tankWater"),
  distanceText: document.querySelector("#distanceText"),
  levelCard: document.querySelector("#levelCard"),
  levelHint: document.querySelector("#levelHint"),
  cupCard: document.querySelector("#cupCard"),
  pumpCard: document.querySelector("#pumpCard"),
  cloudCard: document.querySelector("#cloudCard"),
  esp32Hint: document.querySelector("#esp32Hint"),
  autoModeBtn: document.querySelector("#autoModeBtn"),
  manualModeBtn: document.querySelector("#manualModeBtn"),
  manualModeStatus: document.querySelector("#manualModeStatus"),
  manualPumpStatus: document.querySelector("#manualPumpStatus"),
  pumpOnBtn: document.querySelector("#pumpOnBtn"),
  pumpOffBtn: document.querySelector("#pumpOffBtn"),
  guardToggle: document.querySelector("#guardToggle"),
  lockBtn: document.querySelector("#lockBtn"),
  unlockBtn: document.querySelector("#unlockBtn"),
  lockStatusBadge: document.querySelector("#lockStatusBadge"),
  lockBarTitle: document.querySelector("#lockBarTitle"),
  lockDescription: document.querySelector("#lockDescription"),
  lockStateText: document.querySelector("#lockStateText"),
  controlAccessText: document.querySelector("#controlAccessText"),
  activityLog: document.querySelector("#activityLog"),
  activityCount: document.querySelector("#activityCount"),
  activityPanel: document.querySelector(".activity-panel"),
  activityToggleBtn: document.querySelector("#activityToggleBtn"),
};

function setActiveNav(sectionId) {
  elements.navLinks.forEach((link) => {
    link.classList.toggle("active", link.getAttribute("href") === `#${sectionId}`);
  });
}

function showPage(pageId) {
  elements.pages.forEach((page) => {
    page.classList.toggle("active", page.id === pageId);
  });
  setActiveNav(pageId);
  
  // Update page title
  const titles = {
    overview: "Dashboard",
    controls: "Auto Mode",
    manual: "Manual Mode",
    lock: "Lock Control",
  };
  elements.pageTitle.textContent = titles[pageId] || "Dashboard";
  
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function activityTime() {
  return new Intl.DateTimeFormat("en", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date());
}

function markUpdated() {
  state.lastUpdated = activityTime();
}

function addActivity(message, type = "info") {
  const latest = state.activityLog[0];
  if (latest && latest.message === message && latest.type === type) {
    latest.time = activityTime();
    latest.count = (latest.count || 1) + 1;
    renderActivityLog();
    return;
  }

  state.activityLog.unshift({
    message,
    type,
    time: activityTime(),
    count: 1,
  });
  state.activityLog = state.activityLog.slice(0, 7);
  renderActivityLog();
}

function renderActivityLog() {
  if (!elements.activityLog || !elements.activityCount) {
    return;
  }

  elements.activityCount.textContent =
    state.activityLog.length === 1 ? "1 event" : `${state.activityLog.length} events`;
  elements.activityPanel.classList.toggle("collapsed", state.activityCollapsed);
  elements.activityToggleBtn.textContent = state.activityCollapsed ? "Show" : "Hide";
  elements.activityToggleBtn.setAttribute("aria-expanded", String(!state.activityCollapsed));
  elements.activityLog.innerHTML = state.activityLog
    .map((entry) => `
      <div class="activity-item ${entry.type}">
        <span class="activity-time">${entry.time}</span>
        <span class="activity-message">${entry.message}${entry.count > 1 ? ` (${entry.count})` : ""}</span>
      </div>
    `)
    .join("");
}

function simulateTelemetry() {
  if (!state.connected) {
    return;
  }

  const drift = Math.round((Math.random() - 0.55) * 4);
  const pumpDrop = state.pumpOn ? 2 : 0;
  state.waterLevel = clamp(state.waterLevel + drift - pumpDrop, 8, 98);
  state.distance = Number((state.containerHeight * (1 - state.waterLevel / 100)).toFixed(1));
  state.cupDetected = state.autoMode && Math.random() > 0.68;
  markUpdated();

  const lowWarning = state.waterLevel < 18;
  if (lowWarning && !state.lowWarningActive) {
    addActivity("Low tank level detected. Refill is required soon.", "warning");
  }
  state.lowWarningActive = lowWarning;

  if (state.autoMode && !state.locked && state.cupDetected && state.waterLevel > 15) {
    state.pumpOn = true;
    addActivity("Auto dispense started after cup detection.", "success");
    window.setTimeout(() => {
      state.pumpOn = false;
      addActivity("Auto dispense finished.", "info");
      render();
    }, 1800);
  }

  render();
}

function levelHint(level) {
  if (level < 18) return "Refill required";
  if (level < 38) return "Low supply";
  if (level > 86) return "Nearly full";
  return "Healthy supply";
}

function render() {
  const pumpLabel = state.pumpOn ? "Running" : "Idle";
  const modeLabel = state.autoMode ? "Auto" : "Manual";
  const connectionLabel = state.connected ? "Online" : "Offline";
  const lockLabel = state.locked ? "Locked" : "Unlocked";
  const accessLabel = state.locked ? "Blocked" : "Allowed";

  elements.dashboard.classList.toggle("is-offline", !state.connected);
  elements.connectionDot.classList.toggle("online", state.connected);
  elements.connectBtn.textContent = state.connected ? "Connected" : "Offline";
  elements.deviceIp.textContent = state.connected ? "192.168.4.21" : "No device";
  elements.cloudCard.textContent = connectionLabel;
  elements.esp32Hint.textContent = state.connected ? "ESP32 connected" : "ESP32 not connected";
  elements.lastUpdatedText.textContent = `Last updated: ${state.lastUpdated}`;
  elements.waterPercentText.textContent = `${state.waterLevel}%`;
  elements.levelCard.textContent = `${state.waterLevel}%`;
  elements.levelHint.textContent = levelHint(state.waterLevel);
  elements.tankWater.style.height = `${state.waterLevel}%`;
  elements.distanceText.textContent = state.connected ? `${state.distance} cm` : "No live data";
  elements.pumpStateText.textContent = pumpLabel;
  elements.pumpCard.textContent = pumpLabel;
  elements.modeText.textContent = modeLabel;
  elements.safetyLockText.textContent = lockLabel;
  elements.safetyGuardText.textContent = state.guardEnabled ? "Enabled" : "Disabled";
  elements.safetyAccessText.textContent = accessLabel;
  elements.safetyLockText.className = state.locked ? "danger" : "success";
  elements.safetyGuardText.className = state.guardEnabled ? "success" : "warning";
  elements.safetyAccessText.className = state.locked ? "danger" : "success";
  elements.cupCard.textContent = state.cupDetected ? "Detected" : "Waiting";
  elements.manualModeStatus.textContent = modeLabel;
  elements.manualPumpStatus.textContent = pumpLabel;
  elements.lockStatusBadge.textContent = lockLabel;
  elements.lockStatusBadge.classList.toggle("locked", state.locked);
  elements.lockBarTitle.textContent = state.locked ? "Controls are locked" : "Controls are unlocked";
  elements.lockDescription.textContent = state.locked
    ? "Pump and automatic dispensing commands are blocked for safer maintenance and protection against unauthorized use. Unlock the dashboard to resume normal operation."
    : "Use the lock before cleaning, refilling, or leaving the dispenser unattended. Locked mode blocks pump and auto dispense commands to improve safety and prevent unauthorized access.";
  elements.lockStateText.textContent = lockLabel;
  elements.controlAccessText.textContent = accessLabel;

  // Update all stat cards across all pages
  document.querySelectorAll("#levelCard").forEach(el => el.textContent = `${state.waterLevel}%`);
  document.querySelectorAll("#levelHint").forEach(el => el.textContent = levelHint(state.waterLevel));
  document.querySelectorAll("#cupCard").forEach(el => el.textContent = state.cupDetected ? "Detected" : "Waiting");
  document.querySelectorAll("#pumpCard").forEach(el => el.textContent = pumpLabel);
  document.querySelectorAll("#cloudCard").forEach(el => el.textContent = connectionLabel);
  document.querySelectorAll("#esp32Hint").forEach(el => el.textContent = state.connected ? "ESP32 connected" : "ESP32 not connected");
  renderActivityLog();

  elements.autoModeBtn.classList.toggle("selected", state.autoMode);
  elements.manualModeBtn.classList.toggle("selected", !state.autoMode);
  elements.pumpOnBtn.classList.toggle("selected", state.pumpOn);
  elements.pumpOffBtn.classList.toggle("selected", !state.pumpOn);
  elements.lockBtn.classList.toggle("selected", state.locked);
  elements.unlockBtn.classList.toggle("selected", !state.locked);
  elements.pumpOnBtn.disabled = state.locked || (state.guardEnabled && state.waterLevel < 15);
  elements.pumpOffBtn.disabled = state.locked;
  elements.autoModeBtn.disabled = state.locked;
  elements.manualModeBtn.disabled = state.locked;
  elements.guardToggle.disabled = state.locked;

  if (!state.connected) {
    elements.heroStatus.textContent = "ESP32 offline - no live data";
  } else if (state.locked) {
    elements.heroStatus.textContent = "Controls locked";
  } else if (state.guardEnabled && state.waterLevel < 15) {
    elements.heroStatus.textContent = "Low tank level";
  } else if (state.pumpOn) {
    elements.heroStatus.textContent = "Dispensing now";
  } else if (state.autoMode) {
    elements.heroStatus.textContent = "Auto mode ready";
  } else {
    elements.heroStatus.textContent = "Manual mode ready";
  }
}

elements.autoModeBtn.addEventListener("click", () => {
  if (state.locked) {
    render();
    return;
  }

  state.autoMode = true;
  state.pumpOn = false;
  markUpdated();
  addActivity("Auto mode enabled.", "info");
  render();
});

elements.manualModeBtn.addEventListener("click", () => {
  if (state.locked) {
    render();
    return;
  }

  state.autoMode = false;
  state.cupDetected = false;
  markUpdated();
  addActivity("Manual mode enabled.", "info");
  render();
});

elements.pumpOnBtn.addEventListener("click", () => {
  if (!state.connected || state.locked || (state.guardEnabled && state.waterLevel < 15)) {
    render();
    return;
  }

  state.autoMode = false;
  state.pumpOn = true;
  markUpdated();
  addActivity("Manual pump command started.", "success");
  render();
});

elements.pumpOffBtn.addEventListener("click", () => {
  if (state.locked) {
    render();
    return;
  }

  state.autoMode = false;
  state.pumpOn = false;
  markUpdated();
  addActivity("Manual pump command stopped.", "info");
  render();
});

elements.guardToggle.addEventListener("change", (event) => {
  if (state.locked) {
    event.target.checked = state.guardEnabled;
    render();
    return;
  }

  state.guardEnabled = event.target.checked;
  markUpdated();
  addActivity(state.guardEnabled ? "Auto refill guard enabled." : "Auto refill guard disabled.", "info");
  render();
});

elements.lockBtn.addEventListener("click", () => {
  state.locked = true;
  state.pumpOn = false;
  state.cupDetected = false;
  markUpdated();
  addActivity("Dashboard locked. Pump and dispense controls are blocked.", "danger");
  render();
});

elements.unlockBtn.addEventListener("click", () => {
  state.locked = false;
  markUpdated();
  addActivity("Dashboard unlocked. Controls are available again.", "success");
  render();
});

elements.emergencyStopBtn.addEventListener("click", () => {
  state.pumpOn = false;
  state.autoMode = false;
  state.cupDetected = false;
  markUpdated();
  addActivity("Emergency stop pressed. Pump stopped immediately.", "danger");
  render();
});

elements.connectBtn.addEventListener("click", () => {
  state.connected = !state.connected;
  if (!state.connected) {
    state.pumpOn = false;
  }
  markUpdated();
  addActivity(state.connected ? "ESP32 connection restored." : "ESP32 connection set offline.", state.connected ? "success" : "danger");
  render();
});

elements.refreshBtn.addEventListener("click", () => {
  elements.refreshBtn.style.animation = "none";
  setTimeout(() => {
    elements.refreshBtn.style.animation = "spin 0.6s linear";
  }, 10);
  simulateTelemetry();
  markUpdated();
  addActivity("Dashboard telemetry refreshed.", "info");
  render();
});

elements.activityToggleBtn.addEventListener("click", () => {
  state.activityCollapsed = !state.activityCollapsed;
  renderActivityLog();
});

elements.navLinks.forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    const sectionId = link.getAttribute("href").replace("#", "");
    showPage(sectionId);
  });
});

render();
window.setInterval(simulateTelemetry, 5000);
