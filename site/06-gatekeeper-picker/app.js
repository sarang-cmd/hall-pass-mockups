(() => {
  "use strict";

  const PERSONAS = {
    gentle: {
      name: "Gentle",
      reply: "You can text Zara. Messages is open. Instagram is not. Start there, and I will still be here at 8:27."
    },
    blunt: {
      name: "Blunt",
      reply: "You do not need Instagram to text Zara. Messages is open. Hold is on the right."
    },
    playful: {
      name: "Playful",
      reply: "Five minutes, says the person who set a 30 minute limit. Cute. Zara has a phone number. Use it."
    },
    witty: {
      name: "Witty",
      reply: "A text to Zara, dressed up as an Instagram emergency. Bold. Messages is open. Try there first."
    }
  };

  const ORDER = ["gentle", "blunt", "playful", "witty"];
  const STRICT = {
    1: { label: "Soft", wait: 3, line: "A light nudge. Pass opens after 3 seconds." },
    2: { label: "Light", wait: 5, line: "A short pause. Pass opens after 5 seconds." },
    3: { label: "Balanced", wait: 8, line: "The default. Pass opens after 8 seconds, once you give a reason." },
    4: { label: "Firm", wait: 12, line: "A longer pause. Pass opens after 12 seconds." },
    5: { label: "Locked", wait: 20, line: "The hard door. Pass opens after 20 seconds." }
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

  const state = {
    persona: "witty",
    strict: 3,
    held: false,
    view: "setup",
    byok: "ok",
    byokBusy: false,
    nextBusy: false,
    previewToken: 0
  };

  const setupView = $("#setupView");
  const doneView = $("#doneView");
  const doneMain = $("#doneMain");
  const doneStep3 = $("#doneStep3");
  const tilesWrap = $("#tiles");
  const tiles = $$(".tile");
  const preview = $("#preview");
  const previewGlyph = $("#previewGlyph");
  const replyGlyph = $("#replyGlyph");
  const replyName = $("#replyName");
  const replyText = $("#replyText");
  const typingFlag = $("#typingFlag");
  const livePreview = $("#livePreview");
  const headStatus = $("#headStatus");
  const previewWho = $("#previewWho");
  const miniHold = $("#miniHold");
  const miniHoldBadge = $("#miniHoldBadge");
  const miniUndo = $("#miniUndo");
  const miniNoteText = $("#miniNoteText");
  const miniPassWait = $("#miniPassWait");
  const strictKeysWrap = $("#strictKeys");
  const strictKeys = $$(".strict-key");
  const waitReadout = $("#waitReadout");
  const strictLine = $("#strictLine");
  const byok = $("#byok");
  const byokText = $("#byokText");
  const byokBtn = $("#byokBtn");
  const backBtn = $("#backBtn");
  const backWrap = $(".back-wrap");
  const stepPop = $("#stepPop");
  const popClose = $("#popClose");
  const nextBtn = $("#nextBtn");
  const nextLabel = $("#nextLabel");
  const nextLive = $("#nextLive");
  const doneTitle = $("#doneTitle");
  const doneSummary = $("#doneSummary");
  const doneReply = $("#doneReply");
  const doneVoice = $("#doneVoice");
  const doneStrict = $("#doneStrict");
  const doneStamp = $(".done-stamp");
  const changeBtn = $("#changeBtn");
  const goMorningBtn = $("#goMorningBtn");
  const step3Title = $("#step3Title");
  const step3Persona = $("#step3Persona");
  const backSavedBtn = $("#backSavedBtn");
  const restartBtn = $("#restartBtn");

  let typingTimer = 0;
  let finishTimer = 0;
  let popTimer = 0;
  let byokTimer = 0;
  let nextTimer = 0;
  let popOpen = false;

  function activeTile() {
    return tiles.find((tile) => tile.dataset.persona === state.persona) || tiles[0];
  }

  function updateWho() {
    const line = PERSONAS[state.persona].name.toUpperCase() + " \u00b7 STRICTNESS " + state.strict;
    previewWho.textContent = line;
    step3Persona.textContent = line;
  }

  function clearPreviewTimers() {
    window.clearTimeout(typingTimer);
    window.clearTimeout(finishTimer);
  }

  function setHeld(held, announce) {
    state.held = held;
    preview.classList.toggle("is-held", held);
    miniHold.setAttribute("aria-pressed", held ? "true" : "false");
    miniHold.disabled = held;
    miniHoldBadge.textContent = held ? "HELD" : "DEFAULT";
    miniUndo.hidden = !held;
    miniNoteText.textContent = held
      ? "Held. That is the default. This is only a preview."
      : "Hold is always the default. Pass has to wait.";
    if (announce) {
      livePreview.textContent = held
        ? "Preview held. Instagram stays closed."
        : "Preview reset. Hold is the default.";
    }
  }

  function streamReply(key, opts) {
    const instant = Boolean(opts && opts.instant);
    const announce = !opts || opts.announce !== false;
    const persona = PERSONAS[key];
    const token = ++state.previewToken;

    clearPreviewTimers();
    replyText.innerHTML = "";
    replyText.classList.remove("is-done");

    if (instant || reduced.matches) {
      typingFlag.hidden = true;
      replyText.textContent = persona.reply;
      replyText.classList.add("is-done");
      headStatus.textContent = "PREVIEWING " + persona.name.toUpperCase();
      if (announce) livePreview.textContent = persona.name + " says: " + persona.reply;
      return;
    }

    typingFlag.hidden = false;
    headStatus.textContent = "GATEKEEPER IS TYPING";

    typingTimer = window.setTimeout(() => {
      if (token !== state.previewToken) return;
      typingFlag.hidden = true;
      const words = persona.reply.split(" ");
      replyText.innerHTML = words
        .map((word) => '<span class="word">' + word + "</span>")
        .join(" ");
      const spans = $$(".word", replyText);
      spans.forEach((span, index) => {
        span.style.animationDelay = (index * 24) + "ms";
      });
      finishTimer = window.setTimeout(() => {
        if (token !== state.previewToken) return;
        replyText.classList.add("is-done");
        headStatus.textContent = "PREVIEWING " + persona.name.toUpperCase();
        if (announce) livePreview.textContent = persona.name + " says: " + persona.reply;
      }, 260 + spans.length * 24);
    }, 260);
  }

  function applyPersona(key, opts) {
    const instant = Boolean(opts && opts.instant);
    state.persona = key;

    tiles.forEach((tile) => {
      const on = tile.dataset.persona === key;
      tile.classList.toggle("is-active", on);
      tile.setAttribute("aria-checked", on ? "true" : "false");
      tile.tabIndex = on ? 0 : -1;
      const mark = $(".tile-mark", tile);
      if (mark) mark.textContent = on ? "ON" : "PICK";
    });

    previewGlyph.dataset.persona = key;
    replyGlyph.dataset.persona = key;
    replyName.textContent = PERSONAS[key].name.toUpperCase();

    updateWho();
    setHeld(false, false);
    streamReply(key, { instant: instant, announce: true });
  }

  function applyStrict(value, opts) {
    const silent = Boolean(opts && opts.silent);
    const focus = Boolean(opts && opts.focus);
    const announce = !opts || opts.announce !== false;
    state.strict = value;

    strictKeys.forEach((key) => {
      const on = Number(key.dataset.strict) === value;
      key.classList.toggle("is-active", on);
      key.setAttribute("aria-checked", on ? "true" : "false");
      key.tabIndex = on ? 0 : -1;
      if (on && focus) key.focus({ preventScroll: true });
    });

    const spec = STRICT[value];
    waitReadout.textContent = "PASS UNLOCKS AFTER " + spec.wait + "s";
    if (!silent) {
      waitReadout.classList.remove("is-bumped");
      void waitReadout.offsetWidth;
      waitReadout.classList.add("is-bumped");
    }
    strictLine.textContent = spec.line;
    miniPassWait.textContent = "Opens after " + spec.wait + "s";

    updateWho();
    if (state.held) setHeld(false, false);
    if (announce && !silent) {
      livePreview.textContent = spec.label + ". Pass opens after " + spec.wait + " seconds.";
    }
  }

  /* ---------- Personality controls ---------- */

  tiles.forEach((tile) => {
    tile.addEventListener("click", () => {
      const key = tile.dataset.persona;
      if (key === state.persona) {
        if (state.held) setHeld(false, true);
        return;
      }
      applyPersona(key, { instant: false });
    });
  });

  tilesWrap.addEventListener("keydown", (event) => {
    const keys = ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    const current = ORDER.indexOf(state.persona);
    const dir = (event.key === "ArrowRight" || event.key === "ArrowDown") ? 1 : -1;
    const nextKey = ORDER[(current + dir + ORDER.length) % ORDER.length];
    applyPersona(nextKey, { instant: false });
    activeTile().focus({ preventScroll: true });
  });

  /* ---------- Strictness controls ---------- */

  strictKeys.forEach((key) => {
    key.addEventListener("click", () => {
      const value = Number(key.dataset.strict);
      if (value === state.strict) return;
      applyStrict(value, { focus: false });
    });
  });

  strictKeysWrap.addEventListener("keydown", (event) => {
    let next = state.strict;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      next = Math.min(5, state.strict + 1);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      next = Math.max(1, state.strict - 1);
    } else if (event.key === "Home") {
      next = 1;
    } else if (event.key === "End") {
      next = 5;
    } else {
      return;
    }
    event.preventDefault();
    if (next !== state.strict) applyStrict(next, { focus: true });
    else strictKeys.find((key) => Number(key.dataset.strict) === state.strict).focus({ preventScroll: true });
  });

  /* ---------- Mini decision preview ---------- */

  miniHold.addEventListener("click", () => {
    if (state.held) return;
    setHeld(true, true);
  });

  miniUndo.addEventListener("click", () => {
    setHeld(false, true);
    if (!state.held) miniHold.focus({ preventScroll: true });
  });

  /* ---------- Global keys for personas ---------- */

  document.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Escape" && popOpen) {
      event.preventDefault();
      closePop(true);
      return;
    }
    const target = event.target;
    const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable);
    if (typing || state.view !== "setup") return;
    if (event.key >= "1" && event.key <= "4") {
      const key = ORDER[Number(event.key) - 1];
      if (key === state.persona) return;
      event.preventDefault();
      applyPersona(key, { instant: false });
      if (document.activeElement && document.activeElement.classList.contains("tile")) {
        activeTile().focus({ preventScroll: true });
      }
    }
  });

  /* ---------- Back popover ---------- */

  function openPop() {
    window.clearTimeout(popTimer);
    popOpen = true;
    stepPop.hidden = false;
    stepPop.classList.remove("is-leaving");
    backBtn.setAttribute("aria-expanded", "true");
    popClose.focus({ preventScroll: true });
  }

  function closePop(returnFocus) {
    if (!popOpen) return;
    popOpen = false;
    backBtn.setAttribute("aria-expanded", "false");
    stepPop.classList.add("is-leaving");
    const delay = reduced.matches ? 0 : 140;
    popTimer = window.setTimeout(() => {
      stepPop.hidden = true;
      stepPop.classList.remove("is-leaving");
      if (returnFocus) backBtn.focus({ preventScroll: true });
    }, delay);
  }

  backBtn.addEventListener("click", () => {
    if (popOpen) closePop(true);
    else openPop();
  });

  popClose.addEventListener("click", () => closePop(true));

  document.addEventListener("pointerdown", (event) => {
    if (popOpen && !backWrap.contains(event.target)) closePop(false);
  });

  /* ---------- BYOK test strip ---------- */

  function paintByok(opts) {
    byok.classList.toggle("is-error", !opts.ok && !opts.loading);
    byok.classList.toggle("is-loading", Boolean(opts.loading));
    byokText.textContent = opts.text;
    byokBtn.textContent = opts.button;
    byokBtn.disabled = Boolean(opts.loading);
    byokBtn.setAttribute("aria-busy", opts.loading ? "true" : "false");
  }

  byokBtn.addEventListener("click", () => {
    if (state.byokBusy) return;
    window.clearTimeout(byokTimer);
    state.byokBusy = true;

    if (state.byok === "ok") {
      paintByok({ ok: true, loading: true, text: "Checking key...", button: "Testing" });
      byokTimer = window.setTimeout(() => {
        state.byok = "error";
        state.byokBusy = false;
        paintByok({
          ok: false,
          loading: false,
          text: "Groq did not answer. Local lines still work.",
          button: "Retry"
        });
      }, 600);
    } else {
      paintByok({ ok: false, loading: true, text: "Checking key...", button: "Retry" });
      byokTimer = window.setTimeout(() => {
        state.byok = "ok";
        state.byokBusy = false;
        paintByok({ ok: true, loading: false, text: "Connected", button: "Test" });
      }, 520);
    }
  });

  /* ---------- Next and saved views ---------- */

  function resetNext() {
    state.nextBusy = false;
    nextBtn.disabled = false;
    nextBtn.classList.remove("is-loading");
    nextBtn.removeAttribute("aria-busy");
    nextLabel.textContent = "Next: morning lock";
    nextLive.textContent = "";
  }

  function fillDone() {
    const persona = PERSONAS[state.persona];
    const spec = STRICT[state.strict];
    doneSummary.textContent = persona.name + ". Strictness " + state.strict + ". Pass opens after " + spec.wait + " seconds.";
    doneReply.textContent = persona.reply;
    doneVoice.textContent = persona.name;
    doneStrict.textContent = state.strict + " / 5 \u00b7 " + spec.label;
    doneStamp.innerHTML = "READY<br>" + persona.name.toUpperCase();
    updateWho();
  }

  function showDone() {
    window.clearTimeout(nextTimer);
    const persona = PERSONAS[state.persona];
    const spec = STRICT[state.strict];
    resetNext();
    closePop(false);
    state.view = "done";
    fillDone();
    setupView.hidden = true;
    doneView.hidden = false;
    doneMain.hidden = false;
    doneStep3.hidden = true;
    nextLive.textContent = "Saved. " + persona.name + ", strictness " + state.strict + ". Pass opens after " + spec.wait + " seconds.";
    window.requestAnimationFrame(() => {
      doneTitle.focus({ preventScroll: true });
    });
  }

  nextBtn.addEventListener("click", () => {
    if (state.nextBusy) return;
    closePop(false);
    state.nextBusy = true;
    nextBtn.disabled = true;
    nextBtn.classList.add("is-loading");
    nextBtn.setAttribute("aria-busy", "true");
    nextLabel.textContent = "Waking your Gatekeeper...";
    nextLive.textContent = "Waking your Gatekeeper.";
    const delay = reduced.matches ? 120 : 900;
    nextTimer = window.setTimeout(showDone, delay);
  });

  function showSetup(reset) {
    closePop(false);
    if (reset) {
      window.clearTimeout(byokTimer);
      state.byok = "ok";
      state.byokBusy = false;
      paintByok({ ok: true, loading: false, text: "Connected", button: "Test" });
      applyPersona("witty", { instant: true, announce: false });
      applyStrict(3, { silent: true, announce: false });
    }
    resetNext();
    state.view = "setup";
    doneView.hidden = true;
    replaySetupEntrance();
    setupView.hidden = false;
    doneMain.hidden = false;
    doneStep3.hidden = true;
    nextLive.textContent = "";
    window.requestAnimationFrame(() => {
      activeTile().focus({ preventScroll: true });
    });
  }

  function replaySetupEntrance() {
    /* Restart the entrance choreography when setup returns from the saved view. */
    $$(".reveal", setupView).forEach((node) => {
      node.style.animation = "none";
      void node.offsetWidth;
      node.style.animation = "";
    });
  }

  changeBtn.addEventListener("click", () => showSetup(false));
  restartBtn.addEventListener("click", () => showSetup(true));

  goMorningBtn.addEventListener("click", () => {
    doneMain.hidden = true;
    doneStep3.hidden = false;
    window.requestAnimationFrame(() => {
      step3Title.focus({ preventScroll: true });
    });
  });

  backSavedBtn.addEventListener("click", () => {
    doneStep3.hidden = true;
    doneMain.hidden = false;
    window.requestAnimationFrame(() => {
      doneTitle.focus({ preventScroll: true });
    });
  });

  /* ---------- Initial paint ---------- */

  applyPersona("witty", { instant: true, announce: false });
  applyStrict(3, { silent: true, announce: false });
  paintByok({ ok: true, loading: false, text: "Connected", button: "Test" });
})();

/* ---------- Shared mockup switcher keys ---------- */

(() => {
  const prev = "../05-weekly-ledger/index.html";
  const next = "../07-pass-card/index.html";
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
