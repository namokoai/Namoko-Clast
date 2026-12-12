import "./styles.css";

const loginPanel = document.getElementById("login-panel");
const workspace = document.getElementById("workspace");
const requestForm = document.getElementById("request-code-form");
const verifyForm = document.getElementById("verify-code-form");
const emailInput = document.getElementById("admin-email");
const codeInput = document.getElementById("admin-code");
const authMessage = document.getElementById("auth-message");
const requestButton = document.getElementById("request-code");
const verifyButton = document.getElementById("verify-code");
const inbox = document.getElementById("inbox-list");
const message = document.getElementById("admin-message");
const refreshButton = document.getElementById("refresh-inbox");
const logoutButton = document.getElementById("logout");

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

async function api(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { Accept: "application/json", ...(options.headers || {}) },
    cache: "no-store"
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "The request could not be completed.");
  return data;
}

function showWorkspace() {
  loginPanel.hidden = true;
  workspace.hidden = false;
  loadInbox();
}

function showLogin() {
  workspace.hidden = true;
  loginPanel.hidden = false;
  requestForm.hidden = false;
  verifyForm.hidden = true;
}

requestForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  requestButton.disabled = true;
  authMessage.textContent = "Sending a secure sign-in code…";
  try {
    const data = await api("/api/auth/request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: emailInput.value })
    });
    authMessage.textContent = data.message || "Check your administrator email for the code.";
    requestForm.hidden = true;
    verifyForm.hidden = false;
    codeInput.focus();
  } catch (error) {
    authMessage.textContent = error.message;
  } finally {
    requestButton.disabled = false;
  }
});

verifyForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  verifyButton.disabled = true;
  authMessage.textContent = "Verifying code…";
  try {
    await api("/api/auth/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: emailInput.value, code: codeInput.value })
    });
    showWorkspace();
  } catch (error) {
    authMessage.textContent = error.message;
    codeInput.select();
  } finally {
    verifyButton.disabled = false;
  }
});

async function loadInbox() {
  refreshButton.disabled = true;
  inbox.replaceChildren();
  try {
    const data = await api("/api/admin/inbox");
    const items = Array.isArray(data.messages) ? data.messages : [];
    message.textContent = items.length
      ? `${items.length} private message(s). Unpublished items older than seven days are automatically deleted.`
      : "Your inbox is clear.";
    if (!items.length) inbox.append(element("p", "empty-state", "Your private inbox is clear."));
    items.forEach((item) => inbox.append(renderMessage(item)));
  } catch (error) {
    message.textContent = error.message;
    if (/session expired|sign in/i.test(error.message)) showLogin();
  } finally {
    refreshButton.disabled = false;
  }
}

function renderMessage(item) {
  const card = element("article", "inbox-card");
  const meta = element("div", "inbox-meta");
  meta.append(
    element("span", "inbox-id", `MESSAGE #${item.id}`),
    element("span", `inbox-status status-${item.status}`, String(item.status || "pending").toUpperCase()),
    element("span", "inbox-date", item.createdAt || "")
  );
  const question = element("p", "inbox-question", item.question);
  const answerLabel = element("label", "admin-field-label", "Your answer");
  const answer = document.createElement("textarea");
  answer.className = "admin-answer";
  answer.rows = 4;
  answer.maxLength = 5000;
  answer.placeholder = "Write a thoughtful answer…";
  answer.value = item.answer || "";

  const actions = element("div", "inbox-actions");
  const publishLabel = element("label", "publish-toggle");
  const publish = document.createElement("input");
  publish.type = "checkbox";
  publish.checked = item.status === "published";
  publishLabel.append(publish, element("span", "", "Publish publicly"));

  const save = element("button", "button button-primary", "Save answer");
  save.type = "button";
  const remove = element("button", "button button-danger", "Delete");
  remove.type = "button";
  actions.append(publishLabel, save, remove);

  save.addEventListener("click", async () => {
    save.disabled = true;
    try {
      await api("/api/admin/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, answer: answer.value, publish: publish.checked })
      });
      message.textContent = publish.checked ? "Answer saved and published." : "Private answer saved.";
      await loadInbox();
    } catch (error) {
      message.textContent = error.message;
      save.disabled = false;
    }
  });

  remove.addEventListener("click", async () => {
    if (!window.confirm("Permanently delete this message?")) return;
    remove.disabled = true;
    try {
      await api("/api/admin/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id })
      });
      message.textContent = "Message deleted.";
      await loadInbox();
    } catch (error) {
      message.textContent = error.message;
      remove.disabled = false;
    }
  });

  card.append(meta, question, answerLabel, answer, actions);
  return card;
}

refreshButton.addEventListener("click", loadInbox);

logoutButton.addEventListener("click", async () => {
  logoutButton.disabled = true;
  try {
    await api("/api/auth/logout", { method: "POST" });
  } finally {
    logoutButton.disabled = false;
    showLogin();
    authMessage.textContent = "You have been signed out.";
  }
});

async function init() {
  try {
    await api("/api/auth/me");
    showWorkspace();
  } catch {
    showLogin();
  }
}

init();
