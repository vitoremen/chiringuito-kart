import*as T from'three';
import{clamp,lerp,smooth,damp,wrapA,num}from'./util.js';
import{TRACKS}from'./tracks.js';import{buildTrack,SHOULDER}from'./track.js';
import*as F from'./physics.js';
import{U,makePost}from'./gfx.js';
import{buildWorld,makeSky,uSky}from'./world.js';
import{CHARS,kartModel,freeModel,FXU,flameM}from'./karts.js';
import{makeFx}from'./fx.js';
import{melonG,creamG,gullG,wingG}from'./decor.js';
import{mk}from'./gfx.js';
import{connect}from'./net.js';
import{SFX,unlock,setSound,engine,music}from'./audio.js';
const $=i=>document.getElementById(i);
const store={get(k,d){try{return localStorage.getItem('ck-'+k)??d}catch{return d}},set(k,v){try{localStorage.setItem('ck-'+k,v)}catch{}}};
const LAPS=__TEST__&&window.__laps||3,MAX=8,PTS=[10,8,6,5,4,3,2,1],BOTN=['Paco','Lola','Chema','Maruja','Curro','Pili','Manolo'];
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const ITEMS={
 gas:{n:'Gaseosa',i:'<path d="M24 6h16v9l5 9v30a5 5 0 0 1-5 5H24a5 5 0 0 1-5-5V24l5-9z" fill="#22a7f0"/><path d="M19 31h26v15H19z" fill="#fff"/><path d="m34 30-9 10h7l-2 7 9-10h-7z" fill="#ff3b4e"/><path d="M23 4h18v6H23z" fill="#ff3b4e"/><path d="M23 25l3-6v36h-3z" fill="#fff8"/>'},
 san:{n:'Sandía',i:'<circle cx="32" cy="33" r="26" fill="#2bab45"/><path d="M32 7c-9 14-9 38 0 52 9-14 9-38 0-52M15 13c-7 12-7 28 0 40 4-12 4-28 0-40M49 13c7 12 7 28 0 40-4-12-4-28 0-40" fill="#0b4f20"/><path d="M13 24c3-8 9-12 15-13-5 4-9 8-11 14z" fill="#fff9"/>'},
 cre:{n:'Crema solar',i:'<path d="M6 52c0-8 12-9 17-9s4-5 13-5 9 5 14 6 9 4 9 8-8 8-27 8S6 58 6 52" fill="#fff" stroke="#160f45" stroke-width="2.5"/><path d="m22 8 20-3 6 30-22 4z" fill="#ff8a1f"/><path d="m24 20 20-3 2 10-20 3z" fill="#fff"/><circle cx="35" cy="23.5" r="4" fill="#ffc21a"/><path d="m27 38 16-3 1 6-15 3z" fill="#12a5b5"/>'},
 flo:{n:'Flotador',i:'<circle cx="32" cy="32" r="20" fill="none" stroke="#fff" stroke-width="16"/><circle cx="32" cy="32" r="20" fill="none" stroke="#ff3b4e" stroke-width="16" stroke-dasharray="15.7 15.7"/><circle cx="32" cy="32" r="28.5" fill="none" stroke="#160f45" stroke-width="1.8"/><circle cx="32" cy="32" r="11.5" fill="none" stroke="#160f45" stroke-width="1.8"/>'},
 gav:{n:'Gaviotas',i:'<path d="M2 24c10-10 20-7 27 4 8-13 19-16 33-9-12 2-19 9-24 20-2 6-9 9-14 5C19 38 13 28 2 24" fill="#fff" stroke="#160f45" stroke-width="2.4"/><path d="M2 24c4-4 8-6 12-5-1 3-1 6 0 9-4-2-8-3-12-4M62 19c-5-2-9-3-13-2 1 3 1 6 0 8 4-3 8-5 13-6" fill="#160f45"/><circle cx="25" cy="36" r="2.2" fill="#160f45"/><path d="m21 41-10 6 12 1z" fill="#ff8a1f"/>'}};
const IK=Object.keys(ITEMS),svg=k=>'<svg viewBox="0 0 64 64">'+ITEMS[k].i+'</svg>';

// ---------- render ----------
const ren=new T.WebGLRenderer({canvas:$('c'),antialias:false,alpha:true,powerPreference:'high-performance'});
ren.setPixelRatio(1);ren.autoClear=false;ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;ren.toneMapping=T.NoToneMapping;
const scene=new T.Scene,cam=new T.PerspectiveCamera(56,1.8,.25,1500),post=makePost(ren),fx=makeFx(scene),sky=makeSky();scene.add(sky);
const sun=new T.DirectionalLight('#fff',3),hemi=new T.HemisphereLight('#fff','#888',1);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.05;sun.shadow.radius=2.5;scene.add(sun,sun.target,hemi);
{const c=sun.shadow.camera;c.left=c.bottom=-46;c.right=c.top=46;c.near=1;c.far=190}
let pmrem=null,envT=null;function envMap(){pmrem=pmrem||new T.PMREMGenerator(ren);const s=new T.Scene,m=sky.clone();m.scale.setScalar(.1);s.add(m);const g=new T.Mesh(new T.SphereGeometry(60,16,8,0,7,1.62,1.6),new T.MeshBasicMaterial({color:hemi.groundColor.clone().multiplyScalar(.5),side:T.BackSide}));s.add(g);const t=pmrem.fromScene(s,.03,.1,200);if(envT)envT.dispose();envT=t;scene.environment=t.texture;scene.environmentIntensity=.75}
let AW=844,AH=390,rot=false;
const Q=[[2,4,2048,1],[1.6,4,2048,1],[1.35,4,1024,1],[1.1,2,1024,1],[1,0,1024,1],[.85,0,512,0]];let ql=0;
function quality(l){ql=l;const q=Q[l];post.samples(q[1]);post.bloom=!!q[3];if(sun.shadow.mapSize.x!==q[2]){sun.shadow.mapSize.set(q[2],q[2]);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}size()}
function size(){const w=innerWidth,h=innerHeight;rot=h>w;AW=rot?h:w;AH=rot?w:h;const a=$('app');a.style.width=AW+'px';a.style.height=AH+'px';a.style.transform=rot?`translate(${w}px,0) rotate(90deg)`:'';a.classList.toggle('rot',rot);
 const pr=Math.min(devicePixelRatio||1,Q[ql][0]),W_=Math.round(AW*pr),H_=Math.round(AH*pr);ren.setSize(W_,H_,false);post.size(W_,H_);cam.aspect=AW/AH;cam.updateProjectionMatrix()}
addEventListener('resize',size);addEventListener('orientationchange',()=>setTimeout(size,250));
const toApp=e=>rot?[e.clientY,innerWidth-e.clientX]:[e.clientX,e.clientY];

// ---------- estado ----------
const me={name:(store.get('name')||'Piloto '+(10+Math.random()*90|0)).slice(0,14),ch:clamp(parseInt(store.get('ch',Math.random()*8|0))||0,0,7),tr:clamp(parseInt(store.get('tr',0))||0,0,5),pts:0};
const opt={ctl:+store.get('ctl',0),asi:+store.get('asi',1),bots:+store.get('bots',1),niv:+store.get('niv',1)};let sound=store.get('snd')!=='0';setSound(sound);
let W=null,net=null,myId='yo',mode='load',cur=null,karts=[],mine=null,t0=0,lastN=0,evs=[],done=new Set,evN=0,over=false,projs=[],hazs=[],birds=[],shk=0,confetti=0,hits=0,moodT=0;
const rt=()=>(performance.now()-t0)/1000;
const clean=s=>(typeof s==='string'?s.replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,14):'')||'Piloto';
const peers=()=>net?[...net.peers.values()].filter(p=>p.d.n):[];
const busy=()=>peers().some(p=>p.d.st==='race'&&Date.now()-p.t<5000);
function setWorld(i){if(W&&W.i===i)return;if(W){scene.remove(W.g);W.dispose()}W=buildWorld(TRACKS[i]);W.i=i;scene.add(W.g);W.mood(0,sun,hemi);moodT=0;envMap();fx.clear();const b=W.b;post.un.sat.value=1.14;post.un.ex.value=[1,.98,1.15,1.08,.8,1.1][i];post.un.sh.value.set(['#02050c','#0a0412','#07041a','#0c0208','#02050f','#07031a'][i]);mapPath()}

// ---------- carrera ----------
const okRace=r=>r&&typeof r==='object'&&Number.isInteger(r.n)&&r.n>0&&r.n<1e6&&TRACKS[r.tr]&&Array.isArray(r.ids)&&r.ids.length>0&&r.ids.length<=MAX&&r.ids.every(x=>typeof x==='string'&&x.length<=24)&&Array.isArray(r.bots)&&r.bots.length<=MAX;
function votes(){const v=TRACKS.map(()=>0);v[me.tr]++;for(const p of peers())if(v[p.d.tv]!==undefined)v[p.d.tv]++;return v}
function launch(){if(mode==='race'||mode==='load'||busy())return;unlock();if(net)myId=net.id;const v=votes(),mx=Math.max(...v),op=TRACKS.map((_,i)=>i).filter(i=>v[i]===mx),tr=op.includes(me.tr)&&!peers().length?me.tr:op[Math.random()*op.length|0];
 let n=lastN;for(const p of peers())if(okRace(p.d.r))n=Math.max(n,p.d.r.n);
 const hum=[myId,...peers().map(p=>p.id)].slice(0,MAX),used=[me.ch,...peers().map(p=>p.d.c)],free=[0,1,2,3,4,5,6,7].filter(c=>!used.includes(c)).sort(()=>Math.random()-.5),nb=opt.bots?Math.max(0,8-hum.length):0,bots=[];for(let i=0;i<nb;i++)bots.push(free[i]??i);
 $('load').hidden=false;$('load').style.opacity=1;setTimeout(()=>{begin({n:n+1,by:myId,tr,ids:[...bots.map((_,i)=>'#'+i),...hum.sort(()=>Math.random()-.5)],bots,sd:Math.random()*1e6|0,nv:opt.niv},-5.6)},60)}
