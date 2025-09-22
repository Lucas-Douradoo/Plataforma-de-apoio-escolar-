/* script.js
 - Gerencia:
   * Autenticação simples (localStorage)
   * Carregamento dos JSONs (seed estático)
   * Quiz: perguntas, validação, pontuação (pontos por pergunta definidos no JSON)
   * Performance: histórico de acertos, pontos
   * Perguntas públicas: postar pergunta e comentários (armazenado em localStorage)
   * Renderizações das páginas: index featured, materials page
*/

/* ---------- helpers ---------- */
const api = { 
  async loadJSON(path) {
    try {
      const res = await fetch(path);
      return await res.json();
    } catch (e) {
      console.warn('Erro carregando', path, e);
      return null;
    }
  }
};

function uid(prefix='id'){ return prefix + '-' + Math.random().toString(36).slice(2,9); }
function nowISO(){ return new Date().toISOString(); }

/* ---------- Authentication (very light) ---------- */
function getUsers(){ return JSON.parse(localStorage.getItem('users_v1')) || []; }
function setUsers(u){ localStorage.setItem('users_v1', JSON.stringify(u)); }
function getLogged(){ return JSON.parse(localStorage.getItem('logged_v1')) || null; }
function setLogged(u){ localStorage.setItem('logged_v1', JSON.stringify(u)); }

function registerUser(e){
  e.preventDefault();
  const name = document.getElementById('regName').value.trim();
  const email = document.getElementById('regEmail').value.trim().toLowerCase();
  const password = document.getElementById('regPassword').value;
  const users = getUsers();
  if(users.find(x=>x.email===email)){ alert('Email já cadastrado'); return; }
  const user = { id: uid('u'), name, email, password, created_at: nowISO() };
  users.push(user); setUsers(users); setLogged(user);
  alert('Cadastro realizado! Você já está logado.'); window.location.href = 'dashboard.html';
}

function loginUser(e){
  e.preventDefault();
  const email = (document.getElementById('loginEmail')?.value || '').trim().toLowerCase();
  const password = document.getElementById('loginPassword')?.value || '';
  const user = getUsers().find(u=>u.email===email && u.password===password);
  if(!user){ alert('Credenciais inválidas'); return; }
  setLogged(user); alert('Login realizado'); window.location.href='dashboard.html';
}

function logout(){
  localStorage.removeItem('logged_v1');
  window.location.href = 'index.html';
}

/* ---------- Points and Performance ---------- */
function getPoints(){ 
  return JSON.parse(localStorage.getItem('points_v1')) || {}; 
}

function setPoints(obj){ 
  localStorage.setItem('points_v1', JSON.stringify(obj)); 
}

function addPointsForUser(userId, quizItem, correct){
  if(!userId) return;
  const db = getPoints();
  if(!db[userId]) db[userId] = { points:0, correct:0, attempted:0, history: [] };
  db[userId].attempted++;
  if(correct){
    db[userId].correct++;
    db[userId].points += (quizItem.points || 5);
  }
  db[userId].history.push({ quizId: quizItem.id, question: quizItem.question, correct, points: correct ? (quizItem.points||5):0, date: nowISO() });
  setPoints(db);
}

