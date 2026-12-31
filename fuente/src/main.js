import*as T from'three';
import{clamp,lerp,smooth,damp,wrapA,num}from'./util.js';
import{TRACKS}from'./tracks.js';import{buildTrack,SHOULDER}from'./track.js';
import*as F from'./physics.js';
import{U,mk}from'./gfx.js';
import{buildWorld,envScene,blobG,blobMat}from'./world.js';
import{CHARS,kartModel,freeModel,FXU,wheels,wheelsBegin,wheelsAdd,wheelsEnd}from'./cars.js';
import{makeFx}from'./fx.js';import{bcol}from'./boxes.js';
import{ITEMS,marbleG,gumG,inkG}from'./items.js';
import{connect}from'./net.js';
import{t as tr_,setLang,guess,lang,LANGS,NAME,sup,ord}from'./i18n.js';import{FLAGS}from'./flags.js';import{IOS,haptic,share,WEB}from'./native.js';
import{SFX,unlock,setSound,engine,music}from'./audio.js';
const $=i=>document.getElementById(i);
const store={get(k,d){try{return localStorage.getItem('ck-'+k)??d}catch{return d}},set(k,v){try{localStorage.setItem('ck-'+k,v)}catch{}}};
const LAPS=__TEST__&&window.__laps||3,MAX=8,PTS=[10,8,6,5,4,3,2,1],BOTN=['Sparky','Cog','Spring','Dizzy','Yoyo','Dice','Domino'];
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const IK=Object.keys(ITEMS),svg=k=>'<svg viewBox="0 0 64 64">'+ITEMS[k].i+'</svg>';

// ---------- render ----------
const ren=new T.WebGLRenderer({canvas:$('c'),antialias:true,alpha:false,powerPreference:'high-performance',stencil:false});
ren.setPixelRatio(1);ren.toneMapping=T.NeutralToneMapping;ren.toneMappingExposure=1;ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFShadowMap;ren.shadowMap.autoUpdate=false;
const scene=new T.Scene,cam=new T.PerspectiveCamera(56,1.8,.3,1500),fx=makeFx(scene);scene.add(wheels,cam);
const sun=new T.DirectionalLight('#fff',2),hemi=new T.HemisphereLight('#fff','#888',1);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0016;sun.shadow.normalBias=.3;scene.add(sun,sun.target,hemi);
let pmrem=null,envT=null;function light(){pmrem=pmrem||new T.PMREMGenerator(ren);const s=envScene(W.b),t=pmrem.fromScene(s,.02);s.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose()}});if(envT)envT.dispose();envT=t;scene.environment=t.texture;scene.environmentIntensity=.42;scene.fog=W.fog;scene.background=W.bg;
 // la sombra de la sala se calcula una sola vez
 const c=sun.shadow.camera,q=W.r*.98;c.left=c.bottom=-q;c.right=c.top=q;c.near=10;c.far=900;c.updateProjectionMatrix();sun.target.position.set(W.c[0],0,W.c[1]);sun.position.copy(sun.target.position).addScaledVector(W.sd,450);ren.shadowMap.needsUpdate=true}
// líneas de velocidad: triángulos finos directamente en pantalla
const spd=(()=>{const n=44,p=new Float32Array(n*9);for(let i=0;i<n;i++)for(let j=0;j<3;j++){p[i*9+j*3]=i/n*6.283+Math.sin(i*7.7)*.06;p[i*9+j*3+1]=j-1;p[i*9+j*3+2]=(i*.618)%1}const g=new T.BufferGeometry;g.setAttribute('position',new T.BufferAttribute(p,3));const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:{t:U.t,k:{value:0},a:{value:1.8}},vertexShader:'uniform float t,k,a;varying float v;void main(){float f=fract(position.z*7.+t*(2.2+position.z)),r=mix(.62,1.05,f),l=position.y==0.?r:r+.55,w=position.y*.011;v=position.y==0.?0.:k*.5;float n=position.x+w;gl_Position=vec4(vec2(cos(n),sin(n))*l*vec2(1.25,1.25),0.,1.);}',fragmentShader:'varying float v;void main(){gl_FragColor=vec4(1.,1.,1.,v);}'}));m.frustumCulled=false;m.renderOrder=9;m.visible=false;scene.add(m);return m})();
let AW=844,AH=390,rot=false;
const Q=[2,1.7,1.4,1.2,1];let ql=0;const quality=l=>{ql=l;size()};
function size(){const w=innerWidth,h=innerHeight;rot=h>w;AW=rot?h:w;AH=rot?w:h;const a=$('app');a.style.width=AW+'px';a.style.height=AH+'px';a.style.transform=rot?`translate(${w}px,0) rotate(90deg)`:'';a.classList.toggle('rot',rot);
 const pr=Math.min(devicePixelRatio||1,Q[ql]);ren.setSize(Math.round(AW*pr),Math.round(AH*pr),false);cam.aspect=AW/AH;cam.updateProjectionMatrix()}
addEventListener('resize',size);addEventListener('orientationchange',()=>setTimeout(size,250));
const toApp=e=>rot?[e.clientY,innerWidth-e.clientX]:[e.clientX,e.clientY];

// ---------- estado ----------
setLang(store.get('lang')||guess());
const me={name:(store.get('name')||tr_('player')+' '+(10+Math.random()*90|0)).slice(0,14),ch:clamp(parseInt(store.get('ch',Math.random()*8|0))||0,0,7),tr:clamp(parseInt(store.get('tr',0))||0,0,5),pts:0};
const opt={asi:+store.get('asi',1),bots:+store.get('bots',1),niv:+store.get('niv',1),vol:+store.get('vol',0)};let sound=store.get('snd')!=='0';setSound(sound);
let W=null,net=null,myId='yo',mode='load',cur=null,karts=[],mine=null,t0=0,lastN=0,evs=[],done=new Set,evN=0,over=false,projs=[],hazs=[],birds=[],shk=0,confetti=0,hits=0,moodT=0;
const rt=()=>(performance.now()-t0)/1000;
const clean=s=>(typeof s==='string'?s.replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,14):'')||tr_('player');
const peers=()=>net?[...net.peers.values()].filter(p=>p.d.n):[];
const busy=()=>peers().some(p=>p.d.st==='race'&&Date.now()-p.t<5000);
function setWorld(i){if(W&&W.i===i)return;if(W){scene.remove(W.g);W.dispose()}W=buildWorld(TRACKS[i]);W.i=i;scene.add(W.g);W.mood(0,sun,hemi);moodT=0;light();fx.clear();mapPath()}

// ---------- carrera ----------
const okRace=r=>r&&typeof r==='object'&&Number.isInteger(r.n)&&r.n>0&&r.n<1e6&&TRACKS[r.tr]&&Array.isArray(r.ids)&&r.ids.length>0&&r.ids.length<=MAX&&r.ids.every(x=>typeof x==='string'&&x.length<=24)&&Array.isArray(r.bots)&&r.bots.length<=MAX;
function votes(){const v=TRACKS.map(()=>0);v[me.tr]++;for(const p of peers())if(v[p.d.tv]!==undefined)v[p.d.tv]++;return v}
function launch(){if(mode==='race'||mode==='load'||busy())return;unlock();if(net)myId=net.id;const v=votes(),mx=Math.max(...v),op=TRACKS.map((_,i)=>i).filter(i=>v[i]===mx),tr=op.includes(me.tr)&&!peers().length?me.tr:op[Math.random()*op.length|0];
 let n=lastN;for(const p of peers())if(okRace(p.d.r))n=Math.max(n,p.d.r.n);
 const hum=[myId,...peers().map(p=>p.id)].slice(0,MAX),used=[me.ch,...peers().map(p=>p.d.c)],free=[0,1,2,3,4,5,6,7].filter(c=>!used.includes(c)).sort(()=>Math.random()-.5),nb=opt.bots?Math.max(0,8-hum.length):0,bots=[];for(let i=0;i<nb;i++)bots.push(free[i]??i);
 $('load').hidden=false;$('load').style.opacity=1;setTimeout(()=>{begin({n:n+1,by:myId,tr,ids:[...bots.map((_,i)=>'#'+i),...hum.sort(()=>Math.random()-.5)],bots,sd:Math.random()*1e6|0,nv:opt.niv},-5.6)},60)}