const addKart=(id,name,ch,bot,pts)=>{const k=F.newKart({id,name,ch,bot,pts:pts||0,item:null,n:0,rul:0,wait:0,useT:0,fin:null,gone:false,net:null,lane:0,laneT:0,sk:[{},{},{},{}],slot:0,inp:{t:{},st:0,dr:false,thr:1}});k.m=kartModel(ch,id===myId?null:name);scene.add(k.m,k.m.userData.sh);karts.push(k);return k};
function clearRace(){for(const k of karts)freeModel(k.m);for(const o of[...projs,...hazs,...birds])scene.remove(o.m);karts=[];projs=[];hazs=[];birds=[];mine=null}
function begin(r,at){clearRace();cur={n:r.n,by:r.by,tr:r.tr,ids:r.ids.slice(),bots:r.bots.slice(),sd:num(r.sd)|0,nv:num(r.nv,1)};lastN=r.n;over=false;evs=[];done=new Set;setWorld(r.tr);fx.clear();const t=performance.now();t0=t-at*1000;mode='race';hits=0;confetti=0;lastC=9;cs.init=false;
 for(const b of[...W.T.boxes,...W.T.coins])b.off=-99;for(const p of W.props){p.on=false;p.x=p.h[0];p.y=p.h[1];p.z=p.h[2];p.q.identity();p.m.setMatrixAt(p.i,M.makeTranslation(p.x,p.y,p.z));p.m.instanceMatrix.needsUpdate=true}W.mood(0,sun,hemi);moodT=0;
 const ps=peers();r.ids.forEach((id,i)=>{let k;if(id===myId)k=mine=addKart(id,me.name,me.ch,false,me.pts);else if(id[0]==='#'){const j=parseInt(id.slice(1))||0;k=addKart(id,BOTN[j%7],clamp(num(r.bots[j]),0,7)|0,true);k.skill=[.86,.93,.985][cur.nv]+((cur.sd>>(i*2))%4)*.012;k.lane=((cur.sd>>i)%5-2)*1.6}else{const p=ps.find(p=>p.id===id);k=addKart(id,clean(p&&p.d.n),CHARS[p&&p.d.c]?p.d.c:0,false,num(p&&p.d.pts));k.seen=t}
  F.place(k,W.T,-7-i*3.9,i%2?3.6:-3.6);k.prog=-7-i*3.9;k.slot=i});
 $('lob').hidden=$('res').hidden=$('set').hidden=true;$('hud').hidden=false;hudShow(true);$('feed').replaceChildren();$('splat').className='';$('big').replaceChildren();$('load').style.opacity=0;setTimeout(()=>{if(mode!=='load')$('load').hidden=true},420);
 $('tip').textContent='Mantén Derrape justo antes del verde para salir con turbo';lastIt='x';goT=0;push(true,{r:cur,tv:me.tr});music(0)}
const i10=x=>Math.round(x*10),flags=k=>(k.boost>0?1:0)|(k.shield>0?2:0)|(k.stun>0?4:0)|(k.slow>0?8:0)|(k.dr<0?16:0)|(k.dr>0?32:0)|(k.tier<<6)|(k.gnd?256:0)|(k.glide?512:0)|(k.trick?1024:0);
const pack=k=>[i10(k.x),i10(k.y),i10(k.z),Math.round(k.yaw*200),i10(k.vx),i10(k.vz),i10(k.prog),flags(k),Math.round(k.st*20)];
const order=()=>karts.filter(k=>!k.gone).sort((a,b)=>(a.fin??1e9)-(b.fin??1e9)||b.prog-a.prog);
const owner=()=>{for(const id of cur.ids){if(id===myId)return myId;if(id[0]==='#')continue;const k=by(id);if(k&&!k.gone&&performance.now()-(k.seen||0)<1800)return id}return myId};
const by=id=>karts.find(k=>k.id===id),ctl=k=>k===mine||(k.bot&&owner()===myId);
let sentAt=0;function push(force,extra){const n=performance.now();if(!net||(!force&&n-sentAt<64))return;sentAt=n;const own=karts.some(k=>k.bot)&&owner()===myId;net.set({n:me.name,c:me.ch,pts:me.pts,st:'race',rt:+rt().toFixed(3),k:pack(mine),e:evs.slice(-12),fin:mine.fin??undefined,b:own?karts.filter(k=>k.bot).map(k=>[...pack(k),k.fin]):null,...extra})}
const hello=()=>{if(net)net.set({n:me.name,c:me.ch,tv:me.tr,st:'lobby',pts:me.pts,b:null,k:null,e:null,fin:null})};
function rx(p){const d=p.d;if(!d.n)return;const now=performance.now();if(okRace(d.r)&&d.st==='race'&&d.r.n>lastN&&d.r.ids.includes(net.id)&&d.r.by===p.id&&mode!=='race'){myId=net.id;const lag=.06,at=num(d.rt)+lag,r=d.r;$('load').hidden=false;$('load').style.opacity=1;const a=now;lastN=r.n;setTimeout(()=>begin(r,at+(performance.now()-a)/1000),40);return}
 if(mode==='race'&&cur&&d.st==='race'&&okRace(d.r)&&d.r.n===cur.n){const k=by(p.id);if(k){k.seen=now;k.gone=false;if(d.fin!=null&&k.fin===null){k.fin=num(d.fin,999);feed(k.name+' ha llegado')}net1(k,d.k,num(d.rt))}
   if(p.id===cur.by){const q=now-num(d.rt)*1000-55;if(q<t0-15)t0=Math.max(q,t0-60)}// el paquete más rápido marca la hora común
   if(Array.isArray(d.b)&&owner()===p.id)karts.filter(k=>k.bot).forEach((k,i)=>{const a=d.b[i];if(a){net1(k,a,num(d.rt));if(a[9]!=null&&k.fin===null)k.fin=num(a[9],999)}});
   if(Array.isArray(d.e))for(const e of d.e.slice(0,14))if(Array.isArray(e))event(e)}
 else if(d.st==='race'&&okRace(d.r)&&mode==='race'&&d.r.n===cur.n){}ui()}
function net1(k,a,t){if(!Array.isArray(a)||(k.net&&t<=k.net.t))return;const f=num(a[7])|0;k.net={x:num(a[0])/10,y:num(a[1])/10,z:num(a[2])/10,yaw:num(a[3])/200,vx:clamp(num(a[4])/10,-80,80),vz:clamp(num(a[5])/10,-80,80),p:num(a[6])/10,f,st:num(a[8])/20,t}}
// karts remotos: predicción por velocidad con corrección suave
function follow(k,dt){const n=k.net;if(!n)return;const age=clamp(rt()-n.t,0,.6),w=k.w,nx=n.x+n.vx*age,nz=n.z+n.vz*age,far=(nx-k.x)**2+(nz-k.z)**2>400;const r=far?1:1-Math.exp(-9*dt);k.x+=n.vx*dt*(far?0:1);k.z+=n.vz*dt*(far?0:1);k.x+=(nx-k.x)*r;k.z+=(nz-k.z)*r;const oy=k.yaw;k.yaw=wrapA(k.yaw+wrapA(n.yaw-k.yaw)*(1-Math.exp(-12*dt)));k.w=damp(w,wrapA(k.yaw-oy)/dt,8,dt);k.vx=n.vx;k.vz=n.vz;k.sp=Math.hypot(k.vx,k.vz);k.vf=k.sp;k.st=damp(k.st,n.st,10,dt);
 const q=W.T.loc(k.x,k.z,W.T.idx(n.p),o1,30);k.i=q.i;k.s=q.s;k.d=q.d;k.prog=n.p+k.sp*age;const h=W.T.h(k.s,k.d),f=n.f;k.H=h;k.gnd=!!(f&256);k.y=damp(k.y,k.gnd?h:Math.max(h,n.y),k.gnd?26:10,dt);k.boost=f&1?Math.max(k.boost,.12):0;k.shield=f&2?1:0;k.stun=f&4?Math.max(.1,k.stun):0;k.slow=f&8?.2:0;k.dr=f&16?-1:f&32?1:0;k.tier=f>>6&3;k.glide=!!(f&512);k.trick=f&1024?1:0;k.slip=k.dr?-k.dr*.35:0;
 for(let j=0;j<4;j++)k.wh[j]=h;const pg=(W.T.h(k.s+1.3,k.d)-W.T.h(k.s-1.3,k.d))/2.6,rg=W.T.B[k.i];k.pitch=damp(k.pitch,k.gnd?pg:.05,10,dt);k.roll=damp(k.roll,rg+clamp(k.w*k.sp*.002,-.13,.13),9,dt);k.hb=damp(k.hb,0,8,dt)}
