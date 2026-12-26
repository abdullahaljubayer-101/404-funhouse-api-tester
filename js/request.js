// Preparing and sending the request.

const WITHOUT_BODY = ["GET", "HEAD"];

/** A problem the user can fix. The message is shown on the page. */
class RequestProblem extends Error {}

function readAddress(text) {
  if (!text) throw new RequestProblem("Write an API address first.");
  const local = /^(localhost|127\.|\[::1\])/i.test(text);
  const address = /^[a-z][a-z\d+.-]*:\/\//i.test(text) ? text : (local ? "http://" : "https://") + text;

  if (!URL.canParse(address)) throw new RequestProblem("This address does not look right. Check it for typing mistakes.");
  const url = new URL(address);
  if (!["http:", "https:"].includes(url.protocol)) throw new RequestProblem("The address has to start with http:// or https://");

  const thisComputer = /^(localhost|127\.\d+\.\d+\.\d+|\[::1\])$/.test(url.hostname) || url.hostname.endsWith(".localhost");
  if (location.protocol === "https:" && url.protocol === "http:" && !thisComputer)
    throw new RequestProblem("Browsers block http:// addresses on a secure page. Use https://, or run 404 Funhouse on your own computer.");
  return url;
}

/** A token without a space gets "Bearer" in front. "Basic abc" stays as it is. */
function readToken(text) {
  return text && !text.includes(" ") ? `Bearer ${text}` : text;
}

/** Turns what the user wrote into a Request, or throws a RequestProblem. */
function buildRequest({ method, address, headers, body }) {
  const url = readAddress(address);
  const list = new Headers();
  for (const { name, value } of headers) {
    try {
      list.append(name, value);
    } catch {
      throw new RequestProblem(`The header "${name}" has a letter that is not allowed in headers.`);
    }
  }

  const options = { method, headers: list };
  if (body && !WITHOUT_BODY.includes(method)) {
    if (!parseJson(body).ok) throw new RequestProblem("The JSON body is not valid. Check the commas and quotes.");
    options.body = body;
    if (!list.has("Content-Type")) list.set("Content-Type", "application/json");
  }

  // A login inside the address is not allowed in fetch, so send it as a header.
  if (url.username || url.password) {
    if (!list.has("Authorization"))
      list.set("Authorization", "Basic " + btoa(decodeURIComponent(url.username) + ":" + decodeURIComponent(url.password)));
    url.username = "";
    url.password = "";
  }

  const request = new Request(url, options);
  const blocked = headers.map((header) => header.name).filter((name) => !request.headers.has(name));
  return { request, blocked };
}

async function sendRequest(request, signal) {
  const start = performance.now();
  const response = await fetch(request, { signal });
  const bytes = await response.arrayBuffer();
  const time = Math.round(performance.now() - start);

  const type = response.headers.get("Content-Type") ?? "";
  const readable = !/^(image|audio|video|font)\/(?!svg)|zip|pdf|octet-stream/i.test(type);
  const text = readable ? new TextDecoder().decode(bytes) : "";
  return {
    status: response.status,
    statusText: response.statusText,
    headers: [...response.headers],
    type,
    readable,
    text,
    json: parseJson(text),
    size: bytes.byteLength,
    time,
  };
}
