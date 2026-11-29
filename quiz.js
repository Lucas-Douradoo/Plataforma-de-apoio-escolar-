// ============================
// Seletores do DOM
// ============================
const subjectSelect = document.getElementById("subjectSelect");
const startQuizBtn = document.getElementById("startQuiz");
const quizContainer = document.getElementById("quizContainer");

// ============================
// Banco de perguntas
// ============================
let quizzes = [];
let quizCarregado = false;

// ============================
// CARREGAR PERGUNTAS DO JSON
// ============================
async function carregarQuizzes() {
  try {
    startQuizBtn.disabled = true;
    startQuizBtn.textContent = "Carregando perguntas...";

    const resposta = await fetch("./quizzes.json");

    if (!resposta.ok) {
      throw new Error("Não foi possível encontrar quizzes.json");
    }

    quizzes = await resposta.json();

    if (!Array.isArray(quizzes) || quizzes.length === 0) {
      throw new Error("O arquivo JSON não contém uma lista válida de perguntas.");
    }

    quizCarregado = true;
    startQuizBtn.disabled = false;
    startQuizBtn.textContent = "Começar Quiz";

    console.log(`${quizzes.length} perguntas carregadas com sucesso!`);

  } catch (erro) {
    console.error("Erro ao carregar perguntas:", erro);

    startQuizBtn.disabled = true;
    startQuizBtn.textContent = "Erro ao carregar perguntas";

    quizContainer.innerHTML =
      "<p>Não foi possível carregar as perguntas. Verifique o arquivo quizzes.json e tente novamente.</p>";
  }
}

// ============================
// FUNÇÃO PARA EMBARALHAR ARRAY
// ============================
function shuffleArray(array) {
  let arr = array.slice();

  for (let i = arr.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }

  return arr;
}

// ============================
// PEGAR PERGUNTAS POR MATÉRIA
// ============================
function getQuestionsBySubject(subject) {
  let filtered;

  if (subject === "Aleatório") {
    filtered = [...quizzes];
  } else {
    filtered = quizzes.filter(q => q.subject === subject);
  }

  return shuffleArray(filtered).slice(0, 10);
}

// ============================
// ID DO USUÁRIO
// ============================
function getUserId() {
  const user = JSON.parse(localStorage.getItem("logged_v1")) || null;

  return user ? user.id : "visitante";
}

// ============================
// ADICIONAR PONTOS E HISTÓRICO
// ============================
function addPoints(quizItem, correct) {
  const userId = getUserId();
  const points = parseInt(quizItem.points) || 0;

  const currentPoints = parseInt(
    localStorage.getItem("quizPoints") || "0"
  );

  if (correct) {
    localStorage.setItem("quizPoints", currentPoints + points);
  }

  const db = JSON.parse(localStorage.getItem("points_v1")) || {};

  if (!db[userId]) {
    db[userId] = {
      points: 0,
      correct: 0,
      attempted: 0,
      history: []
    };
  }

  db[userId].attempted++;

  if (correct) {
    db[userId].correct++;
    db[userId].points += points;
  }

  db[userId].history.push({
    quizId: quizItem.id,
    question: quizItem.question,
    correct,
    points: correct ? points : 0,
    date: new Date().toISOString()
  });

  localStorage.setItem("points_v1", JSON.stringify(db));
}

