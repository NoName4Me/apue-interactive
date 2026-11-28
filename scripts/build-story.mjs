import fs from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
const cli=process.env.ARCHIFY_CLI;
if(!cli)throw Error('ARCHIFY_CLI must point to upstream bin/archify.mjs');
const manifest=JSON.parse(await fs.readFile('docs/archify/manifest.json','utf8'));
const texts={
zh:{title:'打开文件与共享偏移',nodes:['描述符 3','描述符 4','打开文件描述','文件对象'],edges:['引用','dup 引用','访问'],intro:'观察两个描述符如何引用同一打开文件描述。',outro:'区分描述符、打开文件描述与文件对象的寿命。',scene:'共享引用',points:[['fd3','open 返回描述符','进程表中出现 fd 3。它引用打开文件描述。','open → 3'],['fd4','dup 不再次打开文件','fd 4 引用同一打开文件描述。','dup(3) → 4'],['ofd','偏移由打开文件描述持有','read(3) 推进偏移，随后 read(4) 从更新后的偏移开始。','两个 fd 共享 offset'],['file','文件对象可以另有引用','关闭一个描述符仅减少一个引用；独立 open 通常创建另一打开文件描述。','区分三层对象']]},
en:{title:'Open files and shared offsets',nodes:['Descriptor 3','Descriptor 4','Open file description','File object'],edges:['references','dup reference','accesses'],intro:'Observe how two descriptors reference a single open file description.',outro:'Distinguish descriptor, open file description and file-object lifetimes.',scene:'Shared references',points:[['fd3','open returns a descriptor','The process table gains fd 3 referencing an open file description.','open → 3'],['fd4','dup does not open again','fd 4 references the same open file description.','dup(3) → 4'],['ofd','The open file description holds the offset','read(3) advances the offset; read(4) starts from the updated offset.','Both descriptors share an offset'],['file','The file object can have other references','Closing one descriptor drops one reference; independent open generally creates another open file description.','Distinguish the three layers']]}
};
for(const [lang,t] of Object.entries(texts)){
 const dir='build/archify/story-'+lang;await fs.mkdir(dir,{recursive:true});
 const source=dir+'/source.json',native=dir+'/native.html',brief=dir+'/brief.json',output='docs/archify/fd-story-'+lang+'.html';
 const spec={schema_version:1,diagram_type:'architecture',meta:{title:t.title,locale:lang==='zh'?'zh-CN':'en',output:native,quality_profile:'showcase'},layout:{mode:'auto'},components:['fd3','fd4','ofd','file'].map((id,i)=>({id,type:i<2?'frontend':i===2?'backend':'database',label:t.nodes[i]})),connections:[{id:'fd3-ofd',from:'fd3',to:'ofd',label:t.edges[0]},{id:'fd4-ofd',from:'fd4',to:'ofd',label:t.edges[1]},{id:'ofd-file',from:'ofd',to:'file',label:t.edges[2]}]};
 await fs.writeFile(source,JSON.stringify(spec,null,2));
 function call(args){const r=spawnSync(process.execPath,[cli,...args],{encoding:'utf8',timeout:120000,maxBuffer:12*1024*1024});return r;}
 const base=call(['finalize','architecture',source,native,'--quality','showcase','--json']);
 await fs.writeFile(dir+'/native.log',(base.stdout||'')+'\n'+(base.stderr||''));
 if(base.status!==0){console.warn('Story native diagram did not validate',lang,(base.stdout||base.stderr||'').slice(0,1200));continue;}
 const draft=call(['story','draft',native,brief,'--json']);
 await fs.writeFile(dir+'/draft.log',(draft.stdout||'')+'\n'+(draft.stderr||''));
 if(draft.status!==0){console.warn('Story draft failed',lang,(draft.stdout||draft.stderr||'').slice(0,1200));continue;}
 await fs.writeFile(brief,JSON.stringify({version:2,title:t.title,intro:t.intro,outro:t.outro,scenes:[{title:t.scene,points:t.points.map(([anchor,title,text,caption])=>({anchor,title,text,caption}))}]},null,2));
 const attach=call(['story','attach',native,brief,output,'--json']);
 await fs.writeFile(dir+'/attach.log',(attach.stdout||'')+'\n'+(attach.stderr||''));
 if(attach.status!==0){console.warn('Story attachment failed',lang,(attach.stdout||attach.stderr||'').slice(0,1200));continue;}
 manifest['03-'+lang].story=output.replace(/^docs\//,'');console.log('PASS guided story',lang);
}
await fs.writeFile('docs/archify/manifest.json',JSON.stringify(manifest,null,2));
