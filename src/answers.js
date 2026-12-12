const container = document.getElementById("answer-list");
const count = document.getElementById("answer-count");

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function formatDate(value) {
  if (!value) return "Published";
  const normalized = String(value).includes("T")
    ? String(value)
    : String(value).replace(" ", "T") + "Z";
  const date = new Date(normalized);
  return Number.isNaN(date.valueOf())
    ? "Published"
    : date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

function renderAnswer(entry, index) {
  const item = element("article", "answer-item");
  const number = element("span", "answer-number", String(index + 1).padStart(2, "0"));
  const content = element("div", "answer-content");
  content.append(
    element("h2", "", entry.question),
    element("p", "answer-response", entry.answer),
    element("span", "answer-date", formatDate(entry.publishedAt))
  );
  item.append(number, content);
  return item;
}

async function loadAnswers() {
  try {
    const response = await fetch("/api/answers", {
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) throw new Error("The public Q&A feed is temporarily unavailable.");
    const data = await response.json();
    const answers = Array.isArray(data.answers) ? data.answers.slice(0, 25) : [];
    count.textContent = answers.length + (answers.length === 1 ? " published answer" : " published answers");
    container.replaceChildren();

    if (!answers.length) {
      container.append(element("p", "empty-state", "No published answers yet. Check back soon."));
      return;
    }

    answers.forEach((entry, index) => container.append(renderAnswer(entry, index)));
  } catch (error) {
    count.textContent = "Unavailable";
    container.replaceChildren(element("p", "empty-state", error.message || "Could not load published answers."));
  }
}

loadAnswers();
