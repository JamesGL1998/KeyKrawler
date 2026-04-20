const drills = {
  reaction: {
    label: "Reaction Drill",
    prompt: "Press the key shown above as quickly as you can.",
    keys: [
      "Q",
      "W",
      "E",
      "A",
      "S",
      "D",
      "Z",
      "X",
      "C",
      "SHIFT",
      "SPACE",
      "TAB",
    ],
    duration: 60,
  },
  accuracy: {
    label: "Accuracy Drill",
    prompt: "Focus on pressing the correct key and avoiding mistakes.",
    keys: ["Q", "W", "E", "A", "S", "D"],
    duration: 60,
  },
  timing: {
    label: "Timing Drill",
    prompt: "Keep a steady rhythm with each correct input.",
    keys: ["A", "S", "D", "F", "Q", "W", "E"],
    duration: 45,
  },
};

const difficultySpeed = {
  Easy: 1,
  Medium: 0.85,
  Hard: 0.7,
};

const state = {
  activeExercise: "reaction",
  isRunning: false,
  isPaused: false,
  timeLeft: drills.reaction.duration,
  timerId: null,
  targetKey: "A",
  correct: 0,
  mistakes: 0,
  totalAttempts: 0,
  reactionTimes: [],
  targetShownAt: null,
  sessions: [],
};

const targetKeyEl = document.getElementById("targetKey");
const promptTextEl = document.getElementById("promptText");
const feedbackEl = document.getElementById("feedbackMessage");
const timeLeftEl = document.getElementById("timeLeftValue");
const accuracyEl = document.getElementById("accuracyValue");
const correctEl = document.getElementById("correctValue");
const mistakesEl = document.getElementById("mistakesValue");
const bestAccuracyEl = document.getElementById("bestAccuracyValue");
const bestScoreEl = document.getElementById("bestScoreValue");
const averageReactionEl = document.getElementById("averageReactionValue");
const recentSessionsListEl = document.getElementById("recentSessionsList");
const sessionStatusEl = document.getElementById("sessionStatus");
const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");
const resetBtn = document.getElementById("resetBtn");
const difficultySelect = document.getElementById("difficulty");
const textSizeSelect = document.getElementById("textSize");
const exerciseButtons = Array.from(document.querySelectorAll(".exercise-btn"));
const keyboardKeys = Array.from(document.querySelectorAll(".kbd-key"));

function getCurrentDrill() {
  return drills[state.activeExercise];
}

function persistSettings() {
  saveStoredSettings({
    difficulty: difficultySelect.value,
    textSize: textSizeSelect.value,
    exercise: state.activeExercise,
  });
}

function applyStoredSettings() {
  const settings = getStoredSettings();
  difficultySelect.value = settings.difficulty;
  textSizeSelect.value = settings.textSize;
  state.activeExercise = settings.exercise;

  exerciseButtons.forEach((button) => {
    button.classList.toggle(
      "active",
      button.dataset.exercise === state.activeExercise,
    );
  });
}

function normalizeKey(eventKey) {
  if (eventKey === " ") return "SPACE";
  if (eventKey === "Spacebar") return "SPACE";
  if (eventKey === "Shift") return "SHIFT";
  if (eventKey === "Tab") return "TAB";
  return eventKey.toUpperCase();
}

function getAllowedKeys() {
  const baseKeys = [...getCurrentDrill().keys];
  const difficulty = difficultySelect.value;

  if (difficulty === "Easy") {
    return baseKeys.slice(0, Math.max(4, baseKeys.length - 3));
  }

  if (difficulty === "Hard") {
    return Array.from(
      new Set([...baseKeys, "R", "T", "G", "1", "2", "3"]),
    ).filter((key) =>
      keyboardKeys.some((keyElement) => keyElement.dataset.key === key),
    );
  }

  return baseKeys;
}

function formatKeyLabel(key) {
  if (key === "SPACE") return "Space";
  if (key === "SHIFT") return "Shift";
  if (key === "TAB") return "Tab";
  return key;
}

