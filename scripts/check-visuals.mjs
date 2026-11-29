import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {validateVisual,edgesOf} from '../docs/visuals.js';
import {testModel} from '../docs/workbench.js';
const maps=JSON.parse(await readFile('docs/data/visuals.json','utf8'));
assert.equal(maps.length,27);
for(const m of maps){validateVisual(m);assert.ok(edgesOf(m).length>0);if(m.type==='workflow'||m.type==='lifecycle')assert.ok(edgesOf(m).some(e=>e.from===m.nodes[0].id));}
async function scan(dir){for(const e of await readdir(dir,{withFileTypes:true})){const p=dir+'/'+e.name;if(e.isDirectory())await scan(p);else if(/\.(html|js|css|json|md|c|py)$/.test(p)){const s=await readFile(p,'utf8');assert.ok(!/archify|unix-env-advanced-program/i.test(s),p+' contains legacy branding or URL');if(p.endsWith('.html'))assert.ok(!/<iframe\b/i.test(s),p+' contains embedded page')}}}
await scan('docs');console.log('PASS 27 inline visual models, no legacy branding or embedded pages');

let s=testModel('16-transfer',['recv','parse','recv','parse','recv','parse','parse','eof']);assert.deepEqual(s.frames,['abc','z']);assert.equal(s.buf.length,0);assert.equal(s.error,null);
s=testModel('16-transfer',['recv','eof']);assert.equal(s.error,'truncated frame');
s=testModel('16-transfer',['oversize','parse']);assert.equal(s.error,'oversize length');
console.log('PASS partial prefix/body, coalesced frames, truncated EOF and oversize length');
