import fs from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
const cli=process.env.ARCHIFY_CLI;
if(!cli)throw Error('ARCHIFY_CLI required');
const manifest=JSON.parse(await fs.readFile('docs/archify/manifest.json','utf8'));
const maps=JSON.parse(await fs.readFile('docs/data/visuals.json','utf8'));
const curricula={
 '03-offset':{anchors:['fd3','ofd2','fd4','ofd1','inode'],via:[null,'fd5-ofd2','fd4-ofd1',['fd3-ofd1','fd4-ofd1'],['ofd1-inode','ofd2-inode']],zh:[['打开文件','open 产生描述符和新的打开文件描述。fd 3 引用 OFD A。'],['独立 open','fd 5 引用独立 OFD B；虽然文件相同，偏移独立。'],['复制描述符','dup 产生 fd 4，但仍引用 OFD A，而不是新建 OFD。'],['共享偏移','通过 fd 3 读取后，fd 4 从同一 OFD 的新偏移继续读取。'],['文件对象寿命','两个 OFD 都可引用同一文件；关闭一个 fd 或移除名字不必立刻回收对象。']],en:[['Open a file','open creates a descriptor and an open file description. fd 3 refers to OFD A.'],['Independent open','fd 5 refers to separate OFD B; the file is the same but offsets are independent.'],['Duplicate a descriptor','dup creates fd 4 referring to OFD A, not a new OFD.'],['Shared offset','After a read through fd 3, fd 4 reads at the updated shared OFD offset.'],['File lifetime','Both OFDs refer to one file; closing one fd or removing a name need not immediately reclaim it.']]},
 '08-fork':{anchors:['parent','child','pmem','ofd'],via:[null,null,'parent-pmem',['parent-ofd','child-ofd']],zh:[['父进程发起 fork','父进程创建子进程，成功后两者从调用之后执行；返回值不同。'],['独立地址空间','子进程得到逻辑独立地址空间；普通私有变量修改不会传播。'],['父地址空间','写时复制是常见实现，不等于两个进程共享普通变量。'],['共享打开文件描述','继承的 fd 表项仍指向同一 OFD；文件偏移可被另一方观察。']],en:[['Parent calls fork','Parent creates a child; both continue after the call with different return values.'],['Separate address spaces','The child has a logically separate address space; ordinary private writes do not propagate.'],['Parent address space','Copy-on-write is a common implementation, not shared ordinary variables.'],['Shared OFD','Inherited descriptor entries reference one OFD; offset changes can be observed by either process.']]},
 '09-jobs':{anchors:['shell','terminal','job','a','b'],via:[null,'shell-terminal','terminal-job','job-a','job-b'],zh:[['Shell 建立作业','为管道成员安排同一进程组，记录每个成员状态。'],['移交终端','tcsetpgrp 将前台 PGID 指向作业。'],['控制字符作用于组','终端产生 SIGINT 等信号并交付前台进程组。'],['成员 A','A 的退出不意味着整个作业完成。'],['成员 B','B 也必须被等待；作业完成或停止后 Shell 取回终端。']],en:[['Shell builds a job','Assign pipeline members to one process group and track member states.'],['Hand over terminal','tcsetpgrp points the foreground PGID at the job.'],['Control characters target the group','Terminal generates signals such as SIGINT for the foreground group.'],['Member A','A exiting does not imply job completion.'],['Member B','Wait for B as well; reclaim terminal when the job completes or stops.']]},
 '16-transfer':{anchors:['client','stream','buffer','parser','handler'],via:[null,'client-stream','stream-buffer','buffer-parser','parser-handler'],zh:[['发送字节','客户端的 send 调用边界不等于消息边界。'],['TCP 字节流','网络和缓冲可以合并或拆分传输。'],['保留跨次状态','收到的字节进入有界缓冲，不足完整头时继续等待。'],['检查长度前缀','解析完整头并验证长度上限；不足 payload 时保留进度。'],['交付完整消息','只有完整帧才交给业务；继续解析剩余字节。']],en:[['Send bytes','A client send boundary is not a message boundary.'],['TCP byte stream','Network and buffers can combine or split transfers.'],['Retain state','Store arrivals in a bounded buffer; wait for a complete header.'],['Validate length prefix','Parse complete header, validate maximum and retain progress for partial payload.'],['Deliver complete messages','Dispatch only full frames and continue parsing remaining bytes.']]}
};
for(const [id,lesson] of Object.entries(curricula)){
 const m=maps.find(m=>m.chapter+'-'+m.unit===id);
 for(const lang of ['zh','en']){
  const key=Object.keys(manifest).find(k=>manifest[k].unit===id&&k.endsWith('-'+lang));if(!key)throw Error('Missing manifest '+id);
  const entry=manifest[key],dir='build/archify/story-'+id+'-'+lang;await fs.mkdir(dir,{recursive:true});
  const native='docs/'+entry.viewer,brief=dir+'/brief.json',output='docs/archify/story-'+id+'-'+lang+'.html';
  const stem=entry.path.split('/').at(-1).replace(/\.html$/,'');
  const semantic=JSON.parse(await fs.readFile('build/archify/'+stem+'/viewer-semantic.json','utf8'));
  const edgeId=name=>{const e=semantic.edges.find(e=>e.from+'-'+e.to===name);if(!e)throw Error('Unmapped relationship '+id+' '+name);return e.id};
  function run(args){const r=spawnSync(process.execPath,[cli,...args],{encoding:'utf8',timeout:120000,maxBuffer:12*1024*1024});if(r.status!==0)throw Error(args.join(' ')+': '+(r.stdout||r.stderr||'').slice(0,2200));return r.stdout}
  run(['story','draft',native,brief,'--json']);
  const points=lesson[lang].map(([title,text],i)=>{const anchor=lesson.anchors[i],v=lesson.via[i];if(!entry.nodes.includes(anchor))throw Error('Unknown anchor '+anchor);return {anchor,...(v?{via:Array.isArray(v)?v.map(edgeId):edgeId(v),action:'relation'}:{}),title,text,caption:title}});
  await fs.writeFile(brief,JSON.stringify({version:2,title:m.title[lang],intro:m.conclusion[lang],outro:m.steps.at(-1)[lang],scenes:[{title:m.title[lang],points}]},null,2));
  await fs.writeFile(dir+'/attach.log',run(['story','attach',native,brief,output,'--json']));
  entry.story=output.replace(/^docs\//,'');console.log('PASS guided story',id,lang,'attached to the same native Viewer');
 }
}
await fs.writeFile('docs/archify/manifest.json',JSON.stringify(manifest,null,2));
