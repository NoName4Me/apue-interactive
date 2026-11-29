// Browser-only deterministic teaching models. No syscall or timing claims.
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const bi=(z,e)=>({zh:z,en:e});
const T=(l,z,e)=>l==='zh'?z:e;
const box=(label,val,active=false)=>'<div class="wb-box '+(active?'active':'')+'"><span class="label">'+esc(label)+'</span><strong>'+esc(val)+'</strong></div>';
const arrow='<span class="wb-arrow" aria-hidden="true">→</span>';
const flow=(...items)=>'<div class="wb-flow">'+items.join('')+'</div>';
const bytes=(xs,active=-1)=>'<div class="wb-bytes">'+xs.map((x,i)=>'<span class="wb-byte '+(i===active?'active ':'')+(x==='·'?'empty':'')+'">'+esc(x)+'</span>').join('')+'</div>';
const label=s=>'<div class="wb-label">'+esc(s)+'</div>';
const row=(a,b)=>'<div class="wb-row"><span>'+esc(a)+'</span><strong>'+esc(b)+'</strong></div>';
const rows=(...r)=>'<div class="wb-rows">'+r.join('')+'</div>';
const act=(id,z,en,fn,disable=()=>false)=>({id,title:bi(z,en),fn,disable});
const models={};
function register(key,title,desc,init,view,actions){models[key]={title,desc,init,view,actions}}
function selected(s){return s.fds.find(f=>f.id===s.selected)}
function nextFD(s){let id=3;while(s.fds.some(f=>f.id===id))id++;return id}
function fdView(s,l){const fds=s.fds,os=Object.keys(s.ofds).map(Number),f=selected(s),off=f?s.ofds[f.ofd]:-1;
 const alive=s.linked||fds.length>0;
 let paths=fds.map((f,i)=>{let oy=58+os.indexOf(f.ofd)*57;return '<path d="M80 '+(52+i*38)+' C100 '+(52+i*38)+' 111 '+oy+' 133 '+oy+'" '+(f.id===s.selected?'stroke="var(--accent)" stroke-width="2"':'')+'/>'}).join('');
 paths+=os.map((o,i)=>'<path d="M239 '+(58+i*57)+' Q257 '+(58+i*57)+' 277 94"/>').join('');
 let rects=fds.map((f,i)=>'<g><rect x="6" y="'+(38+i*38)+'" width="74" height="28" rx="4" class="'+(f.id===s.selected?'highlight':'')+'"/><text x="43" y="'+(56+i*38)+'" text-anchor="middle">fd '+f.id+'</text></g>').join('');
 rects+=os.map((o,i)=>'<g><rect x="133" y="'+(37+i*57)+'" width="106" height="42" rx="4" class="'+(f?.ofd===o?'highlight':'')+'"/><text x="186" y="'+(51+i*57)+'" text-anchor="middle">OFD '+o+'</text><text x="186" y="'+(67+i*57)+'" text-anchor="middle">offset '+s.ofds[o]+'</text></g>').join('');
 let height=Math.max(185,os.length*57+40,fds.length*38+36);
 return '<svg class="fd-diagram" viewBox="0 0 358 '+height+'" role="img" aria-label="'+esc(T(l,'描述符和打开文件引用','Descriptors and open-file references'))+'"><text class="caption" x="6" y="17">FD TABLE</text><text class="caption" x="133" y="17">OPEN FILE TABLE</text><text class="caption" x="277" y="17">FILE</text>'+paths+rects+'<rect x="277" y="67" width="74" height="54" rx="4"/><text x="314" y="85" text-anchor="middle">'+(alive?'inode':'released')+'</text><text x="314" y="101" text-anchor="middle">'+(alive?'#1024':'—')+'</text><text x="314" y="114" class="caption" text-anchor="middle">'+(s.linked?'link=1':'link=0')+'</text></svg>'+label(T(l,'文件内容；高亮为当前偏移','File bytes; highlight is current offset'))+(alive?bytes('ABCDEF'.split(''),off):'<p class="muted">'+T(l,'对象已无链接和打开引用；此简化模型中已回收。','No links or open references remain; reclaimed in this model.')+'</p>')+rows(row(T(l,'当前操作对象','Selected descriptor'),f?'fd '+f.id:'—'),row(T(l,'文件名','Name'),s.linked?'demo.txt':'unlinked'));
}
function fdInit(){return{fds:[{id:3,ofd:1}],ofds:{1:0},nextOFD:2,selected:3,linked:true}}
const fdActions=[
 act('select','选择下一 fd','Select next fd',s=>{let i=s.fds.findIndex(f=>f.id===s.selected);s.selected=s.fds[(i+1)%s.fds.length].id;return'fd '+s.selected},s=>s.fds.length<2),
 act('open','open()','open()',s=>{let id=nextFD(s),o=s.nextOFD++;s.ofds[o]=0;s.fds.push({id,ofd:o});s.selected=id;return'open → fd '+id+' / OFD '+o},s=>s.fds.length>=4||!s.linked),
 act('dup','dup(fd)','dup(fd)',s=>{let f=selected(s),id=nextFD(s);s.fds.push({id,ofd:f.ofd});return'dup('+f.id+') → fd '+id},s=>!selected(s)||s.fds.length>=4),
 act('read','read(fd, 1)','read(fd, 1)',s=>{let f=selected(s),o=s.ofds[f.ofd];if(o>=6)return'read → 0 (EOF)';s.ofds[f.ofd]++;return'read('+f.id+', 1) → '+('ABCDEF'[o])},s=>!selected(s)),
 act('pread','pread(fd,1,0)','pread(fd,1,0)',s=>'pread → A; offset unchanged',s=>!selected(s)),
 act('seek','lseek(fd, 0)','lseek(fd, 0)',s=>{s.ofds[selected(s).ofd]=0;return'offset → 0'},s=>!selected(s)),
 act('seek4','lseek(fd, 4)','lseek(fd, 4)',s=>{s.ofds[selected(s).ofd]=4;return'offset → 4'},s=>!selected(s)),
 act('close','close(fd)','close(fd)',s=>{let f=selected(s);s.fds=s.fds.filter(x=>x.id!==f.id);if(!s.fds.some(x=>x.ofd===f.ofd))delete s.ofds[f.ofd];s.selected=s.fds[0]?.id??-1;return'close('+f.id+')'},s=>!selected(s)),
 act('unlink','unlink(name)','unlink(name)',s=>{s.linked=false;return'unlink → 0; '+(s.fds.length?'open refs survive':'no open refs')},s=>!s.linked)
];
register('03-offset',bi('文件描述符实验','Descriptor experiment'),bi('先 dup，再交替 read；随后独立 open，比较三个资源层次。最多四个描述符。','Duplicate, alternate reads, then open independently. Compare the three resource layers. At most four descriptors.'),fdInit,fdView,fdActions);
register('04-links',bi('文件名与打开引用','Names and open references'),bi('先打开或复制描述符，再 unlink；验证名字与打开引用的不同生命周期。','Open or duplicate descriptors, then unlink. Observe distinct name and reference lifetimes.'),fdInit,fdView,fdActions);
register('03-transfer',bi('可靠写入循环','Reliable write loop'),bi('固定十字节缓冲。模拟系统调用的短写、EINTR 和 EAGAIN；只推进实际写入量。','A ten-byte buffer. Simulate short writes, EINTR and EAGAIN; advance only by bytes accepted.'),()=>({pos:0,ready:true}), (s,l)=>label(T(l,'待发送缓冲','Output buffer'))+bytes('0123456789'.split(''),s.pos)+flow(box('accepted',s.pos+'/10',s.pos===10),arrow,box('remaining',10-s.pos),box('readiness',s.ready?'POLLOUT':'EAGAIN',s.ready)),[
 act('four','write → 4','write → 4',s=>{let n=Math.min(4,10-s.pos);s.pos+=n;return'write → '+n},s=>s.pos===10||!s.ready),
 act('one','write → 1','write → 1',s=>{s.pos++;return'write → 1'},s=>s.pos===10||!s.ready),
 act('intr','EINTR','EINTR',()=>'-1 EINTR; offset unchanged',s=>s.pos===10),
 act('again','EAGAIN','EAGAIN',s=>{s.ready=false;return'-1 EAGAIN; retain remainder'},s=>!s.ready||s.pos===10),
 act('poll','poll → POLLOUT','poll → POLLOUT',s=>{s.ready=true;return'POLLOUT; no bytes sent'},s=>s.ready),
 act('finish','write remaining','write remaining',s=>{let n=10-s.pos;s.pos=10;return'write → '+n},s=>!s.ready||s.pos===10)]);
