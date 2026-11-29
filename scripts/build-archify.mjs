import fs from 'node:fs/promises';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
const cli=process.env.ARCHIFY_CLI;
if(!cli)throw Error('ARCHIFY_CLI must point to upstream bin/archify.mjs');
const maps=JSON.parse(await fs.readFile('docs/data/visuals.json','utf8'));
await fs.mkdir('docs/archify',{recursive:true});
await fs.mkdir('build/archify',{recursive:true});
const manifest={},failures=[];
const quote=s=>JSON.stringify(s), safe=s=>String(s).replaceAll('|','\\|'), row=(...cells)=>'| '+cells.map(safe).join(' | ')+' |';
const terms={zh:{scope:'UNIX 系统编程 · 机制模型',diagram:'机制如何运作？',conditions:'关键边界',verify:'理解检查',source:'接口契约',check:['区分图中资源、状态及交付边界。','结合正文和本地实验解释失败路径。']},en:{scope:'UNIX systems · mechanism model',diagram:'How does the mechanism work?',conditions:'Critical boundaries',verify:'Check your understanding',source:'Interface contract',check:['Identify the resources, states and delivery boundaries.','Use the lesson and local experiment to explain failure paths.']}};
function ir(m,lang,output){
 const meta={title:m.title[lang],locale:lang==='zh'?'zh-CN':'en',output,quality_profile:'showcase'};
 if(m.type==='lifecycle'){
  const mainPath=m.chapter==='08'?['new','run','zombie','reaped']:m.chapter==='13'?['boot','ready','drain','done']:['queued','running','accepted'];
  return {schema_version:3,diagram_type:'lifecycle',meta,mainPath,states:m.nodes.map(n=>({id:n.id,type:n.kind,label:n.label[lang]})),transitions:m.edges.map((e,i)=>({id:'edge-'+i,from:e.from,to:e.to,label:e.label[lang]}))};
 }
 if(m.type==='dataflow'){
  return {schema_version:1,diagram_type:'dataflow',meta,stages:m.nodes.map((n,i)=>({label:lang==='zh'?'第 '+(i+1)+' 层':'Layer '+(i+1)})),nodes:m.nodes.map((n,i)=>({id:n.id,type:n.kind,label:n.label[lang],stage:i,row:0})),flows:m.edges.map((e,i)=>({id:'edge-'+i,from:e.from,to:e.to,label:e.label[lang],variant:e.variant}))};
 }
 throw Error('Unsupported IR: '+m.type);
}
function compact(m,lang){
 let lines=['@'+m.type+' id=mechanism title='+quote(m.title[lang])];
 if(m.type==='tree'){for(const n of m.nodes)lines.push(row(n.id,n.label[lang],n.extra[0]||'-'));return lines.join('\n')}
 if(m.type==='sequence'){for(const n of m.nodes)lines.push(row('actor '+n.id,n.label[lang],n.kind));for(const e of m.edges)lines.push(row(e.from,e.to,e.label[lang],e.variant));return lines.join('\n')}
 if(m.type==='workflow'||m.type==='architecture'){for(const n of m.nodes)lines.push(row(n.id,n.label[lang],n.kind));for(const e of m.edges)lines.push(row(e.from+' > '+e.to,e.label[lang],e.variant));return lines.join('\n')}
 throw Error('Unsupported compact: '+m.type);
}
const seen=new Set();
for(const m of maps){
 const key=seen.has(m.chapter)?m.chapter+'-'+m.unit:m.chapter;seen.add(m.chapter);
 for(const lang of ['zh','en']){
  const stem='ch'+key+'-'+lang,dir='build/archify/'+stem;
  await fs.mkdir(dir,{recursive:true});
  let diagram;
  if(['lifecycle','dataflow'].includes(m.type)){
   const spec='mechanism.'+m.type+'.json';
   await fs.writeFile(path.join(dir,spec),JSON.stringify(ir(m,lang,'docs/archify/'+stem+'-native.html'),null,2));
   diagram='@diagram '+m.type+' id=mechanism source='+spec;
  }else diagram=compact(m,lang);
  let t=terms[lang],source=path.join(dir,'candidate.archify.md'),output='docs/archify/'+stem+'.html';
  const text=['# '+m.title[lang]+' {#chapter-'+m.chapter+'}',m.conclusion[lang]+'[](source:contract)','@answer scope='+quote(t.scope),'@meta locale='+(lang==='zh'?'zh-CN':'en')+' style=editorial','@source contract title='+quote(t.source)+' url='+m.ref,'## '+t.diagram+' {#mechanism-panel}',diagram,'## '+t.conditions+' {#boundaries}',...m.steps.map(s=>'- '+s[lang]+'[](source:contract)'),'## '+t.verify+' {#check}',...t.check.map(s=>'- [ ] '+s)].join('\n\n').replace(/\n\n(?=\|)/g,'\n')+'\n';
  // Keep directive tables contiguous, and source text reproducible.
  await fs.writeFile(source,text);
  const r=spawnSync(process.execPath,[cli,'finalize','explainer',source,output,'--json'],{encoding:'utf8',timeout:120000,maxBuffer:12*1024*1024});
  await fs.writeFile(path.join(dir,'finalize.log'),(r.stdout||'')+'\n'+(r.stderr||''));
  if(r.status===0){
    // Extract the exact native Viewer from the pinned Archify Explainer; verify the producer's digest.
    const html=await fs.readFile(output,'utf8');
    const match=html.match(/<script\b[^>]*\bid=["']archify-explainer-prepared["'][^>]*>([\s\S]*?)<\/script>/);
    if(!match)throw Error('Missing Archify prepared payload '+stem);
    const native=JSON.parse(match[1]).preparedDiagrams.diagrams.mechanism;
    const bytes=gunzipSync(Buffer.from(native.htmlGzip,'base64'));
    if(bytes.length!==native.bytes||createHash('sha256').update(bytes).digest('hex')!==native.sha256)throw Error('Native payload digest mismatch '+stem);
    const viewer='archify/'+stem+'-viewer.html';
    await fs.writeFile('docs/'+viewer,bytes);
    manifest[key+'-'+lang]={path:'archify/'+stem+'.html',viewer,type:m.type,unit:m.chapter+'-'+m.unit,nodes:native.semantic.nodes.map(n=>n.id),sha256:native.sha256};
    await fs.writeFile(path.join(dir,'viewer-semantic.json'),JSON.stringify(native.semantic,null,2));
    console.log('PASS',stem,m.type,'native digest verified');
  }
  else{failures.push(stem);await fs.rm(output,{force:true});console.error('FAIL',stem,r.status,(r.stdout||r.stderr||'').slice(0,1800))}
 }
}
await fs.writeFile('docs/archify/manifest.json',JSON.stringify(manifest,null,2));
console.log('Native Explainers:',Object.keys(manifest).length,'/',maps.length*2);
if(failures.length){console.error('Failed:',failures.join(', '));process.exitCode=1}
