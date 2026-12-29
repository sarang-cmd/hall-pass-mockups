(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const panel = $("trayPanel");
  const toggle = $("trayToggle");
  const toast = $("trayToast");
  const toastCopy = $("toastCopy");
  const pinBtn = $("pinBtn");
  const pinState = $("pinState");
  const footDefault = $("footDefault");
  const settingsBtn = $("settingsBtn");
  const quickSettings = $("quickSettings");
  const liveBlock = $("liveBlock");
  const focusActions = $("focusActions");
  const pauseBtn = $("pauseBtn");
  const pauseLabel = $("pauseLabel");
  const endBtn = $("endBtn");
  const endConfirm = $("endConfirm");
  const endConfirmTitle = $("endConfirmTitle");
  const endConfirmCopy = $("endConfirmCopy");
  const keepBtn = $("keepBtn");
  const endYesBtn = $("endYesBtn");
  const focusEmpty = $("focusEmpty");
  const emptyTitle = $("emptyTitle");
  const emptyCopy = $("emptyCopy");
  const startBtn = $("startBtn");
  const blockNo = $("blockNo");
  const timerMain = $("timerMain");
  const timerState = $("timerState");
  const endTime = $("endTime");
  const doneMin = $("doneMin");
  const totalMin = $("totalMin");
  const progressWrap = $("progressWrap");
  const progressFill = $("progressFill");
  const ringFill = $("ringFill");
  const ringPct = $("ringPct");
  const focusStatus = $("focusStatus");
  const appCount = $("appCount");
  const appNote = $("appNote");
  const appRows = [...document.querySelectorAll(".app-row")];
  const nextToggle = $("nextToggle");
  const nextMore = $("nextMore");
  const bringChrome = $("bringChrome");
  const bringChromeLabel = $("bringChromeLabel");
  const chromeConfirm = $("chromeConfirm");

  const APP_NAMES = {
    discord: "Discord",
    steam: "Steam",
    minecraft: "Minecraft",
    netflix: "Netflix",
    blender: "Blender",
    spotify: "Spotify"
  };

  const RING_LENGTH = 2 * Math.PI * 28;
  const BASE_NOW_MIN = 20 * 60 + 18;
  const NEXT_BLOCK_MIN = 21 * 60 + 15;

  const state = {
    open: false,
    pinned: false,
    running: true,
    paused: false,
    ended: false,
    secondsLeft: 42 * 60 + 18,
    totalSeconds: 90 * 60,
    blockNo: 3,
    endClock: "21:00",
    apps: {
      discord: true,
      steam: true,
      minecraft: true,
      netflix: true,
      blender: false,
      spotify: false
    },
    noteTimer: 0,
    uiTimer: 0,
    chromeTimer: 0
  };

  function formatMMSS(totalSeconds) {
    const safe = Math.max(0, Math.floor(totalSeconds));
    const m = Math.floor(safe / 60);
    const s = safe % 60;
    return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
  }

  function endClockFor(secondsLeft) {
    const total = Math.round(BASE_NOW_MIN + secondsLeft / 60);
    const h = Math.floor(total / 60) % 24;
    const m = total % 60;
    return String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0");
  }

  function minutesInBlock() {
    return Math.round(state.totalSeconds / 60);
  }

  function renderTimer() {
    if (state.ended) return;
    const left = Math.max(0, state.secondsLeft);
    const doneSec = Math.max(0, state.totalSeconds - left);
    const doneMinutes = Math.min(minutesInBlock(), Math.round(doneSec / 60));
    const pct = Math.max(0, Math.min(100, (doneSec / state.totalSeconds) * 100));
    const pctRounded = Math.round(pct);

    timerMain.textContent = formatMMSS(left);
    doneMin.textContent = String(doneMinutes);
    totalMin.textContent = String(minutesInBlock());
    progressFill.style.width = pct.toFixed(2) + "%";
    ringFill.setAttribute("stroke-dashoffset", (RING_LENGTH * (1 - pct / 100)).toFixed(2));
    ringPct.textContent = pctRounded + "%";
    progressWrap.setAttribute("aria-valuemax", String(minutesInBlock()));
    progressWrap.setAttribute("aria-valuenow", String(doneMinutes));
    endTime.textContent = state.endClock;

    liveBlock.classList.toggle("is-paused", state.paused);
    pauseBtn.setAttribute("aria-pressed", String(state.paused));
    pauseLabel.textContent = state.paused ? "Resume" : "Pause";
    timerState.textContent = state.paused ? "Paused" : "Running";
  }

  function setAppNote(text, flash) {
    window.clearTimeout(state.noteTimer);
    appNote.textContent = text;
    appNote.classList.remove("is-flash");
    if (flash) {
      void appNote.offsetWidth;
      appNote.classList.add("is-flash");
      state.noteTimer = window.setTimeout(() => {
        if (state.ended) return;
        appNote.textContent = "Changes apply to this block only. Closed apps reopen at " + state.endClock + ".";
        appNote.classList.remove("is-flash");
      }, 2600);
    }
  }

  function renderApps(flashText, flash) {
    let blocked = 0;
    appRows.forEach((row) => {
      const id = row.dataset.app;
      const isBlocked = !state.ended && Boolean(state.apps[id]);
      if (isBlocked) blocked += 1;
      const sw = row.querySelector(".app-switch");
      const label = row.querySelector(".app-state");
      const name = APP_NAMES[id] || id;
      row.classList.toggle("is-blocked", isBlocked);
      row.classList.toggle("is-allowed", !isBlocked);
      sw.setAttribute("aria-checked", String(isBlocked));
      sw.disabled = state.ended;
      sw.setAttribute("aria-label", "Close " + name + " during this block");
      label.textContent = isBlocked ? "Closed" : "Open";
    });

    if (state.ended) {
      appCount.textContent = "No block · apps open";
      if (flashText) setAppNote(flashText, flash);
      return;
    }

    const open = appRows.length - blocked;
    appCount.textContent = blocked + " closed, " + open + " open";
    if (flashText) {
      setAppNote(flashText, flash);
    } else {
      setAppNote("Changes apply to this block only. Closed apps reopen at " + state.endClock + ".", false);
    }
  }

  function closeConfirm(restoreFocus) {
    if (endConfirm.hidden) return;
    endConfirm.hidden = true;
    focusActions.hidden = false;
    if (restoreFocus) endBtn.focus({ preventScroll: true });
  }

  function openConfirm() {
    if (state.ended) return;
    const remaining = Math.max(1, Math.round(state.secondsLeft / 60));
    endConfirmTitle.textContent = "End this block " + remaining + " min early?";
    if (endConfirmCopy) {
      endConfirmCopy.textContent = "Desktop apps open again. The rest of the " + minutesInBlock() + " minute block goes unused.";
    }
    focusActions.hidden = true;
    endConfirm.hidden = false;
    focusStatus.textContent = "Confirm ending the focus block.";
    window.requestAnimationFrame(() => keepBtn.focus({ preventScroll: true }));
  }

  function finishBlock(reason) {
    window.clearTimeout(state.uiTimer);
    window.clearTimeout(state.noteTimer);
    const hadFocusInBlock = liveBlock.contains(document.activeElement) || document.activeElement === document.body;
    state.running = false;
    state.paused = false;
    state.ended = true;
    closeConfirm(false);

    const remaining = Math.max(1, Math.round(state.secondsLeft / 60));
    emptyTitle.textContent = reason === "done" ? "Block complete." : "The desk is yours.";
    emptyCopy.textContent = reason === "done"
      ? "All " + Math.round(state.totalSeconds / 60) + " minutes are in. Desktop apps are open again. Next up: German oral prep at 21:15."
      : "Ended " + remaining + " min early. Desktop apps are open again. Next up: German oral prep at 21:15.";
    blockNo.textContent = "Next: 21:15";
    toastCopy.textContent = "No block running. Hall Pass is still in the tray.";
    focusStatus.textContent = reason === "done"
      ? "Block complete. Desktop apps are open."
      : "Focus block ended " + remaining + " minutes early. Desktop apps are open.";

    renderApps();
    appNote.textContent = "Block ended. Desktop apps are open again.";
    appNote.classList.remove("is-flash");

    liveBlock.classList.add("is-hidden");
    const swap = () => {
      liveBlock.hidden = true;
      liveBlock.classList.remove("is-hidden");
      focusEmpty.hidden = false;
      if (state.open && hadFocusInBlock) startBtn.focus({ preventScroll: true });
      if (!reduceMotion) {
        focusEmpty.animate(
          [
            { opacity: 0, transform: "translateY(9px) scale(.985)" },
            { opacity: 1, transform: "translateY(0) scale(1)" }
          ],
          { duration: 380, easing: "cubic-bezier(.22,1,.36,1)" }
        );
      }
    };
    if (reduceMotion) swap();
    else state.uiTimer = window.setTimeout(swap, 150);
  }

  function startBlock() {
    window.clearTimeout(state.uiTimer);
    window.clearTimeout(state.noteTimer);
    state.running = true;
    state.paused = false;
    state.ended = false;
    state.secondsLeft = 45 * 60;
    state.totalSeconds = 45 * 60;
    state.blockNo = 4;
    state.endClock = endClockFor(state.secondsLeft);

    blockNo.textContent = "Block 04 of 4";
    toastCopy.textContent = "Focus block continues in the tray.";
    focusEmpty.hidden = true;
    liveBlock.hidden = false;
    liveBlock.classList.remove("is-hidden", "is-paused");
    if (!reduceMotion) {
      liveBlock.animate(
        [
          { opacity: 0, transform: "translateY(-8px) scale(.985)" },
          { opacity: 1, transform: "translateY(0) scale(1)" }
        ],
        { duration: 420, easing: "cubic-bezier(.22,1,.36,1)" }
      );
    }

    renderTimer();
    renderApps();
    appNote.textContent = "Changes apply to this block only. Closed apps reopen at " + state.endClock + ".";
    appNote.classList.remove("is-flash");
    focusStatus.textContent = "45 minute block started. Desktop apps follow your switches.";
    window.requestAnimationFrame(() => pauseBtn.focus({ preventScroll: true }));
  }

  function closeQuickSettings(restoreFocus) {
    if (quickSettings.hidden) return;
    quickSettings.hidden = true;
    settingsBtn.setAttribute("aria-expanded", "false");
    if (restoreFocus) settingsBtn.focus({ preventScroll: true });
  }

  function focusFirstPanelControl() {
    if (!state.open) return;
    const target = state.ended ? startBtn : pauseBtn;
    target.focus({ preventScroll: true });
  }

  function setPanel(open, options) {
    const opts = options || {};
    if (state.open === open && !opts.force) return;
    state.open = open;

    panel.classList.toggle("is-open", open);
    panel.setAttribute("aria-hidden", String(!open));
    panel.inert = !open;
    if (open) panel.removeAttribute("inert");
    else panel.setAttribute("inert", "");

    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close Hall Pass tray panel" : "Open Hall Pass tray panel");

    toast.classList.toggle("is-visible", !open);
    toast.setAttribute("aria-hidden", String(open));

    if (!open) {
      closeQuickSettings(false);
      if (panel.contains(document.activeElement)) {
        toggle.focus({ preventScroll: true });
      }
    } else if (opts.focus) {
      window.setTimeout(focusFirstPanelControl, reduceMotion ? 0 : 180);
    }
  }

  /* Panel open and close */
  toggle.addEventListener("click", (event) => {
    event.stopPropagation();
    const willOpen = !state.open;
    setPanel(willOpen, { focus: willOpen });
  });

  document.addEventListener("pointerdown", (event) => {
    if (!state.open) return;
    if (!quickSettings.hidden && !quickSettings.contains(event.target) && !settingsBtn.contains(event.target)) {
      closeQuickSettings(false);
    }
    if (state.pinned) return;
    if (panel.contains(event.target) || toggle.contains(event.target)) return;
    setPanel(false);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (!endConfirm.hidden) {
      event.preventDefault();
      closeConfirm(true);
      focusStatus.textContent = "Block continues. Nothing changed.";
      return;
    }
    if (!quickSettings.hidden) {
      event.preventDefault();
      closeQuickSettings(true);
      return;
    }
    if (state.open && !state.pinned) {
      event.preventDefault();
      setPanel(false);
      toggle.focus({ preventScroll: true });
    }
  });

  /* Pin and quick settings */
  pinBtn.addEventListener("click", () => {
    state.pinned = !state.pinned;
    pinBtn.setAttribute("aria-pressed", String(state.pinned));
    pinBtn.setAttribute("aria-label", state.pinned ? "Unpin panel" : "Pin panel open");
    pinBtn.title = state.pinned ? "Unpin panel" : "Pin open";
    pinState.hidden = !state.pinned;
    footDefault.hidden = state.pinned;
    panel.classList.toggle("is-pinned", state.pinned);
    focusStatus.textContent = state.pinned ? "Panel pinned open." : "Panel unpinned. Clicking outside will close it.";
  });

  settingsBtn.addEventListener("click", () => {
    const opening = quickSettings.hidden;
    if (!opening) {
      closeQuickSettings(false);
      return;
    }
    quickSettings.hidden = false;
    settingsBtn.setAttribute("aria-expanded", "true");
    if (!reduceMotion) {
      quickSettings.animate(
        [
          { opacity: 0, transform: "translateY(-7px) scaleY(.92)" },
          { opacity: 1, transform: "translateY(0) scaleY(1)" }
        ],
        { duration: 280, easing: "cubic-bezier(.22,1,.36,1)" }
      );
    }
  });

  document.querySelectorAll(".quick-settings .switch").forEach((sw) => {
    sw.addEventListener("click", () => {
      const next = sw.getAttribute("aria-checked") !== "true";
      sw.setAttribute("aria-checked", String(next));
      const label = sw.getAttribute("aria-label") || "Setting";
      focusStatus.textContent = label + " " + (next ? "on." : "off.");
    });
  });

  /* Focus block */
  pauseBtn.addEventListener("click", () => {
    if (state.ended) return;
    state.paused = !state.paused;
    renderTimer();
    focusStatus.textContent = state.paused
      ? "Block paused at " + formatMMSS(state.secondsLeft) + ". Desktop apps stay closed."
      : "Block resumed. " + formatMMSS(state.secondsLeft) + " left.";
  });

  endBtn.addEventListener("click", openConfirm);
  keepBtn.addEventListener("click", () => {
    closeConfirm(true);
    focusStatus.textContent = "Block continues. Nothing changed.";
  });
  endYesBtn.addEventListener("click", () => finishBlock("ended"));
  startBtn.addEventListener("click", startBlock);

  /* Desktop app switches */
  appRows.forEach((row) => {
    const sw = row.querySelector(".app-switch");
    const name = APP_NAMES[row.dataset.app] || row.dataset.app;
    sw.addEventListener("click", () => {
      if (state.ended) return;
      const id = row.dataset.app;
      const next = sw.getAttribute("aria-checked") !== "true";
      state.apps[id] = next;
      const note = next
        ? name + " is closed for this block. It reopens at " + state.endClock + "."
        : name + " stays open for this block. It closes again at " + state.endClock + ".";
      renderApps(note, true);
      focusStatus.textContent = note;
    });
  });

  /* Next block disclosure */
  nextToggle.addEventListener("click", () => {
    const open = nextToggle.getAttribute("aria-expanded") !== "true";
    nextToggle.setAttribute("aria-expanded", String(open));
    nextMore.hidden = !open;
    if (open && !reduceMotion) {
      nextMore.animate(
        [
          { opacity: 0, transform: "translateY(-6px)" },
          { opacity: 1, transform: "translateY(0)" }
        ],
        { duration: 240, easing: "cubic-bezier(.22,1,.36,1)" }
      );
    }
  });

  /* Chrome mirror */
  bringChrome.addEventListener("click", () => {
    if (bringChrome.classList.contains("is-busy")) return;
    window.clearTimeout(state.chromeTimer);
    bringChrome.classList.add("is-busy");
    bringChrome.setAttribute("aria-busy", "true");
    bringChromeLabel.textContent = "Finding Chrome window";
    chromeConfirm.textContent = "";
    state.chromeTimer = window.setTimeout(() => {
      bringChrome.classList.remove("is-busy");
      bringChrome.removeAttribute("aria-busy");
      bringChromeLabel.textContent = "Bring Chrome forward";
      chromeConfirm.textContent = "Chrome is in front. Gatekeeper is still waiting on Instagram.";
    }, reduceMotion ? 80 : 460);
  });

  /* Live timer */
  window.setInterval(() => {
    if (!state.running || state.paused || state.ended) return;
    state.secondsLeft = Math.max(0, state.secondsLeft - 1);
    renderTimer();
    if (state.secondsLeft === 0) finishBlock("done");
  }, 1000);

  /* Initial paint */
  renderTimer();
  renderApps();
  panel.inert = true;
  panel.setAttribute("inert", "");
  toggle.setAttribute("aria-expanded", "false");
  panel.setAttribute("aria-hidden", "true");
  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => setPanel(true, { force: true }));
  });

  /* Shared switcher keys */
  const prev = "../03-study-mode/index.html";
  const next = "../05-weekly-ledger/index.html";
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
