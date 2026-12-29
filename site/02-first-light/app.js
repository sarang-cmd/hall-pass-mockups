(() => {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const pad = (n) => String(n).padStart(2, "0");
  const fmt = (sec) => `${pad(Math.floor(sec / 60))}:${pad(sec % 60)}`;

  const DURATION = 25 * 60;
  const TOTAL_WAIT_MIN = 48;

  const page = $("#page");
  const clock = $("#clock");
  const phaseLabel = $("#phaseLabel");
  const statusText = $("#statusText");
  const heroTitle = $("#heroTitle");
  const heroLine = $(".line", heroTitle);
  const heroLede = $("#heroLede");
  const arcPath = $("#arcDraw");
  const sunGroup = $("#sunGroup");
  const arcEndLabel = $("#arcEndLabel");
  const arcMid = $("#arcMid");
  const arcNowLabel = $(".arc-label-now");

  const closedNote = $("#closedNote");
  const closedTitle = $("#closedTitle");
  const closedCount = $("#closedCount");
  const closedList = $("#closedList");
  const messagesClosedRow = $("#messagesClosedRow");
  const openCount = $("#openCount");
  const modeLine = $("#modeLine");
  const stamps = $("#stamps");
  const messagesBtn = $("#messagesBtn");
  const messagesState = $("#messagesState");

  const msgPop = $("#msgPop");
  const msgThread = $("#msgThread");
  const msgForm = $("#msgForm");
  const msgInput = $("#msgInput");
  const msgClose = $("#msgClose");

  const actionBlock = $("#actionBlock");
  const startBlockBtn = $("#startBlock");
  const waitBtn = $("#waitBtn");
  const actionNote = $("#actionNote");
  const actionEstimate = $(".action-estimate");

  const unlockPanel = $("#unlockPanel");
  const unlockTime = $("#unlockTime");
  const resetWakeBtn = $("#resetWake");

  const blockSheet = $("#blockSheet");
  const blockState = $("#blockState");
  const blockTimer = $("#blockTimer");
  const blockProgress = $("#blockProgress");
  const blockProgressFill = $("#blockProgressFill");
  const blockNote = $("#blockNote");
  const pauseBtn = $("#pauseBtn");
  const finishBtn = $("#finishBtn");
  const endEarlyBtn = $("#endEarly");

  const noteTimers = new WeakMap();
  let msgCloseTimer = 0;
  let endArmTimer = 0;

  const state = {
    mode: "study",
    unlocked: false,
    waiting: false,
    msgOpen: false,
    block: {
      active: false,
      paused: false,
      remaining: DURATION,
      deadline: 0,
      timer: 0,
      endArmed: false
    }
  };

  /* Sun arc: place the moving sun on the curve at the current progress */
  function placeSun(progress) {
    const len = arcPath.getTotalLength();
    const p = arcPath.getPointAtLength(len * progress);
    sunGroup.setAttribute("transform", `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)})`);
  }
  placeSun(0.08);

  function setClock(text) {
    const parts = text.split(":");
    clock.innerHTML = `${parts[0]}<span class="clock-colon" aria-hidden="true">:</span>${parts[1]}`;
    clock.setAttribute("aria-label", `${parts[0]}:${parts[1]}`);
  }

  /* Inline notes */
  function showNote(el, text, options = {}) {
    const { warn = false, duration = 4200 } = options;
    window.clearTimeout(noteTimers.get(el));
    el.textContent = text;
    el.classList.toggle("is-warn", warn);
    el.classList.add("is-on");
    if (duration > 0) {
      noteTimers.set(el, window.setTimeout(() => {
        el.classList.remove("is-on");
      }, duration));
    }
  }
  function hideNote(el) {
    window.clearTimeout(noteTimers.get(el));
    el.classList.remove("is-on");
  }

  /* Closed app rows */
  let nudgedRow = null;
  function nudgeRow(row) {
    if (!row) return;
    if (nudgedRow && nudgedRow !== row) {
      nudgedRow.classList.remove("is-nudged");
      void nudgedRow.offsetWidth;
    }
    nudgedRow = row;
    row.classList.remove("is-nudged");
    void row.offsetWidth;
    row.classList.add("is-nudged");
    window.setTimeout(() => row.classList.remove("is-nudged"), 380);
  }

  closedList.addEventListener("click", (e) => {
    const btn = e.target.closest(".app-row-btn");
    if (!btn) return;
    const row = btn.closest(".app-row");
    // Do not nudge an open row after unlock
    if (state.unlocked) {
      nudgeRow(row);
      showNote(closedNote, btn.dataset.openNote || "Open for the day.", { duration: 4200 });
      return;
    }
    // Only rows that are currently closed
    if (row === messagesClosedRow && state.mode !== "strict") return;
    nudgeRow(row);
    const appName = btn.dataset.app;
    const text = appName === "Messages"
      ? "Not open yet. Start a block, switch to Study, or wait until 08:00."
      : "Not open yet. Start a block or wait until 08:00.";
    showNote(closedNote, text, { warn: true, duration: 4600 });
  });

  /* Mode switch */
  const modeButtons = $$(".mode-btn");
  function setMode(mode) {
    if (state.unlocked) return;
    state.mode = mode;
    modeButtons.forEach((b) => {
      const active = b.dataset.mode === mode;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", String(active));
    });
    const strict = mode === "strict";
    stamps.classList.toggle("is-strict", strict);
    messagesClosedRow.hidden = !strict;
    closedCount.textContent = strict ? "5 apps" : "4 apps";
    openCount.textContent = strict ? "2 apps" : "3 apps";
    modeLine.textContent = strict
      ? "Maps and Calls stay open. Feeds, games and Messages wait."
      : "Messages, Maps and Calls stay open. Everything else waits.";
    messagesState.textContent = strict ? "Closed in Strict" : "Open in Study";
    messagesBtn.classList.toggle("is-open", !strict);
    messagesBtn.classList.toggle("is-closed", strict);
    if (strict && state.msgOpen) closeMsg();
    // tight timing: exit 140ms, entry 220ms
    hideNote(closedNote);
    showNote(actionNote, strict
      ? "Strict mode on. Messages joins the shut list until 08:00."
      : "Study mode on. Messages is open again.", { duration: 3600 });
  }
  modeButtons.forEach((btn) => {
    btn.addEventListener("click", () => setMode(btn.dataset.mode));
  });

  /* Messages popover (anchored, reversible, outside click closes) */
  function openMsg() {
    if (state.mode === "strict" && !state.unlocked) {
      const row = messagesClosedRow;
      nudgeRow(row);
      showNote(closedNote, "Messages is closed in Strict mode. Switch to Study to open it.", { warn: true, duration: 4600 });
      return;
    }
    window.clearTimeout(msgCloseTimer);
    msgPop.hidden = false;
    void msgPop.offsetWidth;
    msgPop.classList.add("is-open");
    state.msgOpen = true;
    messagesBtn.setAttribute("aria-expanded", "true");
    window.setTimeout(() => msgInput.focus({ preventScroll: true }), 180);
  }
  function closeMsg(returnFocus = false) {
    if (msgPop.hidden) return;
    msgPop.classList.remove("is-open");
    state.msgOpen = false;
    messagesBtn.setAttribute("aria-expanded", "false");
    msgCloseTimer = window.setTimeout(() => {
      if (!state.msgOpen) msgPop.hidden = true;
    }, 160);
    if (returnFocus) messagesBtn.focus({ preventScroll: true });
  }
  messagesBtn.addEventListener("click", () => {
    if (state.msgOpen) closeMsg();
    else openMsg();
  });
  msgClose.addEventListener("click", () => closeMsg(true));
  document.addEventListener("pointerdown", (e) => {
    if (!state.msgOpen) return;
    if (msgPop.contains(e.target) || messagesBtn.contains(e.target)) return;
    closeMsg();
  });
  msgForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = msgInput.value.trim();
    if (!text) {
      msgInput.focus();
      msgInput.placeholder = "Type a short reply first";
      window.setTimeout(() => { msgInput.placeholder = "Reply to Mum"; }, 1800);
      return;
    }
    const row = document.createElement("div");
    row.className = "msg-row";
    const avatar = document.createElement("span");
    avatar.className = "msg-avatar msg-avatar--me";
    avatar.setAttribute("aria-hidden", "true");
    avatar.textContent = "S";
    const body = document.createElement("div");
    body.className = "msg-body";
    const meta = document.createElement("p");
    meta.className = "msg-meta";
    const who = document.createElement("strong");
    who.textContent = "You";
    const when = document.createElement("span");
    when.textContent = state.unlocked ? unlockTime.textContent : "07:13";
    meta.append(who, when);
    const bubble = document.createElement("p");
    bubble.className = "msg-text";
    bubble.textContent = text;
    body.append(meta, bubble);
    row.append(avatar, body);
    msgThread.append(row);
    msgThread.scrollTop = msgThread.scrollHeight;
    msgInput.value = "";
    msgInput.placeholder = "Message sent";
    window.setTimeout(() => { msgInput.placeholder = "Reply to Mum"; }, 1800);
  });

  /* Wait reminder */
  waitBtn.addEventListener("click", () => {
    if (state.unlocked) return;
    state.waiting = !state.waiting;
    waitBtn.setAttribute("aria-pressed", String(state.waiting));
    waitBtn.textContent = state.waiting ? "Waiting until 08:00" : "Wait until 08:00";
    if (state.waiting) {
      actionEstimate.textContent = "Reminder set";
      showNote(actionNote, "Reminder set. We will send one quiet ping when feeds open at 08:00.", { duration: 0 });
    } else {
      actionEstimate.textContent = "Unlocks in 48 min";
      showNote(actionNote, "Reminder off. The lock still lifts at 08:00, or finish a block sooner.", { duration: 3600 });
    }
  });

  /* Study block console */
  function renderBlock() {
    const b = state.block;
    const elapsed = DURATION - b.remaining;
    blockTimer.textContent = fmt(b.remaining);
    blockProgressFill.style.width = `${Math.min(100, (elapsed / DURATION) * 100)}%`;
    blockProgress.setAttribute("aria-valuenow", String(Math.floor(elapsed / 60)));
    blockState.textContent = b.paused ? "paused" : "running";
    blockSheet.classList.toggle("is-paused", b.paused);
    pauseBtn.textContent = b.paused ? "Resume" : "Pause";
    pauseBtn.setAttribute("aria-pressed", String(b.paused));
    if (b.paused) {
      blockNote.textContent = "Paused. The door stays shut until the block is done.";
      blockTimer.setAttribute("aria-label", `${fmt(b.remaining)} remaining, paused`);
    } else {
      blockTimer.setAttribute("aria-label", `${fmt(b.remaining)} remaining`);
    }
  }

  function tickBlock() {
    const b = state.block;
    if (!b.active || b.paused) return;
    b.remaining = Math.max(0, Math.ceil((b.deadline - Date.now()) / 1000));
    renderBlock();
    if (b.remaining <= 0) unlockScreen("timer");
  }

  function resetEndArm() {
    window.clearTimeout(endArmTimer);
    state.block.endArmed = false;
    endEarlyBtn.classList.remove("is-armed");
    endEarlyBtn.textContent = "End early";
  }

  function openBlockSheet() {
    if (state.unlocked || state.block.active) return;
    closeMsg();
    hideNote(actionNote);
    const b = state.block;
    b.active = true;
    b.paused = false;
    b.remaining = DURATION;
    b.deadline = Date.now() + DURATION * 1000;
    resetEndArm();
    blockNote.textContent = "Morning unlocks when this block ends.";
    renderBlock();
    page.classList.add("is-blocking");
    blockSheet.hidden = false;
    void blockSheet.offsetWidth;
    blockSheet.classList.add("is-open");
    window.clearInterval(b.timer);
    b.timer = window.setInterval(tickBlock, 250);
    window.setTimeout(() => pauseBtn.focus({ preventScroll: true }), 120);
  }

  function closeBlockSheet() {
    blockSheet.classList.remove("is-open");
    page.classList.remove("is-blocking");
    window.setTimeout(() => {
      if (!state.block.active) blockSheet.hidden = true;
    }, 210);
  }

  startBlockBtn.addEventListener("click", openBlockSheet);

  pauseBtn.addEventListener("click", () => {
    const b = state.block;
    if (!b.active) return;
    if (!b.paused) {
      b.remaining = Math.max(0, Math.ceil((b.deadline - Date.now()) / 1000));
      b.paused = true;
    } else {
      b.paused = false;
      b.deadline = Date.now() + b.remaining * 1000;
      blockNote.textContent = "Running again. Morning unlocks when this block ends.";
    }
    renderBlock();
  });

  finishBtn.addEventListener("click", () => {
    if (!state.block.active) return;
    unlockScreen("done");
  });

  endEarlyBtn.addEventListener("click", () => {
    const b = state.block;
    if (!b.active) return;
    if (!b.endArmed) {
      b.endArmed = true;
      endEarlyBtn.classList.add("is-armed");
      endEarlyBtn.textContent = "Tap again to end";
      blockNote.textContent = "Ending early keeps feeds closed until 08:00.";
      endArmTimer = window.setTimeout(resetEndArm, 2800);
      return;
    }
    window.clearInterval(b.timer);
    b.active = false;
    b.paused = false;
    resetEndArm();
    closeBlockSheet();
    window.setTimeout(() => {
      showNote(closedNote, "Block ended early. Feeds stay closed until 08:00.", { warn: false, duration: 0 });
      startBlockBtn.focus({ preventScroll: true });
    }, 210);
  });

  /* Unlock flow */
  function swapHeadline(text) {
    heroLine.textContent = text;
    heroTitle.classList.remove("is-swapping");
    void heroTitle.offsetWidth;
    heroTitle.classList.add("is-swapping");
  }

  function unlockScreen(source) {
    if (state.unlocked) return;
    state.unlocked = true;
    const b = state.block;
    window.clearInterval(b.timer);
    b.active = false;
    b.paused = false;
    resetEndArm();
    window.clearTimeout(noteTimers.get(actionNote));
    if (state.msgOpen) closeMsg();
    closeBlockSheet();

    const timeText = source === "timer" ? "08:00" : "07:37";
    page.classList.add("is-unlocked");
    statusText.textContent = "Morning lock off";
    setClock(timeText);
    $(".clock-sub").innerHTML = `Tuesday, 29 December <span aria-hidden="true">·</span> Morning lock off`;
    phaseLabel.textContent = source === "timer" ? "Lifted at 08:00" : "Opened with a block";
    swapHeadline("Morning lock is off.");
    heroLede.innerHTML = `Feeds are open for the day. Daily limits still apply. <em>3 passes left for today.</em>`;
    $(".eyebrow", page).lastChild.textContent = " Off";
    closedTitle.textContent = "Open for the day";
    closedCount.textContent = "4 apps open";
    messagesClosedRow.hidden = true;
    $$(".app-row", closedList).forEach((row, i) => {
      if (row === messagesClosedRow) return;
      window.setTimeout(() => row.classList.add("is-open"), 80 + i * 50);
    });
    placeSun(0.92);
    arcNowLabel.textContent = `${timeText} now`;
    arcEndLabel.textContent = "feeds open";
    arcMid.textContent = "Open";
    actionBlock.hidden = true;
    unlockPanel.hidden = false;
    unlockTime.textContent = timeText;
    hideNote(closedNote);
    showNote(closedNote, source === "timer"
      ? "08:00. Morning lock lifted. Feeds are open for the day."
      : "Block complete at 07:37. Morning lock lifted early. Feeds are open for the day.", { duration: 0 });
    const title = $("#unlockTitle");
    title.setAttribute("tabindex", "-1");
    window.setTimeout(() => title.focus({ preventScroll: true }), 260);
  }

  resetWakeBtn.addEventListener("click", () => window.location.reload());

  /* Global keys for the message popover and focus safety */
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && state.msgOpen) {
      e.preventDefault();
      closeMsg(true);
    }
  });

  /* One lead, uneven offsets on first paint */
  window.setTimeout(() => placeSun(0.08), 40);
})();

/* Shared switcher behavior */
(() => {
  const prev = "../01-gatekeeper/index.html";
  const next = "../03-study-mode/index.html";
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