function updateKeyboardHighlights(lastPressedKey = null, wasCorrect = null) {
  keyboardKeys.forEach((keyElement) => {
    keyElement.classList.remove("target", "correct", "incorrect");

    if (keyElement.dataset.key === state.targetKey) {
      keyElement.classList.add("target");
    }

    if (lastPressedKey && keyElement.dataset.key === lastPressedKey) {
      keyElement.classList.add(wasCorrect ? "correct" : "incorrect");
    }
  });
}

function renderTarget() {
  targetKeyEl.textContent = formatKeyLabel(state.targetKey);
  updateKeyboardHighlights();
}

function pickRandomKey() {
  const keys = getAllowedKeys();
  const available = keys.filter((key) => key !== state.targetKey);
  const pool = available.length ? available : keys;
  const nextKey = pool[Math.floor(Math.random() * pool.length)];

  state.targetKey = nextKey;
  state.targetShownAt = performance.now();
  renderTarget();
}

function setFeedback(message, type) {
  feedbackEl.textContent = message;
  feedbackEl.classList.remove("correct", "incorrect");
  feedbackEl.classList.add(type);
}

function calculateAccuracy() {
  if (state.totalAttempts === 0) return 100;
  return Math.round((state.correct / state.totalAttempts) * 100);
}

function calculateAverageReaction() {
  if (state.reactionTimes.length === 0) return 0;
  const total = state.reactionTimes.reduce((sum, value) => sum + value, 0);
  return total / state.reactionTimes.length;
}

function updateStats() {
  timeLeftEl.textContent = `${state.timeLeft}s`;
  accuracyEl.textContent = `${calculateAccuracy()}%`;
  correctEl.textContent = state.correct;
  mistakesEl.textContent = state.mistakes;
}

function updateSummary() {
  if (state.sessions.length === 0) {
    bestAccuracyEl.textContent = "0%";
    bestScoreEl.textContent = "0";
    averageReactionEl.textContent = "0.00s";
    recentSessionsListEl.innerHTML = "<li>No sessions completed yet.</li>";
    return;
  }

  const bestAccuracy = getBestAccuracy(state.sessions);
  const bestScore = getBestScore(state.sessions);
  const averageReaction = getAverageReactionAcrossSessions(state.sessions);

  bestAccuracyEl.textContent = `${bestAccuracy}%`;
  bestScoreEl.textContent = bestScore;
  averageReactionEl.textContent = `${averageReaction.toFixed(2)}s`;

  recentSessionsListEl.innerHTML = "";
  state.sessions.slice(0, 5).forEach((session) => {
    const item = document.createElement("li");
    item.textContent = `${session.exercise} • Score ${session.score} • Accuracy ${session.accuracy}%`;
    recentSessionsListEl.appendChild(item);
  });
}

function saveSession() {
  const session = {
    exercise: getCurrentDrill().label,
    score: state.correct,
    accuracy: calculateAccuracy(),
    averageReaction: calculateAverageReaction(),
    createdAt: Date.now(),
  };

  state.sessions = addStoredSession(session);
  updateSummary();
}

function loadSessions() {
  state.sessions = getStoredSessions();
  updateSummary();
}

function endSession() {
  clearInterval(state.timerId);
  state.timerId = null;
  state.isRunning = false;
  state.isPaused = false;
  sessionStatusEl.textContent = "Finished";
  startBtn.textContent = "Start Session";
  pauseBtn.textContent = "Pause";
  pauseBtn.disabled = true;

  if (state.totalAttempts > 0) {
    setFeedback(
      `Session complete. Score ${state.correct}, accuracy ${calculateAccuracy()}%.`,
      "correct",
    );
    saveSession();
  } else {
    setFeedback("Session complete. No inputs recorded.", "incorrect");
  }

  updateKeyboardHighlights();

  state.timeLeft = Math.round(
    getCurrentDrill().duration * difficultySpeed[difficultySelect.value],
  );
  updateStats();
}

function tick() {
  state.timeLeft -= 1;
  updateStats();

  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    updateStats();
    endSession();
  }
}

