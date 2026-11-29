// Inline curriculum diagrams. Relationship views describe topology; only sequence
// and state/decision views imply order. All simulation state is local to this page.
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const key=m=>m.chapter+'-'+m.unit;
const sessions=new Map();
const layouts={
 '02-portable':[['root'],['c','posix','ext'],['poll','epoll','kqueue']],
 '03-offset':[['fd3','fd4','fd5'],['ofd1','ofd2'],['inode']],
 '04-links':[['a','b','f'],['ofd'],['inode']],
 '05-buffer':[['app','lib','cache','disk']],
 '08-wait':[['new','run','wait'],['reaped','zombie']],
 '09-groups':[['session'],['shell','job','bg'],['p1','p2','p3']],
 '12-sigfork':[['a','b','lock'],['child','copy']],
 '13-shutdown':[['boot','ready','drain'],['failure','done']],
 '15-pipes':[['writer','buffer','reader']],
 '17-rights':[['broker','socket','client'],['ofd'],['file']],
 '18-vmin':[['read','min'],['time0','time1'],['instant','timer','wait','interval']],
 '19-pair':[['terminal','master'],['discipline','slave']],
 '20-recovery':[['scan','complete'],['valid','tail'],['index','error']],
 '21-uncertain':[['queued','running','accepted'],['failed','uncertain']],
 '02-limits':[['program'],['headers','sysconf','pathconf'],['kernel','fs']],
 '06-calendar':[['instant','zone'],['utc','local'],['fields']],
 '07-memory':[['process','alloc','va'],['kernel','pages']],
 '08-fork':[['parent','child'],['pmem','ofd','cmem']],
 '09-jobs':[['shell','terminal','job'],['a','b']],
 '16-transfer':[['client','stream','buffer'],['parser','handler']]
};
// The geometry is authored per mechanism to keep resource paths recognizable.
// x,y coordinates are normalized to the drawing area, in units of 0..1.
const placements={
 '02-portable':{root:[.5,0],c:[.14,.5],posix:[.41,.5],ext:[.77,.5],poll:[.41,1],epoll:[.64,1],kqueue:[.90,1]},
 '03-offset':{fd3:[.16,0],fd4:[.16,.5],fd5:[.16,1],ofd1:[.5,.25],ofd2:[.5,1],inode:[.84,.60]},
 '04-links':{a:[.12,0],b:[.39,0],f:[.83,0],ofd:[.83,.5],inode:[.36,1]},
 '05-buffer':{app:[.125,0],lib:[.375,0],cache:[.625,0],disk:[.875,0]},
 '08-wait':{new:[.16,0],run:[.5,0],wait:[.84,0],zombie:[.5,1],reaped:[.16,1]},
 '09-groups':{session:[.5,0],shell:[.16,.5],job:[.5,.5],bg:[.84,.5],p1:[.34,1],p2:[.62,1],p3:[.86,1]},
 '12-sigfork':{a:[.17,0],b:[.5,0],lock:[.83,0],child:[.17,1],copy:[.83,1]},
 '13-shutdown':{boot:[.16,0],ready:[.5,0],drain:[.84,0],failure:[.16,1],done:[.84,1]},
 '18-vmin':{read:[.5,0],min:[.5,.33],time0:[.25,.66],time1:[.75,.66],instant:[.125,1],timer:[.375,1],wait:[.625,1],interval:[.875,1]},
 '20-recovery':{scan:[.5,0],complete:[.5,.33],valid:[.3,.66],tail:[.8,.66],index:[.15,1],error:[.48,1]},
 '21-uncertain':{queued:[.16,0],running:[.5,0],accepted:[.84,0],failed:[.5,1],uncertain:[.84,1]},
 '02-limits':{program:[.5,0],headers:[.16,.5],sysconf:[.5,.5],pathconf:[.84,.5],kernel:[.5,1],fs:[.84,1]},
 '06-calendar':{instant:[.26,0],zone:[.8,0],utc:[.18,.5],local:[.66,.5],fields:[.42,1]},
 '07-memory':{process:[.16,0],alloc:[.5,0],va:[.84,0],kernel:[.84,1],pages:[.5,1]},
 '08-fork':{parent:[.25,0],child:[.75,0],pmem:[.16,1],ofd:[.5,1],cmem:[.84,1]},
 '09-jobs':{shell:[.16,0],terminal:[.5,0],job:[.84,0],a:[.5,1],b:[.84,1]},
 '16-transfer':{client:[.16,0],stream:[.5,0],buffer:[.84,0],parser:[.84,1],handler:[.5,1]}
};
const statePath=new Set(['lifecycle','workflow']);
export function canFocus(m,n){return Boolean(m&&!statePath.has(m.type)&&m.nodes.some(x=>x.id===n))}
export function edgesOf(m){return m.type==='tree'?m.nodes.flatMap(n=>n.extra.map(p=>({from:p,to:n.id,label:{zh:'包含 / 成员',en:'contains / member'},variant:'default'}))):m.edges}
export function validateVisual(m){const ids=new Set(m.nodes.map(n=>n.id));if(m.type!=='sequence'){const rows=layouts[key(m)];if(!rows||rows.flat().length!==ids.size||rows.flat().some(id=>!ids.has(id)))throw Error('Missing layout '+key(m));}for(const e of edgesOf(m))if(!ids.has(e.from)||!ids.has(e.to))throw Error('Invalid edge '+key(m));}
function labelLines(s,max=19){const result=[];let line='',n=0;for(const word of String(s).match(/[^\s\u3000\u3400-\u9fff]+|\s+|[\u3400-\u9fff]/gu)||[]){const len=[...word].reduce((a,c)=>a+(/[\u3400-\u9fff]/u.test(c)?2:1),0);if(n+len>max&&line.trim()){result.push(line.trim());line='';n=0;}line+=word;n+=len;}if(line.trim())result.push(line.trim());return result}
function initial(m){return {node:m.nodes[0].id,edge:-1,step:0,path:[],visited:[m.nodes[0].id]}}
export function resetDiagrams(){sessions.clear()}
export function mountDiagram(root,m,lang){
 if(!root||!m)return null;validateVisual(m);
 const L=x=>x?.[lang]||'',T=(z,e)=>lang==='zh'?z:e,es=edgesOf(m),id=key(m),seq=m.type==='sequence',branch=statePath.has(m.type),state=sessions.get(id)||initial(m);sessions.set(id,state);
 const node=id=>m.nodes.find(n=>n.id===id);
 const label=id=>L(node(id)?.label);
 const h=(tag,attrs,body='')=>'<'+tag+' '+attrs+'>'+body+'</'+tag+'>';
 const control=(action,body,disabled=false,extra='')=>'<button type="button" data-map-action="'+action+'" '+(disabled?'disabled ':'')+extra+'>'+body+'</button>';
 const marker='<defs><marker id="arrow-'+id+'" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" class="map-arrow"/></marker></defs>';
 const edgeAttrs=' marker-end="url(#arrow-'+id+')"';
 function text(x,y,s,cls='map-label'){return '<text x="'+x+'" y="'+y+'" text-anchor="middle" class="'+cls+'">'+esc(s)+'</text>'}
 function nodeLabel(x,y,s,max=19){const lines=labelLines(s,max);return lines.map((line,i)=>text(x,y+(i-(lines.length-1)/2)*16+4,line)).join('')}
 function graph(){
   const rows=layouts[id],position=placements[id]||Object.fromEntries(rows.flatMap((r,j)=>r.map((n,i)=>[n,[(i+.5)/r.length,rows.length===1?0:j/(rows.length-1)]])));
   const fd=id==='03-offset',W=760,H=fd?280:Math.max(118,rows.length*94-16),minX=12,maxX=748,nh=fd?44:50,nw=fd?148:158;
   const points=Object.fromEntries(Object.entries(position).map(([id,[x,y]])=>[id,[minX+x*(maxX-minX),(fd?64:40)+y*(H-(fd?100:80))]]));
   const point=(a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],ratio=Math.min((nw/2+3)/Math.max(Math.abs(dx),.01),(nh/2+3)/Math.max(Math.abs(dy),.01));return [a[0]+dx*ratio,a[1]+dy*ratio]};
   const paths=es.map((e,i)=>{const a=points[e.from],b=points[e.to],p=point(a,b),q=point(b,a),rev=es.some((f,j)=>i!==j&&f.from===e.to&&f.to===e.from);let mx=(p[0]+q[0])/2,my=(p[1]+q[1])/2;const dx=q[0]-p[0],dy=q[1]-p[1],d=Math.hypot(dx,dy)||1;if(rev){mx-=dy/d*27;my+=dx/d*27}const path='M '+p.join(' ')+' Q '+mx+' '+my+' '+q.join(' ');const selected=state.edge===i,related=e.from===state.node||e.to===state.node,walked=state.path.includes(i),cls=selected?' chosen':walked?' walked':related?' related':'';
   const tx=(p[0]+2*mx+q[0])/4,ty=(p[1]+2*my+q[1])/4;
   const short=fd&&L(e.label);const num=short?text(tx,ty-9,L(e.label),'map-edge-label'):L(e.label)?'<circle cx="'+tx+'" cy="'+ty+'" r="10" class="map-edge-badge"/>'+text(tx,ty+3,String(i+1),'map-edge-num'):'';
   return '<g class="map-edge'+cls+'" data-map-edge="'+i+'" role="button" tabindex="0" aria-label="'+esc(label(e.from)+' → '+label(e.to)+' '+L(e.label))+'"><path class="map-hit" d="'+path+'"/><path class="map-line" d="'+path+'"'+edgeAttrs+'/>'+num+'<title>'+esc(L(e.label))+'</title></g>'}).join('');
   const nodes=m.nodes.map(n=>{const [x,y]=points[n.id],active=state.node===n.id,related=es.some(e=>(e.from===state.node&&e.to===n.id)||(e.to===state.node&&e.from===n.id));return '<g data-map-node="'+n.id+'" class="map-node'+(active?' chosen':related?' related':'')+'" role="button" tabindex="'+(branch&&!active&&!es.some(e=>e.from===state.node&&e.to===n.id)?'-1':'0')+'" aria-disabled="'+(branch&&!active&&!es.some(e=>e.from===state.node&&e.to===n.id))+'" aria-pressed="'+active+'" aria-label="'+esc(L(n.label))+'"><rect x="'+(x-nw/2)+'" y="'+(y-nh/2)+'" width="'+nw+'" height="'+nh+'" rx="5"/>'+nodeLabel(x,y,L(n.label),21)+'</g>'}).join('');
   return '<svg class="map-svg" viewBox="0 0 '+W+' '+H+'" role="group" aria-label="'+esc(L(m.title))+'">' +marker+(fd?text(130,20,T('进程描述符表','PROCESS FD TABLE'),'map-group-title')+text(380,20,T('打开文件描述','OPEN FILE DESCRIPTIONS'),'map-group-title')+text(630,20,T('底层文件对象','FILE OBJECT'),'map-group-title'):'')+paths+nodes+'</svg>';
 }
 function sequence(){
   const W=760,H=60+es.length*43+20,actors=m.nodes,positions=Object.fromEntries(actors.map((a,i)=>[a.id,100+i*560/(actors.length-1)]));
   const heads=actors.map(a=>{const x=positions[a.id];return '<line x1="'+x+'" y1="52" x2="'+x+'" y2="'+(H-10)+'" class="map-lifeline"/><g class="map-node'+(state.node===a.id?' chosen':'')+'" data-map-node="'+a.id+'" role="button" tabindex="0" aria-pressed="'+(state.node===a.id)+'" aria-label="'+esc(L(a.label))+'"><rect x="'+(x-80)+'" y="8" width="160" height="44" rx="4"/>'+nodeLabel(x,30,L(a.label),21)+'</g>'}).join('');
   const messages=es.map((e,i)=>{let a=positions[e.from],b=positions[e.to],y=83+i*43,active=i===state.step,dir=a<b?1:-1;return '<g class="map-message '+(active?'chosen':i<state.step?'past':'future')+'" data-map-edge="'+i+'" role="button" tabindex="0" aria-label="'+esc((i+1)+'. '+label(e.from)+' → '+label(e.to)+' '+L(e.label))+'"><rect x="10" y="'+(y-26)+'" width="740" height="40" rx="3"/>'+text(23,y+2,String(i+1).padStart(2,'0'),'map-seq-no')+'<line x1="'+(a+dir*4)+'" y1="'+y+'" x2="'+(b-dir*4)+'" y2="'+y+'" class="map-line '+(e.variant==='return'?'return':'')+'"'+edgeAttrs+'/>'+text((a+b)/2,y-8,L(e.label),'map-message-label')+'</g>'}).join('');
   return '<svg class="map-svg" viewBox="0 0 '+W+' '+H+'" role="group" aria-label="'+esc(L(m.title))+'">'+marker+heads+messages+'</svg>';
 }
 function details(){
   if(seq){const e=es[state.step];return '<div class="map-inspector" aria-live="polite"><span class="map-overline">'+T('消息','MESSAGE')+' '+(state.step+1)+' / '+es.length+'</span><strong>'+esc(L(e.label))+'</strong><p>'+esc(label(e.from))+' → '+esc(label(e.to))+'</p></div><div class="map-controls">'+control('prev',T('← 上一条','← Previous'),state.step===0)+control('next',T('下一条 →','Next →'),state.step===es.length-1)+control('reset',T('重置','Reset'))+'</div>'}
   const selected=es[state.edge],related=es.map((e,i)=>({e,i})).filter(({e})=>e.from===state.node||e.to===state.node),available=es.map((e,i)=>({e,i})).filter(({e})=>e.from===state.node);
   const relation=({e,i})=>'<button type="button" data-map-edge="'+i+'" class="map-relation" aria-pressed="'+(state.edge===i)+'"><span class="map-rel-no">'+String(i+1).padStart(2,'0')+'</span><span>'+esc(label(e.from))+' → '+esc(label(e.to))+'<small>'+esc(L(e.label)||T('继续','Continue'))+'</small></span></button>';
   if(branch){return '<div class="map-inspector" aria-live="polite"><span class="map-overline">'+T('当前路径位置','CURRENT PATH POSITION')+'</span><strong>'+esc(label(state.node))+'</strong><p class="map-history">'+state.visited.map(x=>esc(label(x))).join(' → ')+'</p></div><div class="map-path-options"><p>'+T('选择下一条合法路径','Choose an available transition')+'</p>'+(available.length?available.map(({e,i})=>control('take:'+i,esc(L(e.label)||T('继续','Continue'))+' → '+esc(label(e.to)))).join(''):'<span class="muted">'+T('本路径到达终点。','This path has reached an endpoint.')+'</span>')+'</div><div class="map-controls">'+control('back',T('← 撤销一步','← Back'),!state.path.length)+control('reset',T('重置路径','Reset path'))+'</div>'}
   return '<div class="map-inspector" aria-live="polite"><span class="map-overline">'+T('当前焦点','FOCUS')+'</span><strong>'+esc(selected?L(selected.label)||label(state.node):label(state.node))+'</strong><p>'+esc(selected?label(selected.from)+' → '+label(selected.to):T('选择节点或编号连线，查看直接关系。','Select a node or numbered connector to inspect its direct relationships.'))+'</p></div><div class="map-relations">'+related.map(relation).join('')+'</div><div class="map-controls">'+control('reset',T('重置焦点','Reset focus'))+'</div>';
 }
 function draw(focus=null){
   root.innerHTML='<div class="map-canvas">'+(seq?sequence():graph())+'</div>'+details()+'<details class="map-notes"><summary>'+T('读图要点','Reading notes')+'</summary><ul>'+m.steps.map(s=>'<li>'+esc(L(s))+'</li>').join('')+'</ul></details>';
   if(focus){const el=root.querySelector(focus);if(el?.disabled)root.querySelector('[data-map-action="reset"]')?.focus({preventScroll:true});else el?.focus({preventScroll:true})}
 }
 function activate(el){const a=el.dataset.mapAction,n=el.dataset.mapNode,i=el.dataset.mapEdge!==undefined?+el.dataset.mapEdge:null;let focus=null;
   if(a==='reset'){Object.assign(state,initial(m));focus='[data-map-action="reset"]'}
   else if(seq){if(a==='prev')state.step=Math.max(0,state.step-1);else if(a==='next')state.step=Math.min(es.length-1,state.step+1);else if(i!==null)state.step=i;else if(n){state.node=n;const found=es.findIndex((e,j)=>j>=state.step&&(e.from===n||e.to===n));if(found>=0)state.step=found}if(!n)state.node=es[state.step].to;focus=a?'[data-map-action="'+a+'"]':i!==null?'[data-map-edge="'+i+'"]':'[data-map-node="'+n+'"]'}
   else if(branch){if(a==='back'&&state.path.length){state.path.pop();state.visited.pop();state.node=state.visited.at(-1);state.edge=state.path.at(-1)??-1;focus='[data-map-action="back"]'}else{const index=a?.startsWith('take:')?+a.slice(5):n&&n!==state.node?es.findIndex(e=>e.from===state.node&&e.to===n):i;if(index!==null&&index!==undefined&&es[index]?.from===state.node){state.path.push(index);state.node=es[index].to;state.visited.push(state.node);state.edge=index;focus='[data-map-node="'+state.node+'"]'}else if(n&&n===state.node){focus='[data-map-node="'+n+'"]'}else return}}
   else if(n){state.node=n;state.edge=-1;focus='[data-map-node="'+n+'"]'}else if(i!==null){state.edge=i;if(![es[i].from,es[i].to].includes(state.node))state.node=es[i].from;focus='[data-map-edge="'+i+'"]'}
   draw(focus);
 }
 root.onclick=e=>{const el=e.target.closest('[data-map-action],[data-map-node],[data-map-edge]');if(el&&!el.disabled)activate(el)};
 root.onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('svg [role=button]')){e.preventDefault();activate(e.target)}};
 draw();
 return {focusNode(n){if(!m.nodes.some(x=>x.id===n)||branch)return false;state.node=n;state.edge=-1;if(seq){const i=es.findIndex(e=>e.from===n||e.to===n);if(i>=0)state.step=i}draw();return true},getState:()=>({...state,path:[...state.path]})};
}
