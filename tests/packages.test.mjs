import assert from "node:assert/strict";
import test from "node:test";
import { read } from "./files.mjs";

test("every package comes from the npm registry with a checksum", () => {
  const { packages } = JSON.parse(read("package-lock.json"));
  const { "": root, ...installed } = packages;
  assert.ok(root && Object.keys(installed).length > 0);
  const unverified = Object.entries(installed)
    .filter(([, { resolved, integrity }]) => !resolved?.startsWith("https://registry.npmjs.org/") || !integrity?.startsWith("sha512-"))
    .map(([name]) => name);
  assert.deepEqual(unverified, []);
});

test("packages may not run scripts while they are installed", () => {
  assert.match(read(".npmrc").toString("utf8"), /^ignore-scripts=true$/m);
});
