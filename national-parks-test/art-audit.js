#!/usr/bin/env node
/*
 * National park illustration audit bot.
 *
 * Run: node national-parks-test/art-audit.js
 * Reads the PARK_ART / ART_DRAW definitions in index.html and reports:
 *  - parks sharing the same landmark renderer (generic/reused artwork risk)
 *  - renderers with very few distinct drawing operations
 *  - parks with no dedicated renderer
 *
 * This is a static quality-control pass, not computer vision. It catches
 * structural sameness and thin implementations; a human still verifies
 * geographic accuracy against reference photos.
 */
const fs = require("node:fs");
const path = require("node:path");

const htmlPath = path.join(__dirname, "index.html");
const html = fs.readFileSync(htmlPath, "utf8");
const artBlock = html.match(/var PARK_ART=\{([\s\S]*?)\n\};/);
const drawBlock = html.match(/var ART_DRAW=\{([\s\S]*?)\n\};/);
if (!artBlock || !drawBlock) {
  console.error("Could not find PARK_ART or ART_DRAW in index.html");
  process.exit(1);
}

const assignments = [...artBlock[1].matchAll(/"([^"]+)":\{p:\[[^\]]*\],a:"([^"]*)"/g)]
  .map(([, slug, renderer]) => ({ slug, renderer: renderer || "_generic" }))
  .filter(park => park.slug !== "_generic");
const renderers = new Map();
// Support both object-literal methods (name:function) and later explicit
// assignments (ART_DRAW.name=function). The latter were being silently missed.
for (const match of drawBlock[1].matchAll(/(?:^|\n)\s*([\w]+):function\([^)]*\)\{([\s\S]*?)(?=\n\s*[\w]+:function|$)/g)) {
  renderers.set(match[1], match[2]);
}
for (const match of html.matchAll(/ART_DRAW\.([\w]+)\s*=\s*function\([^)]*\)\{([\s\S]*?)\n\};/g)) {
  renderers.set(match[1], match[2]);
}

// Static semantic checks are guardrails, not visual recognition. A marker
// means the implementation documents the intended park-specific landmark;
// a human still has to inspect the rendered image.
const REQUIRED_CUES = {
  zion: ["Great White Throne", "tree line"]
};

const users = new Map();
for (const park of assignments) {
  if (!users.has(park.renderer)) users.set(park.renderer, []);
  users.get(park.renderer).push(park.slug);
}
const findings = [];
for (const park of assignments) {
  const renderer = park.renderer;
  const body = renderers.get(renderer) || "";
  for (const cue of (REQUIRED_CUES[park.slug] || [])) {
    if (!body.toLowerCase().includes(cue.toLowerCase())) {
      findings.push({ priority: "HIGH", slug: park.slug, renderer,
        reason: `missing documented signature landmark cue: ${cue}` });
    }
  }
}
for (const [renderer, parks] of users) {
  const body = renderers.get(renderer) || "";
  const operations = (body.match(/\b(?:artPoly|artRidge|artLine|artDisc|artRect|artPine|artPalm|artPlume|artSaguaro|beginPath|arc|ellipse|fillRect|quadraticCurveTo|bezierCurveTo)\s*\(/g) || []).length;
  if (renderer === "_generic" || !body) {
    parks.forEach(slug => findings.push({ priority: "HIGH", slug, renderer, reason: "missing dedicated renderer" }));
  } else if (parks.length >= 4) {
    parks.forEach(slug => findings.push({ priority: "MEDIUM", slug, renderer, reason: `shared by ${parks.length} parks` }));
  } else if (operations < 4) {
    parks.forEach(slug => findings.push({ priority: "MEDIUM", slug, renderer, reason: `only ${operations} drawing operations` }));
  }
}

findings.sort((a, b) => (a.priority === "HIGH" ? -1 : 1) - (b.priority === "HIGH" ? -1 : 1) || a.slug.localeCompare(b.slug));
const lines = [
  "# National Park Art Audit",
  "",
  `Scanned ${assignments.length} park definitions and ${renderers.size} drawing routines.`,
  "",
  "> Structural audit only. It cannot judge whether a depicted landmark is geographically correct; verify flagged and high-profile parks against real reference imagery.",
  "",
  findings.length ? "| Priority | Park | Renderer | Finding |\n|---|---|---|---|" : "No structural issues found.",
  ...findings.map(f => `| ${f.priority} | ${f.slug} | ${f.renderer} | ${f.reason} |`),
  "",
  "## Manual review checklist",
  "- Does the scene show a landmark or landscape genuinely associated with this park?",
  "- Compare against an actual historic WPA/WML poster or official NPS reference where one exists; do not treat geometric abstraction alone as accuracy.",
  "- Is the silhouette recognizable without the park name?",
  "- Are the proportions and geological features plausible?",
  "- Does the composition avoid reusing another park's signature silhouette?",
  "- Does the image remain legible at share-card size?"
];
const report = lines.join("\n");
const out = path.join(__dirname, "art-audit-report.md");
fs.writeFileSync(out, report + "\n");
console.log(report);
console.log(`\nWrote ${path.relative(process.cwd(), out)}`);
