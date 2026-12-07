(function () {
  const DATA = window.GAME_DATA;

  const state = {
    screen: "intro", // intro | round1 | round2 | round3 | round4 | verdict
    teams: {
      for: { name: "Сторонники", score: 0 },
      against: { name: "Противники", score: 0 }
    },
    activeTurn: "for", // 'for' | 'against'
    quizIndex: { round1: 0, round2: 0 },
    quizAnswered: { round1: {}, round2: {} }, // idx -> { selected, correct }
    worldSolved: {}, // countryId -> { selected, correct, team }
    activeCountryId: null,
    debateIndex: 0,
    debateAwarded: {}, // idx -> label
    timer: {
      defaultSeconds: 90,
      remaining: 90,
      intervalId: null
    }
  };

  const LETTERS = ["А", "Б", "В", "Г"];

  // DOM References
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

    screenIntro: $("screen-intro"),
    screenQuiz: $("screen-quiz"),
    screenWorld: $("screen-world"),
    screenDebates: $("screen-debates"),
    screenVerdict: $("screen-verdict"),

    inputNameFor: $("input-name-for"),
    inputNameAgainst: $("input-name-against"),
    startGame: $("start-game"),
    introOpenCodex: $("intro-open-codex"),

    quizRoundLabel: $("quiz-round-label"),
    quizRoundTitle: $("quiz-round-title"),
    quizProgress: $("quiz-progress"),
    quizTurnFor: $("quiz-turn-for"),
    quizTurnAgainst: $("quiz-turn-against"),
    quizTopic: $("quiz-topic"),
    quizQuestion: $("quiz-question"),
    quizOptions: $("quiz-options"),
    quizExplanation: $("quiz-explanation"),
    quizResultLabel: $("quiz-result-label"),
    quizCitation: $("quiz-citation"),
    quizExplanationText: $("quiz-explanation-text"),
    quizPrev: $("quiz-prev"),
    quizReveal: $("quiz-reveal"),
    quizNext: $("quiz-next"),

    worldProgress: $("world-progress"),
    worldTurnFor: $("world-turn-for"),
    worldTurnAgainst: $("world-turn-against"),
    countriesGrid: $("countries-grid"),
    countryPanel: $("country-panel"),
    countryRegion: $("country-region"),
    countryName: $("country-name"),
    countryClose: $("country-close"),
    countryPrompt: $("country-prompt"),
    regimeOptions: $("regime-options"),
    countryExplanation: $("country-explanation"),
    countryVerdict: $("country-verdict"),
    countryTag: $("country-tag"),
    countryDetails: $("country-details"),
    worldToPrev: $("world-to-prev"),
    worldToNext: $("world-to-next"),

    debateProgress: $("debate-progress"),
    debateCategory: $("debate-category"),
    debateTitle: $("debate-title"),
    debateScenario: $("debate-scenario"),
    debateLaw: $("debate-law"),
    toggleHints: $("toggle-hints"),
    debateHints: $("debate-hints"),
    hintTitleFor: $("hint-title-for"),
    hintTitleAgainst: $("hint-title-against"),
    hintListFor: $("hint-list-for"),
    hintListAgainst: $("hint-list-against"),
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

    verdictHeadline: $("verdict-headline"),
    verdictSummary: $("verdict-summary"),
    finalNameFor: $("final-name-for"),
    finalNameAgainst: $("final-name-against"),
    finalScoreFor: $("final-score-for"),
    finalScoreAgainst: $("final-score-against"),
    restartGame: $("restart-game"),
    verdictOpenCodex: $("verdict-open-codex"),

    openCodex: $("open-codex"),
    closeCodex: $("close-codex"),
    codexBackdrop: $("codex-backdrop"),
    codexDrawer: $("codex-drawer"),
    codexContent: $("codex-content")
  };

  function syncTeamNames() {
    const f = state.teams.for.name;
    const a = state.teams.against.name;
    els.topNameFor.textContent = f;
    els.topNameAgainst.textContent = a;
    els.quizTurnFor.textContent = f;
    els.quizTurnAgainst.textContent = a;
    els.worldTurnFor.textContent = f;
    els.worldTurnAgainst.textContent = a;
    els.hintTitleFor.textContent = `Аргументы: ${f}`;
    els.hintTitleAgainst.textContent = `Аргументы: ${a}`;
    els.awardFor.textContent = `+3 ${f}`;
    els.awardAgainst.textContent = `+3 ${a}`;
    els.finalNameFor.textContent = f;
    els.finalNameAgainst.textContent = a;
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

    const showTurn = state.screen === "round1" || state.screen === "round2" || state.screen === "round3";
    els.pillFor.classList.toggle("is-active", showTurn && state.activeTurn === "for");
    els.pillAgainst.classList.toggle("is-active", showTurn && state.activeTurn === "against");
    els.turnBadgeFor.hidden = !(showTurn && state.activeTurn === "for");
    els.turnBadgeAgainst.hidden = !(showTurn && state.activeTurn === "against");

    els.quizTurnFor.classList.toggle("is-active", state.activeTurn === "for");
    els.quizTurnAgainst.classList.toggle("is-active", state.activeTurn === "against");
    els.worldTurnFor.classList.toggle("is-active", state.activeTurn === "for");
    els.worldTurnAgainst.classList.toggle("is-active", state.activeTurn === "against");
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

    els.screenIntro.hidden = name !== "intro";
    els.screenQuiz.hidden = name !== "round1" && name !== "round2";
    els.screenWorld.hidden = name !== "round3";
    els.screenDebates.hidden = name !== "round4";
    els.screenVerdict.hidden = name !== "verdict";

    els.roundTabs.forEach((tab) => {
      tab.classList.toggle("is-current", tab.dataset.goto === name);
    });

    updateScoreboard();

    if (name === "round1" || name === "round2") renderQuiz(name);
    if (name === "round3") renderWorld();
    if (name === "round4") renderDebate();
    if (name === "verdict") renderVerdict();
  }

  // ---- Round 1 & 2: Quiz ----
  function renderQuiz(roundKey) {
    const round = DATA[roundKey];
    const idx = state.quizIndex[roundKey];
    const q = round.questions[idx];
    const answerState = state.quizAnswered[roundKey][idx];

    els.quizRoundLabel.textContent = round.label;
    els.quizRoundTitle.textContent = round.title;
    els.quizProgress.textContent = `Вопрос ${idx + 1} из ${round.questions.length}`;
    els.quizTopic.textContent = q.topic;
    els.quizQuestion.textContent = q.question;

    els.quizOptions.innerHTML = "";
    q.options.forEach((text, optIdx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option-btn";
      btn.innerHTML = `<span class="option-letter">${LETTERS[optIdx]}</span><span>${text}</span>`;

      if (answerState) {
        btn.disabled = true;
        if (optIdx === q.correct) {
          btn.classList.add("is-correct");
        } else if (optIdx === answerState.selected) {
          btn.classList.add("is-wrong");
        } else {
          btn.classList.add("is-dimmed");
        }
      } else {
        btn.addEventListener("click", () => handleQuizAnswer(roundKey, idx, optIdx));
      }
      els.quizOptions.appendChild(btn);
    });

    if (answerState) {
      els.quizExplanation.hidden = false;
      els.quizCitation.textContent = q.citation;
      els.quizExplanationText.textContent = q.explanation;
      if (answerState.revealedOnly) {
        els.quizResultLabel.textContent = "Правовой разбор (без начисления баллов)";
      } else if (answerState.correct) {
        els.quizResultLabel.textContent = `Верно! +2 балла команде «${state.teams[answerState.team].name}»`;
      } else {
        els.quizResultLabel.textContent = `Ошибка команды «${state.teams[answerState.team].name}» — верный ответ: ${LETTERS[q.correct]}`;
      }
      els.quizReveal.hidden = true;
    } else {
      els.quizExplanation.hidden = true;
      els.quizReveal.hidden = false;
    }

    const isFirstOverall = roundKey === "round1" && idx === 0;
    els.quizPrev.disabled = isFirstOverall;

    const isLastInRound = idx === round.questions.length - 1;
    if (isLastInRound) {
      els.quizNext.textContent = roundKey === "round1" ? "К раунду 2: Эвтаназия" : "К раунду 3: Карта мира";
    } else {
      els.quizNext.textContent = "Следующий вопрос";
    }
  }

  function handleQuizAnswer(roundKey, idx, optIdx) {
    const q = DATA[roundKey].questions[idx];
    const isCorrect = optIdx === q.correct;
    const team = state.activeTurn;
    state.quizAnswered[roundKey][idx] = { selected: optIdx, correct: isCorrect, team };
    if (isCorrect) addScore(team, 2);
    renderQuiz(roundKey);
  }

  // ---- Round 3: World Map / Countries ----
  function renderWorld() {
    const countries = DATA.round3.countries;
    const solvedCount = Object.keys(state.worldSolved).length;
    els.worldProgress.textContent = `Открыто ${solvedCount} из ${countries.length}`;

    els.countriesGrid.innerHTML = "";
    countries.forEach((c) => {
      const solved = state.worldSolved[c.id];
      const card = document.createElement("button");
      card.type = "button";
      card.className = "country-card" + (solved ? " is-solved" : "");
      card.innerHTML = `
        <span class="country-card__region">${c.region}</span>
        <span class="country-card__name">${c.name}</span>
        <span class="country-card__status">${solved ? c.tag : "Выбрать страну"}</span>
      `;
      card.addEventListener("click", () => openCountryPanel(c.id));
      els.countriesGrid.appendChild(card);
    });

    if (state.activeCountryId) {
      renderCountryPanel(state.activeCountryId);
    } else {
      els.countryPanel.hidden = true;
    }
  }

  function openCountryPanel(id) {
    state.activeCountryId = id;
    renderCountryPanel(id);
    els.countryPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function renderCountryPanel(id) {
    const c = DATA.round3.countries.find((x) => x.id === id);
    if (!c) return;
    const solved = state.worldSolved[id];

    els.countryPanel.hidden = false;
    els.countryRegion.textContent = c.region;
    els.countryName.textContent = c.name;
    els.countryPrompt.textContent = `Какой правовой режим действует в стране «${c.name}»?`;

    els.regimeOptions.innerHTML = "";
    DATA.round3.regimes.forEach((label, rIdx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option-btn";
      btn.innerHTML = `<span class="option-letter">${LETTERS[rIdx]}</span><span>${label}</span>`;

      if (solved) {
        btn.disabled = true;
        if (rIdx === c.correctRegime) {
          btn.classList.add("is-correct");
        } else if (rIdx === solved.selected) {
          btn.classList.add("is-wrong");
        } else {
          btn.classList.add("is-dimmed");
        }
      } else {
        btn.addEventListener("click", () => {
          const team = state.activeTurn;
          const isCorrect = rIdx === c.correctRegime;
          state.worldSolved[id] = { selected: rIdx, correct: isCorrect, team };
          if (isCorrect) addScore(team, 2);
          switchTurn();
          renderWorld();
        });
      }
      els.regimeOptions.appendChild(btn);
    });

    if (solved) {
      els.countryExplanation.hidden = false;
      els.countryTag.textContent = c.tag;
      els.countryDetails.textContent = c.details;
      els.countryVerdict.textContent = solved.correct
        ? `Точно! +2 балла команде «${state.teams[solved.team].name}»`
        : `Неверно (${state.teams[solved.team].name}). Правильный режим: ${LETTERS[c.correctRegime]}`;
    } else {
      els.countryExplanation.hidden = true;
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
    if (state.timer.remaining <= 0) {
      state.timer.remaining = state.timer.defaultSeconds;
    }
    els.timerToggle.textContent = "Пауза";
    state.timer.intervalId = setInterval(() => {
      state.timer.remaining -= 1;
      updateTimerDisplay();
      if (state.timer.remaining <= 0) {
        stopTimer();
      }
    }, 1000);
  }

  function resetTimer(seconds) {
    stopTimer();
    if (typeof seconds === "number") {
      state.timer.defaultSeconds = seconds;
    }
    state.timer.remaining = state.timer.defaultSeconds;
    updateTimerDisplay();
  }

  function renderDebate() {
    const d = DATA.round4[state.debateIndex];
    els.debateProgress.textContent = `Кейс ${state.debateIndex + 1} из ${DATA.round4.length}`;
    els.debateCategory.textContent = d.category;
    els.debateTitle.textContent = d.title;
    els.debateScenario.textContent = d.scenario;
    els.debateLaw.textContent = d.law;

    els.debateHints.hidden = true;
    els.toggleHints.textContent = "Показать подсказки аргументов для ведущего";

    els.hintListFor.innerHTML = d.hintsFor.map((h) => `<li>${h}</li>`).join("");
    els.hintListAgainst.innerHTML = d.hintsAgainst.map((h) => `<li>${h}</li>`).join("");

    const awarded = state.debateAwarded[state.debateIndex];
    if (awarded) {
      els.awardStatus.hidden = false;
      els.awardStatus.textContent = awarded;
    } else {
      els.awardStatus.hidden = true;
    }

    els.debatePrev.textContent = state.debateIndex === 0 ? "К карте мира" : "Предыдущий кейс";
    els.debateNext.textContent =
      state.debateIndex === DATA.round4.length - 1 ? "Подвести итоги" : "Следующий кейс";

    resetTimer();
  }

  // ---- Verdict ----
  function renderVerdict() {
    const sf = state.teams.for.score;
    const sa = state.teams.against.score;
    els.finalScoreFor.textContent = sf;
    els.finalScoreAgainst.textContent = sa;

    if (sf > sa) {
      els.verdictHeadline.textContent = `Побеждает команда «${state.teams.for.name}»`;
      els.verdictSummary.textContent =
        "Команда точнее ориентировалась в нормах УК РФ, УИК РФ, правовом статусе эвтаназии и убедительнее выступила в прениях.";
    } else if (sa > sf) {
      els.verdictHeadline.textContent = `Побеждает команда «${state.teams.against.name}»`;
      els.verdictSummary.textContent =
        "Команда показала сильное знание законов и аргументированно отстояла свою позицию в ходе судебных дебатов.";
    } else {
      els.verdictHeadline.textContent = "Ничья — равновесие аргументов";
      els.verdictSummary.textContent =
        "Обе команды показали равный уровень правовой подготовки и аргументации. Весы права остались в равновесии.";
    }
  }

  // ---- Codex Drawer ----
  function buildCodex() {
    els.codexContent.innerHTML = DATA.codex
      .map(
        (block) => `
        <section class="codex-block">
          <h4>${block.title}</h4>
          <ul>${block.items.map((item) => `<li>${item}</li>`).join("")}</ul>
        </section>
      `
      )
      .join("");
  }

  function openCodex() {
    els.codexBackdrop.hidden = false;
    els.codexDrawer.hidden = false;
  }

  function closeCodex() {
    els.codexBackdrop.hidden = true;
    els.codexDrawer.hidden = true;
  }

  // ---- Event Wiring ----
  els.startGame.addEventListener("click", () => {
    state.teams.for.name = els.inputNameFor.value.trim() || "Сторонники";
    state.teams.against.name = els.inputNameAgainst.value.trim() || "Противники";
    syncTeamNames();
    goToScreen("round1");
  });

  document.querySelectorAll(".score-step").forEach((btn) => {
    btn.addEventListener("click", () => {
      addScore(btn.dataset.team, Number(btn.dataset.delta));
    });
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

  els.quizReveal.addEventListener("click", () => {
    const rk = state.screen;
    const idx = state.quizIndex[rk];
    state.quizAnswered[rk][idx] = { selected: -1, correct: false, revealedOnly: true };
    renderQuiz(rk);
  });

  els.quizPrev.addEventListener("click", () => {
    const rk = state.screen;
    if (state.quizIndex[rk] > 0) {
      state.quizIndex[rk] -= 1;
      renderQuiz(rk);
    } else if (rk === "round2") {
      state.quizIndex.round1 = DATA.round1.questions.length - 1;
      goToScreen("round1");
    }
  });

  els.quizNext.addEventListener("click", () => {
    const rk = state.screen;
    const round = DATA[rk];
    switchTurn();
    if (state.quizIndex[rk] < round.questions.length - 1) {
      state.quizIndex[rk] += 1;
      renderQuiz(rk);
    } else if (rk === "round1") {
      goToScreen("round2");
    } else {
      goToScreen("round3");
    }
  });

  els.countryClose.addEventListener("click", () => {
    state.activeCountryId = null;
    els.countryPanel.hidden = true;
  });

  els.worldToPrev.addEventListener("click", () => goToScreen("round2"));
  els.worldToNext.addEventListener("click", () => goToScreen("round4"));

  els.toggleHints.addEventListener("click", () => {
    const willShow = els.debateHints.hidden;
    els.debateHints.hidden = !willShow;
    els.toggleHints.textContent = willShow
      ? "Скрыть подсказки аргументов"
      : "Показать подсказки аргументов для ведущего";
  });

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
    const msg = `Начислено +3 балла команде «${state.teams.for.name}»`;
    state.debateAwarded[state.debateIndex] = msg;
    els.awardStatus.hidden = false;
    els.awardStatus.textContent = msg;
  });

  els.awardAgainst.addEventListener("click", () => {
    addScore("against", 3);
    const msg = `Начислено +3 балла команде «${state.teams.against.name}»`;
    state.debateAwarded[state.debateIndex] = msg;
    els.awardStatus.hidden = false;
    els.awardStatus.textContent = msg;
  });

  els.awardDraw.addEventListener("click", () => {
    addScore("for", 2);
    addScore("against", 2);
    const msg = "Ничья в прениях: по +2 балла обеим командам";
    state.debateAwarded[state.debateIndex] = msg;
    els.awardStatus.hidden = false;
    els.awardStatus.textContent = msg;
  });

  els.debatePrev.addEventListener("click", () => {
    if (state.debateIndex > 0) {
      state.debateIndex -= 1;
      renderDebate();
    } else {
      goToScreen("round3");
    }
  });

  els.debateNext.addEventListener("click", () => {
    if (state.debateIndex < DATA.round4.length - 1) {
      state.debateIndex += 1;
      renderDebate();
    } else {
      goToScreen("verdict");
    }
  });

  els.restartGame.addEventListener("click", () => {
    state.teams.for.score = 0;
    state.teams.against.score = 0;
    state.activeTurn = "for";
    state.quizIndex = { round1: 0, round2: 0 };
    state.quizAnswered = { round1: {}, round2: {} };
    state.worldSolved = {};
    state.activeCountryId = null;
    state.debateIndex = 0;
    state.debateAwarded = {};
    goToScreen("intro");
  });

  els.openCodex.addEventListener("click", openCodex);
  els.introOpenCodex.addEventListener("click", openCodex);
  els.verdictOpenCodex.addEventListener("click", openCodex);
  els.closeCodex.addEventListener("click", closeCodex);
  els.codexBackdrop.addEventListener("click", closeCodex);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !els.codexDrawer.hidden) {
      closeCodex();
    }
  });

  // Init
  buildCodex();
  syncTeamNames();
  updateScoreboard();
  updateTimerDisplay();
})();