function cacheInit(){return{lib:0,cache:0,disk:0,name:'old',dir:false}}
function cacheView(s,l){return flow(box('stdio buffer',s.lib+' B',s.lib>0),arrow,box('page cache',s.cache+' B',s.cache>s.disk),arrow,box('durable data',s.disk+' B',s.disk>0))+rows(row(T(l,'发布的文件名','Published name'),s.name),row(T(l,'目录更新持久确认','Directory sync confirmed'),s.dir?'yes':'no'))}
const cacheActions=[
 act('printf','printf 4B','printf 4B',s=>{s.lib+=4;return'printf → 4; libc buffer'}),
 act('flush','fflush','fflush',s=>{s.cache+=s.lib;s.lib=0;return'fflush → 0; kernel accepted'},s=>!s.lib),
 act('sync','fsync(file)','fsync(file)',s=>{s.disk=s.cache;return'fsync → 0; model durable data'},s=>s.disk===s.cache),
 act('rename','rename','rename',s=>{s.name='new';s.dir=false;return'rename → 0; new name visible'},s=>s.name==='new'),
 act('dir','fsync(dir)','fsync(dir)',s=>{s.dir=true;return'directory sync confirmed'},s=>s.name!=='new'||s.dir),
 act('crash','模拟掉电','Simulate power loss',s=>{s.lib=0;s.cache=s.disk;if(!s.dir)s.name='old';return'illustrative crash: only model-confirmed data/name retained'})];
