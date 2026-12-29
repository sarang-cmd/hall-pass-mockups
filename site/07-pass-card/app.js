(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const RING_C = 125.66;
  const UNDO_MS = 4000;

  const els = {
    nowTime: $("nowTime"),
    hitTime: $("hitTime"),
    edgeText: $("edgeText"),
    ticket: $("ticket"),
    ticketNo: $("ticketNo"),
    ticketMain: $("ticketMain"),
    heldView: $("heldView"),
    closedView: $("closedView"),
    activeView: $("activeView"),
    endedView: $("endedView"),
    durationTitle: $("durationTitle"),
    endsTime: $("endsTime"),
    endsNote: $("endsNote"),
    stubCopy: $("stubCopy"),
    passPrice: $("passPrice"),
    durButtons: Array.from(document.querySelectorAll(".dur-btn")),
    durGroup: document.querySelector(".dur-buttons"),
    waitRow: document.querySelector(".wait-row"),
    waitRing: $("waitRing"),
    waitLabel: $("waitLabel"),
    coolTime: $("coolTime"),
    waitNote: $("waitNote"),
    holdBtn: $("holdBtn"),
    passBtn: $("passBtn"),
    passBtnText: $("passBtnText"),
    decisionFine: $("decisionFine"),
    budgetLabel: $("budgetLabel"),
    budgetFill: $("budgetFill"),
    passesUsedLabel: $("passesUsedLabel"),
    stub2: $("stub2"),
    stub3: $("stub3"),
    stub2State: $("stub2State"),
    stub3State: $("stub3State"),
    heldCopy: $("heldCopy"),
    heldMeta: $("heldMeta"),
    undoFill: $("undoFill"),
    undoCount: $("undoCount"),
    undoBtn: $("undoBtn"),
    closedCopy: $("closedCopy"),
    reopenBtn: $("reopenBtn"),
    activePassNo: $("activePassNo"),
    activeEnds: $("activeEnds"),
    activeClock: $("activeClock"),
    activeProgress: $("activeProgress"),
    endEarlyBtn: $("endEarlyBtn"),
    endedKicker: $("endedKicker"),
    endedCopy: $("endedCopy"),
    endedMeta: $("endedMeta"),
    endedReopenBtn: $("endedReopenBtn"),
    liveStatus: $("liveStatus"),
  };

  const state = {
    phase: "decision",
    duration: 15,
    passesUsed: 1,
    budgetUsed: 15,
    passReady: false,
    busy: false,
    coolRaf: 0,
    coolEndsAt: 0,
    undoRaf: 0,
    activeRaf: 0,
    undoEndsAt: 0,
    activeEndsAt: 0,
    activeTotal: 900,
    activeRemaining: 900,
    activePassNo: 0,
    activeEndLabel: "",
    endedPassNo: 0,
  };

  const pad = (n) => String(n).padStart(2, "0");
  const baseMinutes = () => 20 * 60 + 12 + (state.passesUsed - 1);
  const clock24 = (mins) => `${pad(Math.floor(mins / 60) % 24)}:${pad(mins % 60)}`;
  const clock12 = (mins, suffix = true) => {
    const h24 = Math.floor(mins / 60) % 24;
    const m = mins % 60;
    const ap = h24 >= 12 ? "PM" : "AM";
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return `${h12}:${pad(m)}${suffix ? ` ${ap}` : ""}`;
  };
  const mmss = (secs) => `${pad(Math.floor(secs / 60))}:${pad(secs % 60)}`;

  function announce(text) {
    els.liveStatus.textContent = "";
    window.setTimeout(() => { els.liveStatus.textContent = text; }, 30);
  }

  const VIEWS = [els.ticketMain, els.heldView, els.closedView, els.activeView, els.endedView];
  function showOnly(view) {
    VIEWS.forEach((el) => { el.hidden = el !== view; });
  }

  function animateIn(el, y = 10) {
    if (reduceMotion.matches || typeof el.animate !== "function") return;
    el.animate(
      [{ opacity: 0, transform: `translateY(${y}px)` }, { opacity: 1, transform: "translateY(0)" }],
      { duration: 300, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
    );
  }

  function leaveOut(el, done) {
    if (reduceMotion.matches || typeof el.animate !== "function") { done(); return; }
    let finished = false;
    const finish = () => { if (finished) return; finished = true; done(); };
    const anim = el.animate(
      [{ opacity: 1, transform: "translateY(0)" }, { opacity: 0, transform: "translateY(-8px)" }],
      { duration: 155, easing: "cubic-bezier(0.4, 0, 1, 1)", fill: "forwards" }
    );
    anim.onfinish = () => { anim.cancel(); finish(); };
    window.setTimeout(finish, 220);
  }

  /* ---------- Stub ledger ---------- */
  function setStub(el, stateEl, className, label) {
    el.classList.remove("is-used", "is-waiting", "is-open", "is-active", "is-held");
    el.classList.add(className);
    stateEl.textContent = label;
  }

  function updateStub(k) {
    const el = k === 2 ? els.stub2 : els.stub3;
    const stateEl = k === 2 ? els.stub2State : els.stub3State;
    const nextNo = state.passesUsed + 1;

    if (state.phase === "pass") {
      if (state.activePassNo === k) {
        setStub(el, stateEl, "is-active", `active \u00b7 ${mmss(state.activeRemaining)}`);
      } else if (k < state.activePassNo) {
        setStub(el, stateEl, "is-used", "used");
      } else {
        setStub(el, stateEl, "is-open", "open");
      }
      return;
    }

    if (state.phase === "held" || state.phase === "closed") {
      if (k === nextNo) {
        setStub(el, stateEl, "is-held", "held");
      } else if (k <= state.passesUsed) {
        setStub(el, stateEl, "is-used", "used");
      } else {
        setStub(el, stateEl, "is-open", "open");
      }
      return;
    }

    if (state.phase === "ended") {
      if (k <= state.passesUsed) {
        setStub(el, stateEl, "is-used", k === state.endedPassNo ? "ended" : "used");
      } else if (k === nextNo) {
        setStub(el, stateEl, "is-waiting", "waiting");
      } else {
        setStub(el, stateEl, "is-open", "open");
      }
      return;
    }

    if (k <= state.passesUsed) {
      setStub(el, stateEl, "is-used", "used");
    } else if (k === nextNo) {
      setStub(el, stateEl, "is-waiting", state.passReady ? "ready" : "waiting");
    } else {
      setStub(el, stateEl, "is-open", "open");
    }
  }

  function updateLedger() {
    els.budgetLabel.textContent = `${state.budgetUsed} of 45 min used`;
    els.budgetFill.style.width = `${(state.budgetUsed / 45) * 100}%`;
    els.passesUsedLabel.textContent = `${state.passesUsed} of 3 used`;
    updateStub(2);
    updateStub(3);
  }

  /* ---------- Chrome and ticket copy ---------- */
  function updateChrome() {
    const now = baseMinutes();
    const end = now + state.duration;
    const passNo = Math.min(3, state.passesUsed + 1);
    els.nowTime.textContent = clock24(now);
    els.hitTime.textContent = clock12(now);
    els.edgeText.textContent = `HALL PASS \u00b7 29.12.26 \u00b7 ${clock24(now)}`;
    els.ticketNo.textContent = pad(passNo);
    if (els.durationTitle) els.durationTitle.textContent = `${state.duration} minutes`;
    els.endsTime.textContent = clock12(end);
    els.endsNote.textContent = "the tab closes on its own";
    els.passPrice.textContent = `${state.duration} min`;
    els.stubCopy.textContent = `${state.duration} min \u00b7 ends ${clock12(end)} \u00b7 pass ${passNo} of 3`;
    els.durButtons.forEach((btn) => {
      const min = Number(btn.dataset.min);
      const active = min === state.duration;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
      const small = btn.querySelector("small");
      if (small) small.textContent = `ends ${clock12(now + min, false)}`;
    });
    els.durGroup.classList.toggle("is-locked", state.passesUsed >= 3);
    updateLedger();
  }

  /* ---------- Decision panel state ---------- */
  function updateDecision() {
    if (state.passesUsed >= 3) {
      els.waitRow.classList.remove("is-ready");
      els.waitRow.classList.add("is-empty");
      els.waitLabel.textContent = "All passes used";
      els.waitNote.textContent = "Hold is the only move, and it still works.";
      els.coolTime.textContent = "0:00";
      els.waitRing.style.strokeDashoffset = "0";
      els.passBtn.disabled = true;
      els.passBtn.classList.remove("is-ready", "is-loading");
      els.passBtnText.textContent = "No passes left today";
      els.passPrice.textContent = "0 left";
      els.decisionFine.textContent = "Three passes is the cap. Hold stays free.";
      return;
    }

    if (state.passReady) {
      els.waitRow.classList.remove("is-empty");
      els.waitRow.classList.add("is-ready");
      els.waitLabel.textContent = "Pass is ready";
      els.coolTime.textContent = "0:00";
      els.waitRing.style.strokeDashoffset = "0";
      els.waitNote.textContent = "Hold is still the default.";
      els.passBtn.disabled = false;
      els.passBtn.classList.remove("is-loading");
      els.passBtn.classList.add("is-ready");
      els.passBtnText.textContent = `Pass. ${state.duration} min of Instagram.`;
      els.passPrice.textContent = `${state.duration} min`;
      els.decisionFine.textContent = "Hold uses no pass and no budget. You can undo for 4 seconds.";
      return;
    }

    els.waitRow.classList.remove("is-ready", "is-empty");
    els.waitLabel.textContent = "Pass opens in";
    els.waitNote.textContent = "Hold is the default. The wait gives you time to choose it.";
    els.passBtn.disabled = true;
    els.passBtn.classList.remove("is-ready", "is-loading");
    els.passPrice.textContent = `${state.duration} min`;
    els.decisionFine.textContent = "Hold uses no pass and no budget. You can undo for 4 seconds.";
  }

  function finishCooldown() {
    state.coolRaf = 0;
    state.coolEndsAt = 0;
    state.passReady = true;
    els.waitRing.style.strokeDashoffset = "0";
    updateDecision();
    updateLedger();
    announce("Pass is ready. Hold is still the default.");
  }

  function startCooldown(seconds = 8) {
    if (state.coolRaf) cancelAnimationFrame(state.coolRaf);
    state.coolRaf = 0;
    state.passReady = false;
    els.waitRing.style.strokeDashoffset = String(RING_C);
    els.coolTime.textContent = `0:${pad(seconds)}`;
    updateChrome();
    updateDecision();
    if (state.passesUsed >= 3) return;
    els.passBtnText.textContent = `Pass unlocks in 0:${pad(seconds)}`;
    const total = seconds * 1000;
    const start = performance.now();
    state.coolEndsAt = start + total;

    const tick = (now) => {
      if (state.phase !== "decision" || state.passReady) return;
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / total);
      const remain = Math.max(0, Math.ceil((total - elapsed) / 1000));
      els.waitRing.style.strokeDashoffset = (RING_C * (1 - progress)).toFixed(2);
      els.coolTime.textContent = `0:${pad(remain)}`;
      if (remain > 0) els.passBtnText.textContent = `Pass unlocks in 0:${pad(remain)}`;
      if (progress >= 1) finishCooldown();
      else state.coolRaf = requestAnimationFrame(tick);
    };
    state.coolRaf = requestAnimationFrame(tick);
  }

  /* ---------- Hold, Undo, Closed ---------- */
  function startUndoWindow() {
    if (state.undoRaf) cancelAnimationFrame(state.undoRaf);
    state.undoEndsAt = performance.now() + UNDO_MS;
    const tick = (now) => {
      const rem = Math.max(0, state.undoEndsAt - now);
      els.undoCount.textContent = `(${Math.ceil(rem / 1000)})`;
      els.undoFill.style.transform = `scaleX(${(rem / UNDO_MS).toFixed(4)})`;
      if (rem <= 0) {
        state.undoRaf = 0;
        expireUndo();
      } else {
        state.undoRaf = requestAnimationFrame(tick);
      }
    };
    state.undoRaf = requestAnimationFrame(tick);
  }

  function commitHold() {
    if (state.phase !== "decision" || state.busy) return;
    state.phase = "held";
    updateLedger();
    els.heldCopy.textContent = "Instagram is shut. The chemistry slides will still be in the class group when you finish the page.";
    els.heldMeta.textContent = `Held at ${clock12(baseMinutes())} \u00b7 no pass used`;
    els.undoCount.textContent = "(4)";
    els.undoFill.style.transform = "scaleX(1)";
    leaveOut(els.ticketMain, () => {
      showOnly(els.heldView);
      animateIn(els.heldView, 10);
      startUndoWindow();
      window.setTimeout(() => els.undoBtn.focus({ preventScroll: true }), 180);
      announce("Held. Instagram stays closed. Undo is open for 4 seconds.");
    });
  }

  function undoHold() {
    if (state.phase !== "held") return;
    if (state.undoRaf) cancelAnimationFrame(state.undoRaf);
    state.undoRaf = 0;
    state.phase = "decision";
    showOnly(els.ticketMain);
    if (state.passReady) {
      updateChrome();
      updateDecision();
      updateLedger();
    } else if (state.passesUsed < 3) {
      const leftMs = state.coolEndsAt - performance.now();
      if (leftMs > 0) {
        startCooldown(Math.max(1, Math.ceil(leftMs / 1000)));
      } else {
        state.passReady = true;
        updateChrome();
        updateLedger();
        updateDecision();
      }
    } else {
      updateChrome();
      updateDecision();
      updateLedger();
    }
    animateIn(els.ticketMain, 8);
    window.setTimeout(() => els.holdBtn.focus({ preventScroll: true }), 100);
    announce("Hold undone. The ticket is back.");
  }

  function expireUndo() {
    if (state.phase !== "held") return;
    state.phase = "closed";
    const left = Math.max(0, 3 - state.passesUsed);
    els.closedCopy.textContent = left > 0
      ? `Instagram stays closed. You still have ${left} pass${left === 1 ? "" : "es"} for today.`
      : "Instagram stays closed. No passes left today.";
    showOnly(els.closedView);
    updateLedger();
    animateIn(els.closedView, 10);
    window.setTimeout(() => els.reopenBtn.focus({ preventScroll: true }), 120);
    announce("Hold is final. Instagram stays closed.");
  }

  function reopenTicket() {
    if (state.phase !== "closed" && state.phase !== "ended") return;
    if (state.undoRaf) cancelAnimationFrame(state.undoRaf);
    state.undoRaf = 0;
    state.busy = false;
    state.phase = "decision";
    els.passBtn.classList.remove("is-loading");
    showOnly(els.ticketMain);
    startCooldown(8);
    animateIn(els.ticketMain, 10);
    window.setTimeout(() => els.holdBtn.focus({ preventScroll: true }), 120);
    announce("The ticket is back. Hold is the default.");
  }

  /* ---------- Pass flow ---------- */
  function updateActiveUI() {
    const remaining = Math.max(0, Math.ceil((state.activeEndsAt - performance.now()) / 1000));
    state.activeRemaining = remaining;
    els.activeClock.textContent = mmss(remaining);
    els.activeProgress.style.transform = `scaleX(${(remaining / state.activeTotal).toFixed(4)})`;
    updateStub(2);
    updateStub(3);
  }

  function startActiveTimer() {
    if (state.activeRaf) cancelAnimationFrame(state.activeRaf);
    const tick = () => {
      if (state.phase !== "pass") return;
      updateActiveUI();
      if (state.activeRemaining <= 0) {
        state.activeRaf = 0;
        finishPass(false);
      } else {
        state.activeRaf = requestAnimationFrame(tick);
      }
    };
    state.activeRaf = requestAnimationFrame(tick);
  }

  function startPass() {
    if (state.phase !== "decision" || !state.passReady || state.passesUsed >= 3 || state.busy) return;
    state.busy = true;
    const startNow = baseMinutes();
    const endLabel = clock12(startNow + state.duration);
    const passNo = state.passesUsed + 1;
    const totalSecs = state.duration * 60;

    els.passBtn.disabled = true;
    els.passBtn.classList.remove("is-ready");
    els.passBtn.classList.add("is-loading");
    els.passBtnText.textContent = "Opening your pass";
    els.decisionFine.textContent = "Checking with the tray app...";
    announce("Opening your pass.");

    window.setTimeout(() => {
      leaveOut(els.ticketMain, () => {
        state.passesUsed = passNo;
        state.budgetUsed = Math.min(45, state.budgetUsed + state.duration);
        state.passReady = false;
        state.phase = "pass";
        state.busy = false;
        state.activePassNo = passNo;
        state.endedPassNo = passNo;
        state.activeEndLabel = endLabel;
        state.activeTotal = totalSecs;
        state.activeRemaining = totalSecs;
        state.activeEndsAt = performance.now() + totalSecs * 1000;

        els.activePassNo.textContent = String(passNo);
        els.activeEnds.textContent = endLabel;
        showOnly(els.activeView);
        updateChrome();
        updateLedger();
        updateActiveUI();
        animateIn(els.activeView, 10);
        startActiveTimer();
        els.passBtn.classList.remove("is-loading");
        window.setTimeout(() => els.endEarlyBtn.focus({ preventScroll: true }), 180);
        announce(`Pass active. ${state.duration} minutes of Instagram. Ends ${endLabel}.`);
      });
    }, 640);
  }

  function finishPass(manual) {
    if (state.phase !== "pass") return;
    if (state.activeRaf) cancelAnimationFrame(state.activeRaf);
    state.activeRaf = 0;
    const remaining = Math.max(0, Math.ceil((state.activeEndsAt - performance.now()) / 1000));
    const left = Math.max(0, 3 - state.passesUsed);
    const passNo = state.activePassNo;
    state.phase = "ended";
    state.busy = false;

    els.endedKicker.textContent = manual ? "Pass ended early" : "Pass ended";
    els.endedCopy.textContent = manual
      ? `You ended pass ${passNo} early. Instagram is closed again.`
      : `Pass ${passNo} ran out. Instagram is closed again.`;
    const unused = manual && remaining > 0 ? ` \u00b7 ${mmss(remaining)} unused` : "";
    els.endedMeta.textContent = `${state.budgetUsed} of 45 min used \u00b7 ${left === 0 ? "no passes left today" : `${left} pass${left === 1 ? "" : "es"} left today`}${unused}`;
    els.endedReopenBtn.textContent = left > 0 ? "Ask again" : "Open the ticket again";

    updateChrome();
    updateLedger();
    leaveOut(els.activeView, () => {
      showOnly(els.endedView);
      animateIn(els.endedView, 10);
      window.setTimeout(() => els.endedReopenBtn.focus({ preventScroll: true }), 140);
      announce(manual ? "Pass ended early. Instagram is closed again." : "Pass ended. Instagram is closed again.");
    });
  }

  /* ---------- Events ---------- */
  els.durButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (state.phase !== "decision" || state.passesUsed >= 3) return;
      const min = Number(btn.dataset.min);
      if (![10, 15, 20].includes(min)) return;
      state.duration = min;
      updateChrome();
      if (state.passReady) updateDecision();
      if (!reduceMotion.matches && typeof els.durationTitle.animate === "function") {
        els.durationTitle.animate(
          [{ opacity: 0.35, transform: "translateY(5px)" }, { opacity: 1, transform: "translateY(0)" }],
          { duration: 240, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
        );
      }
      announce(`Pass length ${min} minutes. Ends ${clock12(baseMinutes() + min)}.`);
    });
  });
  els.holdBtn.addEventListener("click", commitHold);
  els.undoBtn.addEventListener("click", undoHold);
  els.reopenBtn.addEventListener("click", reopenTicket);
  els.endedReopenBtn.addEventListener("click", reopenTicket);
  els.passBtn.addEventListener("click", startPass);
  els.endEarlyBtn.addEventListener("click", () => finishPass(true));

  /* ---------- Init ---------- */
  showOnly(els.ticketMain);
  startCooldown(8);
  window.setTimeout(() => {
    if (state.phase === "decision" && document.activeElement === document.body) {
      els.holdBtn.focus({ preventScroll: true });
    }
  }, 820);

  /* ---------- Switcher keyboard ---------- */
  const prev = "../06-gatekeeper-picker/index.html";
  const next = "../08-emergency-pass/index.html";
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
