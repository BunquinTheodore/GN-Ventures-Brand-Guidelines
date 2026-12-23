/** What a logo needs: shapes, gradients, masks, filters and embedded pictures. Add to this list on purpose, never to make a test pass. */
const DRAWING = new Set(
  `svg g defs title desc symbol use style path rect circle ellipse line polyline polygon text tspan image
   linearGradient radialGradient stop pattern clipPath mask filter feBlend feColorMatrix feComponentTransfer feComposite
   feDropShadow feFlood feFuncA feFuncB feFuncG feFuncR feGaussianBlur feMerge feMergeNode feMorphology feOffset feTurbulence`.split(/\s+/),
);

const HEADER = /^\uFEFF?\s*(?:<\?xml [^?]*\?>)?/;
const TAG = /<(\/?)([^\s<>/=]+)((?:\s+[^\s<>/=]+\s*=\s*(?:"[^"<]*"|'[^'<]*'))*)\s*\/?>/y;
const ATTRIBUTE = /([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
const EMBEDDED_PICTURE = /^data:image\/(?:png|jpeg|webp);base64,[\w+/=\s]+$/;
/** An address, a CSS import, a url() that is not "#id", or characters written as codes. */
const LEAVES_THE_FILE = /\/\/|@import|(?:javascript|vbscript|data|blob|file):|url\(\s*(?!["']?#)|&#|\\/i;

function attributeProblem(element, name, value) {
  const local = name.split(":").pop();
  if (/^on/i.test(local)) return `<${element}> runs code through ${name}`;
  if (/^xmlns(?::|$)/.test(name)) return null;
  if (local === "href") {
    const inside = value.startsWith("#") || (element === "image" && EMBEDDED_PICTURE.test(value));
    return inside ? null : `<${element}> links outside the file: ${value.slice(0, 60)}`;
  }
  return LEAVES_THE_FILE.test(value) ? `<${element}> ${name} points outside the file: ${value.slice(0, 60)}` : null;
}

/** Everything in an SVG that is not plain drawing. An empty list means the file is safe to open on its own. */
export function svgProblems(source) {
  const text = source.replace(HEADER, "");
  const problems = [];
  let at = 0;
  let inStyle = false;
  while (at < text.length) {
    const open = text.indexOf("<", at);
    const between = text.slice(at, open < 0 ? text.length : open);
    if (inStyle && LEAVES_THE_FILE.test(between)) problems.push(`<style> points outside the file: ${between.trim().slice(0, 60)}`);
    if (open < 0) break;
    if (text.startsWith("<!--", open)) {
      const close = text.indexOf("-->", open + 4);
      at = close < 0 ? text.length : close + 3;
      continue;
    }
    TAG.lastIndex = open;
    const tag = TAG.exec(text);
    if (!tag) return [...problems, `not plain SVG near ${JSON.stringify(text.slice(open, open + 40))}`];
    const [, closing, element, attributes] = tag;
    if (!DRAWING.has(element)) problems.push(`<${element}> is not a drawing element`);
    for (const [, name, double, single] of attributes.matchAll(ATTRIBUTE)) {
      const problem = attributeProblem(element, name, double ?? single);
      if (problem) problems.push(problem);
    }
    inStyle = element === "style" && !closing && !tag[0].endsWith("/>");
    at = TAG.lastIndex;
  }
  return problems;
}
