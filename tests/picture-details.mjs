import { inflateSync } from "node:zlib";

/** EXIF tags that say where a picture was taken, with what or by whom. */
const EXIF_TAGS = { 0x010f: "camera make", 0x0110: "camera model", 0x013b: "artist", 0x8825: "location" };
/** The same kind of detail written as text (XMP, PNG text, IPTC). */
const NAMED_DETAILS = /GPS\w*|\bAuthor\b|dc:creator|\bArtist\b|OwnerName|SerialNumber|photoshop:(?:City|State|Country)|\buser=\w+/gi;

function pngText(type, data) {
  const flag = data.indexOf(0) + 1;
  if (type === "zTXt") return inflateSync(data.subarray(flag + 1));
  if (type !== "iTXt" || data[flag] === 0) return data;
  const start = data.indexOf(0, data.indexOf(0, flag + 2) + 1) + 1;
  return inflateSync(data.subarray(start));
}

function* pngBlocks(file) {
  for (let at = 8; at + 8 <= file.length; ) {
    const size = file.readUInt32BE(at);
    const type = file.toString("latin1", at + 4, at + 8);
    const data = file.subarray(at + 8, at + 8 + size);
    if (type === "eXIf") yield { exif: data };
    if (["tEXt", "iTXt", "zTXt"].includes(type)) yield { text: pngText(type, data) };
    at += 12 + size;
  }
}

function* jpegBlocks(file) {
  for (let at = 2; at + 4 <= file.length && file[at] === 0xff && file[at + 1] !== 0xda; ) {
    const marker = file[at + 1];
    const size = file.readUInt16BE(at + 2);
    const data = file.subarray(at + 4, at + 2 + size);
    if (marker === 0xe1 && data.toString("latin1", 0, 4) === "Exif") yield { exif: data.subarray(6) };
    else if ([0xe1, 0xed, 0xfe].includes(marker)) yield { text: data };
    at += 2 + size;
  }
}

function* webpBlocks(file) {
  for (let at = 12; at + 8 <= file.length; ) {
    const type = file.toString("latin1", at, at + 4);
    const size = file.readUInt32LE(at + 4);
    const data = file.subarray(at + 8, at + 8 + size);
    if (type === "EXIF") yield { exif: data.toString("latin1", 0, 4) === "Exif" ? data.subarray(6) : data };
    if (type === "XMP ") yield { text: data };
    at += 8 + size + (size % 2);
  }
}

function exifDetails(data) {
  const little = data.toString("latin1", 0, 2) === "II";
  const u16 = (at) => (little ? data.readUInt16LE(at) : data.readUInt16BE(at));
  const first = little ? data.readUInt32LE(4) : data.readUInt32BE(4);
  const tags = Array.from({ length: u16(first) }, (_, i) => u16(first + 2 + i * 12));
  return tags.filter((tag) => tag in EXIF_TAGS).map((tag) => EXIF_TAGS[tag]);
}

/** Location, camera and people details stored inside a PNG, JPEG or WebP file. */
export function pictureDetails(file) {
  const start = file.toString("latin1", 0, 4);
  const blocks = start === "\x89PNG" ? pngBlocks(file) : start === "RIFF" ? webpBlocks(file) : jpegBlocks(file);
  return [...blocks].flatMap(({ exif, text }) => (exif ? exifDetails(exif) : (text.toString("latin1").match(NAMED_DETAILS) ?? [])));
}
