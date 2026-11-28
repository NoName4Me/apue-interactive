import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const ls=JSON.parse(await fs.readFile('docs/lessons.json','utf8')),ds=JSON.parse(await fs.readFile('docs/diagrams.json','utf8'));
const bi=o=>assert.ok(o&&typeof o.zh==='string'&&o.zh.trim()&&typeof o.en==='string'&&o.en.trim());
assert.equal(ls.length,21);assert.equal(ds.length,13);const ids=new Set(ds.map(d=>d.id));assert.equal(ids.size,ds.length);
for(const [i,l] of ls.entries()){assert.equal(l.id,String(i+1).padStart(2,'0'));bi(l.title);bi(l.goal);assert.ok(ids.has(l.diagram));assert.ok(l.concepts.length>=3);for(const c of l.concepts){bi(c.title);bi(c.body)}assert.ok(l.lab.trim());bi(l.expected);bi(l.challenge);assert.ok(l.refs.length>=2);l.refs.forEach(u=>assert.equal(new URL(u).protocol,'https:'));assert.equal(l.quiz.length,2);for(const q of l.quiz){bi(q.question);bi(q.reason);q.options.forEach(bi);assert.ok(Number.isInteger(q.answer)&&q.answer>=0&&q.answer<q.options.length)}}
for(const d of ds){bi(d.title);let ns=new Set(d.nodes.map(n=>n.id));assert.equal(ns.size,d.nodes.length);for(const n of d.nodes){bi(n.label);bi(n.description)}for(const a of d.edges){assert.ok(ns.has(a.from)&&ns.has(a.to));bi(a.label)}for(const s of d.steps){assert.ok(ns.has(s.focus));bi(s.text)}}
console.log('Validated: 21 topics, 42 questions, 13 maps, bilingual fields and relations.');
const deep=JSON.parse(await fs.readFile('docs/deep-dives.json','utf8'));assert.equal(deep.length,21);let contracts=0,examples=0;
for(const [i,d] of deep.entries()){assert.equal(d.id,ls[i].id);bi(d.case);bi(d.answer);for(const c of d.contracts){assert.ok(c.api);bi(c.body);contracts++}if(d.example){assert.match(d.example,/^[0-9]{2}-[a-z-]+\.c$/);await fs.access('docs/examples/'+d.example);examples++}}
assert.equal(contracts,101);assert.equal(examples,12);console.log('Validated 101 API contract groups, 21 diagnostic drills and 12 C source files.');
