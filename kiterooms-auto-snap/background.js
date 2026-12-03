chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "GRAB_FRAME") {
    chrome.tabs.captureVisibleTab(sender.tab.windowId, { format: "png" }, (dataUrl) => {
      if (chrome.runtime.lastError || !dataUrl) {
        sendResponse({ error: "Could not capture tab" });
      } else {
        sendResponse({ dataUrl });
      }
    });
    return true; // Keeps the connection open while capturing
  }

  if (message.type === "SAVE_SLIDE") {
    const timestamp = new Date().toTimeString().split(" ")[0].replace(/:/g, "-");
    const filename = `Kiterooms_Slides/slide_${message.count}_${timestamp}.png`;

    chrome.downloads.download({
      url: message.dataUrl,
      filename: filename,
      saveAs: false
    });
  }
});