register('03-durability',bi('可见性与持久化','Visibility versus durability'),bi('简化的文件/目录提交模型：掉电按钮演示一种允许的未同步丢失结果，并不预测具体文件系统。','Simplified file/directory commit model. Crash shows one permitted loss outcome, not a prediction of a real filesystem.'),cacheInit,cacheView,cacheActions);
register('05-buffer',bi('缓冲层实验','Buffer-layer experiment'),bi('观察 printf、fflush 与 fsync 分别把数据推进到哪一层。','Observe which layer receives data after printf, fflush and fsync.'),cacheInit,cacheView,cacheActions.slice(0,3).concat(cacheActions.at(-1)));
register('04-permissions',bi('目录搜索权限','Directory search permissions'),bi('简化模型：普通非特权主体是两个对象的 owner，忽略 ACL、附加组、父目录与其他策略。','Simplified model: an ordinary unprivileged owner of both objects; ignores ACLs, supplementary groups, ancestor permissions and other policies.'),()=>({r:true,x:true,f:true}), (s,l)=>flow(box('directory r',s.r?'on':'off',s.r),box('directory x',s.x?'on':'off',s.x),arrow,box('file r',s.f?'on':'off',s.f))+rows(row('list directory',s.r?'names visible':'EACCES'),row('open known name',s.x&&s.f?'allowed':'EACCES')),[
 act('r','切换目录 r','Toggle directory r',s=>{s.r=!s.r;return'directory r='+Number(s.r)}),
 act('x','切换目录 x','Toggle directory x',s=>{s.x=!s.x;return'directory x='+Number(s.x)}),
 act('f','切换文件 r','Toggle file r',s=>{s.f=!s.f;return'file r='+Number(s.f)}),
 act('list','readdir','readdir',s=>s.r?'names: demo.txt':'EACCES'),
 act('open','open known name','open known name',s=>s.x&&s.f?'open → fd 3':'EACCES')]);
register('07-maps',bi('写时复制','Copy-on-write'),bi('一个匿名页的抽象模型：fork 共享物理页，第一次写触发私有副本。真实页表细节与物理分配策略因系统而异。','Abstract one-page model: fork shares a physical page; a first write creates a private copy. Actual page tables and allocation vary.'),()=>({parent:'A',child:null,cow:false}), (s,l)=>flow(box('parent virtual page',s.parent,true),box('child virtual page',s.child??'—',s.child!==null),arrow,box('physical pages',s.child===null||s.cow?'1':'2'))+rows(row(T(l,'共享只读页','Shared COW page'),s.cow?'yes':'no')),[
 act('fork','fork','fork',s=>{s.child=s.parent;s.cow=true;return'fork: shared COW backing'},s=>s.child!==null),
 act('child','child writes B','child writes B',s=>{s.child='B';s.cow=false;return'child page copied if shared'},s=>s.child===null),
 act('parent','parent writes C','parent writes C',s=>{s.parent='C';if(s.child!==null)s.cow=false;return'parent value changed; child unchanged'}),
 act('exit','child exits','child exits',s=>{s.child=null;s.cow=false;return'child mapping released'},s=>s.child===null)]);