function emit(t,...a){const e=[t,myId.slice(-5)+cur.n+'.'+(++evN),+rt().toFixed(2),...a];evs.push(e);if(evs.length>12)evs.shift();event(e);return e}
function feed(a){const f=document.createElement('div');f.textContent=a;$('feed').prepend(f);while($('feed').children.length>3)$('feed').lastChild.remove();setTimeout(()=>f.remove(),3200)}
const matItem=mk({env:1.1,rim:.6});
function event(e){const[ty,id,t,...a]=e;if(typeof id!=='string'||id.length>40||done.has(id))return;done.add(id);const age=clamp(rt()-num(t),0,1);
 if(ty==='s'){const m=new T.Mesh(melonG,matItem);m.castShadow=true;scene.add(m);projs.push({id,s:num(a[0])+66*age,d:clamp(num(a[1]),-10,10),own:a[2],tgt:a[3],t:5-age,m,r:0,y:0,vy:6});if(a[2]===myId)SFX.toss();else if(a[3]===myId)say('¡Sandía detrás!')}
 else if(ty==='c'){if(hazs.length>40){scene.remove(hazs[0].m);hazs.shift()}const m=new T.Mesh(creamG,matItem),h={id,s:num(a[0]),d:clamp(num(a[1]),-10,10),own:a[2],t:rt(),m};put(m,h.s,h.d,.04,0);m.scale.setScalar(.2);scene.add(m);hazs.push(h)}
 else if(ty==='g'){const s=num(a[0]);SFX.gull();for(const k of karts)if(k.id!==a[1]&&k.fin===null&&!k.gone&&k.prog>s){const m=new T.Group;m.add(new T.Mesh(gullG,matItem));const w=[-1,1].map(q=>{const x=new T.Mesh(wingG,matItem);x.scale.x=q;m.add(x);return x});m.scale.setScalar(1.3);scene.add(m);birds.push({m,w,k,t:0,by:a[1],hit:false})}}
 else if(ty==='x'){for(const L of[projs,hazs]){const i=L.findIndex(o=>o.id===a[0]);if(i>=0){scene.remove(L[i].m);L.splice(i,1)}}const v=by(a[1]),w=by(a[2]);if(v&&a[3]!=='o')feed((w&&w!==v?w.name+' → ':'')+v.name+(a[4]?' (flotador)':a[3]==='s'?' (sandía)':' (crema)'));if(a[2]===myId&&v&&v!==mine)say(a[4]?v.name+' llevaba flotador':'¡Le has dado a '+v.name+'!')}}
const OB=['¡Cangrejazo!','¡Pelotazo!','¡Cabezudo!','¡Pedrusco!','¡Muñeco de nieve!','¡Abducido!'];
function hurt(k,o,kind){if(k.inv>0||k.fin!==null)return;const w=k.shield>0;emit('x',o?o.id:'-',k.id,o?o.own||'':'',kind,w?1:0);if(w){k.shield=0;k.inv=1;if(k===mine){SFX.shield();say('¡Te salva el flotador!')}return}
 k.stun=kind==='o'?.7:1.15;k.inv=kind==='o'?3.6:3;k.boost=0;k.dr=0;k.cg=0;k.tier=0;const f=kind==='o'?.5:.34;k.vx*=f;k.vz*=f;k.vy=kind==='s'?8:4;k.hopT=.1;k.gnd=false;k.spin=6.283*(kind==='o'?1:2);k.coins=Math.max(0,k.coins-3);
 fx.burst(k.x,k.y+1.2,k.z,22,11,kind==='s'?['#ff3b4e','#35c04a','#ff9a9a']:['#fff','#ffd24a'],.7,.5,18);fx.burst(k.x,k.y+1,k.z,8,5,['#ffffff','#e8e8f4'],.7,1.6,-1,fx.S);if(k===mine){shk=.7;hurtT=1;hits++;SFX.hit();const n=o&&by(o.own);say(kind==='o'?OB[W.oi]:(kind==='s'?'¡Sandía':'¡Crema')+(n&&n!==k?' de '+n.name:'')+'!');buzz(90)}}
const buzz=n=>{try{navigator.vibrate&&navigator.vibrate(n)}catch{}};
function pick(k){const o=order(),n=o.length,q=n>1?o.indexOf(k)/(n-1):.4,w={cre:3-2.3*q,flo:2.2-1.3*q,gas:1+2.4*q,san:o[0]===k?0:.7+1.8*q,gav:q>=.5?1.1*q:0};let t=0;for(const i in w)t+=w[i];t*=Math.random();for(const i in w)if((t-=w[i])<=0)return[i,i==='gas'&&!k.bot&&q>.45?(q>.8?3:2):1];return['gas',1]}
function useItem(k){if(!k.item||k.rul>0||k.stun>0||rt()<0||k.fin!==null)return;const i=k.item;if(--k.n<1)k.item=null;k.useT=.7;const O=order(),r=O.indexOf(k);
 if(i==='gas'){k.boost=Math.max(k.boost,1.5);boostFx(k,2)}if(i==='flo'){k.shield=9;if(k===mine)SFX.shield()}if(i==='cre'){emit('c',+(k.prog-4).toFixed(1),+k.d.toFixed(1),k.id);if(k===mine)SFX.toss()}
 if(i==='san'){let t=null;for(let j=r-1;j>=0;j--)if(O[j].fin===null){t=O[j];break}emit('s',+(k.prog+3.6).toFixed(1),+k.d.toFixed(1),k.id,t?t.id:'')}if(i==='gav'){emit('g',+k.prog.toFixed(1),k.id);if(k===mine)say('¡A por ellos, gaviotas!')}}
function boostFx(k,n){if(k===mine){SFX.boost(n);fovK=1;buzz(25)}for(const q of[-1,1]){const p=loc(k,q*.4,.9,2.6);fx.burst(p.x,p.y,p.z,7,7,['#7fe0ff','#fff','#ff9a3a'],.35,.5,2)}}
const o1={},v1=new T.Vector3,v2=new T.Vector3,v3=new T.Vector3,M=new T.Matrix4,q1=new T.Quaternion,e1=new T.Euler;
const loc=(k,x,y,z)=>{const c=Math.cos(k.yaw),s=Math.sin(k.yaw);v3.set(k.x+x*c+z*s,k.y+y,k.z-x*s+z*c);return v3};
function put(m,s,d,dy,th){W.T.at(s,d,o1);m.position.set(o1.x,o1.y+dy,o1.z);m.rotation.set(Math.atan(o1.sl),o1.a+th,0,'YXZ')}
// sucesos físicos
function kev(k,t,v,m){const me_=k===mine,near=mine&&(k.x-mine.x)**2+(k.z-mine.z)**2<900;if(!near&&!me_)return;
 if(t==='land'){const n=Math.min(1,v/16);for(let i=0;i<10*n+3;i++){const a=i*.7;fx.S.add(k.x+Math.cos(a),k.y+.2,k.z+Math.sin(a),Math.cos(a)*7*n,1.2,Math.sin(a)*7*n,dustC(k),.55,.7,0,2.2,2.5,.5)}if(me_){SFX.land(n);shk=Math.max(shk,n*.32);buzz(15)}}
 else if(t==='jump'&&me_&&v>4){SFX.jump()}else if(t==='hop'&&me_)SFX.hop();else if(t==='trick0'&&me_){SFX.trick();say('¡Pirueta!');fx.burst(k.x,k.y+1.4,k.z,20,8,['#ffd21f','#ff5fa8','#5fe8ff','#fff'],.6,.45,8)}
 else if(t==='trick'){boostFx(k,2)}else if(t==='turbo')boostFx(k,v);else if(t==='tier'){const c=TC[v];for(const q of[-1,1]){const p=loc(k,q*1.05,.25,1.4);fx.burst(p.x,p.y,p.z,9,6,[c,'#fff'],.35,.4,6)}if(me_){SFX.tier(v);buzz(12)}}
 else if(t==='wall'&&v>1.5){const p=loc(k,0,.5,0);W.T.at(k.s,m*(W.T.w(k.s)+SHOULDER-.3),o1);const n=Math.min(1,v/18);if(v>3)fx.burst(lerp(p.x,o1.x,.8),k.y+.6,lerp(p.z,o1.z,.8),4+14*n,9,['#ffe08a','#fff','#ff9a3a'],.4,.24,16);if(me_&&v>3){SFX.wall(n);shk=Math.max(shk,n*.5);buzz(20)}}}
