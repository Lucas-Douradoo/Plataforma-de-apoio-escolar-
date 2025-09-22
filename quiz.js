// ============================
// QUIZZES DIRETAMENTE NO JS
// ============================
const quizzes = [
  {id:1, subject:"Matemática", question:"Quanto é 7 × 8?", options:["54","56","58","48"], answer:"56", points:10},
  {id:2, subject:"Matemática", question:"Quanto é 9 + 6?", options:["15","16","14","17"], answer:"15", points:5},
  {id:3, subject:"Matemática", question:"Qual é a raiz quadrada de 64?", options:["6","8","7","9"], answer:"8", points:5},
  {id:4, subject:"Matemática", question:"Quanto é 12 ÷ 4?", options:["2","3","4","6"], answer:"3", points:5},
  {id:5, subject:"Matemática", question:"Quanto é 15 - 7?", options:["6","8","9","7"], answer:"8", points:5},
  {id:6, subject:"Matemática", question:"Qual é 9²?", options:["81","72","79","90"], answer:"81", points:8},
  {id:7, subject:"Matemática", question:"Quanto é 5 × 12?", options:["50","60","55","65"], answer:"60", points:10},
  {id:8, subject:"Matemática", question:"Quanto é 100 ÷ 25?", options:["2","4","5","6"], answer:"4", points:5},
  {id:9, subject:"Matemática", question:"Quanto é 8 + 15?", options:["22","23","24","25"], answer:"23", points:5},
  {id:10, subject:"Matemática", question:"Quanto é 20 × 3?", options:["50","60","70","80"], answer:"60", points:10},
  {id:11, subject:"Português", question:"Qual pronome substitui 'Maria' em 'Maria foi ao mercado'?", options:["Ela","Aquela","Seu","Lhe"], answer:"Ela", points:8},
  {id:12, subject:"Português", question:"Qual é o plural de 'cidadão'?", options:["cidadãos","cidadães","cidadãoss","cidadania"], answer:"cidadãos", points:9},
  {id:13, subject:"Português", question:"Qual é o antônimo de 'feliz'?", options:["triste","alegre","contente","satisfeito"], answer:"triste", points:5},
  {id:14, subject:"Português", question:"Qual é a forma correta: 'Houveram problemas' ou 'Houve problemas'?", options:["Houveram problemas","Houve problemas"], answer:"Houve problemas", points:8},
  {id:15, subject:"Português", question:"Qual palavra está grafada corretamente?", options:["exceção","execessão","excessão","exseção"], answer:"exceção", points:7},
  {id:16, subject:"Português", question:"Escolha a forma correta: 'A gente' ou 'A genta'?", options:["A gente","A genta"], answer:"A gente", points:5},
  {id:17, subject:"Português", question:"Qual é o plural de 'cão'?", options:["cães","cãos","caes","cãoes"], answer:"cães", points:5},
  {id:18, subject:"Português", question:"Complete a frase: 'Eu ___ ao mercado.'", options:["vou","vouo","vo","vouh"], answer:"vou", points:5},
  {id:19, subject:"Português", question:"Qual a função do sujeito em uma frase?", options:["Indicar quem pratica a ação","Indicar o tempo","Indicar o objeto","Indicar o adjetivo"], answer:"Indicar quem pratica a ação", points:6},
  {id:20, subject:"Português", question:"Escolha a frase correta:", options:["Ele foram ao mercado","Eles foram ao mercado","Eles foi ao mercado","Ele foram ao mercado"], answer:"Eles foram ao mercado", points:6},
];

// ============================
// Seletores do DOM
// ============================
const subjectSelect = document.getElementById("subjectSelect");
const startQuizBtn = document.getElementById("startQuiz");
const quizContainer = document.getElementById("quizContainer");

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
// Função para pegar perguntas por matéria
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
// Função para obter ID do usuário ou visitante
// ============================
function getUserId() {
  const user = JSON.parse(localStorage.getItem('logged_v1')) || null;
  return user ? user.id : 'visitante';
}

