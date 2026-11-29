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
  const page=await browser.newPage({viewport:{width:1440,height:960}});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error('PAGEERROR',e.stack)});page.on('console',m=>{if(m.type()==='error')console.error('BROWSER',m.text())});page.on('response',r=>{if(r.status()>=400)console.error('HTTP',r.status(),r.url())});
  await page.goto(base);
  await page.locator('#main h1').waitFor({timeout:10000}).catch(async e=>{console.error('MAIN',await page.locator('#main').innerText());throw e});
  await mkdir('build/screenshots',{recursive:true});
  await page.screenshot({path:'build/screenshots/01-home.png'});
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
  await page.evaluate(()=>location.hash='03');await page.locator('[data-quiz]').first().waitFor();assert.equal(await page.locator('[data-quiz] .feedback').first().innerText(),'选择答案后查看解析。');
  await page.evaluate(()=>location.hash='03-offset');
  await page.waitForFunction(()=>location.hash==='#03-offset'&&document.querySelector('[data-wb="dup"]'));
  await page.locator('[data-step="1"]').click();assert(await page.locator('#guide-body').innerText().then(s=>s.includes('dup')));await page.locator('[data-guide-quiz] input').nth(2).check();assert(await page.locator('[data-guide-quiz] .feedback').innerText().then(s=>s.includes('正确')));await page.locator('[data-guided]').screenshot({path:'build/screenshots/05-guided.png',style:'.masthead { visibility:hidden }'});await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:'build/screenshots/02-unit-light.png'});
  await page.locator('.figure').scrollIntoViewIfNeeded();await page.frameLocator('.archify-frame').locator('#mechanism-panel').waitFor({state:'visible'});await page.locator('.figure').screenshot({path:'build/screenshots/06-native-embedded.png',style:'.masthead { visibility:hidden }'});
  await page.locator('[data-native-mode="explore"]').click();await page.locator('#visual-dialog').waitFor({state:'visible'});await page.frameLocator('#visual-frame').locator('#btn-theme').waitFor({timeout:15000});assert(await page.evaluate(()=>{const r=document.querySelector('#visual-dialog').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight+1}),'dialog contained in desktop viewport');await page.screenshot({path:'build/screenshots/08-native-explore.png'});await page.locator('#visual-close').click();assert(!(await page.locator('#visual-dialog').isVisible()));await page.locator('[data-native-mode="story"]').click();await page.frameLocator('#visual-frame').locator('#archify-story-payload').waitFor({state:'attached'});await page.waitForFunction(()=>{let s=document.querySelector('#visual-frame')?.contentWindow?.Archify?.story?.state?.();return s?.view==='story'&&s.duration>0&&s.time>0},null,{timeout:20000});await page.screenshot({path:'build/screenshots/09-native-story.png'});await page.locator('#visual-close').click();
  await page.locator('[data-guide-focus]').click();await page.waitForFunction(()=>{let f=document.querySelector('#visual-frame');return f?.contentDocument?.querySelector('#focus-id')?.textContent.includes('fd4')});await page.screenshot({path:'build/screenshots/11-native-focus.png'});await page.locator('#visual-close').click();assert(await page.locator('[data-guide-focus]').evaluate(b=>document.activeElement===b),'focus returns to originating guide step');
  await page.locator('[data-wb="dup"]').click();
  await page.locator('[data-wb="read"]').click();
  await page.locator('[data-wb="select"]').click();
  await page.locator('[data-wb="read"]').click();
  assert(await page.locator('#workbench-root .wb-visual').innerText().then(s=>s.includes('offset 2')),'dup must share offset');
  await page.locator('[data-reveal]').click();
  await page.locator('[data-rate="understood"]').click();
  await page.locator('#complete-unit').click();
  await page.reload();
  await page.locator('#complete-unit').waitFor();
  assert(await page.locator('#complete-unit').innerText().then(s=>s.includes('取消')),'completion persists');
  await page.locator('#theme').click();
  await page.locator('[data-native-mode="explore"]').click();await page.waitForFunction(()=>document.querySelector('#visual-frame')?.contentDocument?.documentElement?.dataset.theme==='dark');await page.screenshot({path:'build/screenshots/12-native-dark.png'});await page.locator('#visual-close').click();
  await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:'build/screenshots/03-unit-dark.png'});
  await page.locator('textarea').fill('draft persists');
  await page.locator('#language').click();
  await page.waitForFunction(t=>document.querySelector('#main h1')?.textContent.trim()===t,units.find(u=>u.id==='03-offset').title.en);
  assert.equal(await page.locator('textarea').inputValue(),'draft persists');
  await page.locator('#language').click();
  await page.locator('#theme').click();
  await page.locator('#search-open').click();
  await page.locator('#search').fill('mmap');
  await page.locator('#search-results a').first().waitFor();
  await page.locator('#search-results a').first().click();
  await page.evaluate(()=>location.hash='03-controls');await page.locator('[data-case]').waitFor();await page.locator('[data-case] details summary').click();assert(await page.locator('[data-case] details').evaluate(x=>x.open));assert(await page.locator('#verified-case-lab').isVisible());await page.locator('[data-case]').screenshot({path:'build/screenshots/07-worked-case.png',style:'.masthead { visibility:hidden }'});
  await page.evaluate(()=>location.hash='projects');await page.locator('#project-0').waitFor();assert.equal(await page.locator('.case-reasoning').count(),4);await page.evaluate(()=>location.hash='review');await page.locator('#needs-review').waitFor();assert(await page.locator('#main').innerText().then(s=>s.includes('分步课程应用题答对')));
  const manifest=JSON.parse(await readFile('docs/archify/manifest.json','utf8'));
  const keys=Object.keys(manifest);
  assert.equal(keys.filter(k=>/^\d\d-(zh|en)$/.test(k)).length,42);
  const native=await browser.newPage({viewport:{width:1440,height:960}});
  assert.equal(keys.length,54);assert.equal(keys.filter(k=>manifest[k].story).length,8);
  for(const k of keys){
    const entry=manifest[k],href=typeof entry==='string'?entry:entry.path||entry.url||entry.file;
    assert(href,'missing path '+k);
    const url=new URL(href.replace(/^docs\//,''),base);
    const response=await native.goto(url.href,{waitUntil:'domcontentloaded'});
    assert(response.ok(),'native page '+k);await native.locator('#mechanism-panel').waitFor({state:'visible',timeout:5000});assert(entry.viewer&&entry.sha256&&entry.nodes.length,'native payload manifest '+k);const direct=await native.goto(new URL(entry.viewer+'?theme=light',base).href,{waitUntil:'domcontentloaded'});assert(direct.ok(),'direct native '+k);assert.equal(await native.locator('html').getAttribute('data-theme'),'light');
  }
  await native.close();
  await page.setViewportSize({width:1280,height:800});
  await page.evaluate(()=>location.hash='03-offset');
  await page.locator('[data-guided]').waitFor();
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'1280 desktop horizontal overflow');
  await page.screenshot({path:'build/screenshots/10-desktop-1280.png'});
  await page.evaluate(()=>location.hash='08-fork');await page.locator('[data-native-mode="story"]').waitFor();
  await page.evaluate(()=>location.hash='home');await page.locator('.home-hero').waitFor();
  assert(await page.locator('.hero-sub .primary').getAttribute('href')==='#08-fork','continue last unit');
  assert.deepEqual(errors,[]);
  console.log('Browser acceptance passed.');
}finally{await browser?.close();server.kill();}
