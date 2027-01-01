#!/usr/bin/env node
/*
 * National Parks illustration audit.
 * Static code cannot inspect rendered pixels. This bot checks park-specific
 * design contracts, renderer uniqueness, and drawing complexity, then emits
 * a human visual-review brief. It never certifies geographic accuracy.
 */
const fs=require("node:fs");
const path=require("node:path");
const html=fs.readFileSync(path.join(__dirname,"index.html"),"utf8");
const parkBlock=html.match(/var PARK_ART=\{([\s\S]*?)\n\};/);
if(!parkBlock){console.error("Could not find PARK_ART");process.exit(1);}
const parks=[...parkBlock[1].matchAll(/"([^"]+)":\{p:\[[^\]]*\],a:"([^"]*)"/g)]
 .map(([,slug,renderer])=>({slug,renderer:renderer||"_generic"}))
 .filter(p=>p.slug!=="_generic");
const renderers=new Map();
// Object-literal methods are simple to capture with a bounded regex.
for(const m of html.matchAll(/([\\w]+):function\\([^)]*\\)\\{([\\s\\S]*?)\\n\\},/g))renderers.set(m[1],m[2]);
// Assignment renderers are parsed with brace balancing so nested loops/blocks
// cannot cause a landmark renderer to disappear from the audit.
const assignment=/ART_DRAW\\.([\\w]+)\\s*=\\s*function\\s*\\([^)]*\\)\\s*\\{/g;
for(const m of html.matchAll(assignment)){
 const name=m[1],open=m.index+m[0].lastIndexOf("{");
 let depth=1,pos=open+1;
 while(pos<html.length&&depth){if(html[pos]==="{")depth++;else if(html[pos]==="}")depth--;pos++;}
 if(depth===0)renderers.set(name,html.slice(open+1,pos-1));
}
const contracts={
 arches:{renderer:"vintageArches",landmark:"Delicate Arch",must:["freestanding","opening","sandstone"],avoid:["generic archway","slot canyon"]},
 yosemite:{renderer:"vintageYosemite",landmark:"El Capitan",must:["sheer","vertical","granite"],avoid:["rounded dome as main subject","generic mountain peak"]},
 yellowstone:{renderer:"vintageYellowstone",landmark:"Old Faithful",must:["geyser","water jet","steam"],avoid:["generic mountain peak","volcano cone"]},
 zion:{renderer:"geoZion",landmark:"Great White Throne",must:["tree line"],avoid:["generic arch","slot canyon"]}
};
const findings=[],seen=new Map();
for(const p of parks){
 const body=renderers.get(p.renderer)||"";
 if(!body)findings.push({level:"HIGH",park:p.slug,why:"renderer not found or empty"});
 if(!seen.has(p.renderer))seen.set(p.renderer,[]);
 seen.get(p.renderer).push(p.slug);
 const c=contracts[p.slug];
 if(c){
  if(p.renderer!==c.renderer)findings.push({level:"HIGH",park:p.slug,why:"wrong renderer; expected "+c.renderer});
  if(!body.toLowerCase().includes(c.landmark.toLowerCase()))findings.push({level:"HIGH",park:p.slug,why:"missing landmark declaration: "+c.landmark});
  for(const cue of c.must)if(!body.toLowerCase().includes(cue.toLowerCase()))findings.push({level:"HIGH",park:p.slug,why:"missing design cue: "+cue});
 }
 const count=(body.match(/\b(?:artPoly|artRidge|artLine|artDisc|artRect|artPine|artPalm|artPlume|artSaguaro|beginPath|arc|ellipse|fillRect|quadraticCurveTo|bezierCurveTo)\s*\(/g)||[]).length;
 if(p.renderer==="_generic"||count<6)findings.push({level:"MEDIUM",park:p.slug,why:"too generic/thin: "+count+" drawing operations"});
}
for(const [renderer,slugs] of seen)if(slugs.length>1)for(const slug of slugs)if(contracts[slug])findings.push({level:"HIGH",park:slug,why:"signature renderer shared with "+slugs.filter(x=>x!==slug).join(", ")});
const report=[
 "# National Park Art Audit","",
 "Scanned "+parks.length+" parks and "+renderers.size+" renderers.","",
 "> IMPORTANT: static audit only. It does not inspect pixels, recognize landmarks, or certify good design. Human review of the rendered card is mandatory.","",
 findings.length?"| Level | Park | Finding |\n|---|---|---|":"No static contract issues found.",
 ...findings.map(f=>"| "+f.level+" | "+f.park+" | "+f.why+" |"),"",
 "## Park-specific visual briefs",
 ...Object.entries(contracts).map(([slug,c])=>"- **"+slug+" — "+c.landmark+"**: must read as "+c.must.join(", ")+". Avoid "+c.avoid.join(" / ")+"."),
 "","## Human review gate",
 "- Inspect the actual rendered card at phone/share size, not just source code.",
 "- Can a viewer identify the landmark before reading the park name?",
 "- Compare silhouette and viewpoint to an official NPS photo and historic poster where one exists.",
 "- Check geology, proportions, perspective, foreground, and sky; reject decorative shapes that contradict the real place.",
 "- Do not call the design approved until a human checks the rendered output."
].join("\n");
fs.writeFileSync(path.join(__dirname,"art-audit-report.md"),report+"\n");
console.log(report);
