chrome.storage.local.get({ slides: [] }, (data) => {
  const container = document.getElementById("container");

  if (data.slides.length === 0) {
    container.innerHTML = '<div class="empty">No slides captured yet! Start Auto-Capture on kiterooms.app first.</div>';
    return;
  }

  data.slides.forEach((src) => {
    const page = document.createElement("div");
    page.className = "slide-page";

    const img = document.createElement("img");
    img.src = src;

    page.appendChild(img);
    container.appendChild(page);
  });

  // Give images a brief moment to render, then open Save as PDF
  setTimeout(() => {
    window.print();
  }, 500);
});