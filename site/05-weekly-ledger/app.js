(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const DAYS_SHORT = ["Wed", "Thu", "Fri", "Sat", "Sun", "Mon", "Tue"];
  const DAYS_LONG = ["Wednesday", "Thursday", "Friday", "Saturday", "Sunday", "Monday", "Tuesday"];

  const DATA = {
    this: {
      brandTag: "W52",
      weekLabel: "Week 52",
      dateRange: "23 to 29 Dec",
      dates: ["23", "24", "25", "26", "27", "28", "29"],
      todayIndex: 6,
      minutes: [55, 125, 80, 35, 30, 130, 105],
      blocks: [2, 4, 3, 1, 2, 2, 3],
      notes: [
        "One German block before lunch.",
        "Physics and TOK, back to back.",
        "A clean morning, then the day was yours.",
        "A short Saturday. Both slips came after 21:15.",
        "The low point. One pass at 16:05.",
        "Two long Math blocks carry the week.",
        "Today. Math HL, Paper 2 is still running."
      ],
      slips: [0, 1, 0, 2, 1, 1, 1],
      after: [0, 1, 0, 1, 0, 1, 1],
      before: [0, 0, 0, 1, 1, 0, 0],
      slipAfterLabel: "4 of 6",
      slipAfterCount: 4,
      slipBody: "That is the hour the bedtime lock is meant to catch. It starts at 21:30, so the door is still open for the hardest fifteen minutes.",
      passSlots: [0, 0, -1, 2, 0, 0, -1],
      passEntries: [
        { date: "Mon 28", time: "17:20", site: "Instagram", note: "Sent the Math slides to the class group" },
        { date: "Sun 27", time: "16:05", site: "YouTube", note: "Organic chemistry recap before dinner" },
        { date: "Sat 26", time: "21:32", site: "Instagram", note: "Class group check, then out" },
        { date: "Thu 24", time: "16:10", site: "YouTube", note: "SN1 and SN2 mechanism video" },
        { date: "Wed 23", time: "14:05", site: "Instagram", note: "Photos from the Berlin trip" }
      ],
      passTitle: "5 of 21 used",
      subjectTitle: "By subject, this week",
      subjectRange: "23 to 29 Dec",
      subjects: [
        { name: "Math", mins: 215 },
        { name: "Physics", mins: 130 },
        { name: "German", mins: 80 },
        { name: "TOK", mins: 75 },
        { name: "Other", mins: 60 }
      ],
      actionCopy: "4 of 6 slips came after 21:15. A lock at 21:15 meets the hardest hour on time.",
      delta: { dir: "up", chip: "+1h 30m", text: "more focus than last week" },
      heroNote: "Two long Math blocks on Monday did most of the heavy lifting. Sunday was the quietest day at 30 minutes.",
      read: [
        "<b>Monday carries the week:</b> 2h 10m, with two long Math blocks.",
        "<b>Sunday is the low point</b> at 30m. A slow day is still part of the picture.",
        "<b>4 of 6 slips</b> landed after 21:15. The bedtime lock starts at 21:30."
      ]
    },
    last: {
      brandTag: "W51",
      weekLabel: "Week 51",
      dateRange: "16 to 22 Dec",
      dates: ["16", "17", "18", "19", "20", "21", "22"],
      todayIndex: -1,
      minutes: [40, 60, 90, 35, 45, 110, 90],
      blocks: [1, 2, 3, 1, 2, 4, 3],
      notes: [
        "A late start. One block before lunch.",
        "Two blocks and one pass after dinner.",
        "Two slips, both after 21:15.",
        "A short Saturday. One block, one slip.",
        "One pass, then the laptop closed.",
        "The longest day of a light week.",
        "A steady finish with three blocks."
      ],
      slips: [1, 1, 2, 1, 1, 2, 1],
      after: [1, 1, 1, 1, 0, 1, 1],
      before: [0, 0, 1, 0, 1, 1, 0],
      slipAfterLabel: "6 of 9",
      slipAfterCount: 6,
      slipBody: "The bedtime lock started at 21:30 last week too. The late slips cluster in the same hour, which is why the next test moves the lock earlier.",
      passSlots: [-1, -1, -1, 2, 0, 1, 0],
      passEntries: [
        { date: "Tue 22", time: "19:55", site: "YouTube", note: "Physics past paper walkthrough" },
        { date: "Mon 21", time: "20:05", site: "Instagram", note: "Class group check after dinner" },
        { date: "Sun 20", time: "15:25", site: "YouTube", note: "Organic chemistry recap" },
        { date: "Sat 19", time: "22:10", site: "Instagram", note: "Match clips with Rohan" }
      ],
      passTitle: "4 of 21 used",
      subjectTitle: "By subject, last week",
      subjectRange: "16 to 22 Dec",
      subjects: [
        { name: "Math", mins: 170 },
        { name: "Physics", mins: 110 },
        { name: "German", mins: 65 },
        { name: "TOK", mins: 60 },
        { name: "Other", mins: 65 }
      ],
      actionCopy: "6 of 9 slips came after 21:15. Moving the lock 15 minutes earlier is the next test.",
      delta: { dir: "down", chip: "-50m", text: "less focus than this week" },
      heroNote: "A lighter week, carried by one 110 minute Monday and a 90 minute Friday. No day crossed two hours.",
      read: [
        "<b>Monday leads at 1h 50m.</b> Nothing else reaches 1h 30m.",
        "<b>Saturday sits at 35m,</b> the low point of the week.",
        "<b>6 of 9 slips</b> came after 21:15. The 21:30 lock was still too late."
      ]
    }
  };

  const state = {
    range: "this",
    selected: 6,
    passesExpanded: false,
    lockState: "idle",
    token: 0,
    numToken: 0,
    totalShown: 0,
    actionTimer: 0
  };

  const els = {
    totalValue: $("totalValue"),
    deltaLine: $("deltaLine"),
    heroNote: $("heroNote"),
    metaFocus: $("metaFocus"),
    metaSlips: $("metaSlips"),
    metaPasses: $("metaPasses"),
    metaLow: $("metaLow"),
    rangeStatus: $("rangeStatus"),
    weekLabel: $("weekLabel"),
    brandTag: $("brandTag"),
    dateRange: $("dateRange"),
    rangeThis: $("rangeThis"),
    rangeLast: $("rangeLast"),
    focusChart: $("focusChart"),
    focusBars: $("focusBars"),
    chartTip: $("chartTip"),
    dayDetail: $("dayDetail"),
    contribGrid: $("contribGrid"),
    contribTotal: $("contribTotal"),
    contribNote: $("contribNote"),
    readList: $("readList"),
    slipTotal: $("slipTotal"),
    slipAfter: $("slipAfter"),
    slipBody: $("slipBody"),
    slipChart: $("slipChart"),
    slipAxis: $("slipAxis"),
    actionPanel: $("actionPanel"),
    actionTitle: $("actionTitle"),
    actionCopy: $("actionCopy"),
    actionStatus: $("actionStatus"),
    moveLockBtn: $("moveLockBtn"),
    actionLoading: $("actionLoading"),
    actionSuccess: $("actionSuccess"),
    undoLockBtn: $("undoLockBtn"),
    lockCurrent: $("lockCurrent"),
    lockSaved: $("lockSaved"),
    passesTitle: $("passesTitle"),
    passCalendar: $("passCalendar"),
    passList: $("passList"),
    morePassesBtn: $("morePassesBtn"),
    subjectTitle: $("subjectTitle"),
    subjectRange: $("subjectRange"),
    subjectTable: $("subjectTable"),
    subjectTotal: $("subjectTotal")
  };

  const data = () => DATA[state.range];

  function formatHM(totalMins) {
    const safe = Math.max(0, Math.round(totalMins));
    const h = Math.floor(safe / 60);
    const m = safe % 60;
    if (h === 0) return m + "m";
    return h + "h " + String(m).padStart(2, "0") + "m";
  }

  function formatShort(totalMins) {
    const h = Math.floor(totalMins / 60);
    const m = totalMins % 60;
    if (h === 0) return m + "m";
    return h + "h " + String(m).padStart(2, "0");
  }

  function sum(list) {
    return list.reduce((a, b) => a + b, 0);
  }

  function cancelAnimations(el) {
    if (el && typeof el.getAnimations === "function") {
      el.getAnimations().forEach((a) => a.cancel());
    }
  }

  function passCount(list) {
    return list.filter((n) => n >= 0).length;
  }

  function lowDay(d) {
    let idx = 0;
    d.minutes.forEach((m, i) => { if (m < d.minutes[idx]) idx = i; });
    return { idx, label: DAYS_SHORT[idx] + ", " + formatHM(d.minutes[idx]) };
  }

  function escapeText(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* Number roll for the hero total */
  function animateTotal(from, to, el, duration) {
    const token = ++state.numToken;
    if (reduceMotion || from === to) {
      state.totalShown = to;
      el.textContent = formatHM(to);
      return;
    }
    el.textContent = formatHM(from);
    const start = performance.now();
    const diff = to - from;
    const dur = duration || 640;
    const ease = (t) => 1 - Math.pow(1 - t, 4);
    const step = (now) => {
      if (token !== state.numToken) return;
      const p = Math.min(1, (now - start) / dur);
      const value = Math.round(from + diff * ease(p));
      state.totalShown = value;
      el.textContent = formatHM(value);
      if (p < 1) window.requestAnimationFrame(step);
      else {
        state.totalShown = to;
        el.textContent = formatHM(to);
      }
    };
    window.requestAnimationFrame(step);
  }

  /* Focus bars */
  function rebuildBars(d) {
    els.focusBars.innerHTML = "";
    d.minutes.forEach((m, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "day-bar";
      btn.dataset.day = String(i);
      btn.style.setProperty("--h", ((m / 150) * 100).toFixed(2));
      btn.setAttribute(
        "aria-label",
        DAYS_SHORT[i] + " " + d.dates[i] + " Dec: " + formatHM(m) + " focused, " +
        d.blocks[i] + " blocks, " + d.slips[i] + " " + (d.slips[i] === 1 ? "slip" : "slips") +
        (i === d.todayIndex ? ". Today." : ".")
      );
      btn.innerHTML =
        '<span class="bar-track">' +
          '<span class="bar-fill"></span>' +
          '<span class="bar-val">' + formatShort(m) + "</span>" +
        "</span>" +
        '<span class="bar-label"><b>' + DAYS_SHORT[i] + "</b><span>" + d.dates[i] + "</span></span>";

      btn.addEventListener("pointerenter", () => {
        selectDay(i);
        showTip(btn, i);
      });
      btn.addEventListener("pointerleave", hideTip);
      btn.addEventListener("focus", () => {
        selectDay(i);
        showTip(btn, i);
      });
      btn.addEventListener("blur", hideTip);
      btn.addEventListener("click", () => {
        selectDay(i);
        showTip(btn, i);
      });
      els.focusBars.appendChild(btn);
    });
  }

  function animateBarsIn(leadDelay) {
    const d = data();
    const offs = [210, 290, 360, 430, 520, 0, 130];
    els.focusBars.querySelectorAll(".bar-fill").forEach((fill, i) => {
      cancelAnimations(fill);
      if (reduceMotion) {
        fill.style.transform = "none";
        return;
      }
      const dur = Math.round(300 + Math.min(d.minutes[i], 150) * 1.7);
      fill.animate(
        [{ transform: "scaleY(0)" }, { transform: "scaleY(1)" }],
        {
          duration: dur,
          delay: (leadDelay || 0) + offs[i],
          easing: "cubic-bezier(.22,1,.36,1)",
          fill: "backwards"
        }
      );
    });
  }

  function selectDay(index, options) {
    const d = data();
    const max = d.minutes.length - 1;
    const idx = Math.max(0, Math.min(max, index));
    state.selected = idx;

    els.focusBars.querySelectorAll(".day-bar").forEach((bar, i) => {
      const isToday = d.todayIndex === i;
      bar.classList.toggle("is-selected", i === idx);
      bar.classList.toggle("is-today", isToday);
    });

    const isToday = d.todayIndex === idx;
    const slipWord = d.slips[idx] === 1 ? "slip" : "slips";
    const blockWord = d.blocks[idx] === 1 ? "block" : "blocks";
    els.dayDetail.innerHTML =
      "<b>" + DAYS_SHORT[idx] + " " + d.dates[idx] + " Dec" + (isToday ? " · Today" : "") + "</b>" +
      '<span class="dd-stats">' + formatHM(d.minutes[idx]) + " focused · " + d.blocks[idx] + " " + blockWord + " · " + d.slips[idx] + " " + slipWord + "</span>" +
      '<span class="dd-note">' + escapeText(d.notes[idx]) + "</span>";

    if (!options || !options.silent) {
      els.dayDetail.classList.remove("is-swapping");
      void els.dayDetail.offsetWidth;
      els.dayDetail.classList.add("is-swapping");
    }
  }

  function showTip(btn, index) {
    const d = data();
    els.chartTip.textContent =
      DAYS_SHORT[index] + " " + d.dates[index] + " · " + formatHM(d.minutes[index]) +
      " · " + d.blocks[index] + (d.blocks[index] === 1 ? " block" : " blocks") +
      (d.todayIndex === index ? " · Today" : "");
    els.chartTip.classList.add("is-visible");

    const chartRect = els.focusChart.getBoundingClientRect();
    const barRect = btn.getBoundingClientRect();
    const fillRect = btn.querySelector(".bar-fill").getBoundingClientRect();
    const tipWidth = els.chartTip.offsetWidth || 150;
    const tipHeight = els.chartTip.offsetHeight || 24;
    const centerX = barRect.left + barRect.width / 2 - chartRect.left;
    const half = tipWidth / 2;
    const x = Math.max(half + 5, Math.min(chartRect.width - half - 5, centerX));
    const y = Math.max(0, fillRect.top - chartRect.top - tipHeight - 7);
    els.chartTip.style.left = x + "px";
    els.chartTip.style.top = y + "px";
  }

  function hideTip() {
    els.chartTip.classList.remove("is-visible");
  }

  els.focusBars.addEventListener("keydown", (event) => {
    const keys = ["ArrowLeft", "ArrowRight", "Home", "End"];
    if (!keys.includes(event.key)) return;
    const current = document.activeElement && document.activeElement.closest ? document.activeElement.closest(".day-bar") : null;
    if (!current) return;
    event.preventDefault();
    let idx = Number(current.dataset.day);
    if (event.key === "ArrowLeft") idx = (idx + 6) % 7;
    if (event.key === "ArrowRight") idx = (idx + 1) % 7;
    if (event.key === "Home") idx = 0;
    if (event.key === "End") idx = 6;
    const next = els.focusBars.querySelector('.day-bar[data-day="' + idx + '"]');
    if (next) next.focus();
  });

  /* Contribution grid */
  function paintContrib(d) {
    els.contribGrid.innerHTML = "";
    let totalBlocks = 0;
    d.minutes.forEach((m, i) => {
      const full = Math.floor(m / 15);
      const rem = m % 15;
      const row = document.createElement("div");
      row.className = "contrib-row" + (i === d.todayIndex ? " is-today" : "");

      const day = document.createElement("span");
      day.className = "contrib-day";
      day.textContent = DAYS_SHORT[i];

      const cells = document.createElement("div");
      cells.className = "contrib-cells";
      for (let c = 0; c < 9; c += 1) {
        const cell = document.createElement("i");
        if (c < full) {
          cell.className = "cell is-full";
          cell.title = DAYS_LONG[i] + " " + d.dates[i] + " Dec: 15 minute block";
        } else if (c === full && rem > 0) {
          cell.className = "cell is-part";
          cell.title = DAYS_LONG[i] + " " + d.dates[i] + " Dec: started block, " + rem + " of 15 minutes";
        } else {
          cell.className = "cell";
        }
        cells.appendChild(cell);
      }
      totalBlocks += full + (rem > 0 ? 1 : 0);
      row.appendChild(day);
      row.appendChild(cells);
      els.contribGrid.appendChild(row);
    });

    els.contribTotal.textContent = totalBlocks + " blocks";
    let longest = 0;
    d.minutes.forEach((m, i) => { if (m > d.minutes[longest]) longest = i; });
    els.contribNote.textContent = "Longest: " + DAYS_SHORT[longest] + ", " + formatHM(d.minutes[longest]);
  }

  /* Plain read */
  function paintRead(d) {
    els.readList.innerHTML = "";
    d.read.forEach((html, i) => {
      const li = document.createElement("li");
      li.innerHTML = '<span class="read-num">0' + (i + 1) + '</span><p>' + html + "</p>";
      els.readList.appendChild(li);
    });
  }

  /* Slips */
  function paintSlips(d) {
    const totalSlips = sum(d.slips);
    els.slipTotal.textContent = String(totalSlips);
    els.slipAfter.textContent = d.slipAfterLabel;
    els.slipBody.textContent = d.slipBody;

    els.slipChart.innerHTML = "";
    const unit = 26;
    d.slips.forEach((count, i) => {
      const col = document.createElement("div");
      col.className = "slip-col" + (count === 0 ? " is-zero" : "");
      const stack = document.createElement("div");
      stack.className = "slip-stack";

      const addSegs = (n, cls) => {
        for (let k = 0; k < n; k += 1) {
          const seg = document.createElement("i");
          seg.className = "slip-seg " + cls;
          seg.style.height = unit + "px";
          stack.appendChild(seg);
        }
      };
      addSegs(d.before[i], "is-before");
      addSegs(d.after[i], "is-after");

      const countEl = document.createElement("span");
      countEl.className = "slip-count";
      countEl.textContent = String(count);

      col.appendChild(stack);
      col.appendChild(countEl);
      els.slipChart.appendChild(col);

      if (!reduceMotion && count > 0) {
        stack.animate(
          [{ transform: "scaleY(0)" }, { transform: "scaleY(1)" }],
          {
            duration: 280 + count * 90,
            delay: 70 + i * 42,
            easing: "cubic-bezier(.22,1,.36,1)",
            fill: "backwards"
          }
        );
      }
    });

    els.slipAxis.innerHTML = "";
    d.slips.forEach((_, i) => {
      const s = document.createElement("span");
      if (i === d.todayIndex) s.className = "is-today";
      s.innerHTML = DAYS_SHORT[i] + "<b>" + d.dates[i] + "</b>";
      els.slipAxis.appendChild(s);
    });

    els.slipChart.setAttribute(
      "aria-label",
      totalSlips + " slips this period. " +
      DAYS_SHORT.map((day, i) => day + ": " + d.slips[i]).join(", ") + "."
    );
  }

  /* Passes */
  function paintPasses(d) {
    const used = passCount(d.passSlots);
    els.passesTitle.textContent = d.passTitle || (used + " of 21 used");

    els.passCalendar.innerHTML = "";
    for (let slot = 0; slot < 3; slot += 1) {
      const row = document.createElement("div");
      row.className = "pass-cal-row";
      const label = document.createElement("span");
      label.className = "pass-slot-label";
      label.textContent = String(slot + 1);
      row.appendChild(label);

      for (let day = 0; day < 7; day += 1) {
        const cell = document.createElement("span");
        const isUsed = d.passSlots[day] === slot;
        cell.className = "pass-cell" + (isUsed ? " is-used" : "");
        cell.title = DAYS_SHORT[day] + " " + d.dates[day] + " Dec, pass " + (slot + 1) + ": " + (isUsed ? "used" : "open");
        row.appendChild(cell);
      }
      els.passCalendar.appendChild(row);
    }
    els.passCalendar.setAttribute("aria-label", used + " of 21 pass slots used this period.");

    els.passList.innerHTML = "";
    const extra = Math.max(0, d.passEntries.length - 3);
    d.passEntries.forEach((entry, i) => {
      const li = document.createElement("li");
      li.className = "pass-item";
      li.hidden = i >= 3 && !state.passesExpanded;
      li.innerHTML =
        '<span class="pass-when mono"><b>' + entry.date + "</b>" + entry.time + "</span>" +
        '<span class="pass-main"><b>' + entry.site + "</b><span>" + escapeText(entry.note) + "</span></span>" +
        '<span class="pass-len mono">15m</span>';
      els.passList.appendChild(li);
    });

    els.morePassesBtn.hidden = extra <= 0;
    els.morePassesBtn.setAttribute("aria-expanded", String(state.passesExpanded));
    els.morePassesBtn.textContent = state.passesExpanded ? "Show fewer" : "Show " + extra + " more";
  }

  els.morePassesBtn.addEventListener("click", () => {
    state.passesExpanded = !state.passesExpanded;
    const items = [...els.passList.querySelectorAll(".pass-item")];
    const extra = Math.max(0, items.length - 3);
    let revealIndex = 0;
    items.forEach((li, i) => {
      const shouldHide = i >= 3 && !state.passesExpanded;
      li.hidden = shouldHide;
      if (!shouldHide && i >= 3 && state.passesExpanded && !reduceMotion) {
        li.animate(
          [
            { opacity: 0, transform: "translateY(6px)" },
            { opacity: 1, transform: "translateY(0)" }
          ],
          { duration: 260, delay: revealIndex * 55, easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" }
        );
        revealIndex += 1;
      }
    });
    els.morePassesBtn.setAttribute("aria-expanded", String(state.passesExpanded));
    els.morePassesBtn.textContent = state.passesExpanded ? "Show fewer" : "Show " + extra + " more";
  });

  /* Subjects */
  function paintSubjects(d) {
    els.subjectTitle.textContent = d.subjectTitle;
    els.subjectRange.textContent = d.subjectRange;
    const total = sum(d.subjects.map((s) => s.mins));
    const max = Math.max.apply(null, d.subjects.map((s) => s.mins));
    els.subjectTable.innerHTML = "";
    d.subjects.forEach((s, i) => {
      const row = document.createElement("div");
      row.className = "subj-row";
      const pct = total > 0 ? (s.mins / max) * 100 : 0;
      row.innerHTML =
        '<span class="subj-name"><i class="subj-dot" aria-hidden="true"></i>' + s.name + "</span>" +
        '<span class="subj-bar" role="img" aria-label="' + s.name + ": " + formatHM(s.mins) + '"><i data-w="' + pct.toFixed(2) + '" style="transition-delay:' + (i * 45) + 'ms"></i></span>' +
        '<span class="subj-val">' + formatHM(s.mins) + "</span>";
      els.subjectTable.appendChild(row);
    });
    els.subjectTotal.textContent = formatHM(total) + " total";
    window.requestAnimationFrame(() => {
      els.subjectTable.querySelectorAll(".subj-bar i").forEach((bar) => {
        bar.style.width = bar.dataset.w + "%";
      });
    });
  }

  /* Action panel */
  function paintAction(focusTarget) {
    const d = data();
    const isMoved = state.lockState === "moved";
    const isLoading = state.lockState === "loading";

    els.actionPanel.classList.toggle("is-moved", isMoved);
    els.lockCurrent.textContent = "21:30";
    els.lockSaved.hidden = !isMoved;
    els.lockCurrent.style.textDecoration = isMoved ? "line-through" : "none";

    els.moveLockBtn.hidden = isLoading || isMoved;
    els.actionLoading.hidden = !isLoading;
    els.actionSuccess.hidden = !isMoved;

    if (isMoved) {
      els.actionTitle.textContent = "Bedtime lock is set to 21:15";
      els.actionCopy.textContent = "Applies tonight. Chrome and the tray will lock together at 21:15.";
    } else {
      els.actionTitle.textContent = "Move bedtime lock to 21:15";
      els.actionCopy.textContent = d.actionCopy;
    }

    if (focusTarget === "undo") {
      window.requestAnimationFrame(() => els.undoLockBtn.focus({ preventScroll: true }));
    } else if (focusTarget === "move") {
      window.requestAnimationFrame(() => els.moveLockBtn.focus({ preventScroll: true }));
    }
  }

  els.moveLockBtn.addEventListener("click", () => {
    if (state.lockState !== "idle") return;
    window.clearTimeout(state.actionTimer);
    state.lockState = "loading";
    paintAction(null);
    els.actionStatus.textContent = "Updating bedtime lock on Chrome and tray.";
    state.actionTimer = window.setTimeout(() => {
      if (state.lockState !== "loading") return;
      state.lockState = "moved";
      paintAction("undo");
      els.actionStatus.textContent = "Bedtime lock is now 21:15. Applies tonight.";
    }, reduceMotion ? 120 : 720);
  });

  els.undoLockBtn.addEventListener("click", () => {
    if (state.lockState !== "moved") return;
    window.clearTimeout(state.actionTimer);
    state.lockState = "idle";
    paintAction("move");
    els.actionStatus.textContent = "Bedtime lock returned to 21:30. Nothing changed.";
  });

  /* Header, hero, range */
  function renderDelta(d) {
    const up = d.delta.dir === "up";
    const arrow = up
      ? '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 10V2M2.4 5.6 6 2l3.6 3.6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/></svg>'
      : '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 2v8M2.4 6.4 6 10l3.6-3.6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/></svg>';
    els.deltaLine.classList.toggle("is-down", !up);
    els.deltaLine.innerHTML = '<span class="delta-chip">' + arrow + escapeText(d.delta.chip) + "</span><span>" + escapeText(d.delta.text) + "</span>";
  }

  function paintChrome(d) {
    els.weekLabel.textContent = d.weekLabel;
    els.brandTag.textContent = d.brandTag;
    els.dateRange.textContent = d.dateRange;
    els.rangeThis.classList.toggle("is-active", state.range === "this");
    els.rangeLast.classList.toggle("is-active", state.range === "last");
    els.rangeThis.setAttribute("aria-pressed", String(state.range === "this"));
    els.rangeLast.setAttribute("aria-pressed", String(state.range === "last"));
  }

  function paintHero(d) {
    const total = sum(d.minutes);
    animateTotal(state.totalShown, total, els.totalValue, 660);
    renderDelta(d);
    els.heroNote.textContent = d.heroNote;
    els.metaFocus.textContent = formatHM(total);
    els.metaSlips.textContent = String(sum(d.slips));
    els.metaPasses.textContent = passCount(d.passSlots) + " of 21";
    els.metaLow.textContent = lowDay(d).label;
  }

  function paintAll(range, options) {
    const opts = options || {};
    const d = DATA[range];
    paintChrome(d);
    paintHero(d);
    paintContrib(d);
    paintRead(d);
    paintSlips(d);
    paintPasses(d);
    paintSubjects(d);
    paintAction(null);
    rebuildBars(d);
    selectDay(state.selected, { silent: true });
    animateBarsIn(opts.leadDelay == null ? 40 : opts.leadDelay);
  }

  function announceRange() {
    const d = data();
    els.rangeStatus.textContent =
      "Showing " + d.dateRange + ": " + formatHM(sum(d.minutes)) + " focused, " +
      sum(d.slips) + " slips, " + passCount(d.passSlots) + " of 21 passes used.";
  }

  function setRange(range) {
    if (state.range === range) return;
    state.range = range;
    state.passesExpanded = false;
    const token = ++state.token;
    const d = DATA[range];

    els.rangeThis.classList.toggle("is-active", range === "this");
    els.rangeLast.classList.toggle("is-active", range === "last");
    els.rangeThis.setAttribute("aria-pressed", String(range === "this"));
    els.rangeLast.setAttribute("aria-pressed", String(range === "last"));
    els.brandTag.textContent = d.brandTag;
    els.weekLabel.textContent = d.weekLabel;
    els.dateRange.textContent = d.dateRange;
    hideTip();

    if (reduceMotion) {
      paintAll(range, { leadDelay: 0 });
      announceRange();
      return;
    }

    const fills = [...els.focusBars.querySelectorAll(".bar-fill")];
    fills.forEach((fill, i) => {
      cancelAnimations(fill);
      fill.animate(
        [{ transform: "scaleY(1)" }, { transform: "scaleY(0)" }],
        { duration: 125, delay: i * 8, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" }
      );
    });

    window.setTimeout(() => {
      if (token !== state.token) return;
      paintAll(range, { leadDelay: 30 });
      announceRange();
    }, 150);
  }

  els.rangeThis.addEventListener("click", () => setRange("this"));
  els.rangeLast.addEventListener("click", () => setRange("last"));

  /* Start */
  paintAll("this", { leadDelay: 50 });
  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => document.body.classList.add("is-loaded"));
  });

  /* Shared switcher keys */
  const prev = "../04-tray-panel/index.html";
  const next = "../06-gatekeeper-picker/index.html";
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