const TC=['#fff','#38b6ff','#ff9a1f','#c94bff'],dustC=k=>k.off?(W.i===4?'#ffffff':W.i===3?'#6a4a4a':W.i===5?'#b08aff':'#d8c08a'):'#d9d9e6';
let fovK=0,hurtT=0,assist=0;
const inp={st:0,dr:false,thr:1},asO={t:{}};
function sim(dt){const t=rt(),pre=t<0,TR=W.T;
 for(const k of karts){if(k.gone)continue;if(!ctl(k)){follow(k,dt);pickup(k,t,false);continue}k.net=null;
  if(pre){k.vx=k.vz=0;const h=TR.h(k.s,k.d);k.y=k.H=h;for(let j=0;j<4;j++){const a=j<2?F.WB:-F.WB;k.wh[j]=TR.h(k.s+a,k.d+(j%2?F.TW:-F.TW))}k.pitch=damp(k.pitch,(TR.h(k.s+1.3,k.d)-TR.h(k.s-1.3,k.d))/2.6,9,dt);k.roll=damp(k.roll,TR.B[k.i],9,dt);k.hb=Math.sin(t*46+k.slot)*.012;continue}
  if(k.launch===undefined||k.launch!==cur.n){k.launch=cur.n;const g=k===mine?(goT&&goT>-1.15?1:0):Math.random()<.35;if(g){k.boost=1.1;if(k===mine){say('¡Salida perfecta!');boostFx(k,2)}}}
  let I;if(k===mine&&k.fin===null){readInput();I=opt.asi?F.assist(k,TR,inp,asO):inp}
  else{const O=order();k.laneT-=dt;if(k.laneT<0){k.laneT=2+Math.random()*3;k.lane=(Math.random()-.5)*8;const nb=TR.boxes.find(b=>{const q=TR.wd(b.s,k.s);return q>8&&q<70});if(nb&&!k.item)k.lane=[-5.4,-1.8,1.8,5.4][Math.random()*4|0]}
   k.inp.avoid=undefined;for(const h of hazs){const q=TR.wd(h.s,k.s);if(q>3&&q<26&&Math.abs(h.d-k.d)<2.6)k.inp.avoid=k.d+(k.d>h.d?3.4:-3.4)}for(const p of TR.obs){const q=TR.wd(p.s,k.s);if(q>3&&q<30){W.obsAt(p,t+q/40,ob);if(ob.on>.5&&Math.abs(ob.d-k.d)<3&&(cur.sd+k.slot+(p.s|0))%4)k.inp.avoid=k.d+(k.d>ob.d?3.6:-3.6)}}
   F.drive(k,TR,k.inp,dt,k===mine?1:[.3,.7,1][cur.nv]);I=k.inp;if(k.fin!==null){I.thr=.55}
   // goma elástica suave respecto al mejor humano
   if(k.bot){const h=O.find(q=>!q.bot);if(h){const g=h.prog-k.prog+((k.slot*3+cur.sd)%7-[5,3.4,1.2][cur.nv])*[9,10,16][cur.nv];k.draft=clamp(g/(g<0?[11,14,40][cur.nv]:70),-[4,3.4,1.4][cur.nv],[.4,1.1,1.6][cur.nv])}if(k.fin===null&&!k.gnd&&k.air>.25&&!k.trick&&(k.slot+cur.sd)%3)F.hop(k,(a,b,c)=>kev(k,a,b,c))}
   if(k.item&&k.rul<=0&&k.fin===null&&k.bot){k.useT-=dt;if(k.useT<0){const r=O.indexOf(k);let u=true;if(k.item==='san'){const a=O[r-1];u=a&&a.prog-k.prog<60}if(k.item==='cre'){const a=O[r+1];u=a&&k.prog-a.prog<30}if(k.item==='gas')u=Math.abs(TR.k(k.s+15))<.013;if(u)useItem(k)}}}
  if(k!==mine||k.fin!==null){}else{// rebufo
   let dq=0;for(const o of karts)if(o!==k&&!o.gone){const q=TR.wd(o.s,k.s);if(q>3&&q<17&&Math.abs(o.d-k.d)<1.7)dq=1}k.dT=clamp((k.dT||0)+(dq?dt:-dt*1.5),0,1.4);k.draft=dq?1.2:0;if(k.dT>=1.4){k.dT=0;k.boost=Math.max(k.boost,.9);say('¡Rebufo!');boostFx(k,1)}}
  const ev=(a,b,c)=>kev(k,a,b,c);F.step(k,I,TR,W.env,dt,ev);
  // turbos del suelo
  if(k.gnd)for(const p of TR.pads)if(Math.abs(TR.wd(k.s,p.s))<2.4&&Math.abs(k.d-p.d)<2.3){if(k.boost<.5)boostFx(k,1);k.boost=Math.max(k.boost,.95);break}
  if(k.fin===null)hitTest(k,t);pickup(k,t,true);
  if(k.rul>0){k.rul-=dt;if(k.rul<=0){[k.item,k.n]=pick(k);k.useT=1+Math.random()*3;if(k===mine)SFX.got()}}
  const lap=Math.floor(k.prog/TR.L)+1;if(lap>k.lap){k.lap=lap;if(k===mine&&k.fin===null&&lap>1&&lap<=LAPS){SFX.lap();say(lap===LAPS?'¡Última vuelta!':'Vuelta '+lap)}}
  if(k.fin===null&&k.prog>=LAPS*TR.L){k.fin=+t.toFixed(2);if(k===mine)finish();else feed(k.name+' ha llegado')}}
 // choques
 if(!pre)for(let i=0;i<karts.length;i++)for(let j=i+1;j<karts.length;j++){const a=karts[i],b=karts[j];if(a.gone||b.gone)continue;const ca=ctl(a),cb=ctl(b);if(!ca&&!cb)continue;F.collide(a,b,ca?.5:0,cb?.5:0,(v,_a,_b,x,z)=>{if((a===mine||b===mine)&&v>1.2){const n=Math.min(1,v/12);SFX.bump(n);shk=Math.max(shk,n*.3);fx.burst(x,a.y+.7,z,5+8*n,7,['#fff','#ffe08a'],.3,.22,14);buzz(12)}})}
 for(let i=projs.length;i--;){const p=projs[i];p.s+=66*dt;p.t-=dt;const tg=by(p.tgt),TRk=TR;let g=p.d*.98;if(tg){const q=tg.prog-p.s;if(q>0&&q<60)g=tg.d}p.d+=clamp(g-p.d,-12*dt,12*dt);p.y+=p.vy*dt;p.vy-=34*dt;if(p.y<0){p.y=0;p.vy=6.5}if(p.t<0){scene.remove(p.m);projs.splice(i,1)}}
 for(let i=birds.length;i--;){const b=birds[i];b.t+=dt;if(b.t>1.1&&!b.hit){b.hit=true;if(ctl(b.k)&&b.k.fin===null){if(b.k.shield>0){b.k.shield=0;if(b.k===mine){SFX.shield();say('¡Te salva el flotador!')}}else{b.k.slow=2.2;if(b.k===mine){SFX.hit();const n=by(b.by);say('Gaviotas'+(n?' de '+n.name:''));$('splat').className='s';setTimeout(()=>$('splat').className='',1900)}}}}if(b.t>2.3){scene.remove(b.m);birds.splice(i,1)}}
 props(dt,TR)}
const ob={},o2={};
function pickup(k,t,own){const TR=W.T;if(!k.gnd&&k.y-k.H>2.4)return;for(const b of TR.boxes)if(t-b.off>3.5&&Math.abs(TR.wd(k.s,b.s))<1.9&&Math.abs(k.d-b.d)<1.75){b.off=t;fx.burst(b.x,b.y+1.3,b.z,14,8,['#ff5fd0','#7a5aff','#35d8ff','#fff'],.5,.42,8);if(own&&!k.item&&k.rul<=0){k.rul=k===mine?1:.8;if(k===mine)SFX.box()}}
 if(own&&k.fin===null)for(const c of TR.coins)if(t-c.off>12&&Math.abs(TR.wd(k.s,c.s))<1.5&&Math.abs(k.d-c.d)<1.5){c.off=t;if(k.coins<10)k.coins++;if(k===mine){SFX.coin(k.coins);fx.burst(c.x,c.y+.9,c.z,6,4,['#ffd21f','#fff3a0'],.35,.3,5)}}}
function hitTest(k,t){if(k.inv>0||k.stun>0)return;const TR=W.T,hi=k.y-k.H;for(const p of projs)if(p.own!==k.id||p.t<4.2)if(Math.abs(p.s-k.prog)<2.3&&Math.abs(p.d-k.d)<1.8&&hi<2.2){hurt(k,p,'s');return}
 for(const h of hazs)if((h.own!==k.id||t-h.t>.6)&&Math.abs(TR.wd(h.s,k.s))<1.7&&Math.abs(h.d-k.d)<1.7&&hi<.7){hurt(k,h,'c');return}
 for(const p of TR.obs){if(Math.abs(TR.wd(p.s,k.s))>2.4)continue;W.obsAt(p,t,ob);if(ob.on>.5&&Math.abs(ob.d-k.d)<2.1&&hi<2)if(k.boost>0&&k.shield<=0&&k===mine&&0){}else{hurt(k,null,'o');return}}}
// conos, ruedas y balones: cuerpos simples con giro y rebote
const cA=new T.Vector3;function props(dt,TR){const dm=new Set;for(const p of W.props){if(!p.on){for(const k of karts){if(k.gone||k.sp<4)continue;const dx=p.x-k.x,dz=p.z-k.z;if(dx*dx+dz*dz<2.9&&Math.abs(p.y-k.y)<1.5){const s=k.sp,l=Math.hypot(dx,dz)||1,m=[.62,.5,.95][p.k];p.on=true;p.t=0;p.vx=k.vx*m+dx/l*4;p.vz=k.vz*m+dz/l*4;p.vy=4+s*.16*(p.k===2?1.4:1);p.w=[(Math.random()-.5)*16,(Math.random()-.5)*10,(Math.random()-.5)*16];if(ctl(k)){const f=[.985,.95,.99][p.k];k.vx*=f;k.vz*=f}if(k===mine){SFX.prop();shk=Math.max(shk,.1)}break}}if(!p.on)continue}
  p.t+=dt;p.vy-=25*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;const h=W.H(p.x,p.z);let g=h;if(p.k!==9){TR.loc(p.x,p.z,TR.idx(p.s),o1,26);if(Math.abs(o1.d)<TR.w(o1.s)+4)g=TR.h(o1.s,o1.d)}if(p.y<g){p.y=g;if(p.vy<-1)p.vy*=-[.35,.3,.72][p.k];const f=Math.exp(-[3,3,.7][p.k]*dt);p.vx*=f;p.vz*=f;p.w=p.w.map(x=>x*Math.exp(-3*dt))}
  const a=Math.hypot(...p.w);if(a>.05){cA.set(...p.w).divideScalar(a);p.q.premultiply(q1.setFromAxisAngle(cA,a*dt))}if(p.t>9){p.on=false;p.x=p.h[0];p.y=p.h[1];p.z=p.h[2];p.q.identity()}p.m.setMatrixAt(p.i,M.compose(v1.set(p.x,p.y,p.z),p.q,v2.set(1,1,1)));dm.add(p.m)}for(const m of dm)m.instanceMatrix.needsUpdate=true}
