(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const RING_C = 113.1;
  const COOLDOWN_MS = 8000;
  const PASS_SECONDS = 900;

  const els = {
    body: document.body,
    overlay: $("overlay"),
    scrim: $("scrim"),
    activePass: $("activePass"),
    activeTime: $("activeTime"),
    activeBar: $("activeBar"),
    activeEnds: $("activeEnds"),
    endPassBtn: $("endPassBtn"),
    blocked: $("blockedState"),
    blockedKicker: $("blockedKicker"),
    blockedTitle: $("blockedTitle"),
    blockedLine: $("blockedLine"),
    blockedMeta: $("blockedMeta"),
    blockedNote: $("blockedNote"),
    blockedClock: $("blockedClock"),
    reopenBtn: $("reopenBtn"),
    nowTime: $("nowTime"),
    coolBox: $("coolBox"),
    ringFill: $("ringFill"),
    coolTime: $("coolTime"),
    coolLabel: $("coolLabel"),
    passCard: $("passCard"),
    passNumber: $("passNumber"),
    endsTime: $("endsTime"),
    budgetText: $("budgetText"),
    budgetSegs: $("budgetSegs"),
    passBtn: $("passBtn"),
    passBtnLabel: $("passBtnLabel"),
    passFine: $("passFine"),
    holdBtn: $("holdBtn"),
    todayLine: $("todayLine"),
    reason: $("reason"),
    inputWrap: $("inputWrap"),
    charCount: $("charCount"),
    askBtn: $("askBtn"),
    askLabel: $("askLabel"),
    askSpinner: $("askSpinner"),
    askNote: $("askNote"),
    replyText: $("replyText"),
    replyState: $("replyState"),
    replyError: $("replyError"),
    retryKey: $("retryKey"),
    offlineToggle: $("offlineToggle"),
    liveStatus: $("liveStatus"),
    igStories: $("igStories"),
  };

  const state = {
    passesUsed: 1,
    budgetUsed: 15,
    passReady: false,
    busy: false,
    offline: false,
    view: "overlay",
    coolRaf: 0,
    activeTimer: 0,
    passRemaining: PASS_SECONDS,
    activeEndsAt: 0,
    initialReplyDone: false,
  };

  const pad = (n) => String(n).padStart(2, "0");
  const baseMinutes = () => 20 * 60 + 12 + (state.passesUsed - 1);
  const clock24 = (mins) => `${pad(Math.floor(mins / 60) % 24)}:${pad(mins % 60)}`;
  const clock12 = (mins) => {
    const h24 = Math.floor(mins / 60) % 24;
    const m = mins % 60;
    const suffix = h24 >= 12 ? "PM" : "AM";
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return `${h12}:${pad(m)} ${suffix}`;
  };
  const mmss = (secs) => `${pad(Math.floor(secs / 60))}:${pad(secs % 60)}`;

  function announce(text) {
    els.liveStatus.textContent = "";
    window.setTimeout(() => { els.liveStatus.textContent = text; }, 30);
  }

  /* Stories in the blocked feed */
  const storyData = [
    ["Lena", "#b77a55"], ["Aarav", "#536a56"], ["Mira", "#3e4e6a"],
    ["Noah", "#8e664f"], ["Zara", "#7c5a58"], ["You", "#2f3a33"]
  ];
  storyData.forEach(([name, color]) => {
    const item = document.createElement("div");
    item.className = "story";
    item.innerHTML = `<span class="story-ring"><span class="story-face" style="background:${color}">${name[0]}</span></span><span>${name}</span>`;
    els.igStories.appendChild(item);
  });

  /* ---------- Reply ---------- */
  function pickReply(reason) {
    const t = reason.toLowerCase();
    if (/(tok|essay|source|draft|notes|assignment|homework|school)/.test(t)) {
      return '"A TOK essay. Sure. Not the explore page, though."';
    }
    if (/(text|message|reply|aarav|zara|lena|group|class|ask|tell)/.test(t)) {
      return '"A message. Send it, close the tab, come back."';
    }
    if (/(scroll|feed|bored|browse|reels|see|check|look)/.test(t)) {
      return '"Bored is not a reason. Hold is right there."';
    }
    return '"That is a reason. Not a great one, but a reason. Fifteen minutes."';
  }

  function streamReply(text, leadDelay = 0, meta = "Witty \u00b7 Groq key") {
    els.replyState.textContent = meta;
    els.replyText.classList.remove("is-swapping");
    els.replyText.textContent = "";
    const words = text.split(/\s+/).filter(Boolean);
    words.forEach((word, index) => {
      const span = document.createElement("span");
      span.className = "word";
      span.textContent = word;
      span.style.animationDelay = `${leadDelay + index * 27}ms`;
      els.replyText.appendChild(span);
      if (index < words.length - 1) els.replyText.appendChild(document.createTextNode(" "));
    });
  }

  function setOffline(offline) {
    state.offline = offline;
    els.offlineToggle.setAttribute("aria-pressed", String(offline));
    els.offlineToggle.textContent = offline ? "Demo: Groq online" : "Demo: Groq offline";
    if (offline) {
      els.askNote.textContent = "Groq is offline. Next reply uses the local line.";
      els.askNote.classList.add("is-error");
    } else {
      els.askNote.textContent = "Enter to send. Your Groq key.";
      els.askNote.classList.remove("is-error");
      els.replyError.hidden = true;
    }
  }

  function updateCharCount() {
    els.charCount.textContent = `${els.reason.value.length} / 120`;
  }

  function ask() {
    if (state.busy || state.view !== "overlay") return;
    const reason = els.reason.value.trim().replace(/\s+/g, " ");
    if (reason.length < 3) {
      els.inputWrap.classList.remove("has-error");
      void els.inputWrap.offsetWidth;
      els.inputWrap.classList.add("has-error");
      els.askNote.textContent = "Give me one real reason.";
      els.askNote.classList.add("is-error");
      els.reason.focus();
      announce("Give me one real reason.");
      return;
    }

    els.inputWrap.classList.remove("has-error");
    els.replyError.hidden = true;
    state.busy = true;
    els.askBtn.classList.add("is-busy");
    els.askBtn.setAttribute("aria-disabled", "true");
    els.askSpinner.classList.add("is-on");
    els.askLabel.textContent = "Asking Gatekeeper";
    els.askNote.classList.remove("is-error");
    els.askNote.textContent = state.offline ? "Trying your Groq key..." : "Groq is reading your reason...";
    els.replyState.textContent = "Witty \u00b7 typing";
    els.replyText.classList.add("is-swapping");
    window.setTimeout(() => {
      els.replyText.textContent = "Reading your reason.";
      els.replyText.classList.remove("is-swapping");
    }, 90);

    window.setTimeout(() => {
      state.busy = false;
      els.askBtn.classList.remove("is-busy");
      els.askBtn.removeAttribute("aria-disabled");
      els.askSpinner.classList.remove("is-on");
      els.askLabel.textContent = "Ask Gatekeeper";
      if (state.offline) {
        els.replyError.hidden = false;
        els.askNote.textContent = "Groq did not answer. Local line used.";
        els.askNote.classList.add("is-error");
        streamReply('"Groq is not answering, so here is the plain rule: 15 minutes or hold."', 0, "Local fallback");
        announce("Groq did not answer. Using the local line.");
      } else {
        els.replyError.hidden = true;
        els.askNote.textContent = state.busy ? "Ask again any time." : "Enter to send. Your Groq key.";
        els.askNote.classList.remove("is-error");
        streamReply(pickReply(reason), 0, "Witty \u00b7 Groq key");
        announce("Gatekeeper replied.");
      }
    }, 720);
  }

  /* ---------- Cooldown and pass state ---------- */
  function refreshOverlayState() {
    const now = baseMinutes();
    const endLabel = clock12(now + 15);
    els.nowTime.textContent = clock24(now);
    els.endsTime.textContent = endLabel;
    els.budgetText.textContent = `${state.budgetUsed} of 45 min used`;
    Array.from(els.budgetSegs.children).forEach((seg, index) => {
      seg.classList.toggle("used", index < Math.floor(state.budgetUsed / 15));
    });
    const left = Math.max(0, 3 - state.passesUsed);
    const budgetLeft = Math.max(0, 45 - state.budgetUsed);
    els.todayLine.textContent = `${state.passesUsed} pass${state.passesUsed === 1 ? "" : "es"} used \u00b7 ${left} left \u00b7 ${budgetLeft} min budget left`;

    if (state.passesUsed >= 3) {
      els.passNumber.textContent = "All passes used";
      els.passBtn.disabled = true;
      els.passBtn.classList.remove("is-ready", "is-loading");
      els.passBtnLabel.textContent = "No passes left today";
      els.coolTime.textContent = "0:00";
      els.coolLabel.textContent = "Pass wait";
      els.coolBox.classList.remove("is-ready");
      els.ringFill.style.strokeDashoffset = "0";
      els.passCard.classList.remove("is-ready");
      els.passFine.textContent = "Three passes is the cap. Hold is still here.";
      return;
    }

    els.passNumber.textContent = `Pass ${state.passesUsed + 1} of 3`;
    if (state.passReady) {
      els.passBtn.disabled = false;
      els.passBtn.classList.add("is-ready");
      els.passBtn.classList.remove("is-loading");
      els.passBtnLabel.textContent = "Pass: 15 minutes of Instagram";
      els.passCard.classList.add("is-ready");
      els.coolBox.classList.add("is-ready");
      els.coolTime.textContent = "0:00";
      els.coolLabel.textContent = "Pass ready";
      els.passFine.textContent = `Ends ${endLabel}. Uses Pass ${state.passesUsed + 1} of 3.`;
    }
  }

  function finishCooldown() {
    state.coolRaf = 0;
    state.passReady = true;
    els.ringFill.style.strokeDashoffset = "0";
    els.coolBox.classList.add("is-ready");
    els.coolTime.textContent = "0:00";
    els.coolLabel.textContent = "Pass ready";
    els.passCard.classList.add("is-ready");
    if (state.passesUsed < 3) {
      els.passBtn.disabled = false;
      els.passBtn.classList.add("is-ready");
      els.passBtn.classList.remove("is-loading");
      els.passBtnLabel.textContent = "Pass: 15 minutes of Instagram";
      els.passFine.textContent = `Ends ${clock12(baseMinutes() + 15)}. Uses Pass ${state.passesUsed + 1} of 3.`;
    }
    announce("Pass is ready. Hold is still the default.");
  }

  function startCooldown(seconds = 8) {
    if (state.coolRaf) cancelAnimationFrame(state.coolRaf);
    state.passReady = false;
    state.coolRaf = 0;
    els.passBtn.disabled = true;
    els.passBtn.classList.remove("is-ready", "is-loading");
    els.passCard.classList.remove("is-ready");
    els.coolBox.classList.remove("is-ready");
    els.coolLabel.textContent = "Pass wait";
    els.coolTime.textContent = `0:${pad(Math.min(59, seconds))}`;
    els.ringFill.style.strokeDashoffset = String(RING_C);
    els.passFine.textContent = "The wait gives you time to change your mind.";
    refreshOverlayState();
    if (state.passesUsed >= 3) return;
    els.passBtnLabel.textContent = `Pass unlocks in 0:${pad(Math.min(59, seconds))}`;
    els.coolTime.textContent = `0:${pad(Math.min(59, seconds))}`;

    const total = seconds * 1000;
    const start = performance.now();
    const tick = (now) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / total);
      const remaining = Math.max(0, Math.ceil((total - elapsed) / 1000));
      els.ringFill.style.strokeDashoffset = (RING_C * (1 - progress)).toFixed(2);
      els.coolTime.textContent = `0:${pad(remaining)}`;
      if (state.passReady || state.passesUsed >= 3) return;
      if (state.passReady === false && remaining > 0) {
        els.passBtnLabel.textContent = `Pass unlocks in 0:${pad(remaining)}`;
      }
      if (progress >= 1) {
        finishCooldown();
      } else {
        state.coolRaf = requestAnimationFrame(tick);
      }
    };
    state.coolRaf = requestAnimationFrame(tick);
  }

  /* ---------- Active pass ---------- */
  function updateActivePass() {
    const remaining = Math.max(0, Math.ceil((state.activeEndsAt - performance.now()) / 1000));
    state.passRemaining = remaining;
    els.activeTime.textContent = mmss(remaining);
    els.activeBar.style.transform = `scaleX(${(remaining / PASS_SECONDS).toFixed(4)})`;
    if (remaining <= 0) finishPass(false);
  }

  function openActivePass(endLabel) {
    state.view = "pass";
    els.overlay.hidden = true;
    els.scrim.hidden = true;
    els.body.classList.remove("is-locked");
    els.body.classList.add("is-pass-open");
    els.activeEnds.textContent = endLabel;
    els.activePass.hidden = false;
    els.activePass.classList.remove("is-leaving");
    state.passRemaining = PASS_SECONDS;
    state.activeEndsAt = performance.now() + PASS_SECONDS * 1000;
    els.activeTime.textContent = mmss(PASS_SECONDS);
    els.activeBar.style.transform = "scaleX(1)";
    window.clearInterval(state.activeTimer);
    state.activeTimer = window.setInterval(updateActivePass, 250);
    window.setTimeout(() => { if (state.view === "pass") els.endPassBtn.focus({ preventScroll: true }); }, 200);
    announce("Pass active. 15 minutes of Instagram.");
  }

  function startPass() {
    if (!state.passReady || state.busy || state.passesUsed >= 3 || state.view !== "overlay") return;
    state.busy = true;
    const startNow = baseMinutes();
    const endLabel = clock12(startNow + 15);
    els.passBtn.disabled = true;
    els.passBtn.classList.add("is-loading");
    els.passBtn.classList.remove("is-ready");
    els.passBtnLabel.textContent = "Opening your pass";
    els.passFine.textContent = "Checking with the tray app...";
    announce("Opening your pass.");

    state.passesUsed = Math.min(3, state.passesUsed + 1);
    state.budgetUsed = Math.min(45, state.budgetUsed + 15);
    state.passReady = false;
    refreshOverlayState();

    window.setTimeout(() => {
      els.overlay.classList.add("is-leaving");
      els.scrim.classList.add("is-leaving");
      window.setTimeout(() => {
        state.busy = false;
        els.overlay.classList.remove("is-leaving");
        openActivePass(endLabel);
      }, reduceMotion.matches ? 60 : 205);
    }, 680);
  }

  function showBlocked(options) {
    const now = baseMinutes();
    const left = Math.max(0, 3 - state.passesUsed);
    const budgetLeft = Math.max(0, 45 - state.budgetUsed);
    state.view = "blocked";
    els.body.classList.remove("is-locked", "is-pass-open");
    els.body.classList.add("is-blocked");
    els.overlay.hidden = true;
    els.scrim.hidden = true;
    els.activePass.hidden = true;
    els.activePass.classList.remove("is-leaving");
    els.blocked.hidden = false;
    els.blockedClock.textContent = clock24(now);

    if (options.kind === "pass-ended") {
      els.blockedKicker.textContent = "Pass ended";
      els.blockedTitle.innerHTML = "Closed<span>.</span>";
      els.blockedLine.textContent = options.manual
        ? "You ended it early. Instagram is closed again."
        : "Time is up. Instagram is closed again.";
      const note = options.manual && options.remaining > 0
        ? `Pass ${state.passesUsed} ended at ${clock24(now)} with ${mmss(options.remaining)} unused.`
        : `Pass ${state.passesUsed} closed at ${clock12(now)}.`;
      els.blockedMeta.textContent = `${note} ${left} pass${left === 1 ? "" : "es"} left \u00b7 ${budgetLeft} min budget left`;
      els.blockedNote.textContent = state.passesUsed >= 3
        ? "That was the last pass today. Hold keeps the door shut until 7:00."
        : "Hold keeps Instagram closed until 7:00 tomorrow.";
      els.reopenBtn.querySelector(".btn-label").textContent = state.passesUsed >= 3 ? "Open Gatekeeper again" : "Ask again";
    } else {
      els.blockedKicker.textContent = "Held";
      els.blockedTitle.innerHTML = "Closed<span>.</span>";
      els.blockedLine.textContent = "Back to the TOK essay. Instagram opens again tomorrow at 7:00.";
      els.blockedMeta.textContent = `Held at ${clock12(now)} \u00b7 No pass used \u00b7 ${left} pass${left === 1 ? "" : "es"} left`;
      els.blockedNote.textContent = "Hold keeps Instagram closed until 7:00 tomorrow.";
      els.reopenBtn.querySelector(".btn-label").textContent = "Open Gatekeeper again";
    }
    window.setTimeout(() => els.reopenBtn.focus({ preventScroll: true }), 120);
  }

  function finishPass(manual) {
    if (state.view !== "pass") return;
    window.clearInterval(state.activeTimer);
    state.activeTimer = 0;
    const remaining = Math.max(0, Math.ceil((state.activeEndsAt - performance.now()) / 1000));
    els.activePass.classList.add("is-leaving");
    window.setTimeout(() => {
      showBlocked({ kind: "pass-ended", manual, remaining });
    }, reduceMotion.matches ? 60 : 180);
  }

  function commitHold() {
    if (state.busy || state.view !== "overlay") return;
    state.busy = true;
    els.holdBtn.classList.remove("is-stamping");
    void els.holdBtn.offsetWidth;
    els.holdBtn.classList.add("is-stamping");
    announce("Holding. Instagram stays closed.");
    window.setTimeout(() => {
      els.overlay.classList.add("is-leaving");
      els.scrim.classList.add("is-leaving");
      window.setTimeout(() => {
        state.busy = false;
        els.overlay.classList.remove("is-leaving");
        showBlocked({ kind: "held" });
      }, reduceMotion.matches ? 60 : 210);
    }, 90);
  }

  function reopenOverlay() {
    if (state.view === "blocked") {
      els.blocked.hidden = true;
      els.overlay.hidden = false;
      els.scrim.hidden = false;
      els.overlay.classList.remove("is-leaving");
      els.scrim.classList.remove("is-leaving");
      els.body.classList.remove("is-blocked");
      els.body.classList.add("is-locked");
      state.view = "overlay";
      els.holdBtn.classList.remove("is-stamping");
      state.busy = false;
      refreshOverlayState();
      if (state.passesUsed >= 3) {
        startCooldown(8);
      } else {
        startCooldown(8);
      }
      if (!reduceMotion.matches && typeof els.overlay.animate === "function") {
        els.overlay.animate(
          [{ opacity: 0, transform: "translateY(16px) scale(0.985)" }, { opacity: 1, transform: "translateY(0) scale(1)" }],
          { duration: 380, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
        );
        els.scrim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: "linear" });
      }
      window.setTimeout(() => {
        if (state.view === "overlay") els.holdBtn.focus({ preventScroll: true });
      }, 140);
      announce("Gatekeeper is back. Hold is the default.");
    }
  }

  /* ---------- Events ---------- */
  els.passBtn.addEventListener("click", startPass);
  els.holdBtn.addEventListener("click", commitHold);
  els.endPassBtn.addEventListener("click", () => finishPass(true));
  els.reopenBtn.addEventListener("click", reopenOverlay);
  els.askBtn.addEventListener("click", ask);
  els.offlineToggle.addEventListener("click", () => setOffline(!state.offline));
  els.retryKey.addEventListener("click", () => {
    setOffline(false);
    ask();
  });
  els.reason.addEventListener("input", () => {
    updateCharCount();
    els.inputWrap.classList.remove("has-error");
  });
  els.reason.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      ask();
    }
  });
  els.offlineToggle.addEventListener("pointerdown", () => { /* immediate press feedback via CSS */ });

  /* ---------- Init ---------- */
  updateCharCount();
  refreshOverlayState();
  startCooldown(8);
  streamReply('"A TOK essay. Sure. Not the explore page, though."', 520);
  window.setTimeout(() => {
    if (state.view === "overlay" && document.activeElement === document.body) {
      els.holdBtn.focus({ preventScroll: true });
    }
  }, 780);

  /* ---------- Switcher keyboard ---------- */
  const prev = "../08-emergency-pass/index.html";
  const next = "../02-first-light/index.html";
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
