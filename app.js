(function () {
  const CASES = window.CASES;

  const state = {
    index: 0,
    decisions: []
  };

  const $ = (id) => document.getElementById(id);

  const els = {
    hud: $("hud"),
    hudProgress: $("hud-progress"),
    btnRestartTop: $("btn-restart-top"),

    screenIntro: $("screen-intro"),
    screenCase: $("screen-case"),
    screenFinale: $("screen-finale"),

    btnStart: $("btn-start"),
    portraitFrame: $("portrait-frame"),
    charImg: $("char-img"),
    portraitStamp: $("portrait-stamp"),
    charName: $("char-name"),
    charMeta: $("char-meta"),
    caseBadge: $("case-badge"),

    phaseAccusation: $("phase-accusation"),
    caseStory: $("case-story"),
    caseEvidence: $("case-evidence"),
    casePrompt: $("case-prompt"),
    btnChoiceA: $("btn-choice-a"),
    btnChoiceB: $("btn-choice-b"),

    phaseReveal: $("phase-reveal"),
    revealHeader: $("reveal-header"),
    revealParagraphs: $("reveal-paragraphs"),
    revealFinalLine: $("reveal-final-line"),
    btnNextCase: $("btn-next-case"),

    finaleTitle: $("finale-title"),
    finaleSubtitle: $("finale-subtitle"),
    finaleList: $("finale-list"),
    btnRestart: $("btn-restart")
  };

  function setTragicMood(flag) {
    document.body.classList.toggle("is-tragic", flag);
  }

  function showScreen(name) {
    els.screenIntro.hidden = name !== "intro";
    els.screenCase.hidden = name !== "case";
    els.screenFinale.hidden = name !== "finale";
    els.hud.hidden = name === "intro";
  }

  function renderCase() {
    const c = CASES[state.index];
    setTragicMood(false);

    els.hudProgress.textContent = `Дело ${state.index + 1} из ${CASES.length}`;
    els.portraitFrame.classList.remove("has-custom-result");
    els.charImg.src = c.image;
    els.charImg.alt = c.name;
    els.charName.textContent = c.name;
    els.charMeta.textContent = c.meta;
    els.caseBadge.textContent = c.badge;

    els.portraitStamp.hidden = true;
    els.phaseAccusation.hidden = false;
    els.phaseReveal.hidden = true;

    els.caseStory.textContent = c.story;
    els.caseEvidence.textContent = c.evidence;
    els.casePrompt.textContent = c.prompt;
    els.btnChoiceA.textContent = c.choiceA.label;
    els.btnChoiceB.textContent = c.choiceB.label;
  }

  function handleDecision(which) {
    const c = CASES[state.index];
    const outcome = which === "A" ? c.choiceA : c.choiceB;

    state.decisions[state.index] = {
      caseId: c.id,
      name: c.name,
      tag: outcome.summaryTag,
      isTragic: outcome.isTragic
    };

    setTragicMood(outcome.isTragic);

    if (outcome.resultImage) {
      els.portraitFrame.classList.add("has-custom-result");
      els.charImg.src = outcome.resultImage;
    }

    els.portraitStamp.hidden = false;
    els.portraitStamp.textContent = outcome.stamp;
    els.portraitStamp.className =
      "portrait-stamp " + (which === "A" ? "portrait-stamp--danger" : "portrait-stamp--mercy");

    els.phaseAccusation.hidden = true;
    els.phaseReveal.hidden = false;
    els.revealHeader.textContent = outcome.header;
    els.revealParagraphs.innerHTML = outcome.paragraphs
      .map((p, idx) => `<p style="animation-delay: ${idx * 0.45}s">${p}</p>`)
      .join("");
    els.revealFinalLine.textContent = outcome.finalLine;
    els.btnNextCase.textContent =
      state.index === CASES.length - 1 ? "Подвести итог заседания" : "Следующее дело";
  }

  function renderFinale() {
    setTragicMood(false);
    els.hudProgress.textContent = "Итог заседания";

    const tragicCount = state.decisions.filter((d) => d.isTragic).length;

    if (tragicCount >= Math.ceil(CASES.length * 0.7)) {
      els.finaleTitle.textContent = "Тяжёлый груз приговоров";
      els.finaleSubtitle.textContent =
        "Почти каждое решение обернулось неожиданной трагедией — у судьи не бывает лёгких выборов.";
    } else if (tragicCount === 0) {
      els.finaleTitle.textContent = "Холодная голова";
      els.finaleSubtitle.textContent =
        "Вы избежали главных ловушек, но даже за правильными решениями осталась высокая цена.";
    } else {
      els.finaleTitle.textContent = "Никто не застрахован от ошибки";
      els.finaleSubtitle.textContent =
        "Где-то вы угадали правду, а где-то реальность оказалась совсем не такой, как казалось в зале суда.";
    }

    els.finaleList.innerHTML = state.decisions
      .map(
        (d) => `
        <div class="finale-item">
          <span class="finale-item__name">${d.name}</span>
          <span class="finale-item__tag ${d.isTragic ? "finale-item__tag--tragic" : "finale-item__tag--good"}">${d.tag}</span>
        </div>`
      )
      .join("");

    showScreen("finale");
  }

  function restart() {
    state.index = 0;
    state.decisions = [];
    setTragicMood(false);
    showScreen("intro");
  }

  els.btnStart.addEventListener("click", () => {
    showScreen("case");
    renderCase();
  });

  els.btnChoiceA.addEventListener("click", () => handleDecision("A"));
  els.btnChoiceB.addEventListener("click", () => handleDecision("B"));

  els.btnNextCase.addEventListener("click", () => {
    if (state.index < CASES.length - 1) {
      state.index += 1;
      renderCase();
    } else {
      renderFinale();
    }
  });

  els.btnRestart.addEventListener("click", restart);
  els.btnRestartTop.addEventListener("click", restart);
})();
