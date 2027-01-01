// Static lint for the existing Pages project. CSP remains the runtime boundary.
import assert from "node:assert/strict";
const ORIGIN = "https://www.belentani.es/Cruzando-el-charco/";
export function remoteResourceUrls(html, page) {
  const expected = new URL(page === "index.html" ? "./" : page, ORIGIN).href;
  const found = [];
  for (const [tag, name] of html.matchAll(/<(script|link|img|iframe|source|video|audio|embed|object|track|input)\b[^>]*>/gi)) {
    const attrs = new Map([...tag.matchAll(/\s([-\w:]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)].map(m => [m[1].toLowerCase(), m[2] ?? m[3] ?? m[4]]));
    const canonical = name.toLowerCase() === "link" && attrs.get("rel")?.toLowerCase() === "canonical" && attrs.get("href") === expected;
    for (const key of ["src", "href", "poster", "data"]) {
      const value = attrs.get(key);
      if (value && /^(?:https?:)?\/\//i.test(value.trim()) && !(key === "href" && canonical)) found.push(value);
    }
    const srcset = attrs.get("srcset");
    if (srcset && /(?:https?:)?\/\//i.test(srcset)) found.push(srcset);
  }
  return found;
}
assert.deepEqual(remoteResourceUrls('<link rel="canonical" href="'+ORIGIN+'"><a href="https://example.org/">Link</a>', "index.html"), []);
assert.deepEqual(remoteResourceUrls('<link rel="canonical" href="https://example.org/"><script src="//example.org/a.js"></script>', "index.html"), ["https://example.org/", "//example.org/a.js"]);
assert.equal(remoteResourceUrls('<link href="https://example.org/a.css" rel="stylesheet">', "index.html").length, 1);