// ============================
// Função para adicionar pontos e histórico
// ============================
function addPoints(quizItem, correct) {
  const userId = getUserId();
  const points = parseInt(quizItem.points);
  
  const currentPoints = parseInt(localStorage.getItem("quizPoints") || "0");
  if (correct) {
    localStorage.setItem("quizPoints", currentPoints + points);
  }

  const db = JSON.parse(localStorage.getItem('points_v1')) || {};
  if (!db[userId]) {
    db[userId] = { points: 0, correct: 0, attempted: 0, history: [] };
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
  localStorage.setItem('points_v1', JSON.stringify(db));
}

// ============================
// Função para renderizar quiz
// ============================
function renderQuiz(questions) {
  quizContainer.innerHTML = "";
  questions.forEach((q, index) => {
    const card = document.createElement("div");
    card.className = "card";
    card.style.marginBottom = "1.5rem";
    card.innerHTML = `
      <h4>${index + 1}. [${q.subject}] ${q.question}</h4>
      <div class="options">
        ${q.options.map(opt => `<button class="btn option-btn" data-answer="${q.answer}" data-points="${q.points}" data-id="${q.id}">${opt}</button>`).join('')}
      </div>
      <div class="feedback-container"></div>
    `;
    quizContainer.appendChild(card);

    card.querySelectorAll(".option-btn").forEach(btn => {
      btn.addEventListener("click", handleAnswerClick);
    });
  });

  const finishBtn = document.createElement("button");
  finishBtn.textContent = "Finalizar Quiz";
  finishBtn.className = "btn big";
  finishBtn.style.display = "none";
  finishBtn.style.marginTop = "1rem";
  finishBtn.addEventListener("click", handleQuizFinish);
  quizContainer.appendChild(finishBtn);

  const perfBtn = document.createElement("a");
  perfBtn.href = "performance.html";
  perfBtn.textContent = "Ver desempenho";
  perfBtn.className = "btn";
  perfBtn.style.display = "block";
  perfBtn.style.marginTop = "1rem";
  quizContainer.appendChild(perfBtn);

  const checkInterval = setInterval(() => {
    if (isQuizCompleted(quizContainer)) {
      finishBtn.style.display = "block";
      clearInterval(checkInterval);
    }
  }, 1000);
}

// ============================
// Função para verificar se o quiz foi completado
// ============================
function isQuizCompleted(container) {
  const allButtons = container.querySelectorAll(".option-btn");
  return Array.from(allButtons).every(btn => btn.disabled);
}

// ============================
// Função para lidar com clique na resposta
// ============================
function handleAnswerClick(e) {
  const btn = e.currentTarget;
  const answer = btn.dataset.answer;
  const points = parseInt(btn.dataset.points);
  const quizId = btn.dataset.id;
  const question = btn.parentElement.parentElement.querySelector('h4').textContent.split('] ')[1];
  const correct = btn.innerText === answer;
  const feedbackContainer = btn.parentElement.parentElement.querySelector('.feedback-container');

  // Exibir mensagem de feedback visual
  const feedbackMessage = document.createElement('p');
  feedbackMessage.className = `feedback-message ${correct ? 'correct' : 'wrong'}`;
  feedbackMessage.textContent = `Pergunta respondida: ${correct ? `Correto! +${points} pontos` : `Errado! Resposta correta: ${answer}`}`;
  feedbackContainer.appendChild(feedbackMessage);

  // Alert (mantido para feedback adicional)
  if (correct) {
    alert(`✅ Correto! Você ganhou ${points} pontos`);
    addPoints({ id: quizId, question, points }, true);
  } else {
    alert(`❌ Errado! Resposta correta: ${answer}`);
    addPoints({ id: quizId, question, points }, false);
  }

  btn.parentElement.querySelectorAll("button").forEach(b => b.disabled = true);
}

// ============================
// Função para finalizar o quiz
// ============================
function handleQuizFinish() {
  const userId = getUserId();
  const db = JSON.parse(localStorage.getItem('points_v1')) || {};
  const record = db[userId] || { points: 0, correct: 0, attempted: 0, history: [] };
  const totalPoints = record.points || parseInt(localStorage.getItem("quizPoints") || "0");
  alert(`Quiz finalizado! Sua pontuação total: ${totalPoints} pontos.`);
}

// ============================
// Evento do botão iniciar quiz
// ============================
startQuizBtn.addEventListener("click", () => {
  const selectedSubject = subjectSelect.value;
  const questions = getQuestionsBySubject(selectedSubject);
  renderQuiz(questions);
});