import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const read=async f=>JSON.parse(await fs.readFile('docs/'+f,'utf8'));
const lessons=await read('lessons.json'),deep=await read('deep-dives.json'),maps=await read('data/visuals.json');
const units=(await Promise.all(['01-07','08-14','15-21'].map(n=>read('data/units-'+n+'.json')))).flat();
const bi=(o,key='')=>assert.ok(o&&typeof o.zh==='string'&&o.zh.trim()&&typeof o.en==='string'&&o.en.trim(),key);
assert.equal(lessons.length,21);assert.equal(deep.length,21);assert.equal(units.length,147);assert.equal(maps.length,21);
const ids=new Set(units.map(u=>u.id));assert.equal(ids.size,units.length);
for(const l of lessons){bi(l.title);bi(l.goal);assert.equal(units.filter(u=>u.chapter===l.id).length,7);assert.ok(l.lab);for(const q of l.quiz){bi(q.question);bi(q.reason);q.options.forEach(bi);assert.ok(q.answer>=0&&q.answer<q.options.length)}}
for(const u of units){assert.match(u.id,/^\d\d-[a-z]+$/);assert.ok(u.id.startsWith(u.chapter+'-'));for(const k of ['title','mechanism','boundary','exercise','solution'])bi(u[k],u.id+' '+k);assert.ok(u.sections.trim());assert.ok(u.refs.length);for(const url of u.refs)assert.equal(new URL(url).protocol,'https:')}
for(const m of maps){bi(m.title);bi(m.conclusion);assert.ok(ids.has(m.chapter+'-'+m.unit));let ns=new Set(m.nodes.map(n=>n.id));assert.equal(ns.size,m.nodes.length);for(const n of m.nodes)bi(n.label);for(const e of m.edges){assert.ok(ns.has(e.from)&&ns.has(e.to));if(m.type!=='workflow')bi(e.label);else assert.ok(typeof e.label.zh==='string'&&typeof e.label.en==='string')}for(const s of m.steps)bi(s)}
assert.equal(new Set(maps.map(m=>m.type)).size,6);
console.log('Validated 21 chapters, 147 bilingual units, 21 visual models (6 types), and legacy labs/quiz data.');

const projectData=await read('data/projects.json');assert.equal(projectData.length,4);
const {workbenchKeys}=await import('../docs/workbench.js');assert.equal(workbenchKeys.size,18);for(const key of workbenchKeys)assert.ok(ids.has(key),key);
console.log('Validated 4 projects and 18 interactive model links.');
