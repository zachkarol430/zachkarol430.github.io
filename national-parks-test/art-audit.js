#!/usr/bin/env node
// Source-aware structural + palette audit for the National Park share-card art.
// Historical style reference: NPS Western Museum Laboratories (WML) poster program,
// 1938–1941. NPS documents six-color silkscreen methods and CCC/WPA/NYA labor.
// CCC is a New Deal work program, not a universal park color palette.
// https://www.nps.gov/articles/000/50-nifty-finds-39-an-nps-art-factory.htm
//
// Park-specific color facts for Bryce Canyon:
// NPS/USGS describe Claron Formation hoodoos as bright orange, light tan,
// pink-to-red/purple and white/yellow; avoid cool blue/steel-blue rock pillars.
// https://www.usgs.gov/geology-and-ecology-of-national-parks/geology-bryce-canyon-national-park
// https://www.nps.gov/articles/nps-geodiversity-atlas-bryce-canyon-national-park.htm
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const slugs=["acadia","american-samoa","arches","badlands","big-bend","biscayne","black-canyon","bryce-canyon","canyonlands","capitol-reef","carlsbad-caverns","channel-islands","chiricahua","congaree","crater-lake","cuyahoga-valley","death-valley","denali","dry-tortugas","everglades","gates-of-the-arctic","gateway-arch","glacier","glacier-bay","grand-canyon","grand-teton","great-basin","great-sand-dunes","great-smoky-mountains","guadalupe-mountains","haleakala","hawaii-volcanoes","hot-springs","indiana-dunes","isle-royale","joshua-tree","katmai","kenai-fjords","kings-canyon","kobuk-valley","lake-clark","lassen-volcanic","mammoth-cave","mesa-verde","mount-rainier","new-river-gorge","north-cascades","ocmulgee-mounds","olympic","petrified-forest","pinnacles","redwood","rocky-mountain","saguaro","sequoia","shenandoah","theodore-roosevelt","virgin-islands","voyageurs","white-sands","wind-cave","wrangell-st-elias","yellowstone","yosemite","zion"];
const root=path.join(__dirname,"art"),seen=new Map(),issues=[];
for(const slug of slugs){
 const f=path.join(root,slug+".svg");
 if(!fs.existsSync(f)){issues.push("MISSING FILE: "+slug);continue;}
 const s=fs.readFileSync(f,"utf8"),h=crypto.createHash("sha256").update(s).digest("hex");
 if(seen.has(h))issues.push("DUPLICATE ART: "+slug+" matches "+seen.get(h));else seen.set(h,slug);
 if(!s.includes("<svg")||!s.includes("<title")||!s.includes("<desc")||s.length<1000)issues.push("INVALID OR THIN SVG: "+slug);
}
const bryce=fs.existsSync(path.join(root,"bryce-canyon.svg"))?fs.readFileSync(path.join(root,"bryce-canyon.svg"),"utf8"):"";
const bryceColors=[...new Set(bryce.match(/#[0-9a-fA-F]{6}/g)||[])].map(x=>x.toLowerCase());
const warmBryce=["#c96f4d","#df9569","#b9543f","#e9c99a","#f3e6c8"];
if(!bryce.includes("hoodoo")||!warmBryce.every(c=>bryceColors.includes(c)))issues.push("BRYCE PALETTE/SCENE CONTRACT FAILED: require warm Claron Formation hoodoo colors.");
if(bryceColors.includes("#405c73")||bryceColors.includes("#91aabd"))issues.push("BRYCE PALETTE WARNING: cool blue rock colors detected.");
const actual=fs.existsSync(root)?fs.readdirSync(root).filter(x=>x.endsWith(".svg")).length:0;
if(actual!==slugs.length)issues.push("EXPECTED "+slugs.length+" SVGs, FOUND "+actual);
console.log("PARK ART AUDIT: "+slugs.length+" expected; "+actual+" found; "+seen.size+" unique SVGs.");
console.log("Checks: file coverage, duplicate bytes, SVG metadata, minimum content size, Bryce source-backed palette contract.");
console.log("HUMAN VISUAL REVIEW STILL REQUIRED: automated checks cannot verify every landmark or every park palette.");
if(issues.length){console.error(issues.join("\n"));process.exit(1);}
console.log("PASS");