/* ---------- Quiz logic (page quiz.html) ---------- */
async function renderQuizPage(){
  const container = document.getElementById('quiz-card');
  if(!container) return;
  const all = await api.loadJSON('data/quizzes.json');
  if(!all || !Array.isArray(all)){ container.innerHTML = '<p>Erro ao carregar quiz.</p>'; return; }

  // shuffle and keep in session
  const shuffled = all.slice().sort(()=>Math.random()-0.5);
  let idx = 0;
  let scoreLocal = 0;
  const user = getLogged();

  function show(){
    if(idx >= shuffled.length){
      container.innerHTML = `<h3>Quiz finalizado</h3><p>Você acertou ${scoreLocal}/${shuffled.length} perguntas.</p>
        <p>Se você estiver logado, seus pontos foram atualizados no perfil.</p>
        <div style="margin-top:8px;"><a class="btn" href="performance.html">Ver desempenho</a></div>`;
      return;
    }
    const q = shuffled[idx];
    container.innerHTML = `
      <h3>${q.subject} — ${q.question}</h3>
      <div class="material-card">
        ${q.options.map((o,i)=>`<button class="btn" style="margin-top:8px;" onclick="window.__quizAnswer('${o.replace(/'/g,"\\'")}', ${q.id})">${o}</button>`).join('')}
      </div>
      <p class="small" style="margin-top:10px">Pergunta ${idx+1} de ${shuffled.length} • Pontos nesta pergunta: ${q.points}</p>
    `;
    // store current question context
    window.__quizCurrent = { q, idx, shuffled, scoreLocal, userId: user?.id || null };
  }

  // initialize global handler used by buttons
  window.__quizAnswer = function(answerText, qid){
    const ctx = window.__quizCurrent;
    if(!ctx) return;
    const q = ctx.q;
    const correct = answerText === q.answer;
    if(correct) { ctx.scoreLocal++; scoreLocal = ctx.scoreLocal; }
    // give feedback
    const feedback = correct ? `Correto! +${q.points} pontos` : `Errado — resposta: ${q.answer}`;
    // update persistent points for logged user
    if(ctx.userId) addPointsForUser(ctx.userId, q, correct);

    // simple feedback then next
    container.innerHTML += `<p style="margin-top:8px;">${feedback}</p>`;
    idx = ctx.idx + 1;
    // small delay to continue
    setTimeout(()=>{ window.__quizCurrent = null; show(); }, 900);
  };

  // start
  show();
}

/* ---------- Materials rendering (materials.html & index featured) ---------- */
async function renderMaterialsPage(){
  const grid = document.getElementById('materials-grid');
  if(!grid) return;
  const data = await api.loadJSON('data/materials.json');
  grid.innerHTML = '';
  (data||[]).forEach(m=>{
    const card = document.createElement('div');
    card.className = 'card material-card';
    card.innerHTML = `
      <h3>${m.title}</h3>
      <p class="meta">${m.description}</p>
      <p class="small"><strong>Dica de estudo:</strong> ${m.study_tips}</p>
      <div style="margin-top:8px">
        ${m.pdf ? `<a class="btn" href="${m.pdf}" target="_blank">📘 Ver PDF</a>` : ''}
        ${m.youtube ? `<a class="btn outline" href="${m.youtube}" target="_blank">🎥 Ver vídeo</a>` : ''}
      </div>
    `;
    grid.appendChild(card);
  });
}

async function renderFeaturedOnIndex(){
  const list = document.getElementById('featured-list');
  if(!list) return;
  const data = await api.loadJSON('data/materials.json');
  const take = (data||[]).slice(0,3);
  list.innerHTML = '';
  take.forEach(m=>{
    const el = document.createElement('div');
    el.className = 'card';
    el.innerHTML = `<h4>${m.title}</h4><p class="meta">${m.description}</p>
      <div style="margin-top:8px"><a class="btn" href="materials.html">Ver material</a></div>`;
    list.appendChild(el);
  });
}

/* ---------- Questions & comments (questions.html) ---------- */
function getQuestionsLocal(){
  let local = JSON.parse(localStorage.getItem('questions_v1'));
  if(!local){ 
    local = null;
  }
  return local;
}

async function ensureQuestionsSeed(){
  let local = JSON.parse(localStorage.getItem('questions_v1'));
  if(!local){
    const seed = await api.loadJSON('data/questions.json');
    localStorage.setItem('questions_v1', JSON.stringify(seed || []));
    return seed || [];
  }
  return local;
}

async function renderQuestionsPage(){
  const el = document.getElementById('questionsList');
  if(!el) return;
  await ensureQuestionsSeed();
  const questions = JSON.parse(localStorage.getItem('questions_v1')) || [];
  const user = getLogged();
  
  if(!questions.length) {
    el.innerHTML = '<p>Nenhuma pergunta ainda. Seja o primeiro!</p>';
    return;
  }
  el.innerHTML = '';
  questions.slice().reverse().forEach(q=>{
    const card = document.createElement('div'); 
    card.className = 'card';

    const commentsHTML = (q.comments||[]).map((c, i)=>{
      const canDelete = user && (c.userId === user.id); 
      return `
        <div style="border-top:1px solid #eef2ff;padding-top:6px;margin-top:6px;">
          <b>${c.author}:</b> ${c.text}
          <div class="small" style="opacity:.7">${new Date(c.created_at).toLocaleString()}</div>
          ${canDelete ? `<button class="btn-delete" onclick="deleteComment('${q.id}', ${i})">Excluir</button>` : ''}
        </div>`;
    }).join('');

    card.innerHTML = `
      <h3>${q.title}</h3>
      <p class="small">${q.body}</p>
      <p class="small">Por: <strong>${q.author||'Anônimo'}</strong> — <em>${new Date(q.created_at).toLocaleString()}</em></p>
      <div id="comments-${q.id}">
        ${commentsHTML}
      </div>
      <div style="margin-top:8px;">
        <input id="cname-${q.id}" placeholder="Ex.: Ana-Estudante" style="padding:8px;border-radius:8px;border:1px solid #e2e8f0;width:45%;" />
        <input id="ctext-${q.id}" placeholder="Seu comentário" style="padding:8px;border-radius:8px;border:1px solid #e2e8f0;width:50%;" />
        <button class="btn" onclick="postComment('${q.id}')">Comentar</button>
      </div>
    `;
    el.appendChild(card);
  });
}

function postQuestion(event){
  event.preventDefault();
  const title = document.getElementById('qtitle').value.trim();
  const body = document.getElementById('qbody').value.trim();
  if(!title || !body) return alert('Preencha título e descrição');
  const user = getLogged();
  const q = { id: uid('q'), title, body, author: user?.name || 'Visitante', created_at: nowISO(), comments: [] };
  const list = JSON.parse(localStorage.getItem('questions_v1')) || [];
  list.push(q);
  localStorage.setItem('questions_v1', JSON.stringify(list));
  document.getElementById('askForm').reset();
  renderQuestionsPage();
}

function postComment(questionId){
  const name = document.getElementById(`cname-${questionId}`).value.trim() || 'Visitante';
  const text = document.getElementById(`ctext-${questionId}`).value.trim();
  if(!text) return alert('Digite seu comentário');

  const list = JSON.parse(localStorage.getItem('questions_v1')) || [];
  const q = list.find(x=>x.id===questionId);
  if(!q) return alert('Pergunta não encontrada');

  const user = getLogged();
  q.comments = q.comments || [];
  q.comments.push({ 
    author: name, 
    text, 
    userId: user?.id || null, 
    created_at: nowISO() 
  });

  localStorage.setItem('questions_v1', JSON.stringify(list));
  renderQuestionsPage();
}

function deleteComment(questionId, commentIndex){
  const user = getLogged();
  if(!user) return alert("Você precisa estar logado para excluir comentários.");

  const list = JSON.parse(localStorage.getItem('questions_v1')) || [];
  const q = list.find(x=>x.id === questionId);
  if(!q) return alert("Pergunta não encontrada");

  const c = q.comments[commentIndex];
  if(c.userId !== user.id) return alert("Você só pode excluir seus próprios comentários.");

  if(confirm("Tem certeza que deseja excluir este comentário?")){
    q.comments.splice(commentIndex, 1);
    localStorage.setItem('questions_v1', JSON.stringify(list));
    renderQuestionsPage();
  }
}

/* ---------- Performance page ---------- */
function renderPerformancePage(){
  const el = document.getElementById('perf-card');
  if(!el) return;
  const user = getLogged();
  const userId = user ? user.id : 'visitante';
  const db = getPoints();
  const record = db[userId] || { points: 0, correct: 0, attempted: 0, history: [] };
  const generalPoints = parseInt(localStorage.getItem("quizPoints") || "0");
  const accuracy = record.attempted ? Math.round((record.correct / record.attempted) * 100) : 0;

  if (!user) {
    el.innerHTML = `
      <p>Você não está logado. Veja sua pontuação geral abaixo:</p>
      <p>Pontos totais: <strong>${generalPoints}</strong></p>
      <p><a class="btn" href="login.html">Faça login para ver seu desempenho detalhado</a></p>
    `;
  } else {
    el.innerHTML = `
      <p><strong>${user.name}</strong> — ${user.email}</p>
      <p>Pontos totais: <strong>${record.points || generalPoints}</strong></p>
      <p>Perguntas respondidas: <strong>${record.attempted}<br></strong> • Acertos: <strong>${record.correct}<br></strong> • Precisão: <strong>${accuracy}%</strong></p>
      <h4>Histórico recente</h4>
      <div>${(record.history||[]).slice().reverse().slice(0,8).map(h=>`<div style="border-top:1px solid #eef2ff;padding:6px;margin-top:6px;"><b>${h.question}</b> — ${h.correct ? `<span style="color:green">acertou (+${h.points})</span>` : `<span style="color:#c0392b">errou</span>`} <div class="small">${new Date(h.date).toLocaleString()}</div></div>`).join('')}</div>
      <div style="margin-top:12px;"><a class="btn" href="dashboard.html">Ir ao perfil</a></div>
    `;
  }
}

/* ---------- Dashboard rendering ---------- */
function renderDashboard(){
  const greet = document.getElementById('userGreeting');
  const pts = document.getElementById('userPoints');
  const user = getLogged();
  if(!greet) return;
  if(!user){
    greet.textContent = 'Olá — visitante (faça login)';
    pts.textContent = parseInt(localStorage.getItem("quizPoints") || "0");
    return;
  }
  const db = getPoints();
  const record = db[user.id] || { points: 0 };
  greet.textContent = `Olá, ${user.name}!`;
  pts.textContent = record.points || parseInt(localStorage.getItem("quizPoints") || "0");
}

/* ---------- Page init: detect which page we're on and run necessary functions ---------- */
document.addEventListener('DOMContentLoaded', async ()=>{
  if(document.getElementById('regName')) {
    document.querySelector('form[onsubmit="registerUser(event)"]').addEventListener('submit', registerUser);
  }
  if(document.getElementById('loginEmail')) {
    document.querySelector('form[onsubmit="loginUser(event)"]').addEventListener('submit', loginUser);
  }

  if(document.getElementById('featured-list')) await renderFeaturedOnIndex();
  if(document.getElementById('materials-grid')) await renderMaterialsPage();
  if(document.getElementById('quiz-card')) await renderQuizPage();
  if(document.getElementById('questionsList')) await renderQuestionsPage();
  if(document.getElementById('perf-card')) renderPerformancePage();
  if(document.getElementById('userGreeting')) renderDashboard();

  if(document.getElementById('askForm')) document.getElementById('askForm').addEventListener('submit', postQuestion);

  const menuToggle = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".nav");
  if (menuToggle && nav) {
    menuToggle.addEventListener("click", () => {
      nav.classList.toggle("active");
      menuToggle.classList.toggle("open");
    });
  }
});

// Menu hamburguer lateral
const menuToggle = document.querySelector(".menu-toggle");
const sideMenu = document.getElementById("sideMenu");
const overlay = document.getElementById("overlay");

menuToggle.addEventListener("click", () => {
  sideMenu.classList.toggle("active");
  overlay.classList.toggle("active");
});

overlay.addEventListener("click", () => {
  sideMenu.classList.remove("active");
  overlay.classList.remove("active");
});