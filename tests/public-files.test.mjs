import assert from "node:assert/strict";
import { dirname, extname } from "node:path";
import test from "node:test";
import { deflateSync } from "node:zlib";
import { filesIn, read } from "./files.mjs";
import { pictureDetails } from "./picture-details.mjs";
import { svgProblems } from "./svg-rules.mjs";

const PUBLIC = filesIn("public");
const begins = (...parts) => (file) => parts.every(([at, text]) => file.toString("latin1", at, at + text.length) === text);

/** Every kind of file the site may offer, and how to tell that the content matches the name. */
const KINDS = {
  ".svg": (file) => file.includes("<svg"),
  ".png": begins([0, "\x89PNG\r\n\x1a\n"]),
  ".jpg": begins([0, "\xff\xd8\xff"]),
  ".webp": begins([0, "RIFF"], [8, "WEBP"]),
  ".ico": begins([0, "\0\0\x01\0"]),
  ".woff2": begins([0, "wOF2"]),
  ".pdf": begins([0, "%PDF-"]),
  ".zip": begins([0, "PK\x03\x04"]),
  ".txt": (file) => !file.includes(0),
};

/** Untouched exports that still carry the design tool's own tags. Take a file off this list once a clean copy replaces it. */
const WAITING_FOR_CLEAN_COPY = [
  "public/brand/academy/original/GN-ACADEMY-LOGO.png",
  "public/brand/labs/original/GN-LABS.png",
  "public/brand/media/original/GN-MEDIA.png",
  "public/brand/ventures/original/GN-VENTURES_BLACK.png",
];

test("public files are kinds we offer, and each one is what its name says", () => {
  const wrong = PUBLIC.filter((file) => !KINDS[extname(file)]?.(read(file)));
  assert.deepEqual(wrong, []);
});

test("SVG files only draw: no scripts, event handlers or outside links", () => {
  const problems = [...PUBLIC, ...filesIn("src")]
    .filter((file) => /\.svg$/i.test(file))
    .flatMap((file) => svgProblems(read(file).toString("utf8")).map((problem) => `${file}: ${problem}`));
  assert.deepEqual(problems, []);
});

const svg = (inside, attributes = "") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"${attributes}>${inside}</svg>`;

test("the SVG check accepts normal artwork", () => {
  const artwork = [
    svg(`<title>GN / Labs</title><defs><linearGradient id="a"><stop offset="0" stop-color="#fff"/></linearGradient></defs><path fill="url(#a)" d="M0 0h9"/>`),
    svg(`<style>.a{fill:#fff}</style><g class='a' style="opacity:.5"><use href="#b"/></g><!-- layer 1 -->`, ` role="img" aria-label="GN Labs"`),
    `<?xml version="1.0" encoding="UTF-8"?>\n${svg(`<image width="9" height="9" xlink:href="data:image/png;base64,iVBORw0KGgo="/>`, ` xmlns:xlink="http://www.w3.org/1999/xlink"`)}\n`,
  ];
  for (const source of artwork) assert.deepEqual(svgProblems(source), []);
});

test("the SVG check refuses everything else", () => {
  const refused = {
    script: svg("<script>1</script>"),
    "prefixed script": svg("<s:script>1</s:script>", ` xmlns:s="http://www.w3.org/2000/svg"`),
    "event handler": svg("", ` onload="1"`),
    "event handler on a shape": svg(`<path d="M0 0" onclick='1'/>`),
    "link element": svg(`<a href="#a"><path d="M0 0"/></a>`),
    "outside picture": svg(`<image href="https://example.com/a.png"/>`),
    "picture from another file": svg(`<image href="a.png"/>`),
    "picture that is itself an SVG": svg(`<image href="data:image/svg+xml;base64,PHN2Zy8+"/>`),
    "outside reference": svg(`<use xlink:href="//example.com/a.svg#b"/>`),
    "outside fill": svg(`<path fill="url(https://example.com/a.svg#b)"/>`),
    "outside style": svg(`<style>@import "a.css";</style>`),
    "outside style address": svg(`<style>.a{fill:url( 'b.svg#c')}</style>`),
    "characters written as codes": svg(`<path style="fill:&#117;rl(a)"/>`),
    animation: svg(`<animate attributeName="href"/>`),
    "web page inside": svg("<foreignObject></foreignObject>"),
    "document type": `<!DOCTYPE svg>${svg("")}`,
    instruction: `<?xml version="1.0"?><?xml-stylesheet href="a.css"?>${svg("")}`,
    "unquoted attribute": svg("", " width=9"),
  };
  const missed = Object.keys(refused).filter((name) => svgProblems(refused[name]).length === 0);
  assert.deepEqual(missed, []);
});

test("pictures carry no location, camera or personal details", () => {
  const found = [...PUBLIC, ...filesIn("src")]
    .filter((file) => /\.(?:png|jpg|webp)$/.test(file) && !WAITING_FOR_CLEAN_COPY.includes(file))
    .flatMap((file) => pictureDetails(read(file)).map((detail) => `${file}: ${detail}`));
  assert.deepEqual(found, []);
});

test("the picture check finds details in every format", () => {
  const location = Buffer.from("4d4d002a00000008" + "0001" + "882500040000000100000000", "hex");
  const size = (method, { length }) => {
    const bytes = Buffer.alloc(4);
    bytes[method](length);
    return bytes;
  };
  const png = (type, data) => Buffer.concat([Buffer.from("\x89PNG\r\n\x1a\n", "latin1"), size("writeUInt32BE", data), Buffer.from(type), data, Buffer.alloc(4)]);
  const jpeg = (data) => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe1, 0, data.length + 2]), data, Buffer.from([0xff, 0xd9])]);
  const webp = (type, data) => Buffer.concat([Buffer.from("RIFF\0\0\0\0WEBP"), Buffer.from(type), size("writeUInt32LE", data), data]);

  assert.deepEqual(pictureDetails(png("eXIf", location)), ["location"]);
  assert.deepEqual(pictureDetails(jpeg(Buffer.concat([Buffer.from("Exif\0\0"), location]))), ["location"]);
  assert.deepEqual(pictureDetails(webp("EXIF", location)), ["location"]);
  assert.deepEqual(pictureDetails(png("tEXt", Buffer.from("Author\0Someone"))), ["Author"]);
  assert.deepEqual(pictureDetails(png("zTXt", Buffer.concat([Buffer.from("Author\0\0"), deflateSync("Someone, Artist")]))), ["Artist"]);
  assert.deepEqual(pictureDetails(png("iTXt", Buffer.from("XML:com.adobe.xmp\0\0\0\0\0<dc:creator>"))), ["dc:creator"]);
  assert.deepEqual(pictureDetails(webp("XMP ", Buffer.from("<exif:GPSLatitude>"))), ["GPSLatitude"]);
  assert.deepEqual(pictureDetails(png("tEXt", Buffer.from("Software\0Figma"))), []);
});

test("each font family ships with its open licence", () => {
  const families = new Set(PUBLIC.filter((file) => file.endsWith(".woff2")).map(dirname));
  for (const family of families) {
    const licence = read(`${family}/OFL.txt`).toString("utf8");
    assert.match(licence, /^Copyright /, family);
    assert.match(licence, /SIL OPEN FONT LICENSE Version 1\.1/, family);
  }
});