function startSession(initialKey = null) {
  if (state.isRunning) return;

  state.isRunning = true;
  state.isPaused = false;
  sessionStatusEl.textContent = "Session Active";
  startBtn.textContent = "Running";
  pauseBtn.disabled = false;
  setFeedback("Session started. Press the highlighted key.", "correct");

  if (initialKey && initialKey === state.targetKey) {
    state.totalAttempts += 1;
    state.correct += 1;
    setFeedback(`Correct: ${formatKeyLabel(initialKey)}`, "correct");
    updateKeyboardHighlights(initialKey, true);
    pickRandomKey();
  } else {
    pickRandomKey();
  }

  updateStats();
  state.timerId = setInterval(tick, 1000);
}

function pauseSession() {
  if (!state.isRunning) return;

  clearInterval(state.timerId);
  state.timerId = null;
  state.isRunning = false;
  state.isPaused = true;
  sessionStatusEl.textContent = "Paused";
  startBtn.textContent = "Resume Session";
  pauseBtn.textContent = "Pause";
  setFeedback("Session paused.", "incorrect");
}

function resetSession() {
  clearInterval(state.timerId);
  state.timerId = null;
  state.isRunning = false;
  state.isPaused = false;
  state.timeLeft = Math.round(
    getCurrentDrill().duration * difficultySpeed[difficultySelect.value],
  );
  state.correct = 0;
  state.mistakes = 0;
  state.totalAttempts = 0;
  state.reactionTimes = [];
  state.targetKey = "A";
  state.targetShownAt = null;
  sessionStatusEl.textContent = "Ready";
  startBtn.textContent = "Start Session";
  pauseBtn.disabled = true;
  pauseBtn.textContent = "Pause";
  promptTextEl.textContent = getCurrentDrill().prompt;
  setFeedback("Ready to begin", "correct");
  renderTarget();
  updateStats();
}

function handleKeyPress(event) {
  const normalizedKey = normalizeKey(event.key);

  if (normalizedKey === "TAB" || normalizedKey === "SPACE") {
    event.preventDefault();
  }

  const allowedKeys = getAllowedKeys();
  if (
    !allowedKeys.includes(normalizedKey) &&
    !["1", "2", "3", "R", "T", "G"].includes(normalizedKey)
  ) {
    return;
  }

  if (!state.isRunning) {
    if (!state.isPaused && normalizedKey === state.targetKey) {
      startSession(normalizedKey);
    }
    return;
  }

  state.totalAttempts += 1;

  if (normalizedKey === state.targetKey) {
    state.correct += 1;

    if (state.targetShownAt) {
      const reaction = (performance.now() - state.targetShownAt) / 1000;
      state.reactionTimes.push(reaction);
    }

    setFeedback(`Correct: ${formatKeyLabel(normalizedKey)}`, "correct");
    updateKeyboardHighlights(normalizedKey, true);
    pickRandomKey();
  } else {
    state.mistakes += 1;
    setFeedback(
      `Incorrect: pressed ${formatKeyLabel(normalizedKey)}`,
      "incorrect",
    );
    updateKeyboardHighlights(normalizedKey, false);
  }

  updateStats();
}

function applyTextSize() {
  const sizes = {
    Small: "14px",
    Medium: "16px",
    Large: "18px",
  };

  document.documentElement.style.fontSize = sizes[textSizeSelect.value];
}

function selectExercise(exerciseName) {
  state.activeExercise = exerciseName;
  exerciseButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.exercise === exerciseName);
  });
  persistSettings();
  resetSession();
}

startBtn.addEventListener("click", () => {
  if (state.isRunning) return;
  startSession();
});

pauseBtn.addEventListener("click", () => {
  if (state.isRunning) {
    pauseSession();
  }
});

resetBtn.addEventListener("click", resetSession);

difficultySelect.addEventListener("change", () => {
  persistSettings();
  resetSession();
});

textSizeSelect.addEventListener("change", () => {
  persistSettings();
  applyTextSize();
});

exerciseButtons.forEach((button) => {
  button.addEventListener("click", () =>
    selectExercise(button.dataset.exercise),
  );
});

document.addEventListener("keydown", handleKeyPress);

applyStoredSettings();
loadSessions();
applyTextSize();
persistSettings();
resetSession();
