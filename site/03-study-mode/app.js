(() => {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const pad = (n) => String(n).padStart(2, "0");
  const clock = (sec) => `${Math.floor(sec / 60)}:${pad(Math.floor(sec % 60))}`;
  const stamp = (sec) => `${pad(Math.floor(sec / 60))}:${pad(Math.floor(sec % 60))}`;

  const TOTAL = 558;
  const SCENE_B = 134;
  const SPEEDS = [1, 1.25, 1.5];
  const HIDDEN_ITEMS = { home: 14, shorts: 6, recs: 12 };

  const TOPICS = {
    organic: {
      allowed: [
        { title: "SN1 vs SN2: What Actually Decides the Mechanism", meta: "Chem Notebook · 9:18 · now playing", current: true },
        { title: "Carbocation Rearrangements, Drawn Out", meta: "Chem Notebook · 7:42" },
        { title: "Choosing the Solvent: Protic vs Aprotic", meta: "Lab Notes · 6:05" }
      ],
      hidden: 5
    },
    kinetics: {
      allowed: [
        { title: "Rate Laws Without the Panic", meta: "Chem Notebook · 8:10" },
        { title: "Activation Energy, One Graph at a Time", meta: "Lab Notes · 5:54" }
      ],
      hidden: 4
    },
    thermo: {
      allowed: [],
      hidden: 6
    }
  };
  const HIDDEN_POOL = [
    "I tried SN2 for 24 hours",
    "My 5am study routine (honest)",
    "This one trick saved my exam",
    "POV: you forgot the leaving group",
    "Ranking every chemistry teacher",
    "Why I quit flashcards (again)"
  ];

  const body = document.body;
  const searchForm = $("#searchForm");
  const searchInput = $("#searchInput");
  const studyToggle = $("#studyToggle");
  const studyPillText = $("#studyPillText");

  const player = $("#player");
  const bigPlay = $("#bigPlay");
  const playBtn = $("#playBtn");
  const timeDisplay = $("#timeDisplay");
  const seek = $("#seek");
  const chapterTag = $("#chapterTag");
  const speedBtn = $("#speedBtn");

  const likeBtn = $("#likeBtn");
  const likeCount = $("#likeCount");
  const saveBtn = $("#saveBtn");
  const saveLabel = $("#saveLabel");
  const shareBtn = $("#shareBtn");
  const actionNote = $("#actionNote");

  const descToggle = $("#descToggle");
  const descMore = $("#descMore");

  const shortsHidden = $("#shortsHidden");
  const shortsShelf = $("#shortsShelf");
  const offNote = $("#offNote");
  const ruleCount = $("#ruleCount");
  const hiddenCount = $("#hiddenCount");
  const rulesNote = $("#rulesNote");
  const ruleSwitches = $$(".switch[data-rule]");
  const recsStack = $("#recsStack");

  const topicSection = $("#topicSection");
  const topicCount = $("#topicCount");
  const queryEcho = $("#queryEcho");
  const searchStatus = $("#searchStatus");
  const topicChips = $$(".chip[data-topic]");
  const allowedList = $("#allowedList");
  const emptyFilter = $("#emptyFilter");
  const clearFilter = $("#clearFilter");
  const hiddenToggle = $("#hiddenToggle");
  const hiddenToggleLabel = $("#hiddenToggleLabel");
  const hiddenWrap = $("#hiddenWrap");
  const hiddenList = $("#hiddenList");

  const noteInput = $("#noteInput");
  const addNote = $("#addNote");
  const noteCount = $("#noteCount");
  const notesList = $("#notesList");

  const state = {
    current: 102,
    playing: false,
    speedIdx: 0,
    raf: 0,
    lastTs: 0,
    lastSecond: -1,
    lastStamp: "",
    studyOn: true,
    rules: { home: true, shorts: true, recs: true },
    topic: "organic",
    hiddenOpen: false,
    liked: false,
    saved: false,
    notes: [
      { t: 42, text: "Backside attack means Walden inversion." },
      { t: 190, text: "Tertiary halides lean SN1. Check the carbon first." }
    ]
  };

  const noteTimers = new WeakMap();
  function showNote(text, duration = 3000) {
    window.clearTimeout(noteTimers.get(actionNote));
    actionNote.textContent = text;
    actionNote.classList.add("is-on");
    if (duration > 0) {
      noteTimers.set(actionNote, window.setTimeout(() => actionNote.classList.remove("is-on"), duration));
    }
  }

  /* ---------- Player ---------- */
  function updatePlayer(force = false) {
    const t = Math.max(0, Math.min(TOTAL, state.current));
    state.current = t;
    const pct = (t / TOTAL) * 100;
    seek.value = String(Math.floor(t));
    seek.style.setProperty("--p", `${pct.toFixed(2)}%`);
    const sec = Math.floor(t);
    if (force || sec !== state.lastSecond) {
      state.lastSecond = sec;
      timeDisplay.textContent = `${clock(t)} / ${clock(TOTAL)}`;
      seek.setAttribute("aria-valuetext", `${clock(t)} of ${clock(TOTAL)}`);
      const st = stamp(t);
      if (st !== state.lastStamp) {
        state.lastStamp = st;
        addNote.textContent = `Add note at ${st}`;
      }
    }
    const isB = t >= SCENE_B;
    const wasB = player.classList.contains("is-b");
    if (isB !== wasB || force) {
      player.classList.toggle("is-b", isB);
      chapterTag.textContent = isB ? "SN1" : "SN2";
    }
  }

  function frame(ts) {
    if (!state.playing) return;
    if (!state.lastTs) state.lastTs = ts;
    const dt = Math.min(0.1, (ts - state.lastTs) / 1000);
    state.lastTs = ts;
    state.current += dt * SPEEDS[state.speedIdx];
    if (state.current >= TOTAL) {
      state.current = TOTAL;
      updatePlayer(true);
      setPlaying(false);
      showNote("Clip ended. Two notes are waiting below.", 3200);
      return;
    }
    updatePlayer();
    state.raf = requestAnimationFrame(frame);
  }

  function setPlaying(next) {
    if (next && state.current >= TOTAL) state.current = 0;
    state.playing = next;
    player.classList.toggle("is-playing", next);
    const label = next ? "Pause video" : "Play video";
    playBtn.setAttribute("aria-label", label);
    bigPlay.setAttribute("aria-label", label);
    cancelAnimationFrame(state.raf);
    if (next) {
      state.lastTs = 0;
      state.raf = requestAnimationFrame(frame);
    }
    updatePlayer(true);
  }

  function togglePlay() {
    setPlaying(!state.playing);
  }
  bigPlay.addEventListener("click", togglePlay);
  playBtn.addEventListener("click", togglePlay);

  seek.addEventListener("input", () => {
    state.current = Number(seek.value);
    state.lastTs = 0;
    updatePlayer(true);
  });

  speedBtn.addEventListener("click", () => {
    state.speedIdx = (state.speedIdx + 1) % SPEEDS.length;
    const rate = SPEEDS[state.speedIdx];
    speedBtn.textContent = `${rate}x`;
    speedBtn.setAttribute("aria-label", `Playback speed, ${rate}x`);
    showNote(`Playback set to ${rate}x for this demo.`, 1800);
  });

  /* ---------- Like, save, share ---------- */
  likeBtn.addEventListener("click", () => {
    state.liked = !state.liked;
    likeBtn.setAttribute("aria-pressed", String(state.liked));
    likeCount.textContent = state.liked ? "1.3K" : "1.2K";
    showNote(state.liked ? "Saved to your liked videos." : "Removed from liked videos.", 2000);
  });

  saveBtn.addEventListener("click", () => {
    state.saved = !state.saved;
    saveBtn.setAttribute("aria-pressed", String(state.saved));
    saveLabel.textContent = state.saved ? "Saved" : "Save";
    showNote(state.saved ? "Saved to Organic chemistry." : "Removed from your saved list.", 2200);
  });

  shareBtn.addEventListener("click", () => {
    const done = (ok) => showNote(ok ? "Link copied. One tab, no rabbit hole." : "Share link ready.", 2400);
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText("https://youtube.com/watch?v=sn1-sn2-mechanism").then(() => done(true)).catch(() => done(false));
    } else {
      done(false);
    }
  });

  /* ---------- Description ---------- */
  descToggle.addEventListener("click", () => {
    const expanded = descToggle.getAttribute("aria-expanded") === "true";
    descToggle.setAttribute("aria-expanded", String(!expanded));
    descToggle.textContent = expanded ? "Show more" : "Show less";
    descMore.classList.toggle("is-open", !expanded);
  });

  /* ---------- Study mode rules ---------- */
  function syncVisibility() {
    const showShorts = !state.studyOn || !state.rules.shorts;
    const showRecs = !state.studyOn || !state.rules.recs;

    shortsShelf.classList.toggle("is-visible", showShorts);
    shortsShelf.setAttribute("aria-hidden", String(!showShorts));
    shortsHidden.classList.toggle("is-hidden", showShorts);

    recsStack.classList.toggle("is-visible", showRecs);
    recsStack.setAttribute("aria-hidden", String(!showRecs));

    const onCount = Object.values(state.rules).filter(Boolean).length;
    ruleCount.textContent = state.studyOn ? `${onCount} rules on` : "Paused";
    const hiddenTotal = state.studyOn
      ? Object.keys(state.rules).reduce((sum, key) => sum + (state.rules[key] ? HIDDEN_ITEMS[key] : 0), 0)
      : 0;
    hiddenCount.textContent = `${hiddenTotal} items hidden`;

    let noteText;
    if (!state.studyOn) {
      noteText = "Rules are paused for this tab. Turn Study mode on to hide them again.";
    } else {
      const bits = [];
      if (!state.rules.shorts) bits.push("Shorts shelf is showing below the video.");
      if (!state.rules.recs) bits.push("Recommendations are showing.");
      if (!state.rules.home) bits.push("Home feed will show on your next visit.");
      noteText = bits.length ? bits.join(" ") : `${hiddenTotal} items hidden on this page. Nothing leaves your browser.`;
    }
    rulesNote.textContent = noteText;
    offNote.hidden = state.studyOn;
    body.classList.toggle("is-study-off", !state.studyOn);
  }

  function setStudyMode(on, announce = true) {
    state.studyOn = on;
    studyToggle.classList.toggle("is-on", on);
    studyToggle.setAttribute("aria-pressed", String(on));
    studyPillText.textContent = on ? "Study mode" : "Study mode off";
    syncVisibility();
    if (announce) {
      showNote(on ? "Study mode back on. Search and watch only." : "Off for this tab. Hall Pass is still on.", 3200);
    }
  }

  studyToggle.addEventListener("click", () => setStudyMode(!state.studyOn));

  ruleSwitches.forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.rule;
      state.rules[key] = !state.rules[key];
      btn.classList.toggle("is-on", state.rules[key]);
      btn.setAttribute("aria-checked", String(state.rules[key]));
      syncVisibility();
    });
  });

  /* ---------- Local topic filter ---------- */
  function renderHidden() {
    const data = TOPICS[state.topic];
    hiddenToggleLabel.textContent = state.hiddenOpen
      ? `Hide ${data.hidden} hidden results`
      : `Show ${data.hidden} hidden results`;
    hiddenToggle.setAttribute("aria-expanded", String(state.hiddenOpen));
    hiddenWrap.classList.toggle("is-open", state.hiddenOpen);
    hiddenList.innerHTML = "";
    if (!state.hiddenOpen) return;
    HIDDEN_POOL.slice(0, data.hidden).forEach((title) => {
      const li = document.createElement("li");
      li.className = "hidden-item";
      const x = document.createElement("span");
      x.className = "x";
      x.setAttribute("aria-hidden", "true");
      x.textContent = "x";
      const span = document.createElement("span");
      span.textContent = title;
      li.append(x, span);
      hiddenList.append(li);
    });
  }

  function renderTopic() {
    const data = TOPICS[state.topic];
    topicChips.forEach((chip) => {
      const active = chip.dataset.topic === state.topic;
      chip.classList.toggle("is-active", active);
      chip.setAttribute("aria-pressed", String(active));
    });
    topicCount.textContent = `${data.allowed.length} pass`;

    allowedList.innerHTML = "";
    if (data.allowed.length === 0) {
      allowedList.hidden = true;
      emptyFilter.hidden = false;
    } else {
      allowedList.hidden = false;
      emptyFilter.hidden = true;
      data.allowed.forEach((item, i) => {
        const li = document.createElement("li");
        li.className = `allowed-item${item.current ? " is-current" : ""}`;
        li.style.setProperty("--i", String(i));
        const no = document.createElement("span");
        no.className = "allowed-no";
        no.textContent = pad(i + 1);
        const bodyWrap = document.createElement("div");
        bodyWrap.className = "allowed-body";
        const strong = document.createElement("strong");
        strong.textContent = item.title;
        if (item.current) {
          const badge = document.createElement("span");
          badge.className = "allowed-now";
          badge.textContent = "Now playing";
          strong.append(badge);
        }
        const meta = document.createElement("span");
        meta.textContent = item.meta;
        bodyWrap.append(strong, meta);
        li.append(no, bodyWrap);
        allowedList.append(li);
      });
    }
    // collapse the hidden disclosure on topic change
    state.hiddenOpen = false;
    renderHidden();
  }

  function setTopic(key, announce = false) {
    if (!TOPICS[key]) return;
    state.topic = key;
    renderTopic();
    if (announce) {
      searchStatus.textContent = "";
      showNote(key === "thermo"
        ? "Thermodynamics has nothing in this tab. The empty state shows how to clear it."
        : `Topic filter set to ${key === "organic" ? "Organic chemistry" : "Kinetics"}.`, 2800);
    }
  }
  topicChips.forEach((chip) => {
    chip.addEventListener("click", () => setTopic(chip.dataset.topic, true));
  });

  clearFilter.addEventListener("click", () => {
    setTopic("organic", false);
    searchStatus.textContent = "Cleared";
    showNote("Filter cleared. Organic chemistry results are back.", 2600);
    const organicChip = topicChips.find((c) => c.dataset.topic === "organic");
    if (organicChip) organicChip.focus({ preventScroll: true });
  });

  hiddenToggle.addEventListener("click", () => {
    state.hiddenOpen = !state.hiddenOpen;
    renderHidden();
  });

  searchForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const q = searchInput.value.trim();
    if (!q) {
      searchForm.classList.add("is-invalid");
      searchInput.setAttribute("aria-invalid", "true");
      searchStatus.textContent = "Type a topic first";
      searchInput.focus();
      return;
    }
    searchForm.classList.remove("is-invalid");
    searchInput.removeAttribute("aria-invalid");
    if (searchForm.classList.contains("is-loading")) return;
    searchForm.classList.add("is-loading");
    searchStatus.textContent = "Filtering...";
    window.setTimeout(() => {
      searchForm.classList.remove("is-loading");
      const low = q.toLowerCase();
      let next = state.topic;
      if (/thermo|enthalpy|entropy/.test(low)) next = "thermo";
      else if (/kinetic|rate law|order/.test(low)) next = "kinetics";
      else if (/organic|sn1|sn2|mechan|substitut|solvent|carbocation/.test(low)) next = "organic";
      queryEcho.textContent = q;
      state.topic = next;
      renderTopic();
      const count = TOPICS[next].allowed.length;
      searchStatus.textContent = count ? `${count} pass` : "0 pass";
      topicSection.classList.remove("is-fresh");
      void topicSection.offsetWidth;
      topicSection.classList.add("is-fresh");
      window.setTimeout(() => topicSection.classList.remove("is-fresh"), 700);
      showNote(count
        ? `Search kept local. ${count} results pass the topic filter.`
        : "Search kept local. Nothing passes this topic filter.", 3400);
    }, 520);
  });
  searchInput.addEventListener("input", () => {
    searchForm.classList.remove("is-invalid");
    searchInput.removeAttribute("aria-invalid");
  });

  /* ---------- Notes ---------- */
  function renderNotes(newIndex = -1) {
    noteCount.textContent = `${state.notes.length} notes`;
    notesList.innerHTML = "";
    state.notes.forEach((note, i) => {
      const li = document.createElement("li");
      li.className = `note-item${i === newIndex ? " is-new" : ""}`;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "note-time";
      btn.dataset.seek = String(note.t);
      btn.setAttribute("aria-label", `Jump to ${stamp(note.t)}`);
      btn.textContent = stamp(note.t);
      const p = document.createElement("p");
      p.className = "note-text";
      p.textContent = note.text;
      li.append(btn, p);
      notesList.append(li);
    });
  }

  notesList.addEventListener("click", (e) => {
    const btn = e.target.closest(".note-time");
    if (!btn) return;
    const t = Number(btn.dataset.seek);
    if (!Number.isFinite(t)) return;
    state.current = t;
    state.lastTs = 0;
    updatePlayer(true);
    showNote(`Jumped to ${stamp(t)}.`, 1800);
  });

  function addNoteFromInput() {
    const text = noteInput.value.trim();
    if (!text) {
      noteInput.classList.remove("is-empty");
      void noteInput.offsetWidth;
      noteInput.classList.add("is-empty");
      noteInput.placeholder = "Write the note first";
      noteInput.focus();
      window.setTimeout(() => {
        noteInput.classList.remove("is-empty");
        noteInput.placeholder = "What should future you remember?";
      }, 1800);
      return;
    }
    const t = Math.floor(state.current);
    state.notes.push({ t, text });
    renderNotes(state.notes.length - 1);
    noteInput.value = "";
    noteInput.focus();
    showNote(`Note saved at ${stamp(t)}. Click its timestamp to come back.`, 2800);
  }
  addNote.addEventListener("click", addNoteFromInput);
  noteInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addNoteFromInput();
    }
  });

  /* Boot */
  renderTopic();
  renderNotes();
  updatePlayer(true);
  syncVisibility();
})();

/* Shared switcher behavior */
(() => {
  const prev = "../02-first-light/index.html";
  const next = "../04-tray-panel/index.html";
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
