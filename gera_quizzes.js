// gera_quizzes.js
const fs = require("fs");

const subjects = ["Matemática", "Português", "Direito Constitucional", "Direito Adninistrativo", "Informática"];
const quizzes = [];

let globalId = 1;

subjects.forEach(subject => {
  const questions = [];
  for (let i = 1; i <= 200; i++) {
    questions.push({
      id: globalId++,
      question: `${subject} - Pergunta ${i}?`,
      options: ["Opção A", "Opção B", "Opção C", "Opção D"],
      answer: "Opção A",
      points: Math.floor(Math.random() * 10) + 5
    });
  }
  quizzes.push({ subject, questions });
});

fs.writeFileSync("quizzes.json", JSON.stringify(quizzes, null, 2), "utf-8");

console.log("Arquivo quizzes.json gerado com sucesso!");