const addKart=(id,name,ch,bot,pts)=>{const k=F.newKart({id,name,ch,bot,pts:pts||0,item:null,n:0,rul:0,wait:0,useT:0,fin:null,gone:false,net:null,lane:0,laneT:0,sk:[{},{},{},{}],slot:0,inp:{t:{},st:0,dr:false,thr:1}});k.m=kartModel(ch,id===myId?null:name);scene.add(k.m,k.m.userData.sh);karts.push(k);return k};
function clearRace(){for(const k of karts)freeModel(k.m);for(const o of[...projs,...hazs,...birds])scene.remove(o.m);karts=[];projs=[];hazs=[];birds=[];mine=null}
function begin(r,at){clearRace();if(lobM)freeModel(lobM);lobM=null;lobK=-1;cur={n:r.n,by:r.by,tr:r.tr,ids:r.ids.slice(),bots:r.bots.slice(),sd:num(r.sd)|0,nv:num(r.nv,1)};lastN=r.n;over=false;evs=[];done=new Set;setWorld(r.tr);fx.clear();const t=performance.now();t0=t-at*1000;mode='race';hits=0;confetti=0;lastC=9;cs.init=false;
 for(const b of[...W.T.boxes,...W.T.coins])b.off=-99;for(const p of W.props){p.on=false;p.x=p.h[0];p.y=p.h[1];p.z=p.h[2];p.q.identity();p.m.setMatrixAt(p.i,M.makeTranslation(p.x,p.y,p.z));p.m.instanceMatrix.needsUpdate=true}W.mood(0,sun,hemi);moodT=0;
 const ps=peers();r.ids.forEach((id,i)=>{let k;if(id===myId)k=mine=addKart(id,me.name,me.ch,false,me.pts);else if(id[0]==='#'){const j=parseInt(id.slice(1))||0;k=addKart(id,BOTN[j%7],clamp(num(r.bots[j]),0,7)|0,true);k.skill=[.84,.9,.985][cur.nv]+((cur.sd>>(i*2))%4)*.012;k.lane=((cur.sd>>i)%5-2)*1.6}else{const p=ps.find(p=>p.id===id);k=addKart(id,clean(p&&p.d.n),CHARS[p&&p.d.c]?p.d.c:0,false,num(p&&p.d.pts));k.seen=t}
  F.place(k,W.T,-7-i*3.9,i%2?3.6:-3.6);k.prog=-7-i*3.9;k.slot=i});
 $('lob').hidden=$('res').hidden=$('set').hidden=true;$('hud').hidden=false;hudShow(true);$('feed').replaceChildren();$('splat').className='';$('big').replaceChildren();$('load').style.opacity=0;setTimeout(()=>{if(mode!=='load')$('load').hidden=true},420);
 $('tip').textContent=tr_('tipStart');lastIt='x';goT=0;push(true,{r:cur,tv:me.tr});music(0)}
