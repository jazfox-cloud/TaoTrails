import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const out = path.join(root, "dist");
const include = [
  "about",
  "contact",
  "css",
  "functions",
  "favicon.svg",
  "js",
  "lifestyle",
  "public",
  "sacred-mountains",
  "privacy",
  "terms",
  "tao-te-ching",
  "taoism",
  "404.html",
  "index.html",
  "_redirects",
  "robots.txt",
  "sitemap.xml"
];

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

for (const item of include) {
  const source = path.join(root, item);
  const target = path.join(out, item);
  if (!fs.existsSync(source)) continue;
  fs.cpSync(source, target, { recursive: true });
}

// Keep the original public/ URLs and serve the three paths declared in page heads.
for (const asset of ["favicon.ico", "brand/favicon-32.png", "brand/favicon-16.png"]) {
  const target = path.join(out, asset);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(path.join(root, "public", asset), target);
}

const policyLinks = '<span><a href="/about/">About</a> · <a href="/contact/">Contact</a> · <a href="/privacy/">Privacy</a> · <a href="/terms/">Terms</a> · <button type="button" class="footer-button" data-analytics-open>Privacy Choices</button> <span class="analytics-status" data-analytics-status>Analytics off</span></span>';
for (const file of walkHtml(out)) {
  let html = fs.readFileSync(file, "utf8")
    .replace('<a href="/about/">Editorial standards</a>', policyLinks)
  if (!html.includes('/js/analytics-consent.js')) {
    html = html.replace("</body>", '    <script src="/js/analytics-consent.js" defer></script>\n  </body>');
  }
  fs.writeFileSync(file, html);
}

function walkHtml(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const target = path.join(directory, entry.name);
    return entry.isDirectory() ? walkHtml(target) : entry.name.endsWith(".html") ? [target] : [];
  });
}

console.log(`Built static site to ${path.relative(root, out)}`);
