import assert from "node:assert/strict";
import test from "node:test";
import { filesIn, read } from "./files.mjs";

const SOURCE = filesIn("src").filter((file) => /\.tsx?$/.test(file)).map((file) => [file, read(file).toString("utf8")]);

test("nothing writes raw HTML or runs text as code", () => {
  const raw = /dangerouslySetInnerHTML|srcDoc|\b(?:inner|outer)HTML\s*=|insertAdjacentHTML|document\.write|\beval\(|new Function\(/;
  assert.deepEqual(SOURCE.filter(([, code]) => raw.test(code)).map(([file]) => file), []);
});

test("the address is read as typed, or decoded inside a guard", () => {
  const decodesAddress = /decodeURI(?:Component)?\([^)]*\blocation\./g;
  const insideGuard = /\btry\s*\{[^}]*$/;
  const unguarded = SOURCE.filter(([, code]) => [...code.matchAll(decodesAddress)].some(({ index }) => !insideGuard.test(code.slice(0, index))));
  assert.deepEqual(unguarded.map(([file]) => file), []);
});