function finish(){hudShow(false);const p=order().indexOf(mine)+1;SFX.win();confetti=4;say(p===1?'¡Victoria!':p+'.º puesto');music(1);push(true);const n=cur.n;setTimeout(()=>{if(cur&&cur.n===n&&mine&&mine.fin!==null&&mode!=='lobby')showRes()},2100)}
function checkOver(){if(over||mode!=='race')return;const now=performance.now();for(const k of karts)if(!k.bot&&k!==mine)k.gone=k.fin===null&&now-(k.seen||0)>(net&&net.peers.has(k.id)?12000:1600);
 const h=karts.filter(k=>!k.bot&&!k.gone),f=h.filter(k=>k.fin!==null),first=f.length?Math.min(...f.map(k=>k.fin)):null;if(h.length===f.length||(first!==null&&rt()>first+35)||rt()>420){over=true;if(mine.fin!==null){me.pts+=PTS[order().indexOf(mine)]||0}const n=cur.n;setTimeout(()=>{if(cur&&cur.n===n&&mode==='race'){mode='results';if(net)net.set({st:'lobby',pts:me.pts,tv:me.tr,r:null,b:null,k:null,e:null,fin:null});showRes()}},mine.fin!==null?2300:200)}}
// ---------- interfaz ----------
const fmt=t=>(t/60|0)+':'+(t%60).toFixed(2).padStart(5,'0');let resK='',msgT;
function say(t){const m=$('msg');m.textContent=t;m.className='f o';void m.offsetWidth;m.className='f o s'}
function hudShow(v){for(const e of['dr','it','map','quit','inf','tm','pos'])$(e).hidden=!v;$('stick').hidden=!v||!!opt.ctl;$('arr').hidden=!v||!opt.ctl}
function showRes(){$('res').hidden=false;$('hud').hidden=true;resK='';drawRes()}
function drawRes(){const O=order(),w=!over||mode!=='results'||busy(),key=O.map(k=>k.id+k.fin).join()+w+me.pts;if(key===resK)return;const first=!resK;resK=key;const p=O.indexOf(mine)+1;$('res').querySelector('h2').textContent=mine.fin===null?'Tiempo agotado':p===1?'¡Victoria!':p+'.º de '+O.length;
 $('res').querySelector('ol').replaceChildren(...O.map((k,i)=>{const l=document.createElement('li');if(k===mine)l.className='me';l.style.animationDelay=first?i*.06+'s':'0s';if(!first)l.style.animation='none';const b=document.createElement('b');b.textContent=i+1;const im=new Image;im.src=thumbs[k.ch];im.alt='';const n=document.createElement('span');n.textContent=k.name;const t=document.createElement('span');t.textContent=k.fin!==null?fmt(k.fin):over?'—':'en pista';const e=document.createElement('em');e.textContent=k.fin!==null&&!k.bot?'+'+(PTS[i]||0):'';l.append(b,im,n,t,e);return l}));$('again').disabled=w;$('again').textContent=w?'Esperando…':'Otra carrera'}
const thumbs=[];function mkThumbs(){const s=new T.Scene,c=new T.PerspectiveCamera(28,1,.1,50);s.environment=scene.environment;s.environmentIntensity=.9;const l=new T.DirectionalLight('#fff',3);l.position.set(-3,5,-6);s.add(l,new T.HemisphereLight('#dff','#a9f',1.3));c.position.set(-1.7,3.1,-4.5);c.lookAt(0,2.3,0);const fd=U.fogD.value;U.fogD.value=0;const rtg=new T.WebGLRenderTarget(112,112,{samples:4,colorSpace:T.SRGBColorSpace}),px=new Uint8Array(112*112*4),cv=document.createElement('canvas');cv.width=cv.height=112;const x=cv.getContext('2d');
 for(let i=0;i<8;i++){const m=kartModel(i);m.userData.sh.visible=false;s.add(m);ren.setRenderTarget(rtg);ren.setClearColor(0,0);ren.clear();ren.render(s,c);ren.readRenderTargetPixels(rtg,0,0,112,112,px);const d=x.createImageData(112,112);for(let y=0;y<112;y++)for(let q=0;q<112;q++){const a=(y*112+q)*4,b=((111-y)*112+q)*4;for(let j=0;j<3;j++){d.data[b+j]=Math.min(255,px[a+j]*1.12)}d.data[b+3]=px[a+3]}x.putImageData(d,0,0);thumbs.push(cv.toDataURL());s.remove(m)}ren.setRenderTarget(null);rtg.dispose();U.fogD.value=fd}
let lobM=null,lobK=-1,lobT=0;
function lobby(){mode='lobby';clearRace();cur=null;$('lob').hidden=false;$('hud').hidden=$('res').hidden=true;hello();lobK=-1;music(1);ui()}
let trT=0;function ui(){if(mode!=='lobby')return;const v=votes(),ps=peers();
 [...$('trk').children].forEach((b,i)=>{b.setAttribute('aria-pressed',i===me.tr);let e=b.querySelector('em');if(ps.length&&v[i]){if(!e)b.append(e=document.createElement('em'));e.textContent=v[i]+(v[i]>1?' votos':' voto')}else if(e)e.remove()});[...$('hero').children].forEach((b,i)=>b.setAttribute('aria-pressed',i===me.ch));
 $('nm').firstChild.textContent=me.name;$('net').className=net&&net.up?'on':'';$('net').lastChild.textContent=net&&net.up?(ps.length?ps.length+1+' en la sala':'Sala lista: pulsa Invitar'):'Conectando la sala…';
 $('ppl').replaceChildren(...(ps.length?[{d:{n:me.name+' (tú)',c:me.ch,pts:me.pts}},...ps]:[]).slice(0,6).map(p=>{const c=document.createElement('div');c.className='chip';const i=new Image;i.src=thumbs[CHARS[p.d.c]?p.d.c:0];i.alt='';const s=document.createElement('span');s.textContent=typeof p.d.n==='string'?p.d.n.slice(0,20):'';const e=document.createElement('em');e.textContent=num(p.d.pts)||'';c.append(i,s,e);return c}));
 const b=busy();$('start').disabled=b;$('start').textContent=b?'Carrera en curso':ps.length?'¡A correr los '+(ps.length+1)+'!':'¡A correr!'}
