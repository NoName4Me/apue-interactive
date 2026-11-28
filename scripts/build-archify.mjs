import fs from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
const cli=process.env.ARCHIFY_CLI;
if(!cli)throw Error('Set ARCHIFY_CLI to the absolute path of archify/bin/archify.mjs');
const maps=JSON.parse(await fs.readFile('docs/diagrams.json','utf8'));
await fs.mkdir('docs/archify',{recursive:true});await fs.mkdir('build/archify',{recursive:true});
const manifest=[],failures=[];
for(const d of maps){for(const lang of ['zh','en']){
 const stem=d.id+'-'+lang,output='docs/archify/'+stem+'.html',input='build/archify/'+stem+'.json';
 const ir={schema_version:1,diagram_type:'architecture',meta:{title:d.title[lang],locale:lang==='zh'?'zh-CN':'en',output,quality_profile:'showcase'},layout:{mode:'auto'},components:d.nodes.map(n=>({id:n.id,type:n.type,label:n.label[lang],explanation:n.description[lang]})),connections:d.edges.map((a,i)=>({id:'edge-'+i,from:a.from,to:a.to,label:a.label[lang]})),cards:[{dot:'cyan',title:lang==='zh'?'机制步骤':'Mechanism steps',items:d.steps.map(s=>s.text[lang])}]};
 await fs.writeFile(input,JSON.stringify(ir,null,2)+'\n');
 const r=spawnSync(process.execPath,[cli,'finalize','architecture',input,output,'--quality','showcase','--json'],{encoding:'utf8',timeout:180000,maxBuffer:10*1024*1024});
 await fs.writeFile('build/archify/'+stem+'.log',(r.stdout??'')+'\n'+(r.stderr??''));
 if(r.status===0){manifest.push('archify/'+stem+'.html');console.log('PASS',stem)}else{failures.push(stem);await fs.rm(output,{force:true});console.error('FAIL',stem,r.status,r.error?.message??'')}
}}
await fs.writeFile('docs/archify/manifest.json',JSON.stringify(manifest,null,2));console.log('Native maps:',manifest.length,'/',maps.length*2);
if(failures.length){console.error('Unpublished:',failures.join(', '));process.exitCode=1}
