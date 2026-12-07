(function () {
  const DATA = window.GAME_DATA;

  // Lightweight Web Audio sound engine (no external files)
  const AudioFX = {
    enabled: true,
    ctx: null,
    getCtx() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
      return this.ctx;
    },
    playStamp() {
      if (!this.enabled) return;
      const ctx = this.getCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);
      gain.gain.setValueAtTime(0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.13);
    },
    playWin() {
      if (!this.enabled) return;
      const ctx = this.getCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      [523.25, 659.25].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + i * 0.08);
        gain.gain.setValueAtTime(0.14, now + i * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.08);
        osc.stop(now + i * 0.08 + 0.24);
      });
    },
    playLoss() {
      if (!this.enabled) return;
      const ctx = this.getCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.linearRampToValueAtTime(125, now + 0.2);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.24);
    },
    playGavel() {
      if (!this.enabled) return;
      const ctx = this.getCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      [0, 0.22].forEach((offset) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(220, now + offset);
        osc.frequency.exponentialRampToValueAtTime(55, now + offset + 0.14);
        gain.gain.setValueAtTime(0.28, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.16);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.17);
      });
    }
  };

  const state = {
    screen: "intro", // intro | dossier | bluff | world | debates | verdict
    teams: {
      for: { name: "Сторонники", score: 0 },
      against: { name: "Противники", score: 0 }
    },
    activeTurn: "for",
    dossierIdx: 0,
    dossierDone: {},
    bluffIdx: 0,
    bluffDone: {},
    worldDone: {},
    activeCountryId: null,
    debateIdx: 0,
    debateAwarded: {},
    timer: {
      defaultSeconds: 90,
      remaining: 90,
      intervalId: null
    }
  };

  const $ = (id) => document.getElementById(id);

  const els = {
    topbar: $("topbar"),
    topNameFor: $("top-name-for"),
    topNameAgainst: $("top-name-against"),
    scoreFor: $("score-for"),
    scoreAgainst: $("score-against"),
    pillFor: $("pill-for"),
    pillAgainst: $("pill-against"),
    turnBadgeFor: $("turn-badge-for"),
    turnBadgeAgainst: $("turn-badge-against"),
    balanceFor: $("balance-for"),
    balanceAgainst: $("balance-against"),
    roundTabs: Array.from(document.querySelectorAll(".round-tab")),
    toggleSound: $("toggle-sound"),

    screens: {
      intro: $("screen-intro"),
      dossier: $("screen-dossier"),
      bluff: $("screen-bluff"),
      world: $("screen-world"),
      debates: $("screen-debates"),
      verdict: $("screen-verdict")
    },

    inputNameFor: $("input-name-for"),
    inputNameAgainst: $("input-name-against"),
    startGame: $("start-game"),

    // Round 1
    dossierProgress: $("dossier-progress"),
    dossierNumber: $("dossier-number"),
    dossierTag: $("dossier-tag"),
    dossierFacts: $("dossier-facts"),
    dossierSituation: $("dossier-situation"),
    dossierQuestion: $("dossier-question"),
    dossierStamp: $("dossier-stamp"),
    btnAllow: $("btn-allow"),
    btnDeny: $("btn-deny"),
    dossierReveal: $("dossier-reveal"),
    dossierResultTitle: $("dossier-result-title"),
    dossierLaw: $("dossier-law"),
    dossierExplanation: $("dossier-explanation"),
    dossierPrev: $("dossier-prev"),
    dossierNext: $("dossier-next"),

    // Round 2
    bluffProgress: $("bluff-progress"),
    bluffTopic: $("bluff-topic"),
    bluffStatement: $("bluff-statement"),
    btnTruth: $("btn-truth"),
    btnBluff: $("btn-bluff"),
    bluffReveal: $("bluff-reveal"),
    bluffResultTitle: $("bluff-result-title"),
    bluffLaw: $("bluff-law"),
    bluffExplanation: $("bluff-explanation"),
    bluffPrev: $("bluff-prev"),
    bluffNext: $("bluff-next"),

    // Round 3
    worldProgress: $("world-progress"),
    countriesGrid: $("countries-grid"),
    countryPanel: $("country-panel"),
    countryRegion: $("country-region"),
    countryName: $("country-name"),
    countryClose: $("country-close"),
    regimeButtons: $("regime-buttons"),
    countryReveal: $("country-reveal"),
    countryResultTitle: $("country-result-title"),
    countryTag: $("country-tag"),
    countryDetails: $("country-details"),
    worldPrev: $("world-prev"),
    worldNext: $("world-next"),

    // Round 4
    debateProgress: $("debate-progress"),
    debateCategory: $("debate-category"),
    debateTitle: $("debate-title"),
    debateScenario: $("debate-scenario"),
    roleNameFor: $("role-name-for"),
    roleNameAgainst: $("role-name-against"),
    roleTaskFor: $("role-task-for"),
    roleTaskAgainst: $("role-task-against"),
    timerDisplay: $("timer-display"),
    timerToggle: $("timer-toggle"),
    timerReset: $("timer-reset"),
    presetBtns: Array.from(document.querySelectorAll(".preset-btn")),
    awardFor: $("award-for"),
    awardDraw: $("award-draw"),
    awardAgainst: $("award-against"),
    awardStatus: $("award-status"),
    debatePrev: $("debate-prev"),
    debateNext: $("debate-next"),

    // Verdict
    verdictHeadline: $("verdict-headline"),
    verdictSummary: $("verdict-summary"),
    finalNameFor: $("final-name-for"),
    finalNameAgainst: $("final-name-against"),
    finalScoreFor: $("final-score-for"),
    finalScoreAgainst: $("final-score-against"),
    restartGame: $("restart-game")
  };

  function syncTeamNames() {
    const f = state.teams.for.name;
    const a = state.teams.against.name;
    els.topNameFor.textContent = f;
    els.topNameAgainst.textContent = a;
    els.roleNameFor.textContent = f;
    els.roleNameAgainst.textContent = a;
    els.awardFor.textContent = `+3 ${f}`;
    els.awardAgainst.textContent = `+3 ${a}`;
    els.finalNameFor.textContent = f;
    els.finalNameAgainst.textContent = a;

    document.querySelectorAll('[data-set-turn="for"]').forEach((b) => (b.textContent = f));
    document.querySelectorAll('[data-set-turn="against"]').forEach((b) => (b.textContent = a));
  }

  function updateScoreboard() {
    const sf = state.teams.for.score;
    const sa = state.teams.against.score;
    els.scoreFor.textContent = sf;
    els.scoreAgainst.textContent = sa;

    const total = sf + sa;
    const pctFor = total === 0 ? 50 : Math.max(8, Math.min(92, (sf / total) * 100));
    els.balanceFor.style.width = `${pctFor}%`;
    els.balanceAgainst.style.width = `${100 - pctFor}%`;

    const showTurn = ["dossier", "bluff", "world"].includes(state.screen);
    els.pillFor.classList.toggle("is-active", showTurn && state.activeTurn === "for");
    els.pillAgainst.classList.toggle("is-active", showTurn && state.activeTurn === "against");
    els.turnBadgeFor.hidden = !(showTurn && state.activeTurn === "for");
    els.turnBadgeAgainst.hidden = !(showTurn && state.activeTurn === "against");

    document.querySelectorAll("[data-set-turn]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.setTurn === state.activeTurn);
    });
  }

  function addScore(team, delta) {
    state.teams[team].score = Math.max(0, state.teams[team].score + delta);
    updateScoreboard();
    if (state.screen === "verdict") renderVerdict();
  }

  function switchTurn() {
    state.activeTurn = state.activeTurn === "for" ? "against" : "for";
    updateScoreboard();
  }

  function goToScreen(name) {
    stopTimer();
    state.screen = name;
    els.topbar.hidden = name === "intro";

    Object.entries(els.screens).forEach(([key, el]) => {
      el.hidden = key !== name;
    });

    els.roundTabs.forEach((tab) => {
      tab.classList.toggle("is-current", tab.dataset.goto === name);
    });

    updateScoreboard();

    if (name === "dossier") renderDossier();
    if (name === "bluff") renderBluff();
    if (name === "world") renderWorld();
    if (name === "debates") renderDebate();
    if (name === "verdict") renderVerdict();
  }

  // ---- Round 1: Dossiers & Stamps ----
  function renderDossier() {
    const d = DATA.dossiers[state.dossierIdx];
    const done = state.dossierDone[state.dossierIdx];

    els.dossierProgress.textContent = `Дело ${state.dossierIdx + 1} из ${DATA.dossiers.length}`;
    els.dossierNumber.textContent = d.number;
    els.dossierTag.textContent = d.tag;
    els.dossierFacts.innerHTML = d.facts
      .map(
        (f) => `
        <div class="fact-cell">
          <span class="fact-cell__label">${f.label}</span>
          <span class="fact-cell__value">${f.value}</span>
        </div>`
      )
      .join("");
    els.dossierSituation.textContent = d.situation;
    els.dossierQuestion.textContent = d.question;

    els.btnAllow.textContent = d.allowLabel;
    els.btnDeny.textContent = d.denyLabel;
    els.btnAllow.disabled = Boolean(done);
    els.btnDeny.disabled = Boolean(done);

    if (done) {
      els.dossierStamp.hidden = false;
      els.dossierStamp.textContent = d.stampText;
      els.dossierStamp.className =
        "stamp-overlay " + (d.correct === "allow" ? "stamp-overlay--allow" : "stamp-overlay--deny");

      els.dossierReveal.hidden = false;
      els.dossierReveal.className = "verdict-reveal " + (done.win ? "is-win" : "is-loss");
      els.dossierLaw.textContent = d.law;
      els.dossierExplanation.textContent = d.explanation;
      els.dossierResultTitle.textContent = done.win
        ? `Точно в цель! +2 балла — ${state.teams[done.team].name}`
        : `Мимо (${state.teams[done.team].name})`;
    } else {
      els.dossierStamp.hidden = true;
      els.dossierReveal.hidden = true;
    }

    els.dossierPrev.disabled = state.dossierIdx === 0;
    els.dossierNext.textContent =
      state.dossierIdx === DATA.dossiers.length - 1 ? "К раунду 2: Правда или блеф" : "Следующее дело";
  }

  function answerDossier(choice) {
    if (state.dossierDone[state.dossierIdx]) return;
    const d = DATA.dossiers[state.dossierIdx];
    const win = choice === d.correct;
    const team = state.activeTurn;
    state.dossierDone[state.dossierIdx] = { choice, win, team };

    AudioFX.playStamp();
    setTimeout(() => (win ? AudioFX.playWin() : AudioFX.playLoss()), 120);

    if (win) addScore(team, 2);
    renderDossier();
  }

  // ---- Round 2: Truth or Bluff ----
  function renderBluff() {
    const b = DATA.bluffs[state.bluffIdx];
    const done = state.bluffDone[state.bluffIdx];

    els.bluffProgress.textContent = `Факт ${state.bluffIdx + 1} из ${DATA.bluffs.length}`;
    els.bluffTopic.textContent = b.topic;
    els.bluffStatement.textContent = `«${b.statement}»`;

    els.btnTruth.disabled = Boolean(done);
    els.btnBluff.disabled = Boolean(done);

    if (done) {
      els.bluffReveal.hidden = false;
      els.bluffReveal.className = "verdict-reveal " + (done.win ? "is-win" : "is-loss");
      els.bluffLaw.textContent = b.law;
      els.bluffExplanation.textContent = b.explanation;
      els.bluffResultTitle.textContent = done.win
        ? `Угадали! +2 балла — ${state.teams[done.team].name}`
        : `Попались! (${state.teams[done.team].name})`;
    } else {
      els.bluffReveal.hidden = true;
    }

    els.bluffPrev.textContent = state.bluffIdx === 0 ? "К делам" : "Назад";
    els.bluffNext.textContent =
      state.bluffIdx === DATA.bluffs.length - 1 ? "К раунду 3: Карта мира" : "Следующий факт";
  }

  function answerBluff(choiceBool) {
    if (state.bluffDone[state.bluffIdx]) return;
    const b = DATA.bluffs[state.bluffIdx];
    const win = choiceBool === b.isTrue;
    const team = state.activeTurn;
    state.bluffDone[state.bluffIdx] = { choiceBool, win, team };

    win ? AudioFX.playWin() : AudioFX.playLoss();
    if (win) addScore(team, 2);
    renderBluff();
  }

  // ---- Round 3: World Map ----
  function renderWorld() {
    const solvedCount = Object.keys(state.worldDone).length;
    els.worldProgress.textContent = `Открыто ${solvedCount} из ${DATA.countries.length}`;

    els.countriesGrid.innerHTML = "";
    DATA.countries.forEach((c) => {
      const done = state.worldDone[c.id];
      const card = document.createElement("button");
      card.type = "button";
      card.className = "country-card" + (done ? " is-solved" : "");
      card.innerHTML = `
        <span class="country-card__region">${c.region}</span>
        <span class="country-card__name">${c.name}</span>
        <span class="country-card__status">${done ? c.tag : "Открыть страну"}</span>
      `;
      card.addEventListener("click", () => {
        state.activeCountryId = c.id;
        renderCountryPanel(c.id);
        els.countryPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
      els.countriesGrid.appendChild(card);
    });

    if (state.activeCountryId) {
      renderCountryPanel(state.activeCountryId);
    } else {
      els.countryPanel.hidden = true;
    }
  }

  function renderCountryPanel(id) {
    const c = DATA.countries.find((x) => x.id === id);
    if (!c) return;
    const done = state.worldDone[id];

    els.countryPanel.hidden = false;
    els.countryRegion.textContent = c.region;
    els.countryName.textContent = c.name;

    els.regimeButtons.innerHTML = "";
    DATA.worldRegimes.forEach((reg, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "regime-btn";
      btn.innerHTML = `<strong>${reg.label}</strong><span>${reg.sub}</span>`;

      if (done) {
        btn.disabled = true;
        if (idx === c.correct) btn.classList.add("is-correct");
        else if (idx === done.selected) btn.classList.add("is-wrong");
        else btn.classList.add("is-dimmed");
      } else {
        btn.addEventListener("click", () => {
          const team = state.activeTurn;
          const win = idx === c.correct;
          state.worldDone[id] = { selected: idx, win, team };
          win ? AudioFX.playWin() : AudioFX.playLoss();
          if (win) addScore(team, 2);
          switchTurn();
          renderWorld();
        });
      }
      els.regimeButtons.appendChild(btn);
    });

    if (done) {
      els.countryReveal.hidden = false;
      els.countryReveal.className = "verdict-reveal " + (done.win ? "is-win" : "is-loss");
      els.countryTag.textContent = c.tag;
      els.countryDetails.textContent = c.details;
      els.countryResultTitle.textContent = done.win
        ? `Верно! +2 балла — ${state.teams[done.team].name}`
        : `Не угадали (${state.teams[done.team].name})`;
    } else {
      els.countryReveal.hidden = true;
    }
  }

  // ---- Round 4: Debates & Timer ----
  function formatTime(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    return `${m}:${s}`;
  }

  function updateTimerDisplay() {
    els.timerDisplay.textContent = formatTime(state.timer.remaining);
    els.timerDisplay.classList.toggle("is-warning", state.timer.remaining <= 15 && state.timer.remaining > 0);
  }

  function stopTimer() {
    if (state.timer.intervalId) {
      clearInterval(state.timer.intervalId);
      state.timer.intervalId = null;
    }
    els.timerToggle.textContent = "Старт";
  }

  function toggleTimer() {
    if (state.timer.intervalId) {
      stopTimer();
      return;
    }
    if (state.timer.remaining <= 0) state.timer.remaining = state.timer.defaultSeconds;
    els.timerToggle.textContent = "Пауза";
    state.timer.intervalId = setInterval(() => {
      state.timer.remaining -= 1;
      updateTimerDisplay();
      if (state.timer.remaining <= 0) {
        stopTimer();
        AudioFX.playGavel();
      }
    }, 1000);
  }

  function resetTimer(seconds) {
    stopTimer();
    if (typeof seconds === "number") state.timer.defaultSeconds = seconds;
    state.timer.remaining = state.timer.defaultSeconds;
    updateTimerDisplay();
  }

  function renderDebate() {
    const d = DATA.debates[state.debateIdx];
    els.debateProgress.textContent = `Дилемма ${state.debateIdx + 1} из ${DATA.debates.length}`;
    els.debateCategory.textContent = d.category;
    els.debateTitle.textContent = d.title;
    els.debateScenario.textContent = d.scenario;
    els.roleTaskFor.textContent = d.taskFor;
    els.roleTaskAgainst.textContent = d.taskAgainst;

    const awarded = state.debateAwarded[state.debateIdx];
    if (awarded) {
      els.awardStatus.hidden = false;
      els.awardStatus.textContent = awarded;
    } else {
      els.awardStatus.hidden = true;
    }

    els.debatePrev.textContent = state.debateIdx === 0 ? "К карте мира" : "Назад";
    els.debateNext.textContent =
      state.debateIdx === DATA.debates.length - 1 ? "Подвести итоги" : "Следующая дилемма";

    resetTimer();
  }

  // ---- Verdict ----
  function renderVerdict() {
    const sf = state.teams.for.score;
    const sa = state.teams.against.score;
    els.finalScoreFor.textContent = sf;
    els.finalScoreAgainst.textContent = sa;

    if (sf > sa) {
      els.verdictHeadline.textContent = `Побеждает «${state.teams.for.name}»`;
      els.verdictSummary.textContent = "Команда лучше проявила интуицию на делах, фактах и в зале присяжных.";
    } else if (sa > sf) {
      els.verdictHeadline.textContent = `Побеждает «${state.teams.against.name}»`;
      els.verdictSummary.textContent = "Команда уверенно прошла судебный стол и убедительнее выступила в споре.";
    } else {
      els.verdictHeadline.textContent = "Ничья — весы в равновесии";
      els.verdictSummary.textContent = "Обе команды набрали поровну баллов и достойно защитили свои позиции.";
    }
  }

  // ---- Events ----
  els.startGame.addEventListener("click", () => {
    state.teams.for.name = els.inputNameFor.value.trim() || "Сторонники";
    state.teams.against.name = els.inputNameAgainst.value.trim() || "Противники";
    syncTeamNames();
    AudioFX.playGavel();
    goToScreen("dossier");
  });

  els.toggleSound.addEventListener("click", () => {
    AudioFX.enabled = !AudioFX.enabled;
    els.toggleSound.textContent = AudioFX.enabled ? "Звук: вкл" : "Звук: выкл";
  });

  document.querySelectorAll(".score-step").forEach((btn) => {
    btn.addEventListener("click", () => addScore(btn.dataset.team, Number(btn.dataset.delta)));
  });

  document.querySelectorAll("[data-set-turn]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.activeTurn = btn.dataset.setTurn;
      updateScoreboard();
    });
  });

  els.roundTabs.forEach((tab) => {
    tab.addEventListener("click", () => goToScreen(tab.dataset.goto));
  });

  // Round 1 controls
  els.btnAllow.addEventListener("click", () => answerDossier("allow"));
  els.btnDeny.addEventListener("click", () => answerDossier("deny"));
  els.dossierPrev.addEventListener("click", () => {
    if (state.dossierIdx > 0) {
      state.dossierIdx -= 1;
      renderDossier();
    }
  });
  els.dossierNext.addEventListener("click", () => {
    switchTurn();
    if (state.dossierIdx < DATA.dossiers.length - 1) {
      state.dossierIdx += 1;
      renderDossier();
    } else {
      goToScreen("bluff");
    }
  });

  // Round 2 controls
  els.btnTruth.addEventListener("click", () => answerBluff(true));
  els.btnBluff.addEventListener("click", () => answerBluff(false));
  els.bluffPrev.addEventListener("click", () => {
    if (state.bluffIdx > 0) {
      state.bluffIdx -= 1;
      renderBluff();
    } else {
      goToScreen("dossier");
    }
  });
  els.bluffNext.addEventListener("click", () => {
    switchTurn();
    if (state.bluffIdx < DATA.bluffs.length - 1) {
      state.bluffIdx += 1;
      renderBluff();
    } else {
      goToScreen("world");
    }
  });

  // Round 3 controls
  els.countryClose.addEventListener("click", () => {
    state.activeCountryId = null;
    els.countryPanel.hidden = true;
  });
  els.worldPrev.addEventListener("click", () => goToScreen("bluff"));
  els.worldNext.addEventListener("click", () => goToScreen("debates"));

  // Round 4 controls
  els.presetBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      els.presetBtns.forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      resetTimer(Number(btn.dataset.seconds));
    });
  });
  els.timerToggle.addEventListener("click", toggleTimer);
  els.timerReset.addEventListener("click", () => resetTimer());

  els.awardFor.addEventListener("click", () => {
    addScore("for", 3);
    AudioFX.playGavel();
    const msg = `+3 балла — ${state.teams.for.name}`;
    state.debateAwarded[state.debateIdx] = msg;
    els.awardStatus.hidden = false;
    els.awardStatus.textContent = msg;
  });

  els.awardAgainst.addEventListener("click", () => {
    addScore("against", 3);
    AudioFX.playGavel();
    const msg = `+3 балла — ${state.teams.against.name}`;
    state.debateAwarded[state.debateIdx] = msg;
    els.awardStatus.hidden = false;
    els.awardStatus.textContent = msg;
  });

  els.awardDraw.addEventListener("click", () => {
    addScore("for", 2);
    addScore("against", 2);
    AudioFX.playGavel();
    const msg = "Ничья: по +2 балла обеим командам";
    state.debateAwarded[state.debateIdx] = msg;
    els.awardStatus.hidden = false;
    els.awardStatus.textContent = msg;
  });

  els.debatePrev.addEventListener("click", () => {
    if (state.debateIdx > 0) {
      state.debateIdx -= 1;
      renderDebate();
    } else {
      goToScreen("world");
    }
  });

  els.debateNext.addEventListener("click", () => {
    if (state.debateIdx < DATA.debates.length - 1) {
      state.debateIdx += 1;
      renderDebate();
    } else {
      AudioFX.playGavel();
      goToScreen("verdict");
    }
  });

  els.restartGame.addEventListener("click", () => {
    state.teams.for.score = 0;
    state.teams.against.score = 0;
    state.activeTurn = "for";
    state.dossierIdx = 0;
    state.dossierDone = {};
    state.bluffIdx = 0;
    state.bluffDone = {};
    state.worldDone = {};
    state.activeCountryId = null;
    state.debateIdx = 0;
    state.debateAwarded = {};
    goToScreen("intro");
  });

  // Init
  syncTeamNames();
  updateScoreboard();
  updateTimerDisplay();
})();