function lobbyKart(){if(lobK===me.ch)return;if(lobM)freeModel(lobM);lobM=null;if(mode!=='lobby'){lobK=-1;return}lobK=me.ch;lobM=kartModel(me.ch);scene.add(lobM,lobM.userData.sh);lobT=0}
function bind(){const tap=(e,f)=>e.addEventListener('click',()=>{unlock();SFX.ui();f()});
 TRACKS.forEach((t,i)=>{const b=document.createElement('button');b.id='tr'+i;b.style.background=t.css;const q=buildTrack(t),xs=[...q.X],zs=[...q.Z],a=Math.min(...xs),c=Math.min(...zs),w=Math.max(...xs)-a,h=Math.max(...zs)-c;b.innerHTML=`<svg viewBox="${a-15} ${c-15} ${w+30} ${h+30}"><path d="M${xs.filter((_,j)=>j%8===0).map((x,j)=>(x|0)+' '+(zs[j*8]|0)).join('L')}Z"/></svg><b>${t.name}</b><small>${t.tag}</small>`;tap(b,()=>{me.tr=i;store.set('tr',i);hello();ui();clearTimeout(trT);trT=setTimeout(()=>{if(mode==='lobby'){setWorld(i);lobT=0}},220)});$('trk').append(b)});
 CHARS.forEach((c,i)=>{const b=document.createElement('button');b.setAttribute('aria-label',c[0]);const m=new Image;m.src=thumbs[i];m.alt='';b.append(m);tap(b,()=>{me.ch=i;store.set('ch',i);hello();ui()});$('hero').append(b)});
 tap($('start'),()=>{fs();launch()});tap($('again'),()=>launch());tap($('back'),lobby);tap($('nm'),()=>{const n=prompt('Tu nombre',me.name);if(n!==null&&n.trim()){me.name=clean(n);store.set('name',me.name);hello();ui()}});
 tap($('inv'),async()=>{const url=location.href;if(navigator.share){try{await navigator.share({title:'Chiringuito Kart',text:'Entra en mi sala y corremos:',url});return}catch(e){if(e.name==='AbortError')return}}try{await navigator.clipboard.writeText(url);$('inv').textContent='Enlace copiado'}catch{$('inv').textContent='Copia la barra'}setTimeout(()=>$('inv').textContent='Invitar',2400)});
 const sI=()=>{$('snd').innerHTML='<svg viewBox="0 0 24 24"><path d="M4 9.500v5h4l5 4.500V5L8 9.500z" fill="#fff"/>'+(sound?'<path d="M16.500 8.500a5 5 0 0 1 0 7M19 6a8.500 8.500 0 0 1 0 12"/>':'<path d="m16.500 9.500 5 5M21.500 9.500l-5 5"/>')+'</svg>';$('snd').setAttribute('aria-pressed',sound)};sI();tap($('snd'),()=>{sound=!sound;store.set('snd',sound?1:0);setSound(sound);sI()});
 const segs=()=>document.querySelectorAll('.seg button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.v===opt[b.parentNode.dataset.k]));segs();document.querySelectorAll('.seg button').forEach(b=>tap(b,()=>{const k=b.parentNode.dataset.k;opt[k]=+b.dataset.v;store.set(k,opt[k]);segs()}));tap($('cog'),()=>$('set').hidden=false);tap($('setx'),()=>$('set').hidden=true);
 let qt=0;$('quit').addEventListener('click',()=>{if(performance.now()-qt<2500){$('quit').textContent='Salir';lobby()}else{qt=performance.now();$('quit').textContent='¿Seguro?';setTimeout(()=>$('quit').textContent='Salir',2500)}});controls()}
function fs(){if(matchMedia('(pointer:coarse)').matches&&document.documentElement.requestFullscreen&&!document.fullscreenElement)document.documentElement.requestFullscreen().then(()=>screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape')).catch(()=>{})}
// ---------- mandos ----------
const keys={},tL={id:null,x0:0,y0:0,x:0},drP=new Set;let goT=0,drWas=false;
function drDown(){if(mode!=='race'||!mine)return;const t=rt();if(t<0){goT=goT||t;return}if(mine.fin===null)F.hop(mine,(a,b,c)=>kev(mine,a,b,c))}
function controls(){const zl=$('zl'),zr=$('zr');const stick=()=>{const s=$('stick');s.className=tL.id===null?'idle':'';const x=tL.id===null?0:clamp(tL.x-tL.x0,-46,46);s.firstChild.style.transform=`translateX(${x}px)`;if(tL.id!==null){s.style.left=tL.x0+'px';s.style.top=tL.y0+'px';s.style.bottom=''}else{s.style.left=`calc(${Math.min(150,AW*.17)}px + var(--sl))`;s.style.top=AH-62+'px'}};controls.stick=stick;stick();
 zl.addEventListener('pointerdown',e=>{e.preventDefault();unlock();if(tL.id!==null)return;const[x,y]=toApp(e);tL.id=e.pointerId;tL.x0=clamp(x,84,AW/2-60);tL.y0=clamp(y,80,AH-40);tL.x=x;if(!opt.ctl)tL.x0=clamp(x,60,AW/2-50);try{zl.setPointerCapture(e.pointerId)}catch{}stick()});
 zl.addEventListener('pointermove',e=>{if(e.pointerId!==tL.id)return;const[x]=toApp(e);tL.x=x;if(!opt.ctl){if(x-tL.x0>58)tL.x0=x-58;if(tL.x0-x>58)tL.x0=x+58}stick()});const up=e=>{if(e.pointerId===tL.id){tL.id=null;stick()}drP.delete(e.pointerId)};for(const n of['pointerup','pointercancel','lostpointercapture'])zl.addEventListener(n,up);
 zr.addEventListener('pointerdown',e=>{e.preventDefault();unlock();drP.add(e.pointerId);try{zr.setPointerCapture(e.pointerId)}catch{}drDown()});for(const n of['pointerup','pointercancel','lostpointercapture'])zr.addEventListener(n,up);
 $('it').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();unlock();if(mine)useItem(mine)});
 const K={ArrowLeft:'l',a:'l',ArrowRight:'r',d:'r',' ':'d',Shift:'d',e:'i',Enter:'i',ArrowUp:'i'};addEventListener('keydown',e=>{unlock();const k=K[e.key]||K[e.key.toLowerCase()];if(mode!=='race'||!k||$('hud').hidden)return;e.preventDefault();if(k==='i'){if(!e.repeat&&mine)useItem(mine);return}if(!keys[k]&&k==='d')drDown();keys[k]=true});addEventListener('keyup',e=>{const k=K[e.key]||K[e.key.toLowerCase()];if(k)keys[k]=false});addEventListener('blur',()=>{for(const k in keys)keys[k]=false;drP.clear();tL.id=null;stick()});
 for(const n of['gesturestart','contextmenu','dblclick'])document.addEventListener(n,e=>e.preventDefault());document.addEventListener('touchmove',e=>e.preventDefault(),{passive:false});addEventListener('resize',()=>setTimeout(stick,60))}
const arX=()=>{const a=$('arr'),c=a.children;return a.offsetLeft+(c[0].offsetLeft+c[0].offsetWidth+c[1].offsetLeft)/2-(c[0].offsetParent===a?0:a.offsetLeft)};
function readInput(){let s=(keys.r?1:0)-(keys.l?1:0);if(tL.id!==null){if(opt.ctl)s=tL.x<arX()?-1:1;else{const x=clamp((tL.x-tL.x0)/46,-1,1);s=Math.sign(x)*Math.pow(Math.abs(x),1.25);if(Math.abs(x)<.06)s=0}}inp.st=s;inp.dr=drP.size>0||!!keys.d;if(__TEST__&&window.__bot){F.drive(mine,W.T,mine.inp,0,1);inp.st=mine.inp.st;inp.dr=mine.inp.dr}if(__TEST__&&window.__hum)window.__hum(mine,W.T,inp)}
// ---------- dibujo ----------
const MC=$('map').getContext('2d');let mapP=null,mapT=null;
function mapPath(){const t=W.T;let a=1e9,b=-1e9,c=1e9,d=-1e9;for(let i=0;i<t.N;i++){a=Math.min(a,t.X[i]);b=Math.max(b,t.X[i]);c=Math.min(c,t.Z[i]);d=Math.max(d,t.Z[i])}const s=214/Math.max(b-a,d-c);mapT=[s,126-(a+b)/2*s,126-(c+d)/2*s];mapP=new Path2D;for(let i=0;i<t.N;i+=5){const x=t.X[i]*s+mapT[1],y=t.Z[i]*s+mapT[2];i?mapP.lineTo(x,y):mapP.moveTo(x,y)}mapP.closePath()}
function drawMap(){const c=MC;c.clearRect(0,0,252,252);c.lineJoin='round';c.strokeStyle='#160f45cc';c.lineWidth=19;c.stroke(mapP);c.strokeStyle='#fff';c.lineWidth=10;c.stroke(mapP);const[s,x,y]=mapT;c.fillStyle='#160f45';const t=W.T;c.fillRect(t.X[0]*s+x-9,t.Z[0]*s+y-2.5,18,5);for(const k of order().reverse()){const r=k===mine?13:9;c.beginPath();c.arc(k.x*s+x,k.z*s+y,r,0,7);c.fillStyle=CHARS[k.ch][1];c.fill();c.lineWidth=k===mine?4.5:2.5;c.strokeStyle=k===mine?'#fff':'#160f45';c.stroke()}}
function pose(k,m,dt,t){const u=m.userData;const cd=k===mine||mode!=='race'?99:cam.position.distanceTo(k.m.position);m.visible=!k.gone&&cd>5.7;u.sh.visible=!k.gone;if(k.gone)return;k.spin=k.stun>0?damp(k.spin,0,3.4,dt):damp(k.spin,0,12,dt);const tk=k.trick?(k.tk=(k.tk||0)+dt*11,Math.min(6.283,k.tk)):(k.tk=0);
 // el morro mira por dentro de la curva durante el derrape
 m.position.set(k.x,k.y,k.z);m.rotation.set(0,k.yaw,0);u.b.position.y=k.hb*.75;e1.set(k.pitch,k.spin+tk,k.roll+(k.dr?k.dr*.05:0),'YXZ');u.b.quaternion.setFromEuler(e1);
 const sq=clamp(1+k.hb*.35,.86,1.1);u.b.scale.set(1/Math.sqrt(sq),sq,1/Math.sqrt(sq));
 u.wa-=k.vf*dt/.5;const pa=k.pitch,ro=k.roll;u.wh.forEach((w,i)=>{const f=i<2,s=i%2?1:-1,z=f?-F.WB:F.WB,ch=k.y+ (f?1:-1)*F.WB*pa+s*F.TW*ro,q=k.gnd?clamp(k.wh[i]-ch,-.25,.3):-.16;w.position.y=damp(w.position.y,w.userData.y0+q+(f?1:-1)*F.WB*pa+s*F.TW*ro,28,dt);w.rotation.set(0,(f?-k.st*(k.dr?-.1:.42)+(k.dr?k.dr*-.0:0):0)+k.spin+tk,ro*.8,'YXZ');if(k.spin>.05||tk){const c=Math.cos(k.spin+tk),n=Math.sin(k.spin+tk),x0=s*(f?1.02:1.06),z0=f?-1.32:1.32;w.position.x=x0*c+z0*n;w.position.z=-x0*n+z0*c}else{w.position.x=s*(f?1.02:1.06);w.position.z=f?-1.32:1.32}w.userData.w.rotation.x=u.wa*(f?1.15:1)});
 // piloto: se inclina, mira a la curva y nota los golpes
 u.dr.rotation.z=damp(u.dr.rotation.z,-k.st*.16-(k.dr||0)*.1,8,dt);u.dr.rotation.x=damp(u.dr.rotation.x,clamp(-k.acc*.004,-.16,.12)+(k.gnd?0:-.1),7,dt);u.head.rotation.y=damp(u.head.rotation.y,-k.st*.5-(k.dr||0)*.2,8,dt);u.head.rotation.z=damp(u.head.rotation.z,k.st*.12,7,dt);u.head.position.y=1.95+k.hb*.35;u.head.scale.y=1-k.hb*.25;
 const bo=k.boost>0;for(const f of u.fl){f.visible=bo;f.scale.set(1.2,1.2,.8+Math.random()*.6)}u.gl.visible=!!k.glide;if(k.glide)u.gl.rotation.set(-.04,0,Math.sin(t*3+k.ch)*.05-k.st*.14);u.sd.visible=k.shield>0;
 u.sh.position.set(k.x,k.H+.05,k.z);u.sh.rotation.set(0,k.yaw,0);u.sh.visible=k.y-k.H>.35||ql>4;u.sh.material.opacity=.8;{const v=!(k.inv>0&&k.stun<=0&&k.shield<=0&&Math.sin(t*30)<-.55);u.b.visible=v;for(const w of u.wh)w.visible=v}
 if(u.lab){const d=cam.position.distanceTo(m.position);u.lab.visible=d>9&&d<75&&mode==='race';const s=clamp(d*.03,.5,1.35);u.lab.scale.set(2.9*s,.65*s,1);u.lab.position.y=3.9+s*.3}}
function trail(k,dt){const d2=mine?(k.x-mine.x)**2+(k.z-mine.z)**2:0;if(d2>4900||k.gone||mode==='lobby')return;const c=Math.cos(k.yaw),s=Math.sin(k.yaw),slide=k.gnd&&(k.dr||(Math.abs(k.slip)>.16&&k.sp>12)||k.stun>0||k.sp<16&&k.acc>12);
 for(const q of[0,1]){const x=(q?1:-1)*1.06,px=k.x+x*c+1.32*s,pz=k.z-x*s+1.32*c;if(slide&&!k.off)fx.skid(k.sk[q],px,k.wh[2+q]??k.H,pz,c,-s,.42);else k.sk[q].p=null;
  if(k.dr&&k.gnd){const col=TC[k.tier];if(k.tier){for(let j=0;j<2;j++)fx.L.add(px,k.y+.12,pz,-k.vx*.12+fx.rnd(3)+c*(q?1:-1)*3,2+Math.random()*4,-k.vz*.12+fx.rnd(3)-s*(q?1:-1)*3,Math.random()<.35?'#fff':col,.24+Math.random()*.16,.26+k.tier*.05,15)}if(Math.random()<dt*26)fx.S.add(px,k.y+.25,pz,k.vx*.12+fx.rnd(1),1.4,k.vz*.12+fx.rnd(1),'#eceaf5',.6,.6,0,2.6,1,.34)}
  if(k.off&&k.sp>8&&Math.random()<dt*34)fx.S.add(px,k.y+.15,pz,k.vx*.2+fx.rnd(2),2+Math.random()*2.5,k.vz*.2+fx.rnd(2),dustC(k),.7,.5,4,2.4,1,.6)}
 if(k.boost>0&&Math.random()<dt*50){const q=Math.random()<.5?-1:1,p=loc(k,q*.4,.95,2.9);fx.L.add(p.x,p.y,p.z,k.vx*.45+fx.rnd(1.5),fx.rnd(1),k.vz*.45+fx.rnd(1.5),['#4fc3ff','#ff9a3a','#fff'][Math.random()*3|0],.3,.5,0)}
 if(rt()<0&&Math.random()<dt*14){const p=loc(k,(Math.random()<.5?-.4:.4),.95,2.5);fx.S.add(p.x,p.y,p.z,fx.rnd(.5),1.1,fx.rnd(.5),'#dfe2f0',.7,.3,0,1.3,0,.35)}}
const cs={init:false,p:new T.Vector3,l:new T.Vector3,yaw:0,y:0,roll:0,fov:56,up:0};
function camera(dt,t){let fov=56,roll=0;const TR=W.T;
 if(mode==='lobby'){const m=lobM;TR.at(-7,0,o1);const a=o1.a+.62+Math.sin(t*.22)*.28;cam.position.set(o1.x-Math.sin(a)*7,o1.y+2.1+Math.sin(t*.3)*.2,o1.z-Math.cos(a)*7);v1.set(o1.x,o1.y+1.45,o1.z);const r=v2.set(-Math.cos(a),0,Math.sin(a)).multiplyScalar(1.75);cam.up.set(0,1,0);cam.lookAt(v1.add(r));fov=46;cs.init=false}
 else if(mine){const k=mine,r=rt(),fin=k.fin!==null;
  if(r<-2.9&&mode==='race'){// presentación: vuelo sobre la salida
   const u=smooth(-5.6,-2.9,r),a=TR.at(lerp(62,6,u),lerp(-15,-7,u),o1);cam.position.set(a.x,a.y+lerp(17,5,u),a.z);TR.at(lerp(20,-14,u),0,o1);cam.lookAt(v1.set(o1.x,o1.y+1.6,o1.z));fov=lerp(58,48,u);cs.init=false}
  else if(fin&&(mode!=='race'||rt()-k.fin>.9)){const a=t*.35;cam.position.set(k.x+Math.sin(a+k.yaw)*7.5,k.y+2.7,k.z+Math.cos(a+k.yaw)*7.5);TR.loc(cam.position.x,cam.position.z,k.i,o1,12);cam.position.y=Math.max(cam.position.y,TR.h(o1.s,o1.d)+1.4);v1.set(k.x,k.y+1.3,k.z);v2.set(cam.position.z-k.z,0,k.x-cam.position.x).normalize().multiplyScalar(mode==='results'||!$('res').hidden?-2.1:0);cam.lookAt(v1.sub(v2));fov=50;cs.init=false}
  else{const vy=k.sp>7?Math.atan2(-k.vx,-k.vz):k.yaw,ty=k.yaw+wrapA(vy-k.yaw)*(k.dr?.62:.4);if(!cs.init){cs.init=true;cs.yaw=ty;cs.y=k.y;cs.up=0}
   cs.yaw=wrapA(cs.yaw+wrapA(ty-cs.yaw)*(1-Math.exp(-(k.dr?6.5:9)*dt)));cs.y=damp(cs.y,k.y,k.gnd?14:6.5,dt);const bo=k.boost>0?1:0;fovK=damp(fovK,bo,bo?9:2.6,dt);const D=6.5+fovK*.9-clamp(k.acc*.02,-.5,.4),h=2.75+clamp((k.y-k.H)*.12,0,1.2),sx=Math.sin(cs.yaw),cx=Math.cos(cs.yaw);
   cs.p.set(k.x+sx*D,cs.y+h,k.z+cx*D);TR.loc(cs.p.x,cs.p.z,k.i,o1,14);const g=TR.h(o1.s,o1.d)+1.15;if(cs.p.y<g)cs.p.y=g;const sl=TR.S[k.i];cs.up=damp(cs.up,k.gnd?sl*7:clamp(k.vy*.12,-1.8,1),5,dt);cam.position.copy(cs.p);
   cs.l.set(k.x-sx*8,cs.y+1.15+cs.up,k.z-cx*8);const w=1/(1+0);roll=clamp(k.w*k.sp*.00085,-.05,.05)*(calm?0:1)+TR.B[k.i]*.3;fov=57+clamp((k.sp-20)*.33,0,8)+fovK*(calm?3:13);
   if(shk>0&&!calm){const s=shk*.42;cam.position.x+=fx.rnd(s);cam.position.y+=fx.rnd(s);cam.position.z+=fx.rnd(s);roll+=fx.rnd(s*.05)}cs.roll=damp(cs.roll,roll,5,dt);cam.up.set(0,1,0);cam.lookAt(cs.l);cam.rotateZ(cs.roll)}}
 cs.fov=damp(cs.fov,fov,cs.init?9:30,dt);if(AW/AH<1.6)fov+=6;cam.fov=cs.fov;cam.updateProjectionMatrix();cam.updateMatrixWorld()}
let last=0,lastC=9,lastIt='x',lastP=0,mapN=0,ema=.016,lowN=0,fwT=2,chk=0,lpK='',ldots=[];
function frame(now){requestAnimationFrame(frame);let dt=Math.min(.09,(now-last)/1000||.016);last=now;if(mode==='load'||document.hidden)return;
 if(!(__TEST__&&window.__q!==undefined)){ema=lerp(ema,dt,.04);if(ema>1/47)lowN+=dt;else lowN=Math.max(0,lowN-dt*2);if(lowN>1.6&&ql<Q.length-1){lowN=-1.5;ema=.016;quality(ql+1)}}
 const t=now/1000;U.t.value=t%3600;for(const u of FXU)u.value=t%100;const live=mode==='race'||mode==='results';
 if(live&&mine){const n=Math.max(1,Math.ceil(dt/(1/120)));if(mode==='race'||mode==='results')for(let i=0;i<n;i++)sim(dt/n);for(const k of karts){pose(k,k.m,dt,t);trail(k,dt)}}
 lobbyKart();if(lobM){lobT+=dt;TRlob(dt,t)}
 world(dt,t,live);camera(dt,t);shk=Math.max(0,shk-dt*1.7);hurtT=Math.max(0,hurtT-dt*1.6);
 // sombra alrededor del foco
 const f=live&&mine?mine:lobM?lobM.position:{x:0,y:4,z:0};v1.set(-Math.sin(cs.yaw)*20,0,-Math.cos(cs.yaw)*20);if(!live||!cs.init)v1.set(0,0,0);const st=92/sun.shadow.mapSize.x;sun.target.position.set(Math.round((f.x+v1.x)/st)*st,Math.round(f.y),Math.round((f.z+v1.z)/st)*st);sun.position.copy(sun.target.position).addScaledVector(W.sd,95);
 if(confetti>0&&mine){confetti-=dt;for(let i=0;i<3;i++)fx.S.add(mine.x+fx.rnd(6),mine.y+7+Math.random()*2,mine.z+fx.rnd(6),fx.rnd(2),-1,fx.rnd(2),['#ffd21f','#ff4f8a','#35c8ff','#7dff5a','#fff'][Math.random()*5|0],2.6,.2,2.4,0,.8)}
 fx.step(dt);fx.height(post.main.height,cam.fov);post.un.rb.value=calm?0:clamp(fovK*.6,0,1)*(mode==='race'?1:0);post.un.hurt.value=hurtT;if(!(__TEST__&&window.__nr))post.render(scene,cam);
 if(live&&mine){hud(t,dt);const r=rt();engine(mode==='race',mine.fin===null?(r<0?12+Math.sin(t*7)*6*(goT?2:1):mine.sp):0,mine.dr&&mine.gnd?1:Math.abs(mine.slip)>.2&&mine.gnd?.6:0,mine.off,mine.boost>0,!mine.gnd);if(mode==='race'){push(false);chk-=dt;if(chk<0){chk=.25;checkOver()}}if(!$('res').hidden)drawRes()}else engine(false,0,0,0,0,0)}
function TRlob(dt,t){const TR=W.T,k=lobM.K||(lobM.K=F.newKart({ch:me.ch,m:lobM}));F.place(k,TR,-7,0);k.st=Math.sin(t*.9)*.45;for(let i=0;i<4;i++)k.wh[i]=k.y;k.hb=Math.sin(t*38)*.006-(lobT<.5?Math.sin(lobT*18)*.25*(1-lobT*2):0);pose(k,lobM,dt,t)}
function world(dt,t,live){const r=live?rt():t;for(const u of W.upd)u(t);
 const nm=live&&mine&&mine.lap>=LAPS?1:0;if(moodT!==nm){moodT=nm>moodT?Math.min(1,moodT+dt*.3):0;W.mood(smooth(0,1,moodT),sun,hemi)}
 W.T.boxes.forEach((b,i)=>{const s=live?smooth(3.5,4,r-b.off):1;e1.set(t*1.1+i,t*1.5+i,0);W.boxM.setMatrixAt(i,M.compose(v1.set(b.x,b.y+1.5+Math.sin(t*2.4+i)*.16,b.z),q1.setFromEuler(e1),v2.setScalar(s||.0001)))});W.boxM.instanceMatrix.needsUpdate=true;
 W.T.coins.forEach((b,i)=>{const s=live?smooth(12,12.4,r-b.off):1;e1.set(0,t*3.2+i*.4,0);W.coinM.setMatrixAt(i,M.compose(v1.set(b.x,b.y+.95,b.z),q1.setFromEuler(e1),v2.setScalar(s||.0001)))});W.coinM.instanceMatrix.needsUpdate=true;
 for(const p of W.T.obs){W.obsAt(p,Math.max(0,r),ob);p.m.visible=ob.on>.02;put(p.m,ob.s,ob.d,ob.y,0);p.m.scale.setScalar(W.obsS*Math.max(.01,ob.on));if(W.oi===1||W.oi===3)p.m.rotation.z=-ob.a;else{p.m.rotation.y+=Math.PI+(W.oi===5?t*2:0);p.m.rotation.z=Math.sin(t*9+p.ph)*.1}}
 for(const p of projs){put(p.m,p.s,p.d,1.05+p.y,0);p.r-=dt*13;p.m.rotation.x+=p.r;if(Math.random()<.7)fx.L.add(p.m.position.x,p.m.position.y,p.m.position.z,fx.rnd(1),1,fx.rnd(1),'#8dff6a',.35,.4)}for(const h of hazs)h.m.scale.setScalar(damp(h.m.scale.x,1,9,dt));
 for(const b of birds){const k=b.k,u=b.t<1.1?1-b.t/1.1:(b.t-1.1)/1.2;loc(k,Math.sin(b.t*3)*2,3+u*13,-u*(b.t<1.1?-16:22));b.m.position.copy(v3);b.m.rotation.y=k.yaw;b.w.forEach((w,i)=>w.rotation.z=(i?1:-1)*Math.sin(t*16)*.6)}
 if(W.b.amb&&!calm){const nv=W.b.amb==='nieve',n=nv?95:30;for(let q=n*dt;q>0;q--)if(Math.random()<q){v1.set(fx.rnd(20),(Math.random()-.3)*14,-5-Math.random()*38).applyQuaternion(cam.quaternion).add(cam.position);if(nv)fx.S.add(v1.x,v1.y+4,v1.z,fx.rnd(1.5),-4.5,fx.rnd(1.5),'#fff',2.2,.16,0,0,0,.95);else if(W.b.amb==='fuego')fx.L.add(v1.x,v1.y,v1.z,fx.rnd(1.5),2+Math.random()*2,fx.rnd(1.5),Math.random()<.5?'#ffb52a':'#ff5a14',1.7,.17);else fx.L.add(v1.x,v1.y,v1.z,fx.rnd(.5),fx.rnd(.5),fx.rnd(.5),Math.random()<.5?'#fff':'#c8a0ff',2,.16)}}
 if(W.vol&&Math.random()<dt*40){const a=Math.sin(t*.7)>.2?1.7:.8;fx.L.add(W.vol[0]+fx.rnd(6),W.vol[1],W.vol[2]+fx.rnd(6),fx.rnd(10)*a,17*a+Math.random()*12,fx.rnd(10)*a,Math.random()<.5?'#ffd23a':'#ff5a14',2.6,4,12);if(Math.random()<.3)fx.S.add(W.vol[0]+fx.rnd(5),W.vol[1]+3,W.vol[2]+fx.rnd(5),2+fx.rnd(2),7,fx.rnd(2),'#4a3440',5,9,-.4,5,.2,.55)}
 // fuegos artificiales en las noches y al final
 if(live&&(W.i===2||W.i===5||moodT>0||confetti>0)){fwT-=dt;if(fwT<0){fwT=.8+Math.random()*1.6;const c=mine||W.T;const a=cam.rotation.y;v1.set(fx.rnd(60),26+Math.random()*22,-90-Math.random()*50).applyQuaternion(q1.setFromEuler(e1.set(0,cs.yaw,0))).add(cam.position);const k=[['#ffd21f','#fff'],['#ff4fa8','#fff'],['#35d8ff','#fff'],['#8aff6a','#fff'],['#c97aff','#fff']][Math.random()*5|0];for(let i=0;i<54;i++){const y=1-2*(i+.5)/54,q=Math.sqrt(1-y*y),b=i*2.4,v=15+Math.random()*3;fx.L.add(v1.x,v1.y,v1.z,Math.cos(b)*q*v,y*v,Math.sin(b)*q*v,k[i%5?0:1],1.5,2.2,6,-.7,.9)}}}
 const L=W.lights;if(L){const q=live?rt():9;L.forEach((m,i)=>m.color.set(q>=0&&q<4?'#1aff5a':q>-3+i&&q<0?'#ff2a1a':'#1a0808').multiplyScalar(q<4&&q>-3+i?3:1))}}
function hud(t,dt){const k=mine,r=rt(),O=order(),p=O.indexOf(k)+1;
 if(r<0){const c=Math.ceil(-r);if(c<=3&&c!==lastC){lastC=c;bigN(c);SFX.c()}}else if(lastC!==0&&r<2){lastC=0;bigN('¡YA!');SFX.go();$('tip').textContent='';music(2)}
 if(k.fin!==null)return;if(p!==lastP){const el=$('pos');el.innerHTML=p+'<sup>º</sup>';el.className='f o'+(p===1?' p1':'');if(lastP&&p<lastP&&r>1){void el.offsetWidth;el.className+=' up'}lastP=p}
 const lp='Vuelta '+clamp(k.lap,1,LAPS)+'/'+LAPS+'|'+k.coins;if(lp!==lpK){lpK=lp;$('lap').textContent=lp.split('|')[0];$('co').innerHTML='<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="9" fill="#ffc21a" stroke="#160f45" stroke-width="1.5"/><path d="M9 5.500h2.500v9H9z" fill="#fff3a0"/></svg> '+k.coins}
 $('tm').textContent=fmt(Math.max(0,r)).slice(0,-1);if(k.lap>=LAPS&&r>3)music(3);
 const it=k.item?k.item:k.rul>0?IK[(t*13|0)%5]:'',ik=it+(k.rul>0)+k.n;if(ik!==lastIt){lastIt=ik;$('it').innerHTML=it?svg(it)+(k.rul<=0&&k.n>1?'<b class="f o">x'+k.n+'</b>':''):'';$('it').className=it&&k.rul<=0?'has':'';if(k.rul>0)SFX.roll()}
 const d=$('dr');d.dataset.t=k.dr?k.tier:0;d.classList.toggle('a',drP.size>0||!!keys.d);if(opt.ctl){const a=$('arr').children;a[0].className=inp.st<-.3?'a':'';a[1].className=inp.st>.3?'a':''}
 if(++mapN%3===0)drawMap()}
function bigN(s){const e=document.createElement('span');e.textContent=s;$('big').replaceChildren(e);setTimeout(()=>e.remove(),900)}
addEventListener('pointerdown',unlock,true);
// ---------- arranque ----------
(async()=>{try{await Promise.race([Promise.all([document.fonts.load('italic 40px "Lilita One"'),document.fonts.load('700 14px Figtree')]),new Promise(r=>setTimeout(r,2500))])}catch{}
 size();quality(__TEST__&&window.__q!==undefined?window.__q:(devicePixelRatio>=2?0:1));await new Promise(r=>setTimeout(r,30));setWorld(me.tr);mkThumbs();bind();mode='lobby';
 try{net=connect(()=>{if(mode==='lobby')ui()});net.on=p=>{rx(p);if(mode==='lobby')ui()};myId=net.id}catch(e){console.warn(e)}
 lobby();$('load').style.opacity=0;setTimeout(()=>$('load').hidden=true,420);requestAnimationFrame(frame);setInterval(()=>{if(mode==='lobby')ui()},1500)})();
if(__TEST__)window.__ck={arX,setWorld,get me(){return mine},get W(){return W},get karts(){return karts},get mode(){return mode},rt,launch,useItem,lobby,ren,scene,cam,opt,F,order,me_:me,get net(){return net},get cur(){return cur},get projs(){return projs},get hazs(){return hazs},hurt,emit,post,get ql(){return ql},inp,skip(s){t0-=s*1000}};
