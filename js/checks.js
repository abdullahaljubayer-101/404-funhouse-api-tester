// The checks. Each one gives { name, passed, detail }.

function checkStatus(response, expected) {
  const passed = response.status === expected;
  return {
    name: `Status code is ${expected}`,
    passed,
    detail: passed ? "" : `It was ${response.status}.`,
  };
}

function checkSize(response, expected) {
  const name = `List length is ${expected}`;
  if (!response.json.ok || !Array.isArray(response.json.value))
    return { name, passed: false, detail: "The response is not a list." };

  const size = response.json.value.length;
  return { name, passed: size === expected, detail: size === expected ? "" : `It was ${size}.` };
}

function checkJson(response, expectedText) {
  const name = "JSON is exactly the same";
  const expected = parseJson(expectedText);
  if (!expected.ok) return { name, passed: false, detail: "The JSON you wrote in the check is not valid." };
  if (!response.json.ok) return { name, passed: false, detail: "The response is not JSON." };

  const difference = findDifference(response.json.value, expected.value);
  return { name, passed: !difference, detail: difference ? `Look here: ${difference}.` : "" };
}
