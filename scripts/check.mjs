import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const read=async f=>JSON.parse(await fs.readFile('docs/'+f,'utf8'));
const lessons=await read('lessons.json'),deep=await read('deep-dives.json'),maps=await read('data/visuals.json');
const units=(await Promise.all(['01-07','08-14','15-21'].map(n=>read('data/units-'+n+'.json')))).flat();
const bi=(o,key='')=>assert.ok(o&&typeof o.zh==='string'&&o.zh.trim()&&typeof o.en==='string'&&o.en.trim(),key);
assert.equal(lessons.length,21);assert.equal(deep.length,21);assert.ok(units.length>=155);assert.equal(maps.length,27);assert.equal(new Set(maps.map(m=>m.chapter+'-'+m.unit)).size,maps.length);
const ids=new Set(units.map(u=>u.id));assert.equal(ids.size,units.length);
for(const l of lessons){bi(l.title);bi(l.goal);assert.ok(units.filter(u=>u.chapter===l.id).length>0);assert.ok(l.lab);for(const q of l.quiz){bi(q.question);bi(q.reason);q.options.forEach(bi);assert.ok(q.answer>=0&&q.answer<q.options.length)}}
for(const u of units){assert.match(u.id,/^\d\d-[a-z]+$/);assert.ok(u.id.startsWith(u.chapter+'-'));for(const k of ['title','mechanism','boundary','exercise','solution'])bi(u[k],u.id+' '+k);assert.ok(u.sections.trim());assert.ok(u.refs.length);for(const url of u.refs)assert.equal(new URL(url).protocol,'https:')}
for(const m of maps){bi(m.title);bi(m.conclusion);assert.ok(ids.has(m.chapter+'-'+m.unit));let ns=new Set(m.nodes.map(n=>n.id));assert.equal(ns.size,m.nodes.length);for(const n of m.nodes)bi(n.label);for(const e of m.edges){assert.ok(ns.has(e.from)&&ns.has(e.to));if(m.type!=='workflow')bi(e.label);else assert.ok(typeof e.label.zh==='string'&&typeof e.label.en==='string')}for(const s of m.steps)bi(s)}
assert.equal(new Set(maps.map(m=>m.type)).size,6);
console.log('Validated 21 chapters and bilingual units, 27 visual models (6 types), and legacy labs/quiz data.');

const projectData=await read('data/projects.json');assert.equal(projectData.length,4);for(const p of projectData){assert.equal(p.milestones.length,4);for(const m of p.milestones){bi(m.title);bi(m.body)}}
const {workbenchKeys}=await import('../docs/workbench.js');assert.equal(workbenchKeys.size,18);for(const key of workbenchKeys)assert.ok(ids.has(key),key);
console.log('Validated 4 projects and 18 interactive model links.');

const coverage=await read('data/coverage.json');assert.equal(coverage.sections.length,216);const uniq=new Set();for(const s of coverage.sections){assert.ok(!uniq.has(s.section));uniq.add(s.section);assert.ok(s.units.length,s.section);for(const id of s.units)assert.ok(ids.has(id)&&id.startsWith(s.chapter+'-'),id)}
const {testModel}=await import('../docs/workbench.js');let mask=testModel('10-masks',['block','check','suspend','send']);assert.equal(mask.blocked,true);assert.equal(mask.done,true);assert.equal(mask.waiting,false);mask=testModel('10-masks',['block','check','send','suspend']);assert.equal(mask.blocked,true);assert.equal(mask.pending,false);console.log('PASS audited topic map and both sigsuspend paths');

const guides=await read('data/guides.json');assert.ok(Object.keys(guides).length>=21);for(const [id,g] of Object.entries(guides)){assert.ok(ids.has(id),id);bi(g.problem);assert.ok(g.steps.length>=3);for(const s of g.steps){bi(s.title);bi(s.text);bi(s.observation);assert.ok(s.code.trim())}assert.ok(g.lab.trim());bi(g.expected);bi(g.variation);bi(g.quiz.question);assert.ok(g.quiz.options.length>=3);assert.equal(g.quiz.options.length,g.quiz.explanations.length);assert.ok(g.quiz.answer>=0&&g.quiz.answer<g.quiz.options.length);g.quiz.options.forEach(bi);g.quiz.explanations.forEach(bi)}
const {guideTraces}=await import('../docs/teaching.js');for(const [id,traces] of Object.entries(guideTraces)){assert.ok(guides[id]);assert.equal(traces.length,guides[id].steps.length);for(const ops of traces)if(ops)testModel(id,ops)}
console.log('PASS guided lesson schemas and all scripted workbench steps');

