import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, statSync } from "node:fs";
import { createServer } from "node:net";
import { extname, join } from "node:path";
import { after, before, test } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { filesIn, read, ROOT } from "./files.mjs";

/* These tests ask the built site itself, so run `npm run build` first. */

const BUILD = join(ROOT, ".next/BUILD_ID");
const TYPES = {
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".pdf": "application/pdf",
  ".zip": "application/zip",
  ".txt": "text/plain",
};
const PAGES = ["/", "/an-address-that-does-not-exist"];
const PUBLIC = filesIn("public").map((file) => encodeURI(file.slice("public".length)));
const SVGS = PUBLIC.filter((path) => path.endsWith(".svg"));

let base;
let site;

const get = (path, options) => fetch(base + path, { redirect: "manual", ...options });

function freePort() {
  return new Promise((resolve) => {
    const probe = createServer().listen(0, "127.0.0.1", () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
}

/** The policy of a response as { directive: [sources] }. */
function policyOf(response) {
  const directives = response.headers.get("content-security-policy").split(";").map((part) => part.trim().split(/\s+/));
  return Object.fromEntries(directives.map(([name, ...sources]) => [name, sources]));
}

before(async () => {
  assert.ok(existsSync(BUILD), "There is no build yet. Run npm run build first.");
  assert.ok(statSync(BUILD).mtimeMs > statSync(join(ROOT, "next.config.ts")).mtimeMs, "The build is older than next.config.ts. Run npm run build again.");
  const port = await freePort();
  base = `http://localhost:${port}`;
  site = spawn(process.execPath, [join(ROOT, "node_modules/next/dist/bin/next"), "start", "-p", String(port)], { cwd: ROOT, stdio: "ignore" });
  for (let i = 0; i < 100; i += 1) {
    if (await get("/").then((response) => response.ok, () => false)) return;
    await sleep(200);
  }
  assert.fail("The built site did not start.");
});

after(() => site?.kill());

test("pages may only use this site's own files", async () => {
  const extra = { "script-src": ["'unsafe-inline'"], "style-src": ["'unsafe-inline'"], "img-src": ["data:"] };
  for (const path of PAGES) {
    const policy = policyOf(await get(path));
    assert.deepEqual(policy["default-src"], ["'self'"]);
    for (const name of ["script-src-attr", "object-src", "frame-src", "worker-src", "base-uri", "form-action", "frame-ancestors"]) {
      assert.deepEqual(policy[name], ["'none'"], `${path} ${name}`);
    }
    for (const [name, sources] of Object.entries(policy)) {
      const unexpected = sources.filter((source) => !["'self'", "'none'", ...(extra[name] ?? [])].includes(source));
      assert.deepEqual(unexpected, [], `${path} ${name}`);
    }
  }
});

test("pages and styles load nothing the policy would block", async () => {
  const loads = /<(?:script|link|img|source|video|audio|iframe|embed)\b[^>]*?\s(?:src|href|poster)="([^"]+)"/g;
  for (const path of PAGES) {
    const html = await (await get(path)).text();
    const outside = [...html.matchAll(loads)].map(([, url]) => url).filter((url) => !url.startsWith("data:") && new URL(url, base).origin !== base);
    assert.deepEqual(outside, [], path);
    assert.doesNotMatch(html, /<[^>]+\son[a-z]+="/, `${path} has an inline event handler`);
  }
  const outsideStyle = /@import|url\(\s*["']?(?:https?:)?\/\//;
  const styles = filesIn(".next/static").filter((file) => file.endsWith(".css"));
  assert.ok(styles.length > 0);
  assert.deepEqual(styles.filter((file) => outsideStyle.test(read(file).toString("utf8"))), []);
});

test("every response carries the shared headers", async () => {
  const onePerKind = new Map(PUBLIC.map((path) => [extname(path), path]));
  for (const path of [...PAGES, ...onePerKind.values()]) {
    const { headers } = await get(path);
    assert.equal(headers.get("x-frame-options"), "DENY", path);
    assert.equal(headers.get("x-content-type-options"), "nosniff", path);
    assert.equal(headers.get("referrer-policy"), "strict-origin-when-cross-origin", path);
    assert.equal(headers.get("cross-origin-opener-policy"), "same-origin", path);
    assert.match(headers.get("permissions-policy"), /camera=\(\), microphone=\(\), geolocation=\(\)/, path);
    assert.equal(headers.get("x-powered-by"), null, path);
  }
});

test("every download is served as the kind of file it is", async () => {
  const wrong = [];
  for (const path of PUBLIC) {
    const response = await get(path, { method: "HEAD" });
    const type = response.headers.get("content-type")?.split(";")[0];
    if (response.status !== 200 || type !== TYPES[extname(path)]) wrong.push(`${path}: ${response.status} ${type}`);
  }
  assert.deepEqual(wrong, []);
});

test("an SVG opened on its own can only draw, however its address is written", async () => {
  assert.ok(SVGS.length > 0);
  for (const file of SVGS) {
    const name = file.slice(0, -".svg".length);
    for (const path of [file, `${file}?v=2`, `${name}%2esvg`, `${name}%2Esv%67`, `${name}.%73%76%67`]) {
      const response = await get(path, { method: "HEAD" });
      assert.equal(response.status, 200, path);
      assert.deepEqual(
        policyOf(response),
        { "default-src": ["'none'"], "style-src": ["'unsafe-inline'"], "img-src": ["data:"], "frame-ancestors": ["'none'"], sandbox: [] },
        path,
      );
    }
  }
});

test("only brand pictures can be resized, and only to the sizes the page uses", async () => {
  const resize = async (url, size = "w=384&q=75") => (await get(`/_next/image?url=${encodeURIComponent(url)}&${size}`)).status;
  const pictures = PUBLIC.filter((path) => /^\/brand\/[^_].*\.(?:png|jpg)$/.test(path)).map(decodeURI);
  const onePerFolder = new Map(pictures.map((path) => [path.split("/").slice(0, -1).join("/"), path]));
  for (const picture of onePerFolder.values()) assert.equal(await resize(picture), 200, picture);

  const [picture] = pictures;
  const refused = {
    "another site": ["https://example.com/a.png"],
    "another site without a protocol": ["//example.com/a.png"],
    "a file outside the brand folders": ["/icon.png"],
    "a ready-made small copy": [decodeURI(PUBLIC.find((path) => path.startsWith("/brand/_previews/")))],
    "an SVG": [decodeURI(SVGS.find((path) => path.startsWith("/brand/")))],
    "a query string": [`${picture}?v=2`],
    "a width the page never asks for": [picture, "w=3840&q=75"],
    "another quality": [picture, "w=384&q=100"],
  };
  for (const [what, request] of Object.entries(refused)) assert.equal(await resize(...request), 400, what);
});
