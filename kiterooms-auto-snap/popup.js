const toggleBtn = document.getElementById("toggleBtn");
const exportPdfBtn = document.getElementById("exportPdfBtn");
const clearBtn = document.getElementById("clearBtn");
const thresholdSlider = document.getElementById("threshold");
const threshVal = document.getElementById("threshVal");
const statusText = document.getElementById("statusText");

let running = false;

thresholdSlider.addEventListener("input", () => {
  threshVal.textContent = thresholdSlider.value;
});

function updateUI(isCapturing, savedCount) {
  running = isCapturing;
  toggleBtn.textContent = running ? "Stop Auto-Capture" : "Start Auto-Capture";
  toggleBtn.className = running ? "stop" : "";
  statusText.textContent = `Slides saved: ${savedCount}`;
}

async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

function refreshSavedCount(isCapturing) {
  chrome.storage.local.get({ slides: [] }, (data) => {
    updateUI(isCapturing, data.slides.length);
  });
}

// Load current status when popup opens
(async () => {
  const tab = await getActiveTab();
  chrome.storage.local.get({ slides: [] }, (data) => {
    statusText.textContent = `Slides saved: ${data.slides.length}`;
  });

  if (!tab.url || !tab.url.includes("kiterooms.app")) {
    toggleBtn.disabled = true;
    toggleBtn.textContent = "Open kiterooms.app first";
    return;
  }

  chrome.tabs.sendMessage(tab.id, { type: "GET_STATUS" }, (res) => {
    if (res) {
      thresholdSlider.value = res.threshold;
      threshVal.textContent = res.threshold;
      refreshSavedCount(res.isCapturing);
    }
  });
})();

toggleBtn.addEventListener("click", async () => {
  const tab = await getActiveTab();
  const type = running ? "STOP" : "START";
  chrome.tabs.sendMessage(
    tab.id,
    { type, threshold: Number(thresholdSlider.value) },
    (res) => {
      if (res) refreshSavedCount(res.status === "started");
    }
  );
});

// Open the PDF generator page in a new tab
exportPdfBtn.addEventListener("click", () => {
  chrome.tabs.create({ url: chrome.runtime.getURL("pdf.html") });
});

// Clear all saved slides for a fresh lecture
clearBtn.addEventListener("click", () => {
  chrome.storage.local.set({ slides: [] }, () => {
    updateUI(running, 0);
  });
});