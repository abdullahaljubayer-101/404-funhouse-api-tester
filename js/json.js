// Reading, coloring and comparing JSON.

/** Gives { ok: true, value } or { ok: false }. */
function parseJson(text) {
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false };
  }
}

/**
 * Adds line breaks and spaces to valid JSON. It works on the text itself,
 * because JSON.parse would change very big numbers.
 */
function tidyJson(text) {
  const tokens = text.match(/"(?:\\.|[^"\\])*"|[{}[\],:]|[^\s{}[\],:"]+/g) ?? [];
  let result = "";
  let depth = 0;
  const newLine = () => "\n" + "  ".repeat(depth);

  tokens.forEach((token, i) => {
    const empty = (token === "{" && tokens[i + 1] === "}") || (token === "[" && tokens[i + 1] === "]");
    const closesEmpty = (token === "}" && tokens[i - 1] === "{") || (token === "]" && tokens[i - 1] === "[");

    if (token === "{" || token === "[") {
      depth++;
      result += token + (empty ? "" : newLine());
    } else if (token === "}" || token === "]") {
      depth--;
      result += (closesEmpty ? "" : newLine()) + token;
    } else if (token === ",") {
      result += token + newLine();
    } else {
      result += token === ":" ? ": " : token;
    }
  });
  return result;
}

/** Shows JSON text in color. Everything goes in as plain text, so a response can never run as code. */
function showJson(element, text) {
  const parts = document.createDocumentFragment();
  const pattern = /("(?:\\.|[^"\\])*")(\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g;
  let last = 0;

  for (const match of text.matchAll(pattern)) {
    parts.append(text.slice(last, match.index));
    const word = document.createElement("span");
    word.textContent = match[1] ?? match[0];
    if (match[1]) word.className = match[2] ? "json-key" : "json-text";
    else word.className = /\d/.test(match[0]) ? "json-number" : "json-word";
    parts.append(word, match[2] ?? "");
    last = match.index + match[0].length;
  }
  parts.append(text.slice(last));
  element.replaceChildren(parts);
}

/** Says where two JSON values are different, or gives null. The order of keys does not matter. */
function findDifference(actual, expected, path = "the response") {
  const type = (value) => (value === null ? "null" : Array.isArray(value) ? "a list" : typeof value);
  const show = (value) => {
    const text = JSON.stringify(value);
    return text.length > 60 ? text.slice(0, 60) + "…" : text;
  };

  if (type(actual) !== type(expected)) return `${path} is ${show(actual)}, expected ${show(expected)}`;
  if (typeof actual !== "object" || actual === null)
    return actual === expected ? null : `${path} is ${show(actual)}, expected ${show(expected)}`;

  if (Array.isArray(actual) && actual.length !== expected.length)
    return `${path} has ${actual.length} items, expected ${expected.length}`;

  const inside = (key) => {
    if (Array.isArray(actual)) return `${path === "the response" ? "" : path}[${key}]`;
    return path === "the response" ? key : `${path}.${key}`;
  };
  for (const key of Object.keys(expected)) {
    if (!Object.hasOwn(actual, key)) return `${inside(key)} is missing`;
    const difference = findDifference(actual[key], expected[key], inside(key));
    if (difference) return difference;
  }
  const extra = Object.keys(actual).find((key) => !Object.hasOwn(expected, key));
  return extra === undefined ? null : `${inside(extra)} was not expected`;
}
