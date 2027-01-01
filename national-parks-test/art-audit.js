#!/usr/bin/env node
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const slugs=["acadia","american-samoa","arches","badlands","big-bend","biscayne","black-canyon","bryce-canyon","canyonlands","capitol-reef","carlsbad-caverns","channel-islands","chiricahua","congaree","crater-lake","cuyahoga-valley","death-valley","denali","dry-tortugas","everglades","gates-of-the-arctic","gateway-arch","glacier","glacier-bay","grand-canyon","grand-teton","great-basin","great-sand-dunes","great-smoky-mountains","guadalupe-mountains","haleakala","hawaii-volcanoes","hot-springs","indiana-dunes","isle-royale","joshua-tree","katmai","kenai-fjords","kings-canyon","kobuk-valley","lake-clark","lassen-volcanic","mammoth-cave","mesa-verde","mount-rainier","new-river-gorge","north-cascades","ocmulgee-mounds","olympic","petrified-forest","pinnacles","redwood","rocky-mountain","saguaro","sequoia","shenandoah","theodore-roosevelt","virgin-islands","voyageurs","white-sands","wind-cave","wrangell-st-elias","yellowstone","yosemite","zion"];
const root=path.join(__dirname,"art"),seen=new Map(),issues=[];
for(const slug of slugs){
 const f=path.join(root,slug+".svg");
 if(!fs.existsSync(f)){issues.push("MISSING FILE: "+slug);continue;}
 const s=fs.readFileSync(f,"utf8"),h=crypto.createHash("sha256").update(s).digest("hex");
 if(seen.has(h))issues.push("DUPLICATE ART: "+slug+" matches "+seen.get(h));else seen.set(h,slug);
 if(!s.includes("<svg")||!s.includes("<title>")||!s.includes("<desc>")||s.length<1000)issues.push("INVALID OR THIN SVG: "+slug);
}
const actual=fs.existsSync(root)?fs.readdirSync(root).filter(x=>x.endsWith(".svg")).length:0;
if(actual!==slugs.length)issues.push("EXPECTED "+slugs.length+" SVGs, FOUND "+actual);
console.log("PARK ART AUDIT: "+slugs.length+" expected; "+actual+" found; "+seen.size+" unique SVGs.");
console.log("Static checks: one named file per park, no duplicate SVG contents, SVG title/description, minimum composition size.");
console.log("HUMAN REVIEW REQUIRED: this bot cannot recognize landmarks or certify geographic accuracy.");
if(issues.length){console.error(issues.join("\n"));process.exit(1);}
console.log("PASS");