register('08-wait',bi('进程生命周期','Process lifecycle'),bi('选择 fork、exec、exit 与 waitpid，观察 PID、映像与退出记录。','Choose fork, exec, exit and waitpid; inspect PID, image and exit record.'),()=>({state:'none',image:'—',status:'—'}),(s,l)=>flow(...['none','created','running','zombie','reaped'].map(x=>box(x,s.state===x?'●':'○',s.state===x)))+rows(row('PID',s.state==='none'||s.state==='reaped'?'—':'101'),row('image',s.image),row('exit status',s.status)),[
 act('fork','fork','fork',s=>{s.state='created';s.image='parent copy';return'parent → 101; child → 0'},s=>s.state!=='none'),
 act('exec','exec','exec',s=>{s.state='running';s.image='new image';return'exec: PID 101 unchanged'},s=>s.state!=='created'),
 act('exit','exit(7)','exit(7)',s=>{s.state='zombie';s.image='—';s.status='7';return'kernel retains exit status'},s=>!['created','running'].includes(s.state)),
 act('wait','waitpid','waitpid',s=>{s.state='reaped';return'waitpid → 101; WEXITSTATUS=7'},s=>s.state!=='zombie')]);
register('10-masks',bi('信号丢失唤醒实验','Lost-wakeup experiment'),bi('先 check，再 send，然后 pause；重置后尝试 block、check、send、sigsuspend。模型假定 SIGUSR1 handler 设置 done。','Try check, send, pause; reset and try block, check, send, sigsuspend. Model assumes a SIGUSR1 handler sets done.'),()=>({blocked:false,pending:false,done:false,checked:null,waiting:false,restoreMask:null}), (s,l)=>flow(box('mask',s.blocked?'blocked':'open',s.blocked),arrow,box('pending',s.pending?'SIGUSR1':'—',s.pending),arrow,box('handler flag',Number(s.done),s.done))+rows(row('last check',s.checked===null?'—':String(s.checked)),row('wait',s.waiting?'sleeping':'not sleeping')),[
 act('block','block','block',s=>{s.blocked=true;return'SIGUSR1 blocked'},s=>s.blocked||s.waiting),
 act('check','check done','check done',s=>{s.checked=s.done;return'done='+Number(s.done)},s=>s.waiting),
 act('send','send SIGUSR1','send SIGUSR1',s=>{if(s.blocked){s.pending=true;return'pending (coalesced)'}s.done=true;s.waiting=false;if(s.restoreMask!==null){s.blocked=s.restoreMask;s.restoreMask=null;return'handler runs; EINTR; old mask restored'}return'handler sets done=1'}),
 act('pause','pause','pause',s=>{s.waiting=true;return s.done?'lost wakeup: now sleeping':'sleeping'},s=>s.waiting||s.checked!==false||s.blocked),
 act('suspend','sigsuspend','sigsuspend',s=>{if(s.pending){s.pending=false;s.done=true;return'handler runs; EINTR; old mask restored'}s.restoreMask=s.blocked;s.blocked=false;s.waiting=true;return'atomic unblock and wait'},s=>!s.blocked||s.waiting)]);
register('11-cond',bi('消费者唤醒与谓词','Consumer wakeups and predicates'),bi('两个消费者，一项任务。先等待、再生产并广播，观察唤醒后的两个竞争者。','Two consumers, one item. Wait, produce and broadcast; observe both consumers competing after wakeup.'),()=>({queue:[],a:'idle',b:'idle',seq:1,closed:false}), (s,l)=>flow(box('consumer A',s.a,s.a==='ready'),box('consumer B',s.b,s.b==='ready'),arrow,box('queue',s.queue.length?s.queue.join(','):'empty',s.queue.length>0))+rows(row('closed',String(s.closed))),[
 act('wa','A wait/check','A wait/check',s=>{s.a=s.queue.length?'ready':s.closed?'done':'waiting';return'A: '+s.a}),
 act('wb','B wait/check','B wait/check',s=>{s.b=s.queue.length?'ready':s.closed?'done':'waiting';return'B: '+s.b}),
 act('put','enqueue + broadcast','enqueue + broadcast',s=>{s.queue.push(s.seq++);if(s.a==='waiting')s.a='ready';if(s.b==='waiting')s.b='ready';return'predicate true; wake both'},s=>s.closed||s.queue.length>=3),
 act('a','A reacquire','A reacquire',s=>{if(s.queue.length){s.a='idle';return'A consumes '+s.queue.shift()}s.a=s.closed?'done':'waiting';return'A rechecks false → '+s.a},s=>s.a!=='ready'),
 act('b','B reacquire','B reacquire',s=>{if(s.queue.length){s.b='idle';return'B consumes '+s.queue.shift()}s.b=s.closed?'done':'waiting';return'B rechecks false → '+s.b},s=>s.b!=='ready'),
 act('spur','spurious wake','spurious wake',s=>{if(s.a==='waiting')s.a='ready';if(s.b==='waiting')s.b='ready';return'wakeup without predicate change'}),
 act('close','close + broadcast','close + broadcast',s=>{s.closed=true;if(s.a==='waiting')s.a='ready';if(s.b==='waiting')s.b='ready';return'closed; all waiters notified'},s=>s.closed)]);
