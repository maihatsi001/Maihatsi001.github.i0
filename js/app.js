const EXAM_DURATION_SECONDS = 45 * 60;
const STORAGE_KEY_PREFIX = "chew-cbt-progress:";
const optionLabels = ["A", "B", "C", "D"];

let questions = [];
let currentPaper = "";
let currentQuestionIndex = 0;
let answers = [];
let secondsRemaining = EXAM_DURATION_SECONDS;
let timerId = null;
let reviewMode = "missed";

const elements = {
  home: document.getElementById("home"),
  exam: document.getElementById("exam"),
  result: document.getElementById("result"),
  paperName: document.getElementById("paperName"),
  timer: document.getElementById("timer"),
  counter: document.getElementById("counter"),
  answered: document.getElementById("answered"),
  progress: document.getElementById("progress"),
  question: document.getElementById("question"),
  options: document.getElementById("options"),
  questionNav: document.getElementById("questionNav"),
  score: document.getElementById("score"),
  detail: document.getElementById("detail"),
  review: document.getElementById("review"),
};

function shuffle(items) {
  const copy = [...items];

  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }

  return copy;
}

function prepareQuestion(question) {
  const options = shuffle(question.options);

  return {
    q: question.q,
    explanation: question.explanation || "",
    options,
    answerIndex: options.findIndex((option) => option.correct),
  };
}

function startExam(paper) {
  currentPaper = paper;
  const savedAttempt = getSavedAttempt(paper);

  if (savedAttempt && confirm(`Resume your saved ${paper} attempt?`)) {
    questions = savedAttempt.questions;
    currentQuestionIndex = savedAttempt.currentQuestionIndex;
    answers = savedAttempt.answers;
    secondsRemaining = savedAttempt.secondsRemaining;
  } else {
    questions = shuffle(papers[paper]).map(prepareQuestion);
    currentQuestionIndex = 0;
    answers = Array(questions.length).fill(null);
    secondsRemaining = EXAM_DURATION_SECONDS;
    clearSavedAttempt(paper);
  }

  elements.home.classList.add("hidden");
  elements.result.classList.add("hidden");
  elements.exam.classList.remove("hidden");
  elements.paperName.textContent = paper;
  elements.review.innerHTML = "";
  reviewMode = "missed";

  clearInterval(timerId);
  timerId = setInterval(tickTimer, 1000);
  saveAttempt();
  renderQuestion();
}

function tickTimer() {
  secondsRemaining--;
  renderTimer();
  saveAttempt();

  if (secondsRemaining <= 0) {
    submitExam({ skipConfirmation: true });
  }
}

function getStorageKey(paper) {
  return `${STORAGE_KEY_PREFIX}${paper}`;
}

function getSavedAttempt(paper) {
  try {
    const savedAttempt = JSON.parse(localStorage.getItem(getStorageKey(paper)));

    if (
      !savedAttempt ||
      !Array.isArray(savedAttempt.questions) ||
      !Array.isArray(savedAttempt.answers)
    ) {
      return null;
    }

    return savedAttempt;
  } catch {
    return null;
  }
}

function saveAttempt() {
  if (!currentPaper || questions.length === 0) {
    return;
  }

  localStorage.setItem(
    getStorageKey(currentPaper),
    JSON.stringify({
      questions,
      answers,
      currentQuestionIndex,
      secondsRemaining,
    }),
  );
}

function clearSavedAttempt(paper = currentPaper) {
  if (paper) {
    localStorage.removeItem(getStorageKey(paper));
  }
}

function renderTimer() {
  const minutes = Math.floor(secondsRemaining / 60);
  const seconds = secondsRemaining % 60;

  elements.timer.textContent =
    String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0");
}

function escapeHtml(value) {
  return String(value).replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character],
  );
}

function renderQuestion() {
  const question = questions[currentQuestionIndex];

  elements.counter.textContent = `Question ${currentQuestionIndex + 1} of ${
    questions.length
  }`;
  elements.answered.textContent = `Answered: ${
    answers.filter((answer) => answer !== null).length
  }`;
  elements.progress.style.width =
    ((currentQuestionIndex + 1) / questions.length) * 100 + "%";
  elements.question.innerHTML = `<b>${escapeHtml(question.q)}</b>`;
  elements.options.innerHTML = question.options
    .map(
      (option, index) => `
        <button
          class="option ${answers[currentQuestionIndex] === index ? "selected" : ""}"
          aria-pressed="${answers[currentQuestionIndex] === index}"
          data-option-index="${index}"
          type="button"
        >
          <b>${optionLabels[index]}.</b> ${escapeHtml(option.text)}
        </button>
      `,
    )
    .join("");

  renderTimer();
  renderQuestionNav();
}

function renderQuestionNav() {
  elements.questionNav.innerHTML = questions
    .map((_, index) => {
      const classes = [
        answers[index] !== null ? "answered" : "",
        index === currentQuestionIndex ? "current" : "",
      ]
        .filter(Boolean)
        .join(" ");

      return `
        <button
          class="${classes}"
          data-question-index="${index}"
          type="button"
          aria-label="Go to question ${index + 1}"
        >
          ${index + 1}
        </button>
      `;
    })
    .join("");
}

function chooseAnswer(optionIndex) {
  answers[currentQuestionIndex] = optionIndex;
  saveAttempt();
  renderQuestion();
}

