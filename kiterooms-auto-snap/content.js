let isCapturing = false;
let isChecking = false;
let intervalId = null;
let slideCount = 0;
let threshold = 10;

let lastSavedPixels = null;
let previousFramePixels = null;

// Small hidden canvas for fast pixel comparison
const compareCanvas = document.createElement("canvas");
compareCanvas.width = 64;
compareCanvas.height = 36;
const compareCtx = compareCanvas.getContext("2d", { willReadFrequently: true });

function getPixelDiffPercent(pixelsA, pixelsB) {
  if (!pixelsA || !pixelsB) return 100;
  let changedPixels = 0;
  const totalPixels = pixelsA.length / 4;

  for (let i = 0; i < pixelsA.length; i += 4) {
    const rDiff = Math.abs(pixelsA[i] - pixelsB[i]);
    const gDiff = Math.abs(pixelsA[i + 1] - pixelsB[i + 1]);
    const bDiff = Math.abs(pixelsA[i + 2] - pixelsB[i + 2]);

    if (rDiff + gDiff + bDiff > 60) {
      changedPixels++;
    }
  }
  return (changedPixels / totalPixels) * 100;
}

function saveSlide(dataUrl, currentPixels) {
  slideCount++;
  lastSavedPixels = new Uint8ClampedArray(currentPixels);

  // Save to storage for PDF export
  chrome.storage.local.get({ slides: [] }, (data) => {
    chrome.storage.local.set({ slides: [...data.slides, dataUrl] });
  });

  // Download individual PNG
  chrome.runtime.sendMessage({
    type: "SAVE_SLIDE",
    dataUrl: dataUrl,
    count: slideCount
  });
}

function checkForSlideChange() {
  // Only capture when the Kiterooms tab is visible
  if (document.hidden || isChecking) return;
  isChecking = true;

  chrome.runtime.sendMessage({ type: "GRAB_FRAME" }, (res) => {
    if (!res || !res.dataUrl) {
      isChecking = false;
      return;
    }

    const img = new Image();
    img.onload = () => {
      compareCtx.drawImage(img, 0, 0, 64, 36);
      const currentPixels = compareCtx.getImageData(0, 0, 64, 36).data;

      // 1. Wait if the slide is still animating/moving
      const motionDiff = getPixelDiffPercent(currentPixels, previousFramePixels);
      previousFramePixels = new Uint8ClampedArray(currentPixels);

      if (motionDiff <= 3) {
        // 2. Compare against the last saved slide
        const diffFromLastSaved = getPixelDiffPercent(currentPixels, lastSavedPixels);
        if (diffFromLastSaved >= threshold) {
          saveSlide(res.dataUrl, currentPixels);
        }
      }
      isChecking = false;
    };
    img.onerror = () => { isChecking = false; };
    img.src = res.dataUrl;
  });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "START") {
    threshold = message.threshold || 10;
    if (!isCapturing) {
      isCapturing = true;
      lastSavedPixels = null;
      previousFramePixels = null;
      checkForSlideChange();
      intervalId = setInterval(checkForSlideChange, 1500);
    }
    sendResponse({ status: "started", count: slideCount });
  } else if (message.type === "STOP") {
    isCapturing = false;
    clearInterval(intervalId);
    sendResponse({ status: "stopped", count: slideCount });
  } else if (message.type === "GET_STATUS") {
    sendResponse({ isCapturing, count: slideCount, threshold });
  }
});