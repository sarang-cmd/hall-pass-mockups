(() => {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

  const HOLD_MS = 1500;
  const BLOCK_TOTAL = 90 * 60;
  const RING_R = 80;
  const CIRC = 2 * Math.PI * RING_R;

  const slats = $(".slats");
  const blockScreen = $("#blockScreen");
  const blockClock = $("#blockClock");
  const blockBar = $("#blockBar");
  const notice = $("#notice");
  const brake = $("#brake");
  const brakeTitle = $("#brakeTitle");
  const brakeCopy = $("#brakeCopy");
  const brakeFoot = $("#brakeFoot");
  const brakeFootTag = $("#brakeFootTag");
  const holdWrap = $("#holdWrap");
  const ringFill = $("#ringFill");
  const holdBtn = $("#holdBtn");
  const holdKicker = $("#holdKicker");
  const holdSub = $("#holdSub");
  const holdHelp = $("#holdHelp");
  const holdReadout = $("#holdReadout");
  const awayBtn = $("#awayBtn");
  const awayNote = $("#awayNote");
  const awayClose = $("#awayClose");
  const awayBar = $("#awayBar");
  const awayClock = $("#awayClock");
  const awayStatus = $("#awayStatus");
  const emergencyView = $("#emergencyView");
  const emCount = $("#emCount");
  const emClose = $("#emClose");
  const screenLive = $("#screenLive");

  const state = {
    blockSeconds: 42 * 60 + 18,
    usedEmergency: false,
    emergencyActive: false,
    emSeconds: 300,
    awayOpen: false,
    awaySeconds: 120,
    holdActive: false,
    holdFinished: false
  };

  const hold = {
    mode: null,
    pointerId: null,
    start: 0,
    raf: 0,
    progress: 0
  };

  let emTimer = 0;
  let awayTimer = 0;
  let awayCloseTimer = 0;
  let holdResetTimer = 0;

  const pad = (n) => String(n).padStart(2, "0");
  const fmt = (seconds) => {
    const safe = Math.max(0, seconds);
    return pad(Math.floor(safe / 60)) + ":" + pad(safe % 60);
  };

  /* ---------- Opening slats cleanup ---------- */

  window.setTimeout(() => {
    if (slats && slats.parentNode) slats.parentNode.removeChild(slats);
  }, reduced.matches ? 60 : 1500);

  /* ---------- Focus block countdown ---------- */

  function paintBlockBar() {
    const elapsed = BLOCK_TOTAL - state.blockSeconds;
    const pct = Math.max(0, Math.min(100, (elapsed / BLOCK_TOTAL) * 100));
    blockBar.style.width = pct.toFixed(2) + "%";
  }

  function paintBlock() {
    blockClock.textContent = fmt(state.blockSeconds);
    paintBlockBar();
  }

  blockClock.textContent = fmt(state.blockSeconds);
  window.setTimeout(paintBlockBar, reduced.matches ? 20 : 380);
  window.setInterval(() => {
    if (state.blockSeconds <= 0) return;
    state.blockSeconds -= 1;
    paintBlock();
  }, 1000);

  /* ---------- Notice ---------- */

  function showNotice(text) {
    notice.textContent = text;
    notice.hidden = false;
    notice.classList.remove("is-in");
    void notice.offsetWidth;
    notice.classList.add("is-in");
  }

  function hideNotice() {
    notice.hidden = true;
    notice.classList.remove("is-in");
  }

  /* ---------- Emergency pass hold control ---------- */

  ringFill.style.strokeDasharray = String(CIRC);
  ringFill.style.strokeDashoffset = String(CIRC);

  function setRing(progress) {
    ringFill.style.strokeDashoffset = String(CIRC * (1 - progress));
  }

  function startHold(mode, pointerId) {
    if (state.usedEmergency || state.emergencyActive || state.holdActive || state.holdFinished) return;
    window.clearTimeout(holdResetTimer);
    holdWrap.classList.remove("is-reset");
    state.holdActive = true;
    hold.mode = mode;
    hold.pointerId = typeof pointerId === "number" ? pointerId : null;
    hold.start = performance.now();
    hold.progress = 0;

    holdBtn.classList.remove("is-spent", "is-firing");
    holdBtn.classList.add("is-holding");
    holdKicker.textContent = "KEEP";
    holdSub.textContent = "HOLDING";
    holdHelp.textContent = "Keep holding. Let go to cancel.";
    holdHelp.classList.remove("is-warn");
    holdReadout.textContent = "0.0 / 1.5 S";
    setRing(0);
    hideNotice();
    hold.raf = window.requestAnimationFrame(tickHold);
  }

  function tickHold(now) {
    if (!state.holdActive) return;
    const progress = Math.min(1, (now - hold.start) / HOLD_MS);
    hold.progress = progress;
    setRing(progress);
    holdReadout.textContent = (progress * 1.5).toFixed(1) + " / 1.5 S";
    if (progress >= 1) {
      finishHold();
      return;
    }
    hold.raf = window.requestAnimationFrame(tickHold);
  }

  function resetHoldVisuals() {
    state.holdActive = false;
    hold.mode = null;
    hold.pointerId = null;
    window.cancelAnimationFrame(hold.raf);
    holdWrap.classList.add("is-reset");
    setRing(0);
    window.clearTimeout(holdResetTimer);
    holdResetTimer = window.setTimeout(() => {
      holdWrap.classList.remove("is-reset");
    }, reduced.matches ? 180 : 310);
  }

  function releaseHold(mode, pointerId) {
    if (!state.holdActive) return;
    if (mode && hold.mode !== mode) return;
    if (mode === "pointer" && typeof pointerId === "number" && hold.pointerId !== null && hold.pointerId !== pointerId) return;

    hold.progress = 0;
    resetHoldVisuals();
    holdBtn.classList.remove("is-holding");
    holdKicker.textContent = "HOLD";
    holdSub.textContent = "1.5 sec";
    holdReadout.textContent = "0.0 / 1.5 S";
    holdHelp.textContent = "Released early. Nothing opened.";
    holdHelp.classList.add("is-warn");
  }

  function finishHold() {
    if (!state.holdActive) return;
    state.holdActive = false;
    state.holdFinished = true;
    state.usedEmergency = true;
    hold.mode = null;
    hold.pointerId = null;
    hold.progress = 1;
    window.cancelAnimationFrame(hold.raf);
    window.clearTimeout(holdResetTimer);
    holdWrap.classList.remove("is-reset");

    setRing(1);
    holdReadout.textContent = "1.5 / 1.5 S";
    holdBtn.classList.remove("is-holding");
    holdBtn.classList.add("is-firing");
    holdKicker.textContent = "OPEN";
    holdSub.textContent = "NOW";
    holdHelp.textContent = "Opening everything for 5 minutes.";
    holdHelp.classList.remove("is-warn");

    window.setTimeout(openEmergency, reduced.matches ? 50 : 180);
  }

  holdBtn.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (state.usedEmergency || state.emergencyActive || state.holdActive || state.holdFinished) return;
    event.preventDefault();
    try {
      holdBtn.setPointerCapture(event.pointerId);
    } catch (error) {
      /* Pointer capture can fail in older browsers. The window pointerup still cancels. */
    }
    holdBtn.focus({ preventScroll: true });
    startHold("pointer", event.pointerId);
  });

  holdBtn.addEventListener("pointerup", (event) => {
    if (state.holdActive && hold.mode === "pointer") releaseHold("pointer", event.pointerId);
  });

  holdBtn.addEventListener("pointercancel", (event) => {
    if (state.holdActive && hold.mode === "pointer") releaseHold("pointer", event.pointerId);
  });

  holdBtn.addEventListener("lostpointercapture", (event) => {
    if (state.holdActive && hold.mode === "pointer") releaseHold("pointer", event.pointerId);
  });

  holdBtn.addEventListener("keydown", (event) => {
    if (event.key !== " " && event.key !== "Enter" && event.key !== "Spacebar") return;
    event.preventDefault();
    if (event.repeat) return;
    if (state.usedEmergency || state.emergencyActive || state.holdActive || state.holdFinished) return;
    startHold("key");
  });

  holdBtn.addEventListener("keyup", (event) => {
    if (event.key !== " " && event.key !== "Enter" && event.key !== "Spacebar") return;
    event.preventDefault();
    if (state.holdActive && hold.mode === "key") releaseHold("key");
  });

  window.addEventListener("pointerup", (event) => {
    if (state.holdActive && hold.mode === "pointer" && hold.pointerId === event.pointerId) releaseHold("pointer", event.pointerId);
  });

  window.addEventListener("pointercancel", (event) => {
    if (state.holdActive && hold.mode === "pointer" && hold.pointerId === event.pointerId) releaseHold("pointer", event.pointerId);
  });

  window.addEventListener("blur", () => {
    if (state.holdActive) releaseHold(hold.mode, hold.pointerId);
  });

  /* ---------- Step away timer ---------- */

  function paintAway() {
    awayClock.textContent = fmt(state.awaySeconds);
    const pct = Math.max(0, Math.min(100, ((120 - state.awaySeconds) / 120) * 100));
    awayBar.style.width = pct.toFixed(2) + "%";
  }

  function openAway() {
    window.clearInterval(awayTimer);
    window.clearTimeout(awayCloseTimer);
    state.awayOpen = true;
    state.awaySeconds = 120;
    awayNote.hidden = false;
    awayNote.classList.remove("is-leaving", "is-in");
    void awayNote.offsetWidth;
    awayNote.classList.add("is-in");
    awayBtn.setAttribute("aria-expanded", "true");
    awayStatus.textContent = "Nothing is unlocked while this runs.";
    awayStatus.classList.remove("is-done");
    paintAway();
    awayTimer = window.setInterval(() => {
      if (!state.awayOpen || state.awaySeconds <= 0) return;
      state.awaySeconds -= 1;
      paintAway();
      if (state.awaySeconds <= 0) {
        window.clearInterval(awayTimer);
        awayStatus.textContent = "Two minutes done. Nothing unlocked.";
        awayStatus.classList.add("is-done");
      }
    }, 1000);
  }

  function closeAway(returnFocus) {
    if (!state.awayOpen) return;
    state.awayOpen = false;
    window.clearInterval(awayTimer);
    awayBtn.setAttribute("aria-expanded", "false");
    awayNote.classList.add("is-leaving");
    const delay = reduced.matches ? 0 : 140;
    awayCloseTimer = window.setTimeout(() => {
      awayNote.hidden = true;
      awayNote.classList.remove("is-leaving", "is-in");
      if (returnFocus) awayBtn.focus({ preventScroll: true });
    }, delay);
  }

  awayBtn.addEventListener("click", () => {
    if (state.awayOpen) closeAway(true);
    else openAway();
  });

  awayClose.addEventListener("click", () => closeAway(true));

  /* ---------- Emergency active screen ---------- */

  function paintEmergency() {
    emCount.textContent = fmt(state.emSeconds);
    emCount.setAttribute("aria-label", "Time left on emergency pass: " + Math.floor(Math.max(0, state.emSeconds) / 60) + " minutes " + Math.max(0, state.emSeconds) % 60 + " seconds");
  }

  function openEmergency() {
    if (state.emergencyActive) return;
    state.emergencyActive = true;
    if (state.awayOpen) closeAway(false);

    state.emSeconds = 300;
    paintEmergency();

    emergencyView.inert = false;
    emergencyView.removeAttribute("inert");
    emergencyView.setAttribute("aria-hidden", "false");
    emergencyView.classList.add("is-open");
    blockScreen.inert = true;
    blockScreen.setAttribute("inert", "");
    hideNotice();

    screenLive.textContent = "Emergency pass active. Everything is open for 5 minutes. Blocks return at 20:23.";
    holdBtn.classList.remove("is-firing");

    window.clearInterval(emTimer);
    emTimer = window.setInterval(() => {
      if (!state.emergencyActive) return;
      state.emSeconds -= 1;
      paintEmergency();
      if (state.emSeconds <= 0) endEmergency("finished");
    }, 1000);

    window.setTimeout(() => {
      if (state.emergencyActive) emClose.focus({ preventScroll: true });
    }, reduced.matches ? 80 : 480);
  }

  function paintSpent() {
    brake.classList.add("is-spent");
    holdBtn.disabled = true;
    holdBtn.classList.add("is-spent");
    holdBtn.classList.remove("is-holding", "is-firing");
    holdBtn.setAttribute("aria-label", "Emergency pass already used today");
    holdWrap.classList.remove("is-reset");
    setRing(0);
    holdKicker.textContent = "SPENT";
    holdSub.textContent = "TODAY";
    holdReadout.textContent = "0.0 / 1.5 S";
    holdHelp.textContent = "Emergency pass already used today. Next one tomorrow.";
    holdHelp.classList.remove("is-warn");
    brakeTitle.textContent = "Emergency pass already used today.";
    brakeCopy.textContent = "Next one tomorrow at midnight. This block still ends at 21:00.";
    brakeFoot.textContent = "Used today at 20:18. Next one tomorrow.";
    brakeFootTag.textContent = "Spent for today";
  }

  function endEmergency(reason) {
    if (!state.emergencyActive) return;
    state.emergencyActive = false;
    window.clearInterval(emTimer);

    emergencyView.classList.remove("is-open");
    emergencyView.setAttribute("aria-hidden", "true");
    emergencyView.setAttribute("inert", "");
    emergencyView.inert = true;
    blockScreen.inert = false;
    blockScreen.removeAttribute("inert");

    const delay = reduced.matches ? 40 : 230;
    window.setTimeout(() => {
      paintSpent();
      const message = reason === "early"
        ? "Pass ended early. Emergency pass spent for today."
        : "Emergency pass ended. Blocks are back.";
      showNotice(message);
      screenLive.textContent = message;
      awayBtn.focus({ preventScroll: true });
    }, delay);
  }

  emClose.addEventListener("click", () => endEmergency("early"));

  /* ---------- Initial paint ---------- */

  paintEmergency();
  holdBtn.classList.remove("is-firing");
})();

/* ---------- Shared mockup switcher keys ---------- */

(() => {
  const prev = "../07-pass-card/index.html";
  const next = "../01-gatekeeper/index.html";
  const go = (url) => { if (url) window.location.href = url; };
  const typing = (el) => el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable);
  document.addEventListener("keydown", (e) => {
    if (e.altKey && e.key === "ArrowLeft") { e.preventDefault(); go(prev); return; }
    if (e.altKey && e.key === "ArrowRight") { e.preventDefault(); go(next); return; }
    if (e.altKey && (e.key.toLowerCase() === "h" || e.key === "Home")) { e.preventDefault(); go("../index.html"); return; }
    if (e.altKey || e.ctrlKey || e.metaKey || typing(e.target)) return;
    if (e.key === "[") { e.preventDefault(); go(prev); }
    else if (e.key === "]") { e.preventDefault(); go(next); }
  });
})();
