import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright';

const server=spawn('python3',['-m','http.server','8765','--bind','127.0.0.1','--directory','docs'],{stdio:'ignore'});
let browser;
try {
  for(let i=0;i<100;i++){try {if((await fetch('http://127.0.0.1:8765/')).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
  const base='http://127.0.0.1:8765/';
  browser=await chromium.launch({channel:'chrome',args:['--no-sandbox']});
  const page=await browser.newPage({viewport:{width:1440,height:960},permissions:['clipboard-read','clipboard-write']});
  const initialJSON=[],initialRuntime=[];page.on('request',r=>{if(/\.json(?:$|\?)/.test(r.url()))initialJSON.push(r.url());if(/\/(?:visuals|teaching|workbench)\.js(?:$|\?)/.test(r.url()))initialRuntime.push(r.url())});let releaseCore;const coreGate=new Promise(resolve=>releaseCore=resolve);await page.route('**/data/core.json',async route=>{await coreGate;await route.continue()});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error('PAGEERROR',e.stack)});page.on('console',m=>{if(m.type()==='error')console.error('BROWSER',m.text())});page.on('response',r=>{if(r.status()>=400)console.error('HTTP',r.status(),r.url())});
  await page.goto(base,{waitUntil:'commit'});
  await page.locator('.home-hero h1').waitFor({timeout:10000});assert(await page.locator('.home-console').isVisible(),'static workstation home must paint before data');releaseCore();
  await page.locator('#nav .chapter-link').first().waitFor({timeout:10000});assert.equal(initialJSON.length,1,'initial boot should fetch only core.json');assert(initialJSON[0].endsWith('/data/core.json'));assert.equal(initialRuntime.length,0,'heavy teaching runtime modules stay unloaded on the home page');
  await page.locator('#main h1').waitFor({timeout:10000});
  await mkdir('build/screenshots',{recursive:true});
  await page.screenshot({path:'build/screenshots/01-home.png'});await page.locator('.home-console').screenshot({path:'build/screenshots/14-home-console.png'});
  const units=(await Promise.all(['01-07','08-14','15-21'].map(x=>readFile('docs/data/units-'+x+'.json','utf8').then(JSON.parse)))).flat();
  const guides=JSON.parse(await readFile('docs/data/guides.json','utf8'));
  for(const u of units){
    await page.evaluate(id=>location.hash=id,u.id);
    await page.waitForFunction(t=>document.querySelector('#main h1')?.textContent.trim()===t,u.title.zh,{timeout:10000});
    assert.equal(await page.locator(guides[u.id]?'[data-guided]':'[data-case]').count(),1,u.id+' teaching block');
  }
  console.log('All '+units.length+' Chinese unit routes render');
  await page.locator('#language').click();
  for(const u of units){await page.evaluate(id=>location.hash=id,u.id);await page.waitForFunction(t=>document.querySelector('#main h1')?.textContent.trim()===t,u.title.en,{timeout:10000});assert.equal(await page.locator(guides[u.id]?'[data-guided]':'[data-case]').count(),1,u.id+' English teaching block');}
  await page.locator('#language').click();console.log('All '+units.length+' English unit routes render');
  await page.evaluate(()=>location.hash='03');await page.locator('[data-quiz]').first().waitFor();assert.equal(await page.locator('.source-disclosure').count(),1,'chapter source is inline disclosure');assert.equal(await page.locator('a[href*="/examples/"]').count(),0,'no raw-source navigation');await page.locator('.source-disclosure summary').click();await page.locator('.source-disclosure code.syntax').waitFor();assert(await page.locator('.source-expand').innerText().then(x=>x.includes('收起完整源码')),'source disclosure label reflects expanded state');const expectedSource=await readFile('docs/examples/03-copy.c','utf8');assert.equal(await page.locator('.source-disclosure code.syntax').textContent(),expectedSource,'source is rendered inline without alteration');await page.locator('.source-disclosure').screenshot({path:'build/screenshots/15-inline-source.png'});assert.equal(await page.locator('[data-quiz] .feedback').first().innerText(),'选择答案后查看解析。');
  await page.evaluate(()=>location.hash='03-offset');
  await page.waitForFunction(()=>location.hash==='#03-offset'&&document.querySelector('[data-wb="dup"]'));
  await page.locator('[data-step="1"]').click();assert(await page.locator('#guide-body .syn-type').count()>0);assert(await page.locator('#guide-body .syn-function').count()>0);assert.equal(await page.locator('#guide-body code.syntax').textContent(),guides['03-offset'].steps[1].code);await page.locator('#guide-body [data-copy]').click();assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),guides['03-offset'].steps[1].code);await page.locator('[data-step="2"]').click();await page.locator('#guide-body [data-copy]').click();assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),guides['03-offset'].steps[2].code);await page.locator('[data-step="1"]').click();await page.locator('#guide-body .code-block').screenshot({path:'build/screenshots/13-syntax.png',style:'.masthead { visibility:hidden }'});assert(await page.locator('#guide-body').innerText().then(s=>s.includes('dup')));await page.locator('[data-guide-quiz] input').nth(2).check();assert(await page.locator('[data-guide-quiz] .feedback').innerText().then(s=>s.includes('正确')));await page.locator('[data-guided]').screenshot({path:'build/screenshots/05-guided.png',style:'.masthead { visibility:hidden }'});await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:'build/screenshots/02-unit-light.png'});
  await page.locator('#mechanism-map').scrollIntoViewIfNeeded();
  await page.locator('[data-map-node="fd4"]').click();
  assert.equal(await page.locator('[data-map-node="fd4"]').getAttribute('aria-pressed'),'true');
  assert(await page.locator('.map-relations').innerText().then(s=>s.includes('OFD')));
  await page.locator('[data-guide-focus]').click();
  assert.equal(await page.locator('[data-map-node="fd4"]').getAttribute('aria-pressed'),'true');
  await page.locator('.figure').screenshot({path:'build/screenshots/06-inline-mechanism.png',style:'.masthead { visibility:hidden }'});
  assert.equal(await page.locator('iframe').count(),0);
  await page.locator('[data-wb="dup"]').click();
  await page.locator('[data-wb="read"]').click();
  await page.locator('[data-wb="select"]').click();
  await page.locator('[data-wb="read"]').click();
  assert(await page.locator('#workbench-root .wb-visual').innerText().then(s=>s.includes('offset 2')),'dup must share offset');
  await page.locator('[data-reveal]').click();
  await page.locator('[data-rate="understood"]').click();
  await page.locator('#complete-unit').click();assert.equal(await page.locator('#unit-status').innerText(),'已完成');
  await page.reload();
  await page.locator('#complete-unit').waitFor();
  assert(await page.locator('#complete-unit').innerText().then(s=>s.includes('取消')),'completion persists');
  await page.locator('#theme').click();
  assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
  await page.locator('.figure').screenshot({path:'build/screenshots/08-mechanism-dark.png',style:'.masthead { visibility:hidden }'});
  await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:'build/screenshots/03-unit-dark.png'});
  await page.locator('textarea').fill('draft persists');
  await page.locator('#language').click();
  await page.waitForFunction(t=>document.querySelector('#main h1')?.textContent.trim()===t,units.find(u=>u.id==='03-offset').title.en);
  assert.equal(await page.locator('textarea').inputValue(),'draft persists');
  await page.locator('#language').click();
  await page.locator('#theme').click();
  await page.locator('#search-open').click();
  await page.locator('#search').fill('mmap');
  await page.locator('#search-results a').first().waitFor();assert(await page.evaluate(()=>performance.getEntriesByType('resource').some(x=>x.name.endsWith('/data/search-index.json'))),'search index loads on demand');
  await page.locator('#search-results a').first().click();
  await page.evaluate(()=>location.hash='03-controls');await page.locator('[data-case]').waitFor();await page.locator('[data-case] details summary').click();assert(await page.locator('[data-case] details').evaluate(x=>x.open));assert(await page.locator('#verified-case-lab').isVisible());await page.locator('[data-case]').screenshot({path:'build/screenshots/07-worked-case.png',style:'.masthead { visibility:hidden }'});
  await page.evaluate(()=>location.hash='coverage');await page.locator('#cov-01').waitFor();await page.evaluate(()=>location.hash='reference');await page.locator('#api-01').waitFor();await page.evaluate(()=>location.hash='projects');await page.locator('#project-0').waitFor();assert.equal(await page.locator('.case-reasoning').count(),4);await page.evaluate(()=>location.hash='review');await page.locator('#needs-review').waitFor();assert(await page.locator('#main').innerText().then(s=>s.includes('分步课程应用题答对')));
  const maps=JSON.parse(await readFile('docs/data/visuals.json','utf8'));
  for(const lang of ['zh','en']){
    if(lang==='en')await page.locator('#language').click();
    for(const m of maps){const id=m.chapter+'-'+m.unit;await page.evaluate(id=>location.hash=id,id);await page.locator('[data-visual="'+id+'"] .map-svg').waitFor();assert.equal(await page.locator('[data-map-node]').count(),m.nodes.length,id);assert.equal(await page.locator('iframe').count(),0,id);}
  }
  await page.locator('#language').click();
  await page.evaluate(()=>location.hash='10-masks');await page.locator('[data-map-action="next"]').waitFor();await page.locator('[data-map-action="reset"]').click();await page.locator('[data-map-action="next"]').click();assert(await page.locator('.map-inspector').innerText().then(s=>s.includes('2 / 5')));await page.locator('.figure').screenshot({path:'build/screenshots/09-sequence.png',style:'.masthead { visibility:hidden }'});
  await page.evaluate(()=>location.hash='18-vmin');await page.locator('[data-map-action="take:0"]').waitFor();await page.locator('[data-map-action="take:0"]').click();await page.locator('[data-map-action="take:1"]').click();await page.locator('[data-map-action="take:3"]').click();assert(await page.locator('.map-inspector').innerText().then(s=>s.includes('立即')));await page.locator('[data-map-action="back"]').click();await page.locator('[data-map-action="take:4"]').waitFor();await page.locator('.figure').screenshot({path:'build/screenshots/11-decision.png',style:'.masthead { visibility:hidden }'});
  await page.evaluate(()=>location.hash='16-transfer');
  await page.locator('#workbench-root [data-wb="recv"]').waitFor();
  for(const a of ['recv','parse','recv','parse','recv','parse','parse','eof'])await page.locator('#workbench-root [data-wb="'+a+'"]').click();
  assert(await page.locator('#workbench-root .wb-visual').innerText().then(s=>s.includes('"abc" / "z"')));
  await page.locator('#workbench-root').screenshot({path:'build/screenshots/12-tcp-framing.png',style:'.masthead { visibility:hidden }'});
  await page.setViewportSize({width:1280,height:800});
  await page.evaluate(()=>location.hash='03-offset');
  await page.locator('[data-guided]').waitFor();
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'1280 desktop horizontal overflow');
  await page.screenshot({path:'build/screenshots/10-desktop-1280.png'});
  await page.evaluate(()=>location.hash='08-fork');await page.locator('[data-visual="08-fork"] .map-svg').waitFor();
  await page.evaluate(()=>location.hash='home');await page.locator('.home-hero').waitFor();
  assert(await page.locator('.hero-sub .primary').getAttribute('href')==='#08-fork','continue last unit');
  assert.deepEqual(errors,[]);
  console.log('Browser acceptance passed.');
}finally{await browser?.close();server.kill();}