register('11-deadlock',bi('锁顺序推演','Lock-order reasoning'),bi('让 A 取得 X、B 取得 Y，再尝试交叉获取。观察循环等待。','Let A acquire X and B acquire Y, then cross-acquire. Observe circular waiting.'),()=>({X:'—',Y:'—',A:'—',B:'—'}),(s,l)=>flow(box('mutex X',s.X,s.X!=='—'),box('mutex Y',s.Y,s.Y!=='—'))+rows(row('A waiting for',s.A),row('B waiting for',s.B),row('cycle',s.A==='Y'&&s.B==='X'&&s.X==='A'&&s.Y==='B'||s.A==='X'&&s.B==='Y'&&s.X==='B'&&s.Y==='A'?'DEADLOCK':'none')),[
 ...['A','B'].flatMap(w=>['X','Y'].map(k=>act(w+k,w+' lock '+k,w+' lock '+k,s=>{if(s[k]==='—'){s[k]=w;s[w]='—';return w+' owns '+k}if(s[k]===w)return'not a recursive mutex';s[w]=k;return w+' waits for '+k},s=>s[w]!=='—'))),
 act('releaseA','A unlock all','A unlock all',s=>{for(let k of ['X','Y'])if(s[k]==='A')s[k]='—';s.A='—';return'A releases (manual intervention)'},s=>s.A!=='—'||!['X','Y'].some(k=>s[k]==='A')),
 act('releaseB','B unlock all','B unlock all',s=>{for(let k of ['X','Y'])if(s[k]==='B')s[k]='—';s.B='—';return'B releases (manual intervention)'},s=>s.B!=='—'||!['X','Y'].some(k=>s[k]==='B'))]);
register('14-poll',bi('就绪与边缘触发','Readiness and edge triggering'),bi('模拟 level/edge 两种通知。边缘模式只在缓冲由空变非空时产生一次事件。','Simulate level/edge readiness. Edge mode generates one event when buffer changes from empty to nonempty.'),()=>({buf:[],edge:false,mode:'edge'}),(s,l)=>flow(box('peer','writer'),arrow,box('kernel buffer',s.buf.length+' B',s.buf.length>0),arrow,box('event',s.mode==='edge'?(s.edge?'pending':'none'):(s.buf.length?'ready':'none')))+bytes(Array.from({length:8},(_,i)=>s.buf[i]||'·')),[
 act('mode','切换 level/edge','Toggle level/edge',s=>{s.mode=s.mode==='edge'?'level':'edge';s.edge=s.buf.length>0;return'mode='+s.mode}),
 act('send','peer writes ABC','peer writes ABC',s=>{if(!s.buf.length)s.edge=true;s.buf.push(...'ABC');return'+3 bytes'},s=>s.buf.length>5),
 act('poll','wait event','wait event',s=>{let yes=s.mode==='edge'?s.edge:s.buf.length>0;if(s.mode==='edge')s.edge=false;return yes?'POLLIN; data unchanged':'no event'}),
 act('read','read(1)','read(1)',s=>s.buf.length?'read → '+s.buf.shift():'EAGAIN'),
 act('drain','drain to EAGAIN','drain to EAGAIN',s=>{let n=s.buf.length;s.buf=[];s.edge=false;return'drained '+n+' bytes, then EAGAIN'})]);