// ============================
// RENDERIZAR QUIZ
// ============================
function renderQuiz(questions) {
  quizContainer.innerHTML = "";

  if (questions.length === 0) {
    quizContainer.textContent = "Não foram encontradas perguntas para essa matéria.";
    return;
  }

  questions.forEach((q, index) => {
    const card = document.createElement("div");
    card.className = "card";
    card.style.marginBottom = "1.5rem";

    const title = document.createElement("h4");
    title.textContent = `${index + 1}. [${q.subject}] ${q.question}`;

    card.appendChild(title);

    const optionsDiv = document.createElement("div");
    optionsDiv.className = "options";

    q.options.forEach(opt => {
      const btn = document.createElement("button");

      btn.className = "btn option-btn";
      btn.textContent = opt;
      btn.dataset.answer = q.answer;
      btn.dataset.points = q.points || 0;
      btn.dataset.id = q.id;

      btn.addEventListener("click", handleAnswerClick);

      optionsDiv.appendChild(btn);
    });

    card.appendChild(optionsDiv);

    const feedback = document.createElement("div");
    feedback.className = "feedback-container";

    card.appendChild(feedback);
    quizContainer.appendChild(card);
  });

  // Botão finalizar
  const finishBtn = document.createElement("button");

  finishBtn.textContent = "Finalizar Quiz";
  finishBtn.className = "btn big";
  finishBtn.style.display = "none";
  finishBtn.style.marginTop = "1rem";

  finishBtn.addEventListener("click", handleQuizFinish);

  quizContainer.appendChild(finishBtn);

  // Botão desempenho
  const perfBtn = document.createElement("a");

  perfBtn.href = "performance.html";
  perfBtn.textContent = "Ver desempenho";
  perfBtn.className = "btn";
  perfBtn.style.display = "block";
  perfBtn.style.marginTop = "1rem";

  quizContainer.appendChild(perfBtn);
}

// ============================
// VERIFICAR SE TODAS FORAM RESPONDIDAS
// ============================
function isQuizCompleted(container) {
  const allButtons = container.querySelectorAll(".option-btn");

  return allButtons.length > 0 &&
    Array.from(allButtons).every(btn => btn.disabled);
}

// ============================
// RESPONDER PERGUNTA
// ============================
function handleAnswerClick(e) {
  const btn = e.currentTarget;

  const answer = btn.dataset.answer;
  const points = parseInt(btn.dataset.points) || 0;
  const quizId = btn.dataset.id;

  const card = btn.parentElement.parentElement;

  const question = card.querySelector("h4").textContent.split("] ")[1];

  const correct = btn.innerText.trim() === answer;

  const feedbackContainer = card.querySelector(".feedback-container");

  const feedbackMessage = document.createElement("p");

  feedbackMessage.className =
    `feedback-message ${correct ? "correct" : "wrong"}`;

  feedbackMessage.textContent = correct
    ? `Correto! +${points} pontos`
    : `Errado! Resposta correta: ${answer}`;

  feedbackContainer.appendChild(feedbackMessage);

  if (correct) {
    alert(`Correto! Você ganhou ${points} pontos.`);
  } else {
    alert(`Errado! Resposta correta: ${answer}`);
  }

  addPoints({
    id: quizId,
    question,
    points
  }, correct);

  // Desabilitar todas as alternativas daquela pergunta
  btn.parentElement.querySelectorAll("button").forEach(b => {
    b.disabled = true;
  });

  // Mostrar botão finalizar quando todas forem respondidas
  if (isQuizCompleted(quizContainer)) {
    const finishBtn = quizContainer.querySelector(".big");

    if (finishBtn) {
      finishBtn.style.display = "block";
    }
  }
}

// ============================
// FINALIZAR QUIZ
// ============================
function handleQuizFinish() {
  const userId = getUserId();

  const db = JSON.parse(localStorage.getItem("points_v1")) || {};

  const record = db[userId] || {
    points: 0,
    correct: 0,
    attempted: 0,
    history: []
  };

  const totalPoints = record.points;

  alert(
    `Quiz finalizado!\n\n` +
    `Acertos: ${record.correct}\n` +
    `Questões respondidas: ${record.attempted}\n` +
    `Pontuação total: ${totalPoints} pontos.`
  );
}

// ============================
// INICIAR QUIZ
// ============================
startQuizBtn.addEventListener("click", () => {
  if (!quizCarregado) {
    alert("Aguarde o carregamento das perguntas.");
    return;
  }

  const selectedSubject = subjectSelect.value;

  const questions = getQuestionsBySubject(selectedSubject);

  renderQuiz(questions);
});

// ============================
// INICIAR CARREGAMENTO
// ============================
carregarQuizzes();
