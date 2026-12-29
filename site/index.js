(() => {
  "use strict";
  const plates = Array.from(document.querySelectorAll(".plate"));
  const byKey = new Map(plates.map((plate, index) => [String(index + 1), plate]));
  let current = 0;

  function focusPlate(index) {
    if (!plates.length) return;
    current = (index + plates.length) % plates.length;
    plates[current].focus({ preventScroll: false });
    plates[current].scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }

  plates.forEach((plate, index) => {
    plate.addEventListener("focus", () => { current = index; });
  });

  document.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target;
    if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;

    if (/^[1-8]$/.test(event.key)) {
      const plate = byKey.get(event.key);
      if (plate) {
        event.preventDefault();
        window.location.href = plate.getAttribute("href");
      }
      return;
    }

    const activeIndex = plates.indexOf(document.activeElement);
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      focusPlate(activeIndex >= 0 ? activeIndex + 1 : current);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      focusPlate(activeIndex >= 0 ? activeIndex - 1 : current - 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      focusPlate(0);
    } else if (event.key === "End") {
      event.preventDefault();
      focusPlate(plates.length - 1);
    }
  });
})();
