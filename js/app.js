// Connects the page with the code in the other files.

const $ = (id) => document.getElementById(id);

// Coloring a very long text would freeze the page, so long answers are shown plain or cut.
const COLOR_LIMIT = 300_000;
const SHOW_LIMIT = 2_000_000;

const SAMPLE_API = "https://jsonplaceholder.typicode.com";
const SAMPLES = [
  { name: "A list of users", method: "GET", path: "/users", status: 200, size: 10 },
  { name: "One post", method: "GET", path: "/posts/1", status: 200 },
  { name: "Create a post", method: "POST", path: "/posts", status: 201, body: { title: "Hello", body: "From the funhouse", userId: 1 } },
  { name: "Get lost (404)", method: "GET", path: "/posts/0", status: 404 },
];

let lastResponse = null;
let running = null; // the AbortController while a request is on its way

// Request form

$("request-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (running) running.abort();
  else send();
});
$("method").addEventListener("change", updateBody);
$("body").addEventListener("input", updateBody);
$("add-header").addEventListener("click", () => addHeader().querySelector("input").focus());
$("tidy").addEventListener("click", () => {
  if (parseJson($("body").value).ok) $("body").value = tidyJson($("body").value);
  updateBody();
});

function addHeader(name = "") {
  const row = document.createElement("div");
  row.className = "header-row";

  const field = (label, value) => {
    const input = document.createElement("input");
    input.placeholder = label;
    input.value = value;
    input.autocomplete = "off";
    input.spellcheck = false;
    input.setAttribute("aria-label", `Header ${label.toLowerCase()}`);
    return input;
  };
  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "remove";
  remove.textContent = "×";
  remove.setAttribute("aria-label", "Remove this header");
  remove.addEventListener("click", () => {
    row.remove();
    $("add-header").focus();
  });

  row.append(field("Name", name), field("Value", ""), remove);
  $("headers").append(row);
  return row;
}

function readHeaders() {
  const headers = [...$("headers").children].map((row) => {
    const [name, value] = row.querySelectorAll("input");
    return { name: name.value.trim(), value: value.value.trim() };
  });
  const token = readToken($("token").value.trim());
  if (token) headers.unshift({ name: "Authorization", value: token });
  return headers.filter((header) => header.name);
}

/** GET and HEAD have no body. For the others, say early if the JSON is wrong. */
function updateBody() {
  const unused = WITHOUT_BODY.includes($("method").value);
  const text = $("body").value.trim();
  const wrong = !unused && text !== "" && !parseJson(text).ok;

  $("body").disabled = unused;
  $("tidy").disabled = unused || text === "" || wrong;
  $("body").setAttribute("aria-invalid", wrong);
  $("body-note").textContent = unused ? `${$("method").value} requests have no body.` : wrong ? "Not valid JSON yet." : "";
}

function fillForm({ method, url, headerNames = [], body = "" }) {
  $("method").value = method;
  $("url").value = url;
  $("token").value = "";
  $("headers").replaceChildren();
  for (const name of headerNames) if (name !== "Authorization") addHeader(name);
  $("body").value = body;
  showMessage("");
  updateBody();
}

// Sending

async function send() {
  showMessage("");
  const input = {
    method: $("method").value,
    address: $("url").value.trim(),
    headers: readHeaders(),
    body: $("body").value.trim(),
  };

  let prepared;
  try {
    prepared = buildRequest(input);
  } catch (error) {
    if (!(error instanceof RequestProblem)) throw error;
    showMessage(error.message);
    return;
  }
  const { request, blocked } = prepared;
  if (blocked.length > 0) showMessage(`Browsers do not let websites set ${blocked.join(", ")}, so it was left out.`);

  addToHistory({
    method: input.method,
    url: readAddress(input.address).href,
    headers: input.headers,
    body: WITHOUT_BODY.includes(input.method) ? "" : input.body,
  });
  showHistory();

  running = new AbortController();
  $("send").textContent = "Stop";
  setStatus("Waiting…", "");
  $("results").replaceChildren();
  lastResponse = null;
  // On a phone the answer is further down the page.
  if (matchMedia("(max-width: 760px)").matches) $("response-title").scrollIntoView({ block: "start" });

  try {
    lastResponse = await sendRequest(request, running.signal);
    showResponse(lastResponse);
    runChecks();
  } catch (error) {
    showFailure(error, request);
  } finally {
    running = null;
    $("send").textContent = "Send";
  }
}

// Response

function setStatus(text, kind) {
  $("status").textContent = text;
  $("status").className = `stamp ${kind}`;
  $("time").textContent = "";
  $("size").textContent = "";
  $("copy").disabled = true;
}