const i10=x=>Math.round(x*10),flags=k=>(k.boost>0?1:0)|(k.shield>0?2:0)|(k.stun>0?4:0)|(k.slow>0?8:0)|(k.dr<0?16:0)|(k.dr>0?32:0)|(k.tier<<6)|(k.gnd?256:0)|(k.glide?512:0)|(k.trick?1024:0);
const pack=k=>[i10(k.x),i10(k.y),i10(k.z),Math.round(k.yaw*200),i10(k.vx),i10(k.vz),i10(k.prog),flags(k),Math.round(k.st*20)];
const order=()=>karts.filter(k=>!k.gone).sort((a,b)=>(a.fin??1e9)-(b.fin??1e9)||b.prog-a.prog);
const owner=()=>{for(const id of cur.ids){if(id===myId)return myId;if(id[0]==='#')continue;const k=by(id);if(k&&!k.gone&&performance.now()-(k.seen||0)<1800)return id}return myId};
const by=id=>karts.find(k=>k.id===id),ctl=k=>k===mine||(k.bot&&owner()===myId);
let sentAt=0;function push(force,extra){const n=performance.now();if(!net||(!force&&n-sentAt<64))return;sentAt=n;const own=karts.some(k=>k.bot)&&owner()===myId;net.set({n:me.name,c:me.ch,pts:me.pts,st:'race',rt:+rt().toFixed(3),k:pack(mine),e:evs.slice(-12),fin:mine.fin??undefined,b:own?karts.filter(k=>k.bot).map(k=>[...pack(k),k.fin]):null,...extra})}
const hello=()=>{if(net)net.set({n:me.name,c:me.ch,tv:me.tr,st:'lobby',pts:me.pts,b:null,k:null,e:null,fin:null})};
function rx(p){const d=p.d;if(!d.n)return;const now=performance.now();if(okRace(d.r)&&d.st==='race'&&d.r.n>lastN&&d.r.ids.includes(net.id)&&d.r.by===p.id&&mode!=='race'){myId=net.id;const lag=.06,at=num(d.rt)+lag,r=d.r;$('load').hidden=false;$('load').style.opacity=1;const a=now;lastN=r.n;setTimeout(()=>begin(r,at+(performance.now()-a)/1000),40);return}
 if(mode==='race'&&cur&&d.st==='race'&&okRace(d.r)&&d.r.n===cur.n){const k=by(p.id);if(k){k.seen=now;k.gone=false;if(d.fin!=null&&k.fin===null){k.fin=num(d.fin,999);feed(tr_('finished',k.name))}net1(k,d.k,num(d.rt))}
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
const matItem=mk({env:1.2,rim:.3}),IG={m:marbleG(),g:gumG(),i:inkG()};
function event(e){const[ty,id,t,...a]=e;if(typeof id!=='string'||id.length>40||done.has(id))return;done.add(id);const age=clamp(rt()-num(t),0,1);
 if(ty==='s'){const m=new T.Mesh(IG.m,matItem);scene.add(m);projs.push({id,s:num(a[0])+66*age,d:clamp(num(a[1]),-10,10),own:a[2],tgt:a[3],t:5-age,m,r:0,y:0,vy:6});if(a[2]===myId)SFX.toss();else if(a[3]===myId)say(tr_('behind'))}
 else if(ty==='c'){if(hazs.length>40){scene.remove(hazs[0].m);hazs.shift()}const m=new T.Mesh(IG.g,matItem),h={id,s:num(a[0]),d:clamp(num(a[1]),-10,10),own:a[2],t:rt(),m};put(m,h.s,h.d,.04,0);m.scale.setScalar(.2);scene.add(m);hazs.push(h)}
 else if(ty==='g'){const s=num(a[0]);SFX.ink();for(const k of karts)if(k.id!==a[1]&&k.fin===null&&!k.gone&&k.prog>s){const m=new T.Mesh(IG.i,matItem);scene.add(m);birds.push({m,k,t:0,by:a[1],hit:false})}}
 else if(ty==='x'){for(const L of[projs,hazs]){const i=L.findIndex(o=>o.id===a[0]);if(i>=0){scene.remove(L[i].m);L.splice(i,1)}}const v=by(a[1]),w=by(a[2]);if(v&&a[3]!=='o')feed((w&&w!==v?w.name+' → ':'')+v.name+' ('+tr_(a[4]?'bub':a[3]==='s'?'can':'chi')+')');if(a[2]===myId&&v&&v!==mine)say(tr_(a[4]?'hadBub':'youHit',v.name))}}
function hurt(k,o,kind){if(k.inv>0||k.fin!==null)return;const w=k.shield>0;emit('x',o?o.id:'-',k.id,o?o.own||'':'',kind,w?1:0);if(w){k.shield=0;k.inv=1;if(k===mine){SFX.shield();say(tr_('saved'))}return}
 k.stun=kind==='o'?.7:1.15;k.inv=kind==='o'?3.6:3;k.boost=0;k.dr=0;k.cg=0;k.tier=0;const f=kind==='o'?.5:.34;k.vx*=f;k.vz*=f;k.vy=kind==='s'?8:4;k.hopT=.1;k.gnd=false;k.spin=6.283*(kind==='o'?1:2);k.coins=Math.max(0,k.coins-3);
 fx.burst(k.x,k.y+1.2,k.z,22,11,kind==='s'?['#35d0ff','#1f6fe0','#fff']:kind==='c'?['#ff5fa8','#ffb0d4']:['#fff','#ffbe0b'],.7,.5,18);fx.burst(k.x,k.y+1,k.z,8,5,['#ffffff','#e8e8f4'],.7,1.6,-1,fx.S);if(k===mine){shk=.7;hurtT=1;hits++;SFX.hit();const n=o&&by(o.own);{const h=kind==='s'?'hitCan':'hitChi';say(kind==='o'?tr_('ob'+W.oi):n&&n!==k?tr_(h+'By',n.name):tr_(h))};buzz(90)}}
const buzz=n=>{if(haptic(n))return;try{navigator.vibrate&&navigator.vibrate(n)}catch{}};
function pick(k){const o=order(),n=o.length,q=n>1?o.indexOf(k)/(n-1):.4,w={chi:3-2.3*q,bur:2.2-1.3*q,pil:1+2.4*q,can:o[0]===k?0:.7+1.8*q,tin:q>=.5?1.1*q:0};let t=0;for(const i in w)t+=w[i];t*=Math.random();for(const i in w)if((t-=w[i])<=0)return[i,i==='pil'&&!k.bot&&q>.45?(q>.8?3:2):1];return['pil',1]}
function useItem(k){if(!k.item||k.rul>0||k.stun>0||rt()<0||k.fin!==null)return;const i=k.item;if(--k.n<1)k.item=null;k.useT=.7;const O=order(),r=O.indexOf(k);
 if(i==='pil'){k.boost=Math.max(k.boost,1.5);boostFx(k,2)}if(i==='bur'){k.shield=9;if(k===mine)SFX.shield()}if(i==='chi'){emit('c',+(k.prog-4).toFixed(1),+k.d.toFixed(1),k.id);if(k===mine)SFX.toss()}
 if(i==='can'){let t=null;for(let j=r-1;j>=0;j--)if(O[j].fin===null){t=O[j];break}emit('s',+(k.prog+3.6).toFixed(1),+k.d.toFixed(1),k.id,t?t.id:'')}if(i==='tin'){emit('g',+k.prog.toFixed(1),k.id);if(k===mine)say(tr_('inkOut'))}}
function boostFx(k,n){if(k===mine){SFX.boost(n);fovK=1;buzz(25)}for(const q of[-1,1]){const p=loc(k,q*.4,.9,2.6);fx.burst(p.x,p.y,p.z,7,7,['#7fe0ff','#fff','#ff9a3a'],.35,.5,2)}}
const o1={},v1=new T.Vector3,v2=new T.Vector3,v3=new T.Vector3,M=new T.Matrix4,q1=new T.Quaternion,e1=new T.Euler;
const loc=(k,x,y,z)=>{const c=Math.cos(k.yaw),s=Math.sin(k.yaw);v3.set(k.x+x*c+z*s,k.y+y,k.z-x*s+z*c);return v3};
function put(m,s,d,dy,th){W.T.at(s,d,o1);m.position.set(o1.x,o1.y+dy,o1.z);m.rotation.set(Math.atan(o1.sl),o1.a+th,0,'YXZ')}
// sucesos físicos
let drN=0;function kev(k,t,v,m){const me_=k===mine;if(me_&&t==='turbo')drN++;const near=mine&&(k.x-mine.x)**2+(k.z-mine.z)**2<900;if(!near&&!me_)return;
 if(t==='land'){const n=Math.min(1,v/16);for(let i=0;i<10*n+3;i++){const a=i*.7;fx.S.add(k.x+Math.cos(a),k.y+.2,k.z+Math.sin(a),Math.cos(a)*7*n,1.2,Math.sin(a)*7*n,dustC(k),.55,.7,0,2.2,2.5,.5)}if(me_){SFX.land(n);shk=Math.max(shk,n*.32);buzz(15)}}
 else if(t==='jump'&&me_&&v>4){SFX.jump()}else if(t==='hop'&&me_)SFX.hop();else if(t==='flip'){if(me_){SFX.hop();buzz(12)}for(const q of[-1,1]){const p=loc(k,q*1.05,.25,1.4);fx.burst(p.x,p.y,p.z,6,5,['#fff','#ffe08a'],.3,.35,6)}}else if(t==='trick0'&&me_){SFX.trick();say(tr_('trick'));fx.burst(k.x,k.y+1.4,k.z,20,8,['#ffd21f','#ff5fa8','#5fe8ff','#fff'],.6,.45,8)}
 else if(t==='trick'){boostFx(k,2)}else if(t==='turbo')boostFx(k,v);else if(t==='tier'){const c=TC[v];for(const q of[-1,1]){const p=loc(k,q*1.05,.25,1.4);fx.burst(p.x,p.y,p.z,9,6,[c,'#fff'],.35,.4,6)}if(me_){SFX.tier(v);buzz(12)}}
 else if(t==='wall'&&v>1.5){const p=loc(k,0,.5,0);W.T.at(k.s,m*(W.T.w(k.s)+SHOULDER-.3),o1);const n=Math.min(1,v/18);if(v>3)fx.burst(lerp(p.x,o1.x,.8),k.y+.6,lerp(p.z,o1.z,.8),4+14*n,9,['#ffe08a','#fff','#ff9a3a'],.4,.24,16);if(me_&&v>3){SFX.wall(n);shk=Math.max(shk,n*.5);buzz(20)}}}
const TC=['#fff','#38b6ff','#ff9a1f','#c94bff'],dustC=k=>'#ffffff';
let fovK=0,hurtT=0,assist=0;
const inp={st:0,dr:false,thr:1},asO={t:{}};
function sim(dt){const t=rt(),pre=t<0,TR=W.T;
 for(const k of karts){if(k.gone)continue;if(!ctl(k)){follow(k,dt);pickup(k,t,false);continue}k.net=null;
  if(pre){k.vx=k.vz=0;const h=TR.h(k.s,k.d);k.y=k.H=h;for(let j=0;j<4;j++){const a=j<2?F.WB:-F.WB;k.wh[j]=TR.h(k.s+a,k.d+(j%2?F.TW:-F.TW))}k.pitch=damp(k.pitch,(TR.h(k.s+1.3,k.d)-TR.h(k.s-1.3,k.d))/2.6,9,dt);k.roll=damp(k.roll,TR.B[k.i],9,dt);k.hb=Math.sin(t*46+k.slot)*.012;continue}
  if(k.launch===undefined||k.launch!==cur.n){k.launch=cur.n;const g=k===mine?(goT&&goT>-1.15?1:0):Math.random()<.35;if(g){k.boost=1.1;if(k===mine){say(tr_('perfect'));boostFx(k,2)}}}
  let I;if(k===mine&&k.fin===null){readInput(dt);I=opt.asi?F.assist(k,TR,inp,asO):inp}
  else{const O=order();k.laneT-=dt;if(k.laneT<0){k.laneT=2+Math.random()*3;k.lane=(Math.random()-.5)*8;const nb=TR.boxes.find(b=>{const q=TR.wd(b.s,k.s);return q>8&&q<70});if(nb&&!k.item)k.lane=[-5.4,-1.8,1.8,5.4][Math.random()*4|0]}
   k.inp.avoid=undefined;for(const h of hazs){const q=TR.wd(h.s,k.s);if(q>3&&q<26&&Math.abs(h.d-k.d)<2.6)k.inp.avoid=k.d+(k.d>h.d?3.4:-3.4)}for(const p of TR.obs){const q=TR.wd(p.s,k.s);if(q>3&&q<30){W.obsAt(p,t+q/40,ob);if(ob.on>.5&&Math.abs(ob.d-k.d)<3&&(cur.sd+k.slot+(p.s|0))%4)k.inp.avoid=k.d+(k.d>ob.d?3.6:-3.6)}}
   F.drive(k,TR,k.inp,dt,k===mine?1:[.3,(k.slot+cur.sd)%2?.7:.3,1][cur.nv]);I=k.inp;if(k.fin!==null){I.thr=.55}
   // goma elástica suave respecto al mejor humano
   if(k.bot){const h=O.find(q=>!q.bot);if(h){const g=h.prog-k.prog+((k.slot*3+cur.sd)%7-[5,3.4,1.2][cur.nv])*[9,10,16][cur.nv];k.draft=clamp(g/(g<0?[8,9,40][cur.nv]:70),-[4.4,3.8,1.4][cur.nv],[.4,1.1,1.6][cur.nv])}if(k.fin===null&&!k.gnd&&k.air>.25&&!k.trick&&(k.slot+cur.sd)%3)F.hop(k,(a,b,c)=>kev(k,a,b,c))}
   if(k.item&&k.rul<=0&&k.fin===null&&k.bot){k.useT-=dt;if(k.useT<0){const r=O.indexOf(k);let u=true;if(k.item==='can'){const a=O[r-1];u=a&&a.prog-k.prog<60}if(k.item==='chi'){const a=O[r+1];u=a&&k.prog-a.prog<30}if(k.item==='pil')u=Math.abs(TR.k(k.s+15))<.013;if(u)useItem(k)}}}
  if(k!==mine||k.fin!==null){}else{// rebufo
   let dq=0;for(const o of karts)if(o!==k&&!o.gone){const q=TR.wd(o.s,k.s);if(q>3&&q<17&&Math.abs(o.d-k.d)<1.7)dq=1}k.dT=clamp((k.dT||0)+(dq?dt:-dt*1.5),0,1.4);k.draft=dq?1.2:0;if(k.dT>=1.4){k.dT=0;k.boost=Math.max(k.boost,.9);say(tr_('slip'));boostFx(k,1)}}
  const ev=(a,b,c)=>kev(k,a,b,c);F.step(k,I,TR,W.env,dt,ev);
  // turbos del suelo
  if(k.gnd)for(const p of TR.pads)if(Math.abs(TR.wd(k.s,p.s))<2.4&&Math.abs(k.d-p.d)<2.3){if(k.boost<.5)boostFx(k,1);k.boost=Math.max(k.boost,.95);break}
  if(k.fin===null)hitTest(k,t);pickup(k,t,true);
  if(k.rul>0){k.rul-=dt;if(k.rul<=0){[k.item,k.n]=pick(k);k.useT=1+Math.random()*3;if(k===mine)SFX.got()}}
  const lap=Math.floor(k.prog/TR.L)+1;if(lap>k.lap){k.lap=lap;if(k===mine&&k.fin===null&&lap>1&&lap<=LAPS){SFX.lap();say(lap===LAPS?tr_('last'):tr_('lapN',lap))}}
  if(k.fin===null&&k.prog>=LAPS*TR.L){k.fin=+t.toFixed(2);if(k===mine)finish();else feed(tr_('finished',k.name))}}
 // choques
 if(!pre)for(let i=0;i<karts.length;i++)for(let j=i+1;j<karts.length;j++){const a=karts[i],b=karts[j];if(a.gone||b.gone)continue;const ca=ctl(a),cb=ctl(b);if(!ca&&!cb)continue;F.collide(a,b,ca?.5:0,cb?.5:0,(v,_a,_b,x,z)=>{if((a===mine||b===mine)&&v>1.2){const n=Math.min(1,v/12);SFX.bump(n);shk=Math.max(shk,n*.3);fx.burst(x,a.y+.7,z,5+8*n,7,['#fff','#ffe08a'],.3,.22,14);buzz(12)}})}
 for(let i=projs.length;i--;){const p=projs[i];p.s+=66*dt;p.t-=dt;const tg=by(p.tgt),TRk=TR;let g=p.d*.98;if(tg){const q=tg.prog-p.s;if(q>0&&q<60)g=tg.d}p.d+=clamp(g-p.d,-12*dt,12*dt);p.y+=p.vy*dt;p.vy-=34*dt;if(p.y<0){p.y=0;p.vy=6.5}if(p.t<0){scene.remove(p.m);projs.splice(i,1)}}
 for(let i=birds.length;i--;){const b=birds[i];b.t+=dt;if(b.t>1.1&&!b.hit){b.hit=true;if(ctl(b.k)&&b.k.fin===null){if(b.k.shield>0){b.k.shield=0;if(b.k===mine){SFX.shield();say(tr_('saved'))}}else{b.k.slow=2.2;if(b.k===mine){SFX.hit();const n=by(b.by);say(n?tr_('inkBy',n.name):tr_('ink'));$('splat').className='s';setTimeout(()=>$('splat').className='',1900)}}}}if(b.t>2.3){scene.remove(b.m);birds.splice(i,1)}}
 props(dt,TR)}
const ob={},o2={};
function pickup(k,t,own){const TR=W.T;if(!k.gnd&&k.y-k.H>2.4)return;for(const b of TR.boxes)if(t-b.off>3.5&&Math.abs(TR.wd(k.s,b.s))<1.9&&Math.abs(k.d-b.d)<1.75){b.off=t;{const c=bcol(TR.boxes.indexOf(b));fx.burst(b.x,b.y+1.4,b.z,16,9,[c,'#fff','#ffd21f'],.55,.5,9);fx.burst(b.x,b.y+1.4,b.z,9,7,[c,'#35c8ff','#ff4f8a','#ffd21f','#7dff5a'],.9,.3,12,fx.S)}if(own&&!k.item&&k.rul<=0){k.rul=k===mine?1:.8;if(k===mine)SFX.box()}}
 if(own&&k.fin===null)for(const c of TR.coins)if(t-c.off>12&&Math.abs(TR.wd(k.s,c.s))<1.5&&Math.abs(k.d-c.d)<1.5){c.off=t;if(k.coins<10)k.coins++;if(k===mine){SFX.coin(k.coins);fx.burst(c.x,c.y+.9,c.z,6,4,['#ffd21f','#fff3a0'],.35,.3,5)}}}
function hitTest(k,t){if(k.inv>0||k.stun>0)return;const TR=W.T,hi=k.y-k.H;for(const p of projs)if(p.own!==k.id||p.t<4.2)if(Math.abs(p.s-k.prog)<2.3&&Math.abs(p.d-k.d)<1.8&&hi<2.2){hurt(k,p,'s');return}
 for(const h of hazs)if((h.own!==k.id||t-h.t>.6)&&Math.abs(TR.wd(h.s,k.s))<1.7&&Math.abs(h.d-k.d)<1.7&&hi<.7){hurt(k,h,'c');return}
 for(const p of TR.obs){if(Math.abs(TR.wd(p.s,k.s))>2.4)continue;W.obsAt(p,t,ob);if(ob.on>.5&&Math.abs(ob.d-k.d)<2.1&&hi<2)if(k.boost>0&&k.shield<=0&&k===mine&&0){}else{hurt(k,null,'o');return}}}
// conos, ruedas y balones: cuerpos simples con giro y rebote
const cA=new T.Vector3;function props(dt,TR){const dm=new Set;for(const p of W.props){if(!p.on){for(const k of karts){if(k.gone||k.sp<4)continue;const dx=p.x-k.x,dz=p.z-k.z;if(dx*dx+dz*dz<2.9&&Math.abs(p.y-k.y)<1.5){const s=k.sp,l=Math.hypot(dx,dz)||1,m=[.62,.5,.95][p.k];p.on=true;p.t=0;p.vx=k.vx*m+dx/l*4;p.vz=k.vz*m+dz/l*4;p.vy=4+s*.16*(p.k===2?1.4:1);p.w=[(Math.random()-.5)*16,(Math.random()-.5)*10,(Math.random()-.5)*16];if(ctl(k)){const f=[.985,.95,.99][p.k];k.vx*=f;k.vz*=f}if(k===mine){SFX.prop();shk=Math.max(shk,.1)}break}}if(!p.on)continue}
  p.t+=dt;p.vy-=25*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;const h=W.H(p.x,p.z);let g=h;if(p.k!==9){TR.loc(p.x,p.z,TR.idx(p.s),o1,26);if(Math.abs(o1.d)<TR.w(o1.s)+4)g=TR.h(o1.s,o1.d)}if(p.y<g){p.y=g;if(p.vy<-1)p.vy*=-[.35,.3,.72][p.k];const f=Math.exp(-[3,3,.7][p.k]*dt);p.vx*=f;p.vz*=f;p.w=p.w.map(x=>x*Math.exp(-3*dt))}
  const a=Math.hypot(...p.w);if(a>.05){cA.set(...p.w).divideScalar(a);p.q.premultiply(q1.setFromAxisAngle(cA,a*dt))}if(p.t>9){p.on=false;p.x=p.h[0];p.y=p.h[1];p.z=p.h[2];p.q.identity()}p.m.setMatrixAt(p.i,M.compose(v1.set(p.x,p.y,p.z),p.q,v2.set(1,1,1)));dm.add(p.m)}for(const m of dm)m.instanceMatrix.needsUpdate=true}
function finish(){if(drN>2)store.set('dt',2);hudShow(false);const p=order().indexOf(mine)+1;SFX.win();confetti=4;say(p===1?tr_('win'):tr_('place',ord(p)));music(1);push(true);const n=cur.n;setTimeout(()=>{if(cur&&cur.n===n&&mine&&mine.fin!==null&&mode!=='lobby')showRes()},2100)}
function checkOver(){if(over||mode!=='race')return;const now=performance.now();for(const k of karts)if(!k.bot&&k!==mine)k.gone=k.fin===null&&now-(k.seen||0)>(net&&net.peers.has(k.id)?12000:1600);
 const h=karts.filter(k=>!k.bot&&!k.gone),f=h.filter(k=>k.fin!==null),first=f.length?Math.min(...f.map(k=>k.fin)):null;if(h.length===f.length||(first!==null&&rt()>first+35)||rt()>420){over=true;if(mine.fin!==null){me.pts+=PTS[order().indexOf(mine)]||0}const n=cur.n;setTimeout(()=>{if(cur&&cur.n===n&&mode==='race'){mode='results';if(net)net.set({st:'lobby',pts:me.pts,tv:me.tr,r:null,b:null,k:null,e:null,fin:null});showRes()}},mine.fin!==null?2300:200)}}
// ---------- interfaz ----------
const fmt=t=>(t/60|0)+':'+(t%60).toFixed(2).padStart(5,'0');let resK='',msgT;
function say(t){const m=$('msg');m.textContent=t;m.className='f o';void m.offsetWidth;m.className='f o s'}
function hudShow(v){relIn();for(const e of['dr','it','map','quit','inf','tm','pos'])$(e).hidden=!v;$('arr').hidden=!v}
function showRes(){$('res').hidden=false;$('hud').hidden=true;resK='';drawRes()}
function drawRes(){const O=order(),w=!over||mode!=='results'||busy(),key=O.map(k=>k.id+k.fin).join()+w+me.pts;if(key===resK)return;const first=!resK;resK=key;const p=O.indexOf(mine)+1;$('res').querySelector('h2').textContent=mine.fin===null?tr_('timeUp'):p===1?tr_('win'):tr_('ofN',ord(p),O.length);
 $('res').querySelector('ol').replaceChildren(...O.map((k,i)=>{const l=document.createElement('li');if(k===mine)l.className='me';l.style.animationDelay=first?i*.06+'s':'0s';if(!first)l.style.animation='none';const b=document.createElement('b');b.textContent=i+1;const im=new Image;im.src=thumbs[k.ch];im.alt='';const n=document.createElement('span');n.textContent=k.name;const t=document.createElement('span');t.textContent=k.fin!==null?fmt(k.fin):over?'—':tr_('racing');const e=document.createElement('em');e.textContent=k.fin!==null&&!k.bot?'+'+(PTS[i]||0):'';l.append(b,im,n,t,e);return l}));$('again').disabled=w;$('again').textContent=tr_(w?'wait':'again')}
const thumbs=[];function snap(w,h,s,c,bg,q=.9,ty='image/jpeg'){const cv=document.createElement('canvas');cv.width=w;cv.height=h;const b0=s.background;ren.setSize(w*2,h*2,false);if(bg)s.background=new T.Color(bg);c.aspect=w/h;c.updateProjectionMatrix();ren.render(s,c);s.background=b0;const x=cv.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(ren.domElement,0,0,w,h);return cv.toDataURL(ty,q)}
const CBG=['#ffd0c4','#c9f3ea','#ffe2b8','#cdeccb','#fff0b0','#e2d2ff','#ffd9e6','#d3e3f5'];
function mkThumbs(){const s=new T.Scene,c=new T.PerspectiveCamera(24,1,.1,50);s.environment=scene.environment;s.environmentIntensity=.6;const l=new T.DirectionalLight('#fff',2.2);l.position.set(-4,7,-5);s.add(l,new T.HemisphereLight('#fff','#c9b8e0',.8));
 for(let i=0;i<8;i++){const m=kartModel(i);m.rotation.y=.62;m.userData.sh.rotation.y=.62;m.userData.sh.position.y=.01;s.add(m,m.userData.sh);wheelsBegin();wheelsAdd(m);wheelsEnd();s.add(wheels);const z=[13,15,14.5,14,14,14,17.5,14.5][i];c.position.set(0,z*.33,-z);c.lookAt(0,[1,1.4,1.3,.95,1.1,1.15,2.05,1.15][i],0);thumbs.push(snap(120,120,s,c,CBG[i],.88));freeModel(m)}scene.add(wheels);wheels.count=0;size()}
let lobM=null,lobK=-1,lobT=0;
function lobby(){mode='lobby';clearRace();cur=null;$('lob').hidden=false;$('hud').hidden=$('res').hidden=true;hello();lobK=-1;music(1);ui()}
let trT=0;function ui(){if(mode!=='lobby')return;const v=votes(),ps=peers();
 [...$('trk').children].forEach((b,i)=>{b.setAttribute('aria-pressed',i===me.tr);let e=b.querySelector('em');if(ps.length&&v[i]){if(!e)b.append(e=document.createElement('em'));e.textContent=tr_(v[i]>1?'votes':'vote',v[i])}else if(e)e.remove()});[...$('hero').children].forEach((b,i)=>b.setAttribute('aria-pressed',i===me.ch));
 $('nm').firstChild.textContent=me.name;$('cn').innerHTML='<b>'+CHARS[me.ch][0]+'</b>'+tr_('c'+me.ch);$('net').className=net&&net.up?'on':'';if(performance.now()>hold)$('net').lastChild.textContent=net&&net.up?(ps.length?tr_('inRoom',ps.length+1)+' · '+net.code:tr_('room',net.code)):tr_('connecting');
 $('ppl').replaceChildren(...(ps.length?[{d:{n:me.name+' ('+tr_('you')+')',c:me.ch,pts:me.pts}},...ps]:[]).slice(0,6).map(p=>{const c=document.createElement('div');c.className='chip';const i=new Image;i.src=thumbs[CHARS[p.d.c]?p.d.c:0];i.alt='';const s=document.createElement('span');s.textContent=typeof p.d.n==='string'?p.d.n.slice(0,20):'';const e=document.createElement('em');e.textContent=num(p.d.pts)||'';c.append(i,s,e);return c}));
 const b=busy();$('start').disabled=b;$('start').textContent=b?tr_('busy'):ps.length?tr_('goN',ps.length+1):tr_('go')}
function lobbyKart(){if(lobK===me.ch)return;if(lobM)freeModel(lobM);lobM=null;if(mode!=='lobby'){lobK=-1;return}lobK=me.ch;lobM=kartModel(me.ch);scene.add(lobM,lobM.userData.sh);lobT=0}
const say2=t=>{const e=$('net').lastChild;e.textContent=t;hold=performance.now()+2200};let hold=0;
function relang(c){setLang(c);[...$('lg').children].forEach(b=>b.setAttribute('aria-pressed',b.lang===c));$('flg').innerHTML=FLAGS[c];lpK='';drK='';lastP=0;resK='';ui()}
function bind(){const tap=(e,f)=>e.addEventListener('click',()=>{unlock();SFX.ui();f()});
 TRACKS.forEach((t,i)=>{const b=document.createElement('button');b.id='tr'+i;b.innerHTML=`<img src="t-${t.id}.jpg?v=${__V__}" alt="" decoding="async"><span><b data-i="t_${t.id}"></b><small data-i="g_${t.id}"></small></span>`;tap(b,()=>{me.tr=i;store.set('tr',i);hello();ui();clearTimeout(trT);trT=setTimeout(()=>{if(mode==='lobby'){setWorld(i);lobT=0}},220)});$('trk').append(b)});
 CHARS.forEach((c,i)=>{const b=document.createElement('button');b.setAttribute('aria-label',c[0]);const m=new Image;m.src=thumbs[i];m.alt='';b.append(m);tap(b,()=>{me.ch=i;store.set('ch',i);hello();ui()});$('hero').append(b)});
 tap($('start'),()=>{fs();launch()});tap($('again'),()=>launch());tap($('back'),lobby);tap($('nm'),()=>{const n=prompt(tr_('askName'),me.name);if(n!==null&&n.trim()){me.name=clean(n);store.set('name',me.name);hello();ui()}});
 tap($('inv'),async()=>{if(!net)return;const url=WEB+'#'+net.code,x={title:NAME,text:tr_('share',net.code),url};if(share(x))return;if(navigator.share){try{await navigator.share(x);return}catch(e){if(e.name==='AbortError')return}}try{await navigator.clipboard.writeText(url);$('inv').textContent=tr_('copied')}catch{prompt(x.text,url)}setTimeout(()=>$('inv').textContent=tr_('invite'),2400)});
 tap($('net'),()=>{if(!net)return;const c=prompt(tr_('askCode',net.code),'');if(c===null||!c.trim())return;const q=(c.toUpperCase().match(/[A-Z0-9]{8}$/)||[])[0];if(!q){say2(tr_('badCode'));return}if(q!==net.code)location.hash=q});
 LANGS.forEach(([c,n])=>{const b=document.createElement('button');b.innerHTML=FLAGS[c]+'<span>'+n+'</span>';b.setAttribute('aria-label',n);b.lang=c;tap(b,()=>{store.set('lang',c);relang(c)});$('lg').append(b)});relang(lang());
 const sI=()=>{$('snd').innerHTML='<svg viewBox="0 0 24 24"><path d="M4 9.500v5h4l5 4.500V5L8 9.500z" fill="currentColor"/>'+(sound?'<path d="M16.500 8.500a5 5 0 0 1 0 7M19 6a8.500 8.500 0 0 1 0 12"/>':'<path d="m16.500 9.500 5 5M21.500 9.500l-5 5"/>')+'</svg>';$('snd').setAttribute('aria-pressed',sound)};sI();tap($('snd'),()=>{sound=!sound;store.set('snd',sound?1:0);setSound(sound);sI()});
 const segs=()=>{$('hud').className=opt.vol?'vb':'vs';document.querySelectorAll('.seg[data-k] button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.v===opt[b.parentNode.dataset.k]))};segs();document.querySelectorAll('.seg[data-k] button').forEach(b=>tap(b,()=>{const k=b.parentNode.dataset.k;opt[k]=+b.dataset.v;store.set(k,opt[k]);segs()}));for(const q of['cog','flg'])tap($(q),()=>$('set').hidden=false);tap($('setx'),()=>$('set').hidden=true);
 let qt=0;$('quit').addEventListener('click',()=>{if(performance.now()-qt<2500){$('quit').textContent=tr_('quit');lobby()}else{qt=performance.now();$('quit').textContent=tr_('sure');setTimeout(()=>$('quit').textContent=tr_('quit'),2500)}});controls()}
function fs(){if(matchMedia('(pointer:coarse)').matches&&document.documentElement.requestFullscreen&&!document.fullscreenElement)document.documentElement.requestFullscreen().then(()=>screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape')).catch(()=>{})}
// ---------- mandos ----------
const keys={},tL=new Map,drP=new Set;let ax=0,side=0,slI=null,slC=0,slV=0;let goT=0,drWas=false;
function drDown(){if(mode!=='race'||!mine)return;const t=rt();if(t<0){goT=goT||t;return}if(mine.fin===null)F.hop(mine,(a,b,c)=>kev(mine,a,b,c))}
function controls(){const zl=$('zl'),zr=$('zr'),cap=(z,e)=>{try{z.setPointerCapture(e.pointerId)}catch{}};
 // slider: tocar la barra gira según el punto tocado; tocar fuera la trae al dedo. Si el dedo se pasa del tope, la barra lo acompaña y volver es inmediato
 const sl=$('sl'),kn=sl.firstElementChild;let home=0,R=60;
 const slM=x=>{if(x>slC+R)slC=x-R;else if(x<slC-R)slC=x+R;const v=(x-slC)/R,a=Math.min(1,Math.max(0,Math.abs(v)-.06)/.82);slV=Math.sign(v)*a;sl.style.transform=`translateX(${(slC-home).toFixed(1)}px)`;kn.style.transform=`translateX(${(x-slC).toFixed(1)}px)`};
 const slD=e=>{const x=toApp(e)[0],w=sl.offsetWidth;home=sl.offsetLeft+w/2;R=(w-kn.offsetWidth)/2-3;slI=e.pointerId;slC=Math.abs(x-home)<=w/2?home:x;sl.className='a';slM(x)};
 slU=()=>{slI=null;slV=0;sl.className='';sl.style.transform=kn.style.transform=''};
 // cada dedo decide por el lado de la línea central en que está; manda el último en llegar y se puede deslizar de un botón a otro
 const upd=()=>{const v=[...tL.values()].pop();side=v===undefined?0:v<arX()?-1:1};
 zl.addEventListener('pointerdown',e=>{e.preventDefault();unlock();if(!opt.vol){slD(e);cap(zl,e);return}tL.delete(e.pointerId);tL.set(e.pointerId,toApp(e)[0]);cap(zl,e);upd()});
 zl.addEventListener('pointermove',e=>{if(e.pointerId===slI)slM(toApp(e)[0]);else if(tL.has(e.pointerId)){tL.set(e.pointerId,toApp(e)[0]);upd()}});
 const up=e=>{if(e.pointerId===slI)slU();tL.delete(e.pointerId);drP.delete(e.pointerId);upd()};for(const n of['pointerup','pointercancel','lostpointercapture'])for(const z of[zl,zr])z.addEventListener(n,up);
 zr.addEventListener('pointerdown',e=>{e.preventDefault();unlock();drP.add(e.pointerId);cap(zr,e);drDown()});
 // iOS a veces no avisa de que un dedo se ha levantado: se contrasta con los dedos que hay de verdad en la pantalla
 const sync=e=>{const n=z=>[...e.touches].some(t=>t.target===z);if(!n(zr))drP.clear();if(!n(zl)){tL.clear();if(slI!==null)slU();upd()}};for(const n of['touchend','touchcancel'])addEventListener(n,sync,{capture:true,passive:true});
 relIn=()=>{for(const k in keys)keys[k]=false;drP.clear();tL.clear();side=0;ax=0;slU()};document.addEventListener('visibilitychange',relIn);addEventListener('pagehide',relIn);
 $('it').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();unlock();if(mine)useItem(mine)});
 const K={ArrowLeft:'l',a:'l',ArrowRight:'r',d:'r',' ':'d',Shift:'d',e:'i',Enter:'i',ArrowUp:'i'};addEventListener('keydown',e=>{unlock();const k=K[e.key]||K[e.key.toLowerCase()];if(mode!=='race'||!k||$('hud').hidden)return;e.preventDefault();if(k==='i'){if(!e.repeat&&mine)useItem(mine);return}if(!keys[k]&&k==='d')drDown();keys[k]=true});addEventListener('keyup',e=>{const k=K[e.key]||K[e.key.toLowerCase()];if(k)keys[k]=false});addEventListener('blur',()=>relIn());
 for(const n of['gesturestart','contextmenu','dblclick'])document.addEventListener(n,e=>e.preventDefault());document.addEventListener('touchmove',e=>e.preventDefault(),{passive:false})}
let slU=()=>{},relIn=()=>{};let arC=0,arW=0;const arX=()=>{if(arW!==AW){const a=$('arr'),c=a.children;if(!a.offsetWidth)return AW*.19;arW=AW;arC=a.offsetLeft+(c[0].offsetLeft+c[0].offsetWidth+c[1].offsetLeft)/2}return arC};
// toque corto = corrección; mantener = giro a fondo en un tercio de segundo
function readInput(dt){const s=(keys.r?1:0)-(keys.l?1:0)||side;ax=F.press(ax,s,dt);inp.st=slI!==null&&!s?Math.sign(slV)*Math.abs(slV)**(mine.dr||inp.dr?1.1:1.35):ax;inp.dr=drP.size>0||!!keys.d;if(__TEST__&&window.__bot){F.drive(mine,W.T,mine.inp,0,1);inp.st=mine.inp.st;inp.dr=mine.inp.dr}if(__TEST__&&window.__hum)window.__hum(mine,W.T,inp)}
// ---------- dibujo ----------
const MC=$('map').getContext('2d');let mapP=null,mapT=null,mapB=null;
function mapPath(){const t=W.T;let a=1e9,b=-1e9,c=1e9,d=-1e9;for(let i=0;i<t.N;i++){a=Math.min(a,t.X[i]);b=Math.max(b,t.X[i]);c=Math.min(c,t.Z[i]);d=Math.max(d,t.Z[i])}const s=214/Math.max(b-a,d-c);mapT=[s,126-(a+b)/2*s,126-(c+d)/2*s];mapP=new Path2D;for(let i=0;i<t.N;i+=5){const x=t.X[i]*s+mapT[1],y=t.Z[i]*s+mapT[2];i?mapP.lineTo(x,y):mapP.moveTo(x,y)}mapP.closePath();mapB=mapB||document.createElement('canvas');mapB.width=mapB.height=252;const c_=mapB.getContext('2d');c_.lineJoin='round';c_.strokeStyle='#17161c';c_.lineWidth=20;c_.stroke(mapP);c_.strokeStyle='#fff';c_.lineWidth=11;c_.stroke(mapP);c_.fillStyle='#f0231d';c_.fillRect(t.X[0]*s+mapT[1]-10,t.Z[0]*s+mapT[2]-3,20,6)}
function drawMap(){const c=MC;c.clearRect(0,0,252,252);c.drawImage(mapB,0,0);const[s,x,y]=mapT;for(const k of order().reverse()){const r=k===mine?13:9;c.beginPath();c.arc(k.x*s+x,k.z*s+y,r,0,7);c.fillStyle=CHARS[k.ch][1];c.fill();c.lineWidth=k===mine?4.5:2.5;c.strokeStyle=k===mine?'#fff':'#17161c';c.stroke()}}
function pose(k,m,dt,t){const u=m.userData;const cd=k===mine||mode!=='race'?99:cam.position.distanceTo(k.m.position);m.visible=!k.gone&&cd>5.7;u.sh.visible=!k.gone;if(k.gone)return;k.spin=k.stun>0?damp(k.spin,0,3.4,dt):damp(k.spin,0,12,dt);const tk=k.trick?(k.tk=(k.tk||0)+dt*11,Math.min(6.283,k.tk)):(k.tk=0);
 // el morro mira por dentro de la curva durante el derrape
 m.position.set(k.x,k.y,k.z);m.rotation.set(0,k.yaw+k.vo,0);u.b.position.y=k.hb*.75;e1.set(k.pitch,k.spin+tk,k.roll+(k.dr?k.dr*.05:0),'YXZ');u.b.quaternion.setFromEuler(e1);
 const sq=clamp(1+k.hb*.35,.86,1.1);u.b.scale.set(1/Math.sqrt(sq),sq,1/Math.sqrt(sq));
 u.wa-=k.vf*dt/.5;const pa=k.pitch,ro=k.roll;u.wh.forEach((w,i)=>{const f=i<2,s=i%2?1:-1,z=f?-F.WB:F.WB,ch=k.y+ (f?1:-1)*F.WB*pa+s*F.TW*ro,q=k.gnd?clamp(k.wh[i]-ch,-.25,.3):-.16;w.position.y=damp(w.position.y,w.userData.y0+q+(f?1:-1)*F.WB*pa+s*F.TW*ro,28,dt);w.rotation.set(0,(f?-k.st*(k.dr?-.1:.42)+(k.dr?k.dr*-.0:0):0)+k.spin+tk,ro*.8,'YXZ');if(k.spin>.05||tk){const c=Math.cos(k.spin+tk),n=Math.sin(k.spin+tk),x0=s*(f?1.02:1.06),z0=f?-1.32:1.32;w.position.x=x0*c+z0*n;w.position.z=-x0*n+z0*c}else{w.position.x=s*(f?1.02:1.06);w.position.z=f?-1.32:1.32}w.userData.w.rotation.x=u.wa*(f?1.15:1)});
 u.key.rotation.z-=dt*(1.5+k.vf*.16+(k.boost>0?14:0));
 const bo=k.boost>0;for(const f of u.fl){f.visible=bo;f.scale.set(1.2,1.2,.8+Math.random()*.6)}u.gl.visible=!!k.glide;if(k.glide)u.gl.rotation.set(-.04,0,Math.sin(t*3+k.ch)*.05-k.st*.14);u.sd.visible=k.shield>0;
 {const a=wrapA(k.yaw-W.T.A[k.i]),c=Math.cos(a),n=Math.sin(a),S=W.T.S[k.i],B=W.T.B[k.i],q=clamp(1-(k.y-k.H)*.09,.35,1);u.sh.position.set(k.x,k.H+.05,k.z);u.sh.rotation.set(S*c-B*n,k.yaw,B*c+S*n,'YXZ');u.sh.scale.set(q,1,q)}{const v=!(k.inv>0&&k.stun<=0&&k.shield<=0&&Math.sin(t*30)<-.55);u.b.visible=v;for(const w of u.wh)w.visible=v}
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
   cs.l.set(k.x-sx*8,cs.y+1.15+cs.up,k.z-cx*8);const w=1/(1+0);roll=clamp(k.w*k.sp*.00085,-.05,.05)*(calm?0:1)+TR.B[k.i]*.3;fov=58+clamp((k.sp-20)*.4,0,9)+fovK*(calm?3:13);
   if(shk>0&&!calm){const s=shk*.42;cam.position.x+=fx.rnd(s);cam.position.y+=fx.rnd(s);cam.position.z+=fx.rnd(s);roll+=fx.rnd(s*.05)}cs.roll=damp(cs.roll,roll,5,dt);cam.up.set(0,1,0);cam.lookAt(cs.l);cam.rotateZ(cs.roll)}}
 cs.fov=damp(cs.fov,fov,cs.init?9:30,dt);if(AW/AH<1.6)fov+=6;cam.fov=cs.fov;cam.updateProjectionMatrix();cam.updateMatrixWorld()}
// calidad adaptativa. Si bajar resolución no ayuda y seguimos clavados a 30, es el modo de bajo consumo: se devuelve la nitidez
let cap30=false,warm=0,ref=0;function tune(dt){if(__TEST__&&window.__q!==undefined||cap30||mode!=='race'||rt()<0){lowN=0;return}ema=lerp(ema,dt,.05);warm+=dt;if(warm<1.2)return;if(ema>1/50)lowN+=dt;else lowN=Math.max(0,lowN-dt*2);
 if(lowN>1.3){if(ql>=2&&ema>.0315&&ema<.0355&&ref>.0315&&ref<.0355){cap30=true;quality(0);$('tip').textContent=tr_('tip30');setTimeout(()=>$('tip').textContent='',6000);return}if(ql<Q.length-1){if(!ql)ref=ema;lowN=0;warm=0;ema=.016;quality(ql+1)}}}
let tmK=-1,chK=-1,drK='',sdK=9,last=0,lastC=9,lastIt='x',lastP=0,mapN=0,ema=.016,lowN=0,fwT=2,chk=0,lpK='',ldots=[];
function frame(now){requestAnimationFrame(frame);let dt=Math.min(.09,(now-last)/1000||.016);last=now;if(mode==='load'||document.hidden)return;
 tune(dt);
 const t=now/1000;U.t.value=t%3600;for(const u of FXU)u.value=t%100;const live=mode==='race'||mode==='results';
 if(live&&mine){const n=Math.max(1,Math.ceil(dt/(1/120)));if(mode==='race'||mode==='results')for(let i=0;i<n;i++)sim(dt/n);wheelsBegin();for(const k of karts){pose(k,k.m,dt,t);wheelsAdd(k.m);trail(k,dt)}wheelsEnd()}
 lobbyKart();if(lobM){lobT+=dt;TRlob(dt,t);wheelsBegin();wheelsAdd(lobM);wheelsEnd()}
 world(dt,t,live);camera(dt,t);shk=Math.max(0,shk-dt*1.7);hurtT=Math.max(0,hurtT-dt*1.6);
 if(confetti>0&&mine){confetti-=dt;for(let i=0;i<3;i++)fx.S.add(mine.x+fx.rnd(6),mine.y+7+Math.random()*2,mine.z+fx.rnd(6),fx.rnd(2),-1,fx.rnd(2),['#ffd21f','#ff4f8a','#35c8ff','#7dff5a','#fff'][Math.random()*5|0],2.6,.2,2.4,0,.8)}
 fx.step(dt);fx.height(ren.domElement.height,cam.fov);const sk=calm||mode!=='race'?0:clamp(fovK,0,1);spd.visible=sk>.08;spd.material.uniforms.k.value=sk;if(!(__TEST__&&window.__nr))ren.render(scene,cam);
 if(live&&mine){hud(t,dt);const r=rt();engine(mode==='race',mine.fin===null?(r<0?12+Math.sin(t*7)*6*(goT?2:1):mine.sp):0,mine.dr&&mine.gnd?1:Math.abs(mine.slip)>.2&&mine.gnd?.6:0,mine.off,mine.boost>0,!mine.gnd);if(mode==='race'){push(false);chk-=dt;if(chk<0){chk=.25;checkOver()}}if(!$('res').hidden)drawRes()}else engine(false,0,0,0,0,0)}
function TRlob(dt,t){const TR=W.T,k=lobM.K||(lobM.K=F.newKart({ch:me.ch,m:lobM}));F.place(k,TR,-7,0);k.st=Math.sin(t*.9)*.45;for(let i=0;i<4;i++)k.wh[i]=k.y;k.hb=Math.sin(t*38)*.006-(lobT<.5?Math.sin(lobT*18)*.25*(1-lobT*2):0);pose(k,lobM,dt,t)}
function world(dt,t,live){const r=live?rt():t;for(const u of W.upd)u(t);
 const nm=live&&mine&&mine.lap>=LAPS?1:0;if(moodT!==nm){moodT=nm>moodT?Math.min(1,moodT+dt*.3):0;W.mood(smooth(0,1,moodT),sun,hemi)}
 W.T.boxes.forEach((b,i)=>{const u=live?r-b.off:9;W.boxM.set(i,b,u<0?1:u<.13?1+u*4.5:u<3.5?0:smooth(3.5,3.9,u)*(1+.3*Math.sin(clamp((u-3.5)/.7,0,1)*3.14)),t,cam.position)});W.boxM.flush();
 W.T.coins.forEach((b,i)=>{const s=live?smooth(12,12.4,r-b.off):1;e1.set(0,t*3.2+i*.4,0);W.coinM.setMatrixAt(i,M.compose(v1.set(b.x,b.y+.95,b.z),q1.setFromEuler(e1),v2.setScalar(s||.0001)))});W.coinM.instanceMatrix.needsUpdate=true;
 for(const p of W.T.obs){W.obsAt(p,Math.max(0,r),ob);p.m.visible=ob.on>.02;put(p.sh,ob.s,ob.d,.05,0);p.sh.visible=p.m.visible;p.sh.scale.setScalar(Math.max(.01,ob.on));put(p.m,ob.s,ob.d,ob.y,0);p.m.scale.setScalar(Math.max(.01,ob.on));if(W.roll)p.m.rotation.z=-ob.a;else{p.m.rotation.y+=W.oi===0?t*11:Math.PI-ob.v*.9*(W.oi===2?.5:1);p.m.rotation.z=Math.sin(t*(W.oi===0?3:9)+p.ph)*.1}}
 for(const p of projs){put(p.m,p.s,p.d,1.05+p.y,0);p.r-=dt*13;p.m.rotation.x+=p.r;if(Math.random()<.7)fx.L.add(p.m.position.x,p.m.position.y,p.m.position.z,fx.rnd(1),1,fx.rnd(1),'#7fd8ff',.35,.4)}for(const h of hazs)h.m.scale.setScalar(damp(h.m.scale.x,1,9,dt));
 for(const b of birds){const k=b.k,u=b.t<1.1?1-b.t/1.1:(b.t-1.1)/1.2;loc(k,Math.sin(b.t*3)*2,3+u*13,-u*(b.t<1.1?-16:22));b.m.position.copy(v3);b.m.rotation.set(b.t<.8?0:2.6*Math.min(1,(b.t-.8)*3),k.yaw,Math.sin(t*9)*.2);if(b.t>.95&&b.t<1.3)fx.S.add(v3.x,v3.y,v3.z,fx.rnd(2),-6,fx.rnd(2),'#1b2a7a',.5,.6,12)}
 if(!calm){const pm=W.b.amb==='pompas';if(Math.random()<dt*(pm?9:13)){v1.set(fx.rnd(18),fx.rnd(7)+2,-8-Math.random()*26).applyQuaternion(cam.quaternion).add(cam.position);if(pm)fx.S.add(v1.x,v1.y,v1.z,fx.rnd(.6),.9,fx.rnd(.6),Math.random()<.5?'#e8fbff':'#ffd9ec',2.6,.45,0,.05,0,.5);else fx.L.add(v1.x,v1.y,v1.z,fx.rnd(.4),fx.rnd(.3),fx.rnd(.4),'#fff0c0',2.4,.13,0,0,0,.6)}}
 const L=W.lights;if(L){const q=live?rt():9;L.forEach((m,i)=>m.color.set(q>=0&&q<4?'#1aff5a':q>-3+i&&q<0?'#ff2a1a':'#1a0808'))}}
function hud(t,dt){const k=mine,r=rt(),O=order(),p=O.indexOf(k)+1;
 if(r<0){const c=Math.ceil(-r);if(c<=3&&c!==lastC){lastC=c;bigN(c);SFX.c()}}else if(lastC!==0&&r<2){lastC=0;bigN(tr_('GO'));SFX.go();const nd=+store.get('dt',0);$('tip').textContent=nd<2?tr_('tipDrift'):'';if(nd<2)setTimeout(()=>$('tip').textContent='',7000);music(2)}
 if(k.fin!==null)return;if(p!==lastP){const el=$('pos');el.innerHTML=p+'<sup>'+sup(p)+'</sup>';el.className='f o'+(p===1?' p1':'');if(lastP&&p<lastP&&r>1){void el.offsetWidth;el.className+=' up'}lastP=p}
 const lp=tr_('lap')+' '+clamp(k.lap,1,LAPS)+'/'+LAPS+'|'+k.coins;if(lp!==lpK){lpK=lp;$('lap').textContent=lp.split('|')[0];$('co').innerHTML='<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="9" fill="#f0231d" stroke="#fff" stroke-width="2.500"/><circle cx="10" cy="10" r="4" fill="#ffd45a"/></svg> '+k.coins}
 const tk=Math.max(0,r)*10|0;if(tk!==tmK){tmK=tk;$('tm').textContent=fmt(tk/10).slice(0,-1)}if(k.lap>=LAPS&&r>3)music(3);
 const it=k.item?k.item:k.rul>0?IK[(t*13|0)%5]:'',ik=it+(k.rul>0)+k.n;if(ik!==lastIt){lastIt=ik;$('it').innerHTML=it?svg(it)+(k.rul<=0&&k.n>1?'<b class="f o">x'+k.n+'</b>':''):'';$('it').className=it&&k.rul<=0?'has':'';if(k.rul>0)SFX.roll()}
 const dt_=(k.dr?k.tier:0)+(drP.size>0||keys.d?' a':'');if(dt_!==drK){drK=dt_;const d=$('dr');d.dataset.t=dt_[0];d.className='pb'+(dt_.length>1?' a':'');d.firstElementChild.textContent=tr_(k.dr&&k.tier?'rel':'drift')}{const T0=[0,...F.TIERS],c=k.dr?k.tier>2?1:clamp((k.cg-T0[k.tier])/(T0[k.tier+1]-T0[k.tier]),0,1):0,q=Math.round(c*40)/40;if(q!==chK){chK=q;$('dr').style.setProperty('--c',q)}}const sd=(keys.r?1:0)-(keys.l?1:0)||side;if(sd!==sdK){sdK=sd;const a=$('arr').children;a[0].className=sd<0?'pb a':'pb';a[1].className=sd>0?'pb a':'pb'}
 if(++mapN%4===0)drawMap()}
function bigN(s){const e=document.createElement('span');e.textContent=s;$('big').replaceChildren(e);setTimeout(()=>e.remove(),900)}
addEventListener('pointerdown',unlock,true);
// ---------- arranque ----------
(async()=>{try{await Promise.race([Promise.all([document.fonts.load('40px "Bagel Fat One"'),document.fonts.load('900 14px Rubik')]),new Promise(r=>setTimeout(r,2500))])}catch{}
 size();quality(__TEST__&&window.__q!==undefined?Math.min(4,window.__q):0);await new Promise(r=>setTimeout(r,30));setWorld(me.tr);mkThumbs();bind();mode='lobby';
 try{net=connect(()=>{if(mode==='lobby')ui()});net.on=p=>{rx(p);if(mode==='lobby')ui()};myId=net.id}catch(e){console.warn(e)}
 lobby();$('load').style.opacity=0;setTimeout(()=>$('load').hidden=true,420);requestAnimationFrame(frame);setInterval(()=>{if(mode==='lobby')ui()},1500)})();
if(__TEST__)window.__ck={arX,setWorld,get me(){return mine},get W(){return W},get karts(){return karts},get mode(){return mode},rt,launch,useItem,lobby,ren,scene,cam,opt,F,order,me_:me,get net(){return net},get cur(){return cur},get projs(){return projs},get hazs(){return hazs},hurt,emit,snap,car(i){const s=new T.Scene,c=new T.PerspectiveCamera(24,1,.1,50);s.environment=scene.environment;s.environmentIntensity=.6;const l=new T.DirectionalLight('#fff',2.2);l.position.set(-4,7,-5);s.add(l,new T.HemisphereLight('#fff','#c9b8e0',.8));const m=kartModel(i);m.rotation.y=.62;m.userData.sh.rotation.y=.62;m.userData.sh.position.y=.01;s.add(m,m.userData.sh);wheelsBegin();wheelsAdd(m);wheelsEnd();s.add(wheels);c.position.set(0,5,-12.6);c.lookAt(0,.95,0);const d=snap(1024,1024,s,c,'#ffbe0b',1,'image/png');scene.add(wheels);return d},T,air(w,h,k=1,ry=1.2,rz=.98){const f=scene.fog,c=new T.PerspectiveCamera(50,1,3,2000),r=W.r;c.position.set(W.c[0],r*ry,W.c[1]+r*rz);c.lookAt(W.c[0],0,W.c[1]+r*.06);c.zoom=k;W.fog.far=4000;W.fog.near=1500;const d=snap(w,h,scene,c,null,.8);W.fog.near=W.b.fog[1];W.fog.far=W.b.fog[2];size();return d},draw(){ren.render(scene,cam)},get ql(){return ql},get side(){return side},wheelsBegin,wheelsEnd,inp,skip(s){t0-=s*1000}};