register('15-pipes',bi('管道引用与 EOF','Pipe writer references and EOF'),bi('两个写端引用与一个读端。容量简化为 6 字节，观察关闭与读空的关系。','Two writer references and one reader. Capacity simplified to six bytes; observe closure and drain.'),()=>({writers:2,buf:[]}), (s,l)=>flow(box('writer references',s.writers,s.writers>0),arrow,box('pipe buffer',s.buf.length+'/6'),arrow,box('reader',s.buf.length?'readable':s.writers?'would block':'EOF',!s.writers&&!s.buf.length))+bytes(Array.from({length:6},(_,i)=>s.buf[i]||'·')),[
 act('write','write(X)','write(X)',s=>{if(!s.writers)return'EBADF: no writer';if(s.buf.length===6)return'EAGAIN: full';s.buf.push('X');return'write → 1'}),
 act('read','read(1)','read(1)',s=>s.buf.length?'read → '+s.buf.shift():s.writers?'EAGAIN: writer still exists':'read → 0 (EOF)'),
 act('close','close one writer','close one writer',s=>{s.writers--;return'writer refs='+s.writers},s=>s.writers===0)]);
const wire=[0,0,0,3,97,98,99,0,0,0,1,122], chunks=[[0,0],[0,3,97],[98,99,0,0,0,1,122]];
const MAX_FRAME=16;
function framingLength(s){return s.buf.length<4?null:s.buf.slice(0,4).reduce((n,b)=>n*256+b,0)}
function framingParse(s){if(s.error)return s.error;const n=framingLength(s);if(n===null)return'header incomplete';if(n>MAX_FRAME){s.error='oversize length';return s.error}if(s.buf.length<4+n)return'payload incomplete';const f=String.fromCharCode(...s.buf.slice(4,4+n));s.frames.push(f);s.buf.splice(0,4+n);return'frame = '+JSON.stringify(f)}
register('16-transfer',bi('TCP 长度前缀分帧','TCP length-prefix framing'),bi('4 字节大端长度 + payload。依次接收三块数据，先解析半个首部，再解析半个消息体，最后一次接收补齐旧帧并带来新帧。示例最大帧为 16 字节。','Four-byte big-endian length + payload. Receive three chunks, parse a partial header, then partial body, then the tail plus a new frame. Teaching maximum: 16 bytes.'),()=>({buf:[],frames:[],next:0,eof:false,error:null}), (s,l)=>{const n=framingLength(s),head=s.buf.slice(0,4),payload=s.buf.slice(4);return label(T(l,'接收进度 / 12 字节','Received stream / 12 bytes'))+bytes(wire.map(x=>x.toString(16).padStart(2,'0')),chunks.slice(0,s.next).flat().length)+label(T(l,'接收缓冲区：首部（最多4字节）','Receive buffer: header (up to 4 bytes)'))+bytes([...head.map(x=>x.toString(16).padStart(2,'0')),...Array(4-head.length).fill('·')])+label(T(l,'剩余缓冲字节（十六进制）','Remaining buffered bytes (hex)'))+bytes(payload.length?payload.map(x=>x.toString(16).padStart(2,'0')):['·'])+flow(box(T(l,'帧长度','Frame length'),n===null?'—':String(n),n!==null),arrow,box(T(l,'解析状态','Parser state'),s.error|| (n===null?T(l,'等待首部','header incomplete'):n>MAX_FRAME?T(l,'超限','oversize'):payload.length<n?T(l,'等待消息体','payload incomplete'):T(l,'完整帧','frame ready')),n!==null&&n<=MAX_FRAME&&payload.length>=n))+rows(row(T(l,'交付消息','Delivered frames'),s.frames.map(f=>JSON.stringify(f)).join(' / ')||'—'),row(T(l,'连接状态','Connection'),s.eof?'EOF':'OPEN'))},[
 act('recv','recv：下一块','recv: next chunk',s=>{const c=chunks[s.next++];s.buf.push(...c);return'recv '+c.length+' bytes'},s=>s.eof||s.error||s.next>=chunks.length),
 act('parse','解析一帧','Parse one frame',framingParse,s=>!!s.error),
 act('oversize','注入超限首部','Inject oversize header',s=>{s.buf.push(0,0,0,17);return'injected length 17'},s=>s.eof||s.error||s.buf.length>0),
 act('eof','recv → 0 / EOF','recv → 0 / EOF',s=>{s.eof=true;while(s.buf.length){const before=s.buf.length;framingParse(s);if(s.error)break;if(s.buf.length===before){s.error='truncated frame';break}}return s.error||'clean EOF'},s=>s.eof||!!s.error)
]);
register('17-rights',bi('跨进程能力传递','Cross-process capability transfer'),bi('发送者 fd3，接收者新 fd7；两者引用同一 OFD，关闭发送者仍保留接收者引用。','Sender fd3, receiver new fd7; both reference one OFD. Closing sender retains receiver reference.'),()=>({send:true,recv:false,offset:0}), (s,l)=>flow(box('sender fd 3',s.send?'open':'closed',s.send),box('receiver fd 7',s.recv?'open':'absent',s.recv),arrow,box('OFD',s.send||s.recv?'offset '+s.offset:'released',s.recv))+bytes('ABCDEF'.split(''),s.offset),[
 act('send','SCM_RIGHTS','SCM_RIGHTS',s=>{s.recv=true;return'receiver installs fd 7'},s=>!s.send||s.recv),
 act('readS','sender read','sender read',s=>s.offset<6?'read → '+'ABCDEF'[s.offset++]:'EOF',s=>!s.send),
 act('readR','receiver read','receiver read',s=>s.offset<6?'read → '+'ABCDEF'[s.offset++]:'EOF',s=>!s.recv),
 act('closeS','close sender','close sender',s=>{s.send=false;return'close fd3'},s=>!s.send),
 act('closeR','close receiver','close receiver',s=>{s.recv=false;return'close fd7'},s=>!s.recv)]);
