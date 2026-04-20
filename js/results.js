const sessionsPlayedValue = document.getElementById("sessionsPlayedValue");
const bestScoreValue = document.getElementById("bestScoreValue");
const bestAccuracyValue = document.getElementById("bestAccuracyValue");
const averageReactionValue = document.getElementById("averageReactionValue");
const resultsTableBody = document.getElementById("resultsTableBody");
const resultsTableSection = document.getElementById("resultsTableSection");
const resultsChartSection = document.getElementById("resultsChartSection");
const emptyState = document.getElementById("emptyState");
const clearResultsBtn = document.getElementById("clearResultsBtn");
const progressChartCanvas = document.getElementById("progressChart");

let progressChart = null;

function renderSummary(sessions) {
  sessionsPlayedValue.textContent = sessions.length;

  if (sessions.length === 0) {
    bestScoreValue.textContent = "0";
    bestAccuracyValue.textContent = "0%";
    averageReactionValue.textContent = "0.00s";
    return;
  }

  bestScoreValue.textContent = String(getBestScore(sessions));
  bestAccuracyValue.textContent = `${getBestAccuracy(sessions)}%`;
  averageReactionValue.textContent = `${getAverageReactionAcrossSessions(sessions).toFixed(2)}s`;
}

function renderTable(sessions) {
  resultsTableBody.innerHTML = "";

  if (sessions.length === 0) {
    resultsTableSection.style.display = "none";
    resultsChartSection.style.display = "none";
    emptyState.style.display = "block";
    return;
  }

  resultsTableSection.style.display = "block";
  resultsChartSection.style.display = "block";
  emptyState.style.display = "none";

  sessions.forEach((session) => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${formatSessionDate(session.createdAt)}</td>
      <td>${session.exercise || "Unknown"}</td>
      <td><span class="score-badge">${session.score ?? 0}</span></td>
      <td>${session.accuracy ?? 0}%</td>
      <td>${Number(session.averageReaction || 0).toFixed(2)}s</td>
    `;
    resultsTableBody.appendChild(row);
  });
}

function renderChart(sessions) {
  if (!progressChartCanvas) return;

  if (progressChart) {
    progressChart.destroy();
  }

  if (sessions.length === 0) return;

  const chartSessions = [...sessions].reverse();
  const labels = chartSessions.map((session, index) => `Session ${index + 1}`);
  const scores = chartSessions.map((session) => session.score ?? 0);
  const accuracies = chartSessions.map((session) => session.accuracy ?? 0);

  progressChart = new Chart(progressChartCanvas, {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label: "Score",
          data: scores,
          tension: 0.3,
          borderColor: "#006bf9",
          backgroundColor: "rgba(0, 107, 249, 0.15)",
        },
        {
          label: "Accuracy (%)",
          data: accuracies,
          tension: 0.3,
          borderColor: "#ebd02f",
          backgroundColor: "rgba(235, 208, 47, 0.15)",
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: {
            color: "#f5f5f5",
          },
        },
      },
      scales: {
        x: {
          ticks: {
            color: "#b8b8b8",
          },
          grid: {
            color: "rgba(255,255,255,0.08)",
          },
        },
        y: {
          beginAtZero: true,
          ticks: {
            color: "#b8b8b8",
          },
          grid: {
            color: "rgba(255,255,255,0.08)",
          },
        },
      },
    },
  });
}

function renderPage() {
  const sessions = getStoredSessions();
  renderSummary(sessions);
  renderTable(sessions);
  renderChart(sessions);
}

clearResultsBtn.addEventListener("click", () => {
  clearStoredSessions();
  renderPage();
});

renderPage();