const cases=Object.assign({},...await Promise.all(['01-07','08-14','15-21'].map(n=>read('data/cases-'+n+'.json'))));assert.equal(Object.keys(cases).length,134);for(const [id,c] of Object.entries(cases)){assert.ok(ids.has(id)&&!guides[id],id);bi(c.scenario,id);assert.ok(c.reasoning.length>=2);c.reasoning.forEach(bi);assert.ok(c.code.trim(),id);bi(c.task,id);bi(c.expected,id)}for(const u of units)assert.ok(Boolean(cases[u.id])!==Boolean(guides[u.id]),u.id);console.log('PASS all 155 topics have exactly one guided lesson or worked case');

const caseLabs=await read('data/case-labs.json');assert.equal(Object.keys(caseLabs).length,33);for(const [id,l] of Object.entries(caseLabs)){assert.ok(cases[id],id);assert.ok(l.command.trim(),id);bi(l.expected,id);bi(l.variation,id)}console.log('PASS 33 independently runnable case-lab schemas');

const {highlight,detectLanguage}=await import('../docs/syntax.js');
const decode=s=>s.replace(/<\/?span(?: class="[^"]*")?>/g,'').replace(/&(amp|lt|gt|quot|#39);/g,(_,k)=>({amp:'&',lt:'<',gt:'>',quot:'"', '#39':"'"}[k]));
for(const [src,hint] of [['int fd = open("x", O_RDONLY); // note','c'],['python3 - <<\'PY\'\nimport os\nprint(os.getpid())\nPY\n','shell'],['cat > lab.c <<\'EOF\'\n#include <stdio.h>\nint main(void){return 0;}\nEOF\ncc lab.c\n','shell'],['cat > data <<EOF\n<test> & \nEOF\n','shell'],['<script>alert(1)</script>','c']]){const out=highlight(src,detectLanguage(src,hint));assert.equal(decode(out),src);assert.ok(!out.includes('<script>'))}
for(const g of Object.values(guides)){assert.equal(decode(highlight(g.lab,'shell')),g.lab);for(const s of g.steps)assert.equal(decode(highlight(s.code,'c')),s.code)}
for(const c of Object.values(cases)){assert.ok(['c','shell','python'].includes(c.lang));assert.equal(decode(highlight(c.code,c.lang)),c.code)}
for(const l of Object.values(caseLabs))assert.equal(decode(highlight(l.command,'shell')),l.command);
assert.ok(highlight('int fd = open("x", O_RDONLY);','c').includes('syn-type'));assert.ok(highlight("python3 - <<'PY'\nimport os\nPY\n",'shell').includes('syn-keyword'));
console.log('PASS lossless C, Python, shell and mixed heredoc highlighting');

for(const u of units){const mapped=coverage.sections.filter(x=>x.units.includes(u.id)).map(x=>x.section);assert.equal(u.sections,mapped.join(', '),u.id+' section labels must match coverage');}

const core=await read('data/core.json');assert.deepEqual(core.chapters,lessons);assert.deepEqual(core.units,units);
const guideKey=await read('data/guide-key.json');assert.deepEqual(guideKey,Object.fromEntries(Object.entries(guides).map(([id,g])=>[id,g.quiz.answer])));
const searchIndex=await read('data/search-index.json');assert.equal(Object.keys(searchIndex).length,units.length);
const bundles=await Promise.all(lessons.map(c=>read('data/chapter-data/'+c.id+'.json')));
for(const c of lessons){const d=bundles.find(x=>x.deep.id===c.id);assert.ok(d,'chapter bundle '+c.id);assert.deepEqual(d.visuals,maps.filter(x=>x.chapter===c.id));assert.deepEqual(d.guides,Object.fromEntries(Object.entries(guides).filter(([id])=>id.startsWith(c.id+'-'))));const chapterCases=Object.fromEntries(Object.entries(cases).filter(([id])=>id.startsWith(c.id+'-')));assert.deepEqual(d.cases,chapterCases);assert.deepEqual(d.caseLabs,Object.fromEntries(Object.entries(caseLabs).filter(([id])=>id.startsWith(c.id+'-'))));}
for(const d of deep)if(d.example)await fs.access('docs/examples/'+d.example);
const app=await fs.readFile('docs/app.js','utf8'),html=await fs.readFile('docs/index.html','utf8');
assert.ok(app.includes("loadJSON('./data/core.json')"));assert.ok(!app.includes("from './visuals.js'")&&!app.includes("from './workbench.js'"));assert.ok(app.includes("chapter-data/'+id+'.json"));assert.ok(app.includes('sourceDisclosure(d.example)'));assert.ok(!app.includes("ext('./examples/'+d.example"));
assert.ok(html.includes('class="home-console"'));assert.ok(html.includes('class="home-hero"'));assert.ok(!html.includes('正在加载课程'));
console.log('PASS fast core boot, lazy chapter bundles, lazy search/reference/projects, and inline source declarations');