function termEval(s){if(!s.waiting)return;let need=s.min===0?1:s.min;if(s.min===0&&s.time===0||s.buf.length>=need){s.result=s.buf.length;s.waiting=false;return}if(s.time>0&&((s.min===0&&s.elapsed>=s.time)||(s.min>0&&s.buf.length&&s.since>=s.time))){s.result=s.buf.length;s.waiting=false}}
register('18-vmin',bi('VMIN / VTIME 时间模型','VMIN / VTIME timing model'),bi('非规范模式抽象实验，单位 0.1 秒，假定 read 请求足够大且没有非阻塞或信号。设置 MIN/TIME 后开始读，用 Tick 推进模拟时间。','Noncanonical model, ticks of 0.1 s, with a sufficiently large blocking read and no signals. Set MIN/TIME, start read, then advance simulated time.'),()=>({min:3,time:2,buf:[],waiting:false,elapsed:0,since:0,result:null}), (s,l)=>flow(box('VMIN',s.min),box('VTIME',s.time),box('read',s.waiting?'waiting':s.result===null?'idle':'returns '+s.result,s.waiting))+bytes(s.buf)+rows(row('elapsed (ticks)',s.elapsed),row('since last byte',s.buf.length?s.since:'—')),[
 act('min','切换 MIN 0/3','Toggle MIN 0/3',s=>{s.min=s.min?0:3;return'VMIN='+s.min},s=>s.waiting),
 act('time','切换 TIME 0/2','Toggle TIME 0/2',s=>{s.time=s.time?0:2;return'VTIME='+s.time},s=>s.waiting),
 act('start','read()','read()',s=>{s.buf=[];s.elapsed=0;s.since=0;s.result=null;s.waiting=true;termEval(s);return s.waiting?'read waits':'read → '+s.result},s=>s.waiting),
 act('byte','input byte','input byte',s=>{s.buf.push('x');s.since=0;termEval(s);return s.waiting?'one byte pending':'read → '+s.result},s=>!s.waiting),
 act('tick','tick + 0.1s','tick + 0.1s',s=>{s.elapsed++;if(s.buf.length)s.since++;termEval(s);return s.waiting?'still waiting':'read → '+s.result},s=>!s.waiting)]);
register('20-recovery',bi('日志提交与恢复','Log commit and recovery'),bi('模型采用完整校验记录作为恢复边界；显式同步后确认。模拟崩溃选择丢失未同步尾部的一种可能结果。','Model uses complete checksummed records as recovery boundaries and acknowledges after sync. Crash chooses one possible loss of the unsynced tail.'),()=>({records:[{v:'A',durable:true}],index:'A',seq:1}), (s,l)=>label('append-only log')+flow(...s.records.map((x,i)=>box('record '+(i+1),x.v+(x.durable?' ✓':' · pending'),x.durable)))+rows(row('index → key',s.index),row('last durable',s.records.filter(r=>r.durable).at(-1)?.v??'—')),[
 act('append','append next record','append next record',s=>{let v=String.fromCharCode(65+Math.min(25,s.seq++));s.records.push({v,durable:false});return'append '+v+' (not acknowledged)'},s=>s.records.length>=6),
 act('sync','fsync / acknowledge','fsync / acknowledge',s=>{s.records.forEach(r=>r.durable=true);return'confirmed records durable'},s=>s.records.every(r=>r.durable)),
 act('index','update index','update index',s=>{s.index=s.records.filter(r=>r.durable).at(-1)?.v||'—';return'index rebuilt from committed records'}),
 act('crash','crash / recover','crash / recover',s=>{s.records=s.records.filter(r=>r.durable);s.index=s.records.at(-1)?.v||'—';return'unsynced tail lost in this scenario; index rebuilt'})]);
