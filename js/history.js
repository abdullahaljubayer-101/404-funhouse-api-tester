// Past requests, saved in this browser without secrets.

const HISTORY_KEY = "404-funhouse-history";
const HISTORY_LIMIT = 15;
const SECRET_NAME = /pass|token|secret|auth|session|signature|credential|(api|access|private|client|subscription)[-_]?key|^(key|sig|pin|otp|code|jwt|appid)$/i;

function loadHistory() {
  try {
    const items = JSON.parse(localStorage.getItem(HISTORY_KEY)) ?? [];
    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
}

function saveHistory(items) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(items));
  } catch {
    // Private windows can block storage. The app works without a history.
  }
}

function addToHistory({ method, url, headers, body }) {
  const item = {
    method,
    url: urlWithoutSecrets(url),
    headerNames: headers.map((header) => header.name),
    body: bodyWithoutSecrets(body),
  };
  const same = (other) => other.method === item.method && other.url === item.url && other.body === item.body;
  saveHistory([item, ...loadHistory().filter((other) => !same(other))].slice(0, HISTORY_LIMIT));
}

function clearHistory() {
  saveHistory([]);
}

/** Removes a login from the address and empties parameters like ?token=. */
function urlWithoutSecrets(address) {
  const url = new URL(address);
  url.username = "";
  url.password = "";
  url.hash = "";
  for (const name of [...url.searchParams.keys()]) if (SECRET_NAME.test(name)) url.searchParams.set(name, "");
  return url.href;
}

/** Empties fields like "password" in the JSON body, also deep inside. */
function bodyWithoutSecrets(body) {
  if (!body) return "";
  let found = false;
  const clean = JSON.parse(body, (name, value) => {
    if (!SECRET_NAME.test(name)) return value;
    found = true;
    return "";
  });
  return found ? JSON.stringify(clean, null, 2) : body;
}
