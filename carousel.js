(() => {
  const root = document.querySelector("[data-carousel]");
  if (!root) return;

  const track = root.querySelector(".carousel-track");
  const viewport = root.querySelector(".carousel-window");
  const images = window.CAROUSEL_IMAGES || [];
  if (!images.length) return;

  const makeItem = (src, index, copy = false) => {
    const item = document.createElement("div");
    item.className = "carousel-item";
    const img = document.createElement("img");
    img.src = src;
    img.alt = copy ? "" : `Featured artwork ${index + 1}`;
    img.draggable = false;
    item.appendChild(img);
    if (copy) item.setAttribute("aria-hidden", "true");
    return item;
  };

  const originals = images.map((src, index) => makeItem(src, index));
  const appendSet = (copy) => originals.forEach((item) => {
    track.appendChild(copy ? item.cloneNode(true) : item);
  });
  appendSet(true);
  appendSet(false);
  appendSet(true);

  let firstOriginal;
  let firstTrailing;
  let start = 0;
  let period = 0;
  let initialized = false;
  let normalizeTimer = 0;

  const jumpTo = (position) => {
    viewport.classList.add("is-repositioning");
    getComputedStyle(viewport).scrollBehavior; // apply the instant-scroll override before moving
    viewport.scrollLeft = position;
    viewport.classList.remove("is-repositioning");
  };

  const measure = () => {
    const items = track.querySelectorAll(".carousel-item");
    firstOriginal = items[images.length];
    firstTrailing = items[images.length * 2];
    const viewportLeft = viewport.getBoundingClientRect().left;
    start = viewport.scrollLeft + firstOriginal.getBoundingClientRect().left - viewportLeft;
    period = firstTrailing.getBoundingClientRect().left - firstOriginal.getBoundingClientRect().left;
    if (!initialized && period > 0) {
      // The leading copy begins with the first image, so leave the viewport at 0.
      // This avoids a visible initial reposition while preserving an identical loop.
      initialized = true;
    }
  };

  const normalize = () => {
    if (!initialized || !period) return;
    let position = viewport.scrollLeft;
    while (position < start) position += period;
    while (position >= start + period) position -= period;
    if (position !== viewport.scrollLeft) jumpTo(position);
  };

  const scheduleNormalize = () => {
    window.clearTimeout(normalizeTimer);
    // Let native smooth scrolling and trackpad momentum finish before teleporting
    // between identical carousel copies; adjusting scrollLeft mid-animation makes
    // the browser continue toward its old target and appear to spring backward.
    normalizeTimer = window.setTimeout(normalize, 180);
  };

  const allImages = [...track.querySelectorAll("img")];
  let pending = allImages.filter((img) => !img.complete).length;
  const finishLoading = () => {
    pending -= 1;
    if (pending <= 0) measure();
  };
  if (!pending) measure();
  else allImages.forEach((img) => {
    if (!img.complete) {
      img.addEventListener("load", finishLoading, { once: true });
      img.addEventListener("error", finishLoading, { once: true });
    }
  });

  viewport.addEventListener("scroll", scheduleNormalize, { passive: true });
  viewport.addEventListener("scrollend", () => {
    window.clearTimeout(normalizeTimer);
    normalize();
  });
  window.addEventListener("resize", () => {
    const wasInitialized = initialized;
    initialized = false;
    measure();
    if (!wasInitialized) scheduleNormalize();
  });

  const move = (direction) => {
    const amount = Math.max(220, viewport.clientWidth * 0.75);
    viewport.scrollBy({ left: direction * amount, behavior: "smooth" });
  };
  root.querySelector(".carousel-prev").addEventListener("click", () => move(-1));
  root.querySelector(".carousel-next").addEventListener("click", () => move(1));
  viewport.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      move(event.key === "ArrowLeft" ? -1 : 1);
    }
  });
})();