register('21-uncertain',bi('远端副作用与不确定状态','Remote side effects and uncertainty'),bi('模拟远端按 ID 去重并查询的服务，不联系真实打印机。故意丢失响应后比较协调与盲目重试。','Mock remote deduplicates and supports lookup by ID; no real printer. Lose a response and compare reconciliation to blind replay.'),()=>({state:'new',remote:false,attempts:0}), (s,l)=>flow(box('local spool',s.state,true),arrow,box('network attempts',s.attempts),arrow,box('remote accepted',s.remote?'job-001':'—',s.remote))+rows(row('remote effect count',s.remote?'1':'0')),[
 act('submit','persist submit','persist submit',s=>{s.state='queued';return'job-001 durably queued'},s=>s.state!=='new'),
 act('claim','claim','claim',s=>{s.state='running';return'atomic claim'},s=>s.state!=='queued'),
 act('send','send / lose reply','send / lose reply',s=>{s.remote=true;s.attempts++;s.state='uncertain';return'remote accepted; local outcome unknown'},s=>s.state!=='running'),
 act('retry','blind retry','blind retry',s=>{s.attempts++;return'same ID deduped by mock; unsafe without remote guarantee'},s=>s.state!=='uncertain'),
 act('query','query & reconcile','query & reconcile',s=>{s.state=s.remote?'accepted':'queued';return s.remote?'remote lookup confirms accepted':'remote confirms absent'},s=>s.state!=='uncertain')]);
export const workbenchKeys=new Set(Object.keys(models));
const sessions=new Map();
export function clearWorkbenchSessions(){sessions.clear()}
export function snapshotModel(key,ops,lang){let m=models[key];if(!m)return '';let s=testModel(key,ops);return '<div class="wb-visual" aria-label="'+esc(T(lang,'步骤状态模型','Step state model'))+'">'+m.view(s,lang)+'</div>'}
export function testModel(key,ops){const m=models[key],s=m.init();for(const id of ops){const a=m.actions.find(a=>a.id===id);if(!a||a.disable(s))throw Error('Unavailable action: '+id);a.fn(s)}return s}
export function mountWorkbench(root,key,lang){let m=models[key];if(!m)return;let session=sessions.get(key)||{state:m.init(),log:[]};sessions.set(key,session);let state=session.state,log=session.log,L=o=>o[lang];const render=()=>{root.innerHTML='<section class="workbench"><div class="wb-head"><span class="wb-title">'+esc(L(m.title))+'</span><button class="wb-reset" data-reset>'+T(lang,'重置','Reset')+'</button></div><p class="wb-desc">'+esc(L(m.desc))+'</p><div class="wb-visual" aria-live="polite">'+m.view(state,lang)+'</div><div class="wb-actions">'+m.actions.map(a=>'<button data-wb="'+esc(a.id)+'" '+(a.disable(state)?'disabled':'')+'>'+esc(L(a.title))+'</button>').join('')+'</div><div class="wb-log" aria-live="polite">'+esc(log.join('\n')||T(lang,'选择一个操作，观察状态。','Choose an operation and observe state.'))+'</div></section>'};root.onclick=e=>{let b=e.target.closest('button');if(!b)return;let actionId=b.dataset.wb;if(b.hasAttribute('data-reset')){state=m.init();log=[];session.state=state;session.log=log;render();return}let a=m.actions.find(x=>x.id===actionId);if(!a||a.disable(state))return;let message=a.fn(state);log.push(String(message));log=log.slice(-6);session.log=log;render();const next=[...root.querySelectorAll('[data-wb]')].find(el=>el.dataset.wb===actionId&&!el.disabled);next?.focus({preventScroll:true})};render()}