function showNextQuestion() {
  if (currentQuestionIndex < questions.length - 1) {
    currentQuestionIndex++;
    saveAttempt();
    renderQuestion();
    return;
  }

  alert("This is the last question. Press Submit Exam.");
}

function showPreviousQuestion() {
  if (currentQuestionIndex > 0) {
    currentQuestionIndex--;
    saveAttempt();
    renderQuestion();
  }
}

function goToQuestion(questionIndex) {
  currentQuestionIndex = questionIndex;
  saveAttempt();
  renderQuestion();
}

function submitExam({ skipConfirmation = false } = {}) {
  const unansweredCount = answers.filter((answer) => answer === null).length;
  const message =
    unansweredCount > 0
      ? `You have ${unansweredCount} unanswered question(s). Submit anyway?`
      : "Are you sure you want to submit?";

  if (!skipConfirmation && !confirm(message)) {
    return;
  }

  clearInterval(timerId);

  const score = questions.reduce(
    (total, question, index) =>
      answers[index] === question.answerIndex ? total + 1 : total,
    0,
  );

  elements.exam.classList.add("hidden");
  elements.result.classList.remove("hidden");
  elements.score.textContent = `${score} / ${questions.length}`;
  elements.detail.textContent = `Correct: ${score} - Wrong/Unanswered: ${
    questions.length - score
  }`;

  reviewMode = "missed";
  renderReview();
  clearSavedAttempt();
  window.scrollTo(0, 0);
}

function getReviewItems() {
  const reviewItems = questions.map((question, index) => ({
    question,
    number: index + 1,
    chosenIndex: answers[index],
    isCorrect: answers[index] === question.answerIndex,
  }));

  return reviewMode === "all"
    ? reviewItems
    : reviewItems.filter((item) => !item.isCorrect);
}

function renderReview() {
  const reviewItems = getReviewItems();
  const missedCount = questions.filter(
    (question, index) => answers[index] !== question.answerIndex,
  ).length;
  const reviewTitle =
    reviewMode === "all"
      ? `Review all questions (${questions.length})`
      : `Review missed questions (${missedCount})`;

  if (reviewItems.length === 0) {
    elements.review.innerHTML =
      renderReviewHeader(reviewTitle) +
      '<p class="correct">Excellent. You did not miss any question.</p>';
    return;
  }

  elements.review.innerHTML =
    renderReviewHeader(reviewTitle) +
    reviewItems
      .map(({ question, number, chosenIndex, isCorrect }) => {
        const correctAnswer = question.options[question.answerIndex].text;
        const chosenAnswer =
          chosenIndex === null
            ? "Not answered"
            : `${optionLabels[chosenIndex]}. ${question.options[chosenIndex].text}`;
        const statusClass = isCorrect ? "correct" : "missed";
        const statusText = isCorrect ? "Correct" : "Missed";
        const explanation = question.explanation
          ? `<p class="review-explanation"><b>Explanation:</b> ${escapeHtml(
              question.explanation,
            )}</p>`
          : "";

        return `
          <div class="review-item ${isCorrect ? "is-correct" : "is-missed"}">
            <p class="review-question">${number}. ${escapeHtml(question.q)}</p>
            <p class="review-status ${statusClass}">${statusText}</p>
            <p class="review-answer">Your answer: ${escapeHtml(chosenAnswer)}</p>
            <p class="review-answer correct">Correct answer: ${
              optionLabels[question.answerIndex]
            }. ${escapeHtml(correctAnswer)}</p>
            ${explanation}
          </div>
        `;
      })
      .join("");
}

function renderReviewHeader(title) {
  return `
    <div class="review-header">
      <h3>${escapeHtml(title)}</h3>
      <div class="review-toggle" aria-label="Review display mode">
        <button
          class="${reviewMode === "missed" ? "active" : ""}"
          data-review-mode="missed"
          type="button"
        >
          Show missed only
        </button>
        <button
          class="${reviewMode === "all" ? "active" : ""}"
          data-review-mode="all"
          type="button"
        >
          Show all questions
        </button>
      </div>
    </div>
  `;
}

function showHome() {
  clearInterval(timerId);
  currentPaper = "";
  elements.result.classList.add("hidden");
  elements.home.classList.remove("hidden");
}

document.querySelectorAll("[data-paper]").forEach((button) => {
  button.addEventListener("click", () => startExam(button.dataset.paper));
});

document.getElementById("options").addEventListener("click", (event) => {
  const option = event.target.closest("[data-option-index]");

  if (option) {
    chooseAnswer(Number(option.dataset.optionIndex));
  }
});

document.getElementById("questionNav").addEventListener("click", (event) => {
  const questionButton = event.target.closest("[data-question-index]");

  if (questionButton) {
    goToQuestion(Number(questionButton.dataset.questionIndex));
  }
});

document.getElementById("review").addEventListener("click", (event) => {
  const reviewButton = event.target.closest("[data-review-mode]");

  if (reviewButton) {
    reviewMode = reviewButton.dataset.reviewMode;
    renderReview();
  }
});

document
  .getElementById("previousQuestion")
  .addEventListener("click", showPreviousQuestion);
document
  .getElementById("nextQuestion")
  .addEventListener("click", showNextQuestion);
document.getElementById("submitExam").addEventListener("click", () => {
  submitExam();
});
document.getElementById("backHome").addEventListener("click", showHome);
