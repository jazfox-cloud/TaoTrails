import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const measurementId = "G-VFXK4415Z7";
const failures = [];
const allowedMeasurementIds = new Set([measurementId]);
const files = walk(root).filter((file) => {
  const relative = path.relative(root, file);
  return !relative.startsWith("dist/") && !relative.startsWith(".git/") && /\.(html|js|mjs|json|md|txt)$/.test(relative);
});

function fail(message) {
  failures.push(message);
}

function read(file) {
  return fs.readFileSync(file, "utf8");
}

function walk(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) return walk(target);
    return [target];
  });
}

const combined = files.map((file) => read(file)).join("\n");
const ids = [...combined.matchAll(/\bG-[A-Z0-9]{6,}\b/g)].map((match) => match[0]);
for (const id of ids) {
  if (!allowedMeasurementIds.has(id)) fail(`Unexpected GA4 Measurement ID found: ${id}`);
}
if (!ids.includes(measurementId)) fail(`Missing GA4 Measurement ID ${measurementId}`);
if (!/productionHost\s*=\s*"taotrails\.com"/.test(read(path.join(root, "js/analytics-consent.js")))) {
  fail("GA4 production host guard for taotrails.com is missing");
}
if (!/window\.dataLayer\.push\(arguments\)/.test(combined)) fail("Official dataLayer.push(arguments) queue shape is missing");
const forbiddenQueuePattern = new RegExp("dataLayer\\.push\\(" + "args\\)");
if (forbiddenQueuePattern.test(combined)) fail("Forbidden plain args dataLayer queue pattern found");
for (const key of ["analytics_storage", "ad_storage", "ad_user_data", "ad_personalization"]) {
  if (!combined.includes(key)) fail(`Consent Mode v2 key is missing: ${key}`);
}
if (!/analytics_storage:\s*"granted"[\s\S]*ad_storage:\s*"denied"[\s\S]*ad_user_data:\s*"denied"[\s\S]*ad_personalization:\s*"denied"/.test(combined)) {
  fail("Accept analytics must grant only analytics_storage while keeping advertising consent denied");
}
if (!/data-analytics-open/.test(combined)) fail("Footer privacy choices reopen control is missing");
if (/gps|latitude|longitude|coordinates|route input|search query|email_address|user_id/i.test(read(path.join(root, "js/analytics-consent.js")))) {
  fail("Analytics script appears to reference precise location, user input, or PII fields");
}

const privacy = read(path.join(root, "privacy/index.html"));
const terms = read(path.join(root, "terms/index.html"));
for (const phrase of [
  "Google Analytics 4",
  "Analytics is off by default",
  "advertising consent remains separate",
  "Footer Privacy Choices",
  "filter_use"
]) {
  if (!privacy.includes(phrase)) fail(`Privacy policy does not describe: ${phrase}`);
}
if (!terms.includes("Google Analytics 4") || !terms.includes("precise GPS coordinates")) {
  fail("Terms do not reflect the GA4 implementation limits");
}

if (failures.length) {
  for (const failure of failures) console.error(`GA4 check failed: ${failure}`);
  process.exit(1);
}

console.log(`GA4 consent audit passed for ${measurementId}.`);