function showResponse(response) {
  setStatus(`${response.status} ${response.statusText}`.trim(), response.status < 400 ? "good" : "bad");
  $("time").textContent = `${response.time} ms`;
  $("size").textContent = response.size < 1000 ? `${response.size} bytes` : `${(response.size / 1000).toFixed(1)} kB`;

  const body = $("response-body");
  if (!response.readable) {
    body.textContent = `This answer is a file (${response.type}), so it cannot be shown as text.`;
  } else if (response.text === "") {
    body.textContent = "The answer has no body.";
  } else {
    const text = response.json.ok ? tidyJson(response.text) : response.text;
    if (response.json.ok && text.length < COLOR_LIMIT) showJson(body, text);
    else body.textContent = text.length > SHOW_LIMIT ? `${text.slice(0, SHOW_LIMIT)}\n\nThe rest is too long to show. Copy gives you all of it.` : text;
    $("copy").disabled = false;
  }
  body.scrollTop = 0;

  $("response-headers").textContent =
    response.headers.map(([name, value]) => `${name}: ${value}`).join("\n") || "The API does not share its headers with websites.";
}

function showFailure(error, request) {
  if (error.name === "AbortError") {
    setStatus("Stopped", "");
    $("response-body").textContent = "You stopped this request.";
    return;
  }
  setStatus("No answer", "bad");
  $("response-headers").textContent = "There was no answer, so there are no headers.";
  $("response-body").textContent = [
    `${new URL(request.url).host} did not answer, or the browser blocked the answer.`,
    "",
    "Browsers do not say which one it was. Please check:",
    "1. Is the address right, and is the API running?",
    "2. Does the API allow calls from other websites (CORS)?",
    "3. Is your internet connection working?",
  ].join("\n");
}

$("copy").addEventListener("click", async () => {
  const text = lastResponse.json.ok ? tidyJson(lastResponse.text) : lastResponse.text;
  try {
    await navigator.clipboard.writeText(text);
    $("copy").textContent = "Copied";
  } catch {
    $("copy").textContent = "Could not copy";
  }
  setTimeout(() => ($("copy").textContent = "Copy"), 1500);
});

const tabs = [$("tab-body"), $("tab-headers")];
for (const tab of tabs) {
  tab.addEventListener("click", () => openTab(tab));
  tab.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    const other = tabs.find((item) => item !== tab);
    openTab(other);
    other.focus();
  });
}

function openTab(chosen) {
  for (const tab of tabs) {
    tab.setAttribute("aria-selected", tab === chosen);
    tab.tabIndex = tab === chosen ? 0 : -1;
    $(tab.getAttribute("aria-controls")).hidden = tab !== chosen;
  }
}

// Checks

$("run-checks").addEventListener("click", () => {
  if (!lastResponse) showResults([{ name: "There is no response to check yet", passed: false, detail: "Send a request first." }]);
  else if (!runChecks()) showResults([{ name: "No check is turned on", passed: false, detail: "Tick at least one box above." }]);
});

/** Runs every ticked check. Gives false if none is ticked. */
function runChecks() {
  const results = [];
  if ($("check-status").checked) results.push(checkStatus(lastResponse, $("expected-status").valueAsNumber));
  if ($("check-size").checked) results.push(checkSize(lastResponse, $("expected-size").valueAsNumber));
  if ($("check-json").checked) results.push(checkJson(lastResponse, $("expected-json").value));
  showResults(results);
  return results.length > 0;
}

function showResults(results) {
  $("results").replaceChildren(
    ...results.map(({ name, passed, detail }) => {
      const item = document.createElement("li");
      item.className = passed ? "passed" : "failed";
      const title = document.createElement("strong");
      title.textContent = name;
      item.append(title, ` ${detail || (passed ? "Yes!" : "")}`);
      return item;
    }),
  );
}

// Samples

for (const sample of SAMPLES) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = sample.name;
  button.addEventListener("click", () => {
    if (running) return;
    fillForm({
      method: sample.method,
      url: SAMPLE_API + sample.path,
      body: sample.body ? JSON.stringify(sample.body, null, 2) : "",
    });
    $("check-status").checked = true;
    $("expected-status").value = sample.status;
    $("check-size").checked = sample.size !== undefined;
    $("expected-size").value = sample.size ?? 0;
    $("check-json").checked = false;
    send();
  });
  $("samples").append(button);
}

// Past requests

$("clear-history").addEventListener("click", () => {
  clearHistory();
  showHistory();
});

function showHistory() {
  const items = loadHistory();
  $("clear-history").disabled = items.length === 0;
  $("history").replaceChildren(
    ...items.map((item) => {
      const button = document.createElement("button");
      button.type = "button";
      const method = document.createElement("b");
      method.textContent = item.method;
      const address = document.createElement("span");
      address.textContent = item.url.replace(/^https?:\/\//, "");
      button.title = item.url;
      button.append(method, address);
      button.addEventListener("click", () => {
        fillForm(item);
        $("url").focus();
      });
      const row = document.createElement("li");
      row.append(button);
      return row;
    }),
  );
  if (items.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty";
    empty.textContent = "Your requests show up here.";
    $("history").append(empty);
  }
}

function showMessage(text) {
  $("message").textContent = text;
  $("message").hidden = text === "";
}

updateBody();
showHistory();
