import { chromium } from '@playwright/test';
import fs from 'node:fs';
const origin='http://127.0.0.1:4321';
const xml=fs.readFileSync('dist/sitemap.xml','utf8');
const routes=[...xml.matchAll(/<loc>https:\/\/yieldtoolkit\.com(.*?)<\/loc>/g)].map(x=>x[1]);
const widths=[320,375,768,1024,1440,1920];
const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
const results=[];const errors=[];
for(const route of routes){
 for(const width of widths){
  await page.setViewportSize({width,height:1000});
  const response=await page.goto(origin+route,{waitUntil:'domcontentloaded'});
  if(!response||response.status()!==200) errors.push({route,width,error:`HTTP ${response?.status()}`});
  await page.evaluate(()=>document.fonts.ready);
  const r=await page.evaluate(()=>{
   const w=innerWidth;const de=document.documentElement;const body=document.body;
   const form=[...document.querySelectorAll('.tool-workspace input:not([type=checkbox]):not([type=radio]), .tool-workspace select, .tool-workspace textarea')].filter(e=>{const s=getComputedStyle(e);return s.display!=='none'&&s.visibility!=='hidden'&&e.getClientRects().length});
   const formProblems=form.map(e=>{const b=e.getBoundingClientRect();return {id:e.id, left:Math.round(b.left),right:Math.round(b.right),width:Math.round(b.width)} }).filter(x=>x.width<80||x.left<0||x.right>w+1);
   const targets=[...document.querySelectorAll('header, main, footer, [data-ad-slot], .tool-workspace, .tool-article, .content-section, .tool-index')].filter(e=>{const s=getComputedStyle(e);return s.display!=='none'&&s.visibility!=='hidden'&&e.getClientRects().length});
   const boxes=targets.map(e=>({el:e,tag:e.tagName,cls:typeof e.className==='string'?e.className:'',name:e.getAttribute('data-ad-slot')||'',r:e.getBoundingClientRect()}));
   const overlaps=[];
   for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){
    const a=boxes[i],b=boxes[j];if(a.el.contains(b.el)||b.el.contains(a.el))continue;
    const iw=Math.min(a.r.right,b.r.right)-Math.max(a.r.left,b.r.left),ih=Math.min(a.r.bottom,b.r.bottom)-Math.max(a.r.top,b.r.top);
    if(iw>4&&ih>4)overlaps.push(`${a.tag}.${String(a.cls).split(' ')[0]} × ${b.tag}.${String(b.cls).split(' ')[0]}`);
   }
   return {viewport:w,documentWidth:de.scrollWidth,bodyWidth:body.scrollWidth,horizontalOverflow:de.scrollWidth>w+1||body.scrollWidth>w+1,formCount:form.length,formProblems,overlaps:[...new Set(overlaps)]};
  });
  if(r.horizontalOverflow||r.formProblems.length||r.overlaps.length)errors.push({route,width,...r});
  results.push({route,...r});
  if(route==='/'&&[375,1024].includes(width))await page.screenshot({path:`audit/step-8/responsive-home-${width}.png`,fullPage:true});
  if(route==='/dca-calculator/'&&[375,1024].includes(width))await page.screenshot({path:`audit/step-8/responsive-dca-${width}.png`,fullPage:true});
 }
}
await browser.close();
const summary={routes:routes.length,widths,checks:results.length,overflowCount:results.filter(r=>r.horizontalOverflow).length,overlapCount:results.filter(r=>r.overlaps.length).length,formUsabilityFailures:results.filter(r=>r.formProblems.length).length,errors,results};
fs.writeFileSync('audit/step-8/responsive-sweep.json',JSON.stringify(summary,null,2));
console.log(JSON.stringify({routes:routes.length,widths,checks:results.length,overflowCount:summary.overflowCount,overlapCount:summary.overlapCount,formUsabilityFailures:summary.formUsabilityFailures,errors:errors.slice(0,10)},null,2));
process.exit(errors.length?1:0);
