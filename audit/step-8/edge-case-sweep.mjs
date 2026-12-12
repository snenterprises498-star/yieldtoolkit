import { chromium } from '@playwright/test';
import fs from 'node:fs';
const origin='http://127.0.0.1:4321';
const routes=['/schd-dividend-calculator/','/drip-calculator/','/monthly-dividend-income-calculator/','/portfolio-dividend-yield-calculator/','/single-stock-dividend-calculator/','/compound-interest-calculator/','/fire-calculator/','/safe-withdrawal-rate-calculator/','/dca-calculator/','/average-cost-calculator/','/dividend-nest-egg-calculator/','/401k-calculator/','/real-return-calculator/','/dividend-growth-calculator/','/capital-gains-calculator/'];
const browser=await chromium.launch({headless:true});const page=await browser.newPage();const pageErrors=[];page.on('pageerror',e=>pageErrors.push(String(e)));
const results=[];
for(const route of routes){
 const row={route,cases:{}};
 for(const [name,value] of [['empty',''],['zero','0'],['negative','-1'],['decimal','12.5'],['huge','1000000000']]){
  await page.goto(origin+route,{waitUntil:'domcontentloaded'});
  const hugeField={
   '/schd-dividend-calculator/':'#schd-shares','/drip-calculator/':'#drip-shares','/monthly-dividend-income-calculator/':'#monthly-target','/portfolio-dividend-yield-calculator/':'#portfolio-dividends','/single-stock-dividend-calculator/':'#stock-investment','/compound-interest-calculator/':'#compound-principal','/fire-calculator/':'#fire-current','/safe-withdrawal-rate-calculator/':'#swr-corpus','/dca-calculator/':'#dca-amount','/average-cost-calculator/':'#lot-shares-0','/dividend-nest-egg-calculator/':'#nest-corpus','/401k-calculator/':'#k-salary','/real-return-calculator/':'#real-amount','/dividend-growth-calculator/':'#dg-shares','/capital-gains-calculator/':'#cg-shares'
  };
  const selector=route==='/real-return-calculator/'&&name==='negative'?'#real-inflation':name==='huge'?hugeField[route]:'.tool-workspace input[type="text"]';
  const field=page.locator(selector).first();
  if(!await field.count()){row.cases[name]={result:'no text input'};continue;}
  const id=await field.getAttribute('id');
  const appliedValue=route==='/real-return-calculator/'&&name==='negative'?'-100':value;
  await field.fill(appliedValue);await page.waitForTimeout(180);
  const invalid=await field.getAttribute('aria-invalid');
  const error=await page.locator(`#${id}-error`).innerText().catch(()=> '');
  const status=await page.locator('[data-tool-status]').innerText().catch(()=> '');
  const text=await page.locator('.tool-workspace').innerText();
  const nonFinite=/\b(?:NaN|Infinity)\b/.test(text);
  const scientific=/(?:^|[^\w])\d+(?:\.\d+)?e[+-]?\d+(?:$|[^\w])/i.test(text);
  let pass=!nonFinite&&!scientific;
  if(name==='empty')pass=pass&&invalid==='true'&&Boolean(error||status);
  if(name==='negative')pass=pass&&invalid==='true'&&Boolean(error||status);
  if(name==='decimal')pass=pass&&invalid!=='true';
  if(name==='huge')pass=pass&&(invalid!=='true'||Boolean(error||status));
  if(name==='zero'&&invalid==='true')pass=pass&&Boolean(error||status);
  row.cases[name]={pass,invalid,field:id,error,status:status.slice(0,140),nonFinite,scientific,visibleOutput:await page.locator('[data-result-value="primary-value"]').innerText().catch(()=> '')};
 }
 results.push(row);
}
await browser.close();const failed=results.flatMap(r=>Object.entries(r.cases).filter(([,v])=>v.pass===false).map(([caseName,v])=>({route:r.route,case:caseName,...v})));
const summary={routeCount:routes.length,caseCount:results.reduce((n,r)=>n+Object.keys(r.cases).length,0),pageErrors,failed,results};fs.writeFileSync('audit/step-8/edge-case-sweep.json',JSON.stringify(summary,null,2));console.log(JSON.stringify({routeCount:summary.routeCount,caseCount:summary.caseCount,pageErrorCount:pageErrors.length,failed},null,2));process.exit(failed.length||pageErrors.length?1:0);
