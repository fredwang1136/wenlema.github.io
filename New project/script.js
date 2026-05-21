const app = document.querySelector(".app");
const form = document.querySelector("#questionForm");
const input = document.querySelector("#questionInput");
const ritualHexagram = document.querySelector("#ritualHexagram");
const resultHexagramBg = document.querySelector("#resultHexagramBg");
const askedQuestion = document.querySelector("#askedQuestion");
const hexagramName = document.querySelector("#hexagramName");
const classicText = document.querySelector("#classicText");
const readingText = document.querySelector("#readingText");
const againButton = document.querySelector("#againButton");

function drawHexagram(lines, target) {
  target.innerHTML = "";
  [...lines].reverse().forEach((line) => {
    const el = document.createElement("div");
    el.className = `hex-line${line ? "" : " broken"}`;
    target.appendChild(el);
  });
}

function setResult(result) {
  const { question, hexagram } = result;
  askedQuestion.textContent = `所问：${question}`;
  hexagramName.textContent = hexagram.name;
  classicText.textContent = hexagram.classic;
  readingText.textContent = hexagram.reading;
  drawHexagram(hexagram.lines, ritualHexagram);
  drawHexagram(hexagram.lines, resultHexagramBg);
}

async function requestDivination(question) {
  const response = await fetch("/api/divination", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ question })
  });
  const payload = await response.json();

  if (!response.ok) {
    throw new Error(payload.error || "起卦失败，请稍后再试。");
  }

  return payload;
}

function playRitual(result) {
  setResult(result);
  app.dataset.state = "ritual";
  document.querySelector(".ritual-view").setAttribute("aria-hidden", "false");
  document.querySelector(".result-view").setAttribute("aria-hidden", "true");

  window.setTimeout(() => {
    app.dataset.state = "result";
    document.querySelector(".ritual-view").setAttribute("aria-hidden", "true");
    document.querySelector(".result-view").setAttribute("aria-hidden", "false");
  }, 5000);
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const question = input.value.trim();
  if (!question) return;

  input.disabled = true;
  input.blur();
  input.placeholder = "正在焚香起卦...";

  try {
    const result = await requestDivination(question);
    playRitual(result);
  } catch (error) {
    input.disabled = false;
    input.placeholder = error.message;
    input.focus();
  }
});

againButton.addEventListener("click", () => {
  app.dataset.state = "asking";
  input.value = "";
  input.disabled = false;
  input.placeholder = "例如：这件事是否值得继续推进？";
  document.querySelector(".ritual-view").setAttribute("aria-hidden", "true");
  document.querySelector(".result-view").setAttribute("aria-hidden", "true");
  window.setTimeout(() => input.focus(), 450);
});

window.addEventListener("load", () => {
  input.focus();
});
