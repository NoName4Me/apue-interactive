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
 if(base.status!==0){throw Error('Story native diagram did not validate '+lang+' '+(base.stdout||base.stderr||'').slice(0,1200));}
 const draft=call(['story','draft',native,brief,'--json']);
 await fs.writeFile(dir+'/draft.log',(draft.stdout||'')+'\n'+(draft.stderr||''));
 if(draft.status!==0){throw Error('Story draft failed '+lang+' '+(draft.stdout||draft.stderr||'').slice(0,1200));}
 await fs.writeFile(brief,JSON.stringify({version:2,title:t.title,intro:t.intro,outro:t.outro,scenes:[{title:t.scene,points:t.points.map(([anchor,title,text,caption])=>({anchor,title,text,caption}))}]},null,2));
 const attach=call(['story','attach',native,brief,output,'--json']);
 await fs.writeFile(dir+'/attach.log',(attach.stdout||'')+'\n'+(attach.stderr||''));
 if(attach.status!==0){throw Error('Story attachment failed '+lang+' '+(attach.stdout||attach.stderr||'').slice(0,1200));}
 manifest['03-'+lang].story=output.replace(/^docs\//,'');console.log('PASS guided story',lang);
}
await fs.writeFile('docs/archify/manifest.json',JSON.stringify(manifest,null,2));

// Additional native guided stories: explain actual relationships, not arbitrary UI animation.
const maps=JSON.parse(await fs.readFile('docs/data/visuals.json','utf8'));
const curricula={
 '08-fork':{anchors:['parent','child','pmem','ofd'],via:[null,null,'parent-pmem',['parent-ofd','child-ofd']],zh:[['父进程发起 fork','父进程创建子进程，成功后两者从调用之后执行；返回值不同。'],['独立地址空间','子进程得到逻辑独立地址空间；普通私有变量修改不会传播。'],['父地址空间','写时复制是常见实现，不等于两个进程共享普通变量。'],['共享打开文件描述','继承的 fd 表项仍指向同一 OFD；文件偏移可被另一方观察。']],en:[['Parent calls fork','Parent creates a child; both continue after the call with different return values.'],['Separate address spaces','The child has a logically separate address space; ordinary private writes do not propagate.'],['Parent address space','Copy-on-write is a common implementation, not shared ordinary variables.'],['Shared OFD','Inherited descriptor entries reference one OFD; offset changes can be observed by either process.']]},
 '09-jobs':{anchors:['shell','terminal','job','a','b'],via:[null,'shell-terminal','terminal-job','job-a','job-b'],zh:[['Shell 建立作业','为管道成员安排同一进程组，记录每个成员状态。'],['移交终端','tcsetpgrp 将前台 PGID 指向作业。'],['控制字符作用于组','终端产生 SIGINT 等信号并交付前台进程组。'],['成员 A','A 的退出不意味着整个作业完成。'],['成员 B','B 也必须被等待；作业完成或停止后 Shell 取回终端。']],en:[['Shell builds a job','Assign pipeline members to one process group and track member states.'],['Hand over terminal','tcsetpgrp points the foreground PGID at the job.'],['Control characters target the group','Terminal generates signals such as SIGINT for the foreground group.'],['Member A','A exiting does not imply job completion.'],['Member B','Wait for B as well; reclaim terminal when the job completes or stops.']]},
 '16-transfer':{anchors:['client','stream','buffer','parser','handler'],via:[null,'client-stream','stream-buffer','buffer-parser','parser-handler'],zh:[['发送字节','客户端的 send 调用边界不等于消息边界。'],['TCP 字节流','网络和缓冲可以合并或拆分传输。'],['保留跨次状态','收到的字节进入有界缓冲，不足完整头时继续等待。'],['检查长度前缀','解析完整头并验证长度上限；不足 payload 时保留进度。'],['交付完整消息','只有完整帧才交给业务；继续解析剩余字节。']],en:[['Send bytes','A client send boundary is not a message boundary.'],['TCP byte stream','Network and buffers can combine or split transfers.'],['Retain state','Store arrivals in a bounded buffer; wait for a complete header.'],['Validate length prefix','Parse complete header, validate maximum and retain progress for partial payload.'],['Deliver complete messages','Dispatch only full frames and continue parsing remaining bytes.']]}
};
for(const [id,lesson] of Object.entries(curricula)){
 const m=maps.find(m=>m.chapter+'-'+m.unit===id);
 for(const lang of ['zh','en']){
  const dir='build/archify/story-'+id+'-'+lang;await fs.mkdir(dir,{recursive:true});
  const source=dir+'/source.json',native=dir+'/native.html',brief=dir+'/brief.json',output='docs/archify/story-'+id+'-'+lang+'.html';
  const spec={schema_version:1,diagram_type:'architecture',meta:{title:m.title[lang],locale:lang==='zh'?'zh-CN':'en',output:native,quality_profile:'showcase'},layout:{mode:'auto'},components:m.nodes.map(n=>({id:n.id,type:n.kind,label:n.label[lang]})),connections:m.edges.map(e=>({id:e.from+'-'+e.to,from:e.from,to:e.to,label:e.label[lang]}))};
  await fs.writeFile(source,JSON.stringify(spec,null,2));
  function run(args){const r=spawnSync(process.execPath,[cli,...args],{encoding:'utf8',timeout:120000,maxBuffer:12*1024*1024});if(r.status!==0)throw Error(args.join(' ')+': '+(r.stdout||r.stderr||'').slice(0,2200));return r.stdout}
  await fs.writeFile(dir+'/native.log',run(['finalize','architecture',source,native,'--quality','showcase','--json']));
  run(['story','draft',native,brief,'--json']);
  const points=lesson[lang].map(([title,text],i)=>({anchor:lesson.anchors[i],...(lesson.via[i]?{via:lesson.via[i],action:'relation'}:{}),title,text,caption:title}));
  await fs.writeFile(brief,JSON.stringify({version:2,title:m.title[lang],intro:m.conclusion[lang],outro:m.steps.at(-1)[lang],scenes:[{title:m.title[lang],points}]},null,2));
  await fs.writeFile(dir+'/attach.log',run(['story','attach',native,brief,output,'--json']));
  const key=Object.keys(manifest).find(k=>manifest[k].unit===id&&k.endsWith('-'+lang));if(!key)throw Error('Missing manifest '+id);manifest[key].story=output.replace(/^docs\//,'');console.log('PASS guided story',id,lang);
 }
}
await fs.writeFile('docs/archify/manifest.json',JSON.stringify(manifest,null,2));
