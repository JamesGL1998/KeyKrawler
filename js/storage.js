const STORAGE_KEY = "keykrawlers_sessions";
const SETTINGS_KEY = "keykrawlers_settings";

function getStoredSessions() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return [];

  try {
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveStoredSessions(sessions) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
}

function clearStoredSessions() {
  localStorage.removeItem(STORAGE_KEY);
}

function addStoredSession(session) {
  const sessions = getStoredSessions();
  sessions.unshift(session);
  const trimmedSessions = sessions.slice(0, 20);
  saveStoredSessions(trimmedSessions);
  return trimmedSessions;
}

function getBestScore(sessions) {
  if (sessions.length === 0) return 0;
  return Math.max(...sessions.map((session) => session.score || 0));
}

function getBestAccuracy(sessions) {
  if (sessions.length === 0) return 0;
  return Math.max(...sessions.map((session) => session.accuracy || 0));
}

function getAverageReactionAcrossSessions(sessions) {
  const reactionTimes = sessions
    .map((session) => Number(session.averageReaction) || 0)
    .filter((value) => value > 0);

  if (reactionTimes.length === 0) return 0;

  return (
    reactionTimes.reduce((sum, value) => sum + value, 0) / reactionTimes.length
  );
}

function formatSessionDate(timestamp) {
  const date = new Date(timestamp);
  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getStoredSettings() {
  const saved = localStorage.getItem(SETTINGS_KEY);

  if (!saved) {
    return {
      difficulty: "Medium",
      textSize: "Medium",
      exercise: "reaction",
    };
  }

  try {
    const parsed = JSON.parse(saved);
    return {
      difficulty: parsed.difficulty || "Medium",
      textSize: parsed.textSize || "Medium",
      exercise: parsed.exercise || "reaction",
    };
  } catch {
    return {
      difficulty: "Medium",
      textSize: "Medium",
      exercise: "reaction",
    };
  }
}

function saveStoredSettings(settings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}
