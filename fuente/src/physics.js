// Física del kart en espacio de mundo: motor, agarre lateral con saturación, derrape con ángulo de deriva,
// suspensión de cuatro ruedas, saltos balísticos, muros y choques con impulso.
import{clamp,lerp,wrapA,damp}from'./util.js';
import{SHOULDER}from'./track.js';
export const G=27,VMAX=40,WB=1.32,TW=.98,RAD=1.3;
export const TIERS=[.5,1.1,1.9],BOOST=[.9,1.5,2.3],KICK=[6,9,12];
export function newKart(o){return Object.assign({x:0,y:0,z:0,vx:0,vy:0,vz:0,yaw:0,w:0,st:0,gnd:true,H:0,air:0,
 i:0,s:0,d:0,lap:0,prog:0, boost:0,stun:0,slow:0,inv:0,shield:0,coins:0,skill:1,
 dr:0,cg:0,tier:0,pd:false,ar:false,hp:0,ct:0,hopT:0,trick:0,glide:false,slip:0,vo:0,sp:0,vf:0,off:false,acc:0,
 hb:0,hv:0,pitch:0,pv:0,roll:0,rv:0,wh:[0,0,0,0],spin:0,stuck:0,draft:0},o)}
export function place(k,T,s,d){const o=T.at(s,d,{});k.x=o.x;k.z=o.z;k.y=k.H=o.y;k.yaw=o.a;k.i=T.idx(s);k.s=T.wrap(s);k.d=d;k.vx=k.vy=k.vz=k.w=0}
const q={},wq={};
// inp: {st:-1..1 (derecha +), dr:bool, thr:0..1, brk:bool}; ev(tipo,valor) recibe los sucesos
export function step(k,inp,T,env,dt,ev){
 const grip=env.grip||1,g0=G*(env.g||1),fx0=-Math.sin(k.yaw),fz0=-Math.cos(k.yaw);
 k.eg=env.g||1;const s0=k.s;T.loc(k.x,k.z,k.i,q);k.i=q.i;k.s=q.s;k.d=q.d;const mv=T.wd(k.s,s0);k.prog+=mv;
 const w=T.w(k.s),rx0=-fz0,rz0=fx0;
 // --- ruedas y suelo
 let H=0;const wh=k.wh;for(let n=0;n<4;n++){const a=n<2?WB:-WB,b=n%2?TW:-TW;T.loc(k.x+fx0*a+rx0*b,k.z+fz0*a+rz0*b,k.i,wq,4);wh[n]=T.h(wq.s,wq.d);if(k.off)wh[n]+=Math.sin(k.x*1.9+n*2)*Math.cos(k.z*1.7+n)*.09;H+=wh[n]/4}
 const pg=(wh[0]+wh[1]-wh[2]-wh[3])/(4*WB),rg=(wh[1]+wh[3]-wh[0]-wh[2])/(4*TW);
 let gv=(H-k.H)/dt;k.H=H;gv=clamp(gv,-60,13);
 k.vy-=g0*(k.glide&&k.vy<0?.36:1)*dt;if(k.glide&&k.vy<-7)k.vy=-7;
 const gap=k.y-H;if(k.gnd&&gap<.3&&gap>-.5&&k.vy-gv<3.2&&k.hopT<=0)k.vy=Math.min(k.vy,gv-.01); // pega el kart a las ondulaciones suaves
 k.y+=k.vy*dt;k.hopT-=dt;
 if(k.y<=H){const imp=gv-k.vy;if(!k.gnd){if(imp>2.5)ev('land',imp);k.hv-=Math.min(9,imp*.62);if(k.trick>0){k.boost=Math.max(k.boost,1);ev('trick')}k.trick=0;k.glide=false}
  k.y=H;k.vy=gv;k.gnd=true;k.air=0;if(k.rel){k.boost=Math.max(k.boost,BOOST[k.rel-1]);k.vx-=Math.sin(k.yaw)*KICK[k.rel-1];k.vz-=Math.cos(k.yaw)*KICK[k.rel-1];ev('turbo',k.rel);k.rel=0}}else if(gap>.12||k.hopT>0){if(k.gnd&&k.hopT<=0)ev('jump',k.vy);k.gnd=false;k.air+=dt;if(k.air>.38&&k.y-H>1.7&&k.vy<3)k.glide=true}
 // --- horizontal
 let vf=k.vx*fx0+k.vz*fz0,vr=k.vx*rx0+k.vz*rz0;const sp0=Math.hypot(k.vx,k.vz);
 k.off=k.gnd&&Math.abs(k.d)>w+.2;
 const st=k.st=damp(k.st,k.stun>0?0:clamp(inp.st,-1,1),P.sr,dt);
 // cada pulsación arma un derrape: si un golpe lo corta, hay que volver a pulsar
 if(inp.dr&&!k.pd)k.ar=true;k.pd=!!inp.dr;if(!inp.dr)k.ar=false;const raw=inp.raw??inp.st;
 let vm=VMAX*(1+k.coins*.006)*k.skill*(1+k.draft*.07);if(k.boost>0)vm*=1.34;else if(k.off)vm*=.6;if(k.slow>0)vm*=.62;if(k.stun>0)vm=0;if(inp.brk)vm=0;
 const thr=inp.thr??1,v0=vf;
 if(k.gnd){
  if(vf<vm)vf+=(k.boost>0?64:23*(k.off?.7:1))*thr*(1-Math.max(0,vf/vm)**3)*dt;else vf-=Math.min(k.stun>0?30:inp.brk?38:16,(vf-vm)*(k.off?2.6:1.5)+1)*dt;
  vf-=g0*pg*.42*dt;vr-=g0*rg*.5*dt; // la pendiente frena y el peralte ayuda
  // derrape: se arma con el salto. El lado lo elige tu volante; si apenas giras, la curva que viene
  if(k.ar&&!k.dr&&k.stun<=0&&vf>13&&!k.off){const q=side(k,T,raw,inp.as);if(q){k.dr=q;k.cg=0;k.tier=0;k.dt=0;k.ct=0;k.ar=false;ev('drift')}}
  // el contravolante abre el arco. Si lo mantienes a fondo es que quieres salir: cambia de lado sin soltar, tanto antes cuanto más claro lo pide la pista
  if(k.dr&&inp.dr){const ag=-T.k(k.s+5+k.sp*.22)*k.dr;k.ct=raw*k.dr<-.6?k.ct+dt:Math.max(0,k.ct-dt*3);
   if(k.ct>(ag<-.006?.1:k.dt<.4&&ag<.012?.12:ag<.008?.42:1.1)){if(k.tier>0){k.boost=Math.max(k.boost,BOOST[k.tier-1]*.8);ev('turbo',k.tier)}k.dr=-k.dr;k.cg=0;k.tier=0;k.dt=.12;k.ct=0;k.pv+=.8;ev('flip')}}
  if(k.dr&&(!inp.dr||vf<9||k.stun>0)){
   // al soltar sale despedido: el morro se endereza hacia donde ya ibas (vo guarda el gesto para el dibujo)
   if(!inp.dr&&k.stun<=0){let e=Math.atan2(vr,vf);if(inp.as)e-=clamp(wrapA(T.A[T.idx(k.s+4+k.sp*P.el)]-k.yaw+e),-P.ex,P.ex);const v=Math.hypot(vf,vr)+(k.tier?KICK[k.tier-1]:0);vf=v*Math.cos(e);vr=v*Math.sin(e);k.yaw-=e;k.vo+=e;k.w*=.3}
   if(!inp.dr&&k.stun<=0&&k.tier>0){k.boost=Math.max(k.boost,BOOST[k.tier-1]);k.pv+=.9+k.tier*.5;ev('turbo',k.tier)}k.dr=0;k.cg=0;k.tier=0;k.ct=0}
  const a=Math.atan2(vr,Math.max(4,Math.abs(vf)));k.slip=a;let tw;
  if(k.dr){
   let inn=clamp(st*k.dr,-1,1);k.dt=(k.dt||0)+dt;
   // giro de la trayectoria (rad/s). Sin tocar, el arco sigue la curva; a favor lo cierras y en contra lo abres, siempre lo mismo
   let on=P.om;if(inp.as){const la=k.s+4+k.sp*.2,he=wrapA(T.A[T.idx(la)]-(k.yaw-a));if(inn*he*k.dr>0)inn*=1-Math.min(1,Math.abs(he)/P.dm)**2;on=clamp(-k.dr*(T.k(la)*Math.max(vf,20)+he*P.he),P.nm,P.nx)}
   const om=clamp(on+(inn>0?P.oi:P.oo)*inn,P.lo,P.hi)*Math.min(1,P.r0+k.dt*4)*(grip<1?.92:1)*(k.off?.8:1)*clamp(vf/26,.55,1),dl=-k.dr*om*dt,c=Math.cos(dl),n=Math.sin(dl),f=vf*c+vr*n;vr=vr*c-vf*n;vf=f;
   tw=-k.dr*om+(-k.dr*(.33+.15*inn)-a)*8;
   k.cg+=dt*(k.off?.4:1)*(inn>0?lerp(1,1.3,inn):lerp(1,.75,-inn));
   const t=k.cg>TIERS[2]?3:k.cg>TIERS[1]?2:k.cg>TIERS[0]?1:0;if(t>k.tier){k.tier=t;ev('tier',t)}
  }else{
   const mx=(k.stun>0?13:P.gr*Math.max(1,vf/VMAX)**P.bg*grip*(k.off?.62:1))*dt;vr+=clamp(-vr*Math.min(1,15*dt)/1,-mx,mx);
   tw=-st*lerp(P.t0,P.t1,clamp((Math.abs(vf)-8)/32,0,1))*clamp(vf/7,-1,1)*(k.off?.85:1)*Math.max(1,vf/VMAX)**P.bt; // con turbo las ruedas agarran más: ir rápido no te saca de la curva
  }
  k.w=damp(k.w,tw,k.dr?18:P.wr,dt);k.hp=0;
 }else{if(k.dr){if(!inp.dr){const e=Math.atan2(vr,vf);k.yaw-=e;k.vo+=e;if(k.tier>0)k.rel=k.tier;k.dr=0;k.cg=0;k.tier=0}else k.cg+=dt*.6}if(k.hp>0&&!k.glide){// en el saltito del derrape ya empiezas a girar
   let q=side(k,T,raw,inp.as)||st;if(inp.as){const h=wrapA(T.A[T.idx(k.s+4+k.sp*.2)]-Math.atan2(-k.vx,-k.vz));if(q*h>0)q*=1-Math.min(1,Math.abs(h)/P.am)}const y=-q*P.ha*dt,c=Math.cos(y),n=Math.sin(y),f=vf*c-vr*n;k.hp-=dt;k.w=damp(k.w,-q*P.ha*1.5,16,dt);vr=vf*n+vr*c;vf=f}else k.w=damp(k.w,-st*(k.glide?.85:.5),5,dt);if(k.boost>0&&vf<vm)vf+=20*dt;if(k.glide){const y=-k.w*dt,c=Math.cos(y),n=Math.sin(y),f=vf*c-vr*n;vr=(vf*n+vr*c)*Math.exp(-3*dt);vf=f}}
 // la goma consume energía, pero un arcade devuelve casi toda: girar no te clava
 const sp1=Math.hypot(vf,vr),lost=sp0-sp1;if(k.gnd&&lost>0&&k.stun<=0&&vm>0&&vf<vm*1.02){const r=(sp1+lost*(k.dr?.8:.6))/Math.max(1,sp1);vf*=r;vr*=r}
 k.vx=fx0*vf+rx0*vr;k.vz=fz0*vf+rz0*vr;k.yaw=wrapA(k.yaw+k.w*dt);k.x+=k.vx*dt;k.z+=k.vz*dt;
 k.vf=vf;k.sp=Math.hypot(k.vx,k.vz);k.acc=damp(k.acc,(vf-v0)/dt,8,dt);
 // --- muros
 const lim=w+SHOULDER-1.15;if(Math.abs(k.d)>lim){const m=Math.sign(k.d),nx=Math.cos(q.a)*m,nz=-Math.sin(q.a)*m,pen=Math.abs(k.d)-lim;k.x-=nx*pen;k.z-=nz*pen;const vn=k.vx*nx+k.vz*nz;
  if(vn>0){const e=vn>6?.38:.05;k.vx-=nx*vn*(1+e);k.vz-=nz*vn*(1+e);const f=1-Math.min(.34,vn*.016);k.vx*=f;k.vz*=f;ev('wall',vn,m);if(vn>9){k.dr=0;k.cg=0;k.tier=0}}
  // derrapando contra el muro: se corta enseguida en vez de quedarse pegado
  if(k.dr&&(k.wt=(k.wt||0)+dt)>.22){k.dr=0;k.cg=0;k.tier=0;k.wt=0}
  const e=wrapA(q.a-k.yaw);if(Math.abs(e)<2)k.yaw+=clamp(e,-1,1)*Math.min(1,(vn>0?5:2.5)*dt)}
 else k.wt=0;
 // atascado o al revés: se recoloca solo
 if(thr>0&&k.stun<=0&&!inp.brk){const e=wrapA(q.a-k.yaw);if(k.sp<4||Math.abs(e)>2.1)k.stuck+=dt;else k.stuck=0;if(k.stuck>1.1)k.yaw+=clamp(e,-3*dt,3*dt)}
 // --- carrocería: muelles de altura, cabeceo y balanceo
 const sub=dt;k.hv+=(-190*k.hb-17*k.hv)*sub;k.hb=clamp(k.hb+k.hv*sub,-.42,.34);
 const pt=k.gnd?pg+clamp(k.acc*.0032,-.12,.1):clamp(k.vy/Math.max(18,k.sp)*.8,-.35,.4),rt=k.gnd?rg-clamp(k.w*k.sp*.0022,-.13,.13)*-1:0;
 k.pv+=((pt-k.pitch)*150-16*k.pv)*sub;k.pitch+=k.pv*sub;k.rv+=((rt-k.roll)*130-13*k.rv)*sub;k.roll+=k.rv*sub;
 k.vo*=Math.exp(-7*dt);
 // temporizadores
 for(const n of['boost','stun','slow','inv','shield','trick'])if(k[n]>0)k[n]=Math.max(0,k[n]-(n==='trick'?0:dt));
 return mv}
// lado del derrape: manda el volante; con la ayuda puesta, un resto de giro no gana a una curva clara
function side(k,T,raw,as){const c=T.k(k.s+6+k.sp*.45),q=-Math.sign(c),a=Math.abs(raw);if(as&&Math.abs(c)>.009&&(a<.18||raw*q<0&&a<.65))return a<.18&&Math.abs(c)<.014?0:q;return a>.18?Math.sign(raw):0}
export function hop(k,ev){if(k.gnd&&k.hopT<=0&&k.stun<=0&&k.sp>6){k.vy=Math.max(k.vy,0)+P.hv*(k.eg||1)**.8;k.hopT=.09;k.hp=.3;k.gnd=false;k.hv+=2;ev('hop')}else if(!k.gnd&&k.air>.12&&k.air<1.6&&!k.trick&&k.y-k.H>.8){k.trick=1;ev('trick0')}}
// choque entre karts: impulso a lo largo de la normal. share: fracción que recibe cada uno
export function collide(a,b,sa,sb,ev){const dx=b.x-a.x,dz=b.z-a.z,D=dx*dx+dz*dz,R=RAD*2;if(D>R*R||D<1e-6||Math.abs(a.y-b.y)>1.6)return;const l=Math.sqrt(D),nx=dx/l,nz=dz/l,pen=R-l;
 a.x-=nx*pen*sa;a.z-=nz*pen*sa;b.x+=nx*pen*sb;b.z+=nz*pen*sb;const rv=(b.vx-a.vx)*nx+(b.vz-a.vz)*nz;if(rv<0){const j=-rv*1.5+1.6,ma=a.boost>0?.6:1,mb=b.boost>0?.6:1;
  a.vx-=nx*j*sa*ma;a.vz-=nz*j*sa*ma;b.vx+=nx*j*sb*mb;b.vz+=nz*j*sb*mb;
  const ya=(-Math.sin(a.yaw)*nz+Math.cos(a.yaw)*nx),yb=(-Math.sin(b.yaw)*nz+Math.cos(b.yaw)*nx);a.w+=clamp(ya*j*.05,-.8,.8)*(sa>0);b.w-=clamp(yb*j*.05,-.8,.8)*(sb>0);a.rv+=ya*j*.12*(sa>0);b.rv-=yb*j*.12*(sb>0);ev(-rv,a,b,(a.x+b.x)/2,(a.z+b.z)/2)}}
// ayuda para jugadores: suma volante hacia la trazada sin quitar el control y levanta el pie en curvas cerradas
export function assist(k,T,inp,o){o.st=o.raw=inp.st;o.dr=inp.dr;o.thr=1;o.brk=false;o.as=1;if(!k.gnd||k.stun>0)return o;const w=T.w(k.s);
 if(!k.dr){T.at(k.s+7+k.sp*.36,clamp(k.d,-w+2.8,w-2.8),o.t);const e=wrapA(Math.atan2(-(o.t.x-k.x),-(o.t.z-k.z))-k.yaw),h=clamp(-e*2.6,-1,1),x=clamp((Math.abs(k.d)-w+3)/3.5,0,1),out=inp.st*k.d>0,a=Math.abs(inp.st),
   // cono de dirección: cuanto más cruzado vas hacia donde giras, menos gira. Evita las eses por corregir tarde
   an=wrapA(T.A[T.idx(k.s+4+k.sp*P.al)]-k.yaw),u=inp.st*(inp.st*an>0?1-Math.min(1,Math.abs(an)/P.am)**2:1);
  // sin tocar: sigue la pista. Tocando a favor: completa el giro. En contra: solo frena si te sales
  o.st=clamp(u*(out?1-.75*x:1)+h*(a<.12?.85:h*inp.st>0?P.fa:P.co+.6*x),-1,1)}
 else{const mv=Math.atan2(-k.vx,-k.vz);T.at(k.s+8+k.sp*P.la,clamp(k.d,-w+3,w-3),o.t);const e=wrapA(Math.atan2(-(o.t.x-k.x),-(o.t.z-k.z))-mv),h=clamp(-e*3.2,-1,1);const x=clamp((Math.abs(k.d)-w+4)/4,0,1),out=(k.d>0?1:-1)*k.dr<0,q=h*k.dr<0;
  // derrapando mandas tú: la ayuda solo empuja si el arco te lleva contra un borde
  o.st=clamp(inp.st+h*(P.da+(out!==q?P.dx*x:0)),-1,1)}
 {let m=0;for(let q=3;q<k.sp*.8;q+=4)m=Math.max(m,Math.abs(T.k(k.s+q))*(1-q/110));const vt=Math.sqrt((k.boost>0?P.vb:k.dr||inp.dr?P.vd:P.vn)/Math.max(.004,m));if(k.boost>0){if(k.vf>vt)o.thr=0}else if(k.vf>vt+1){o.thr=0;o.brk=!k.dr&&k.vf>vt+3}}return o}
// sr/wr: rapidez del volante · ha/hv: giro y altura del saltito · on±oi/oo: arco del derrape, entre lo y hi · he: cuánto endereza hacia la pista
export const P={r0:.75,ex:.8,sr:20,wr:15,ha:.4,hv:2.1,t0:2.8,t1:1.6,gr:85,om:.8,oi:1.15,oo:.95,nm:.2,nx:1.9,lo:.06,hi:2.5,he:1.8,bg:2,bt:1.2,vb:95,el:.3,dm:.35,al:.2,am:.34,vn:35,vd:60,la:.4,da:0,dx:.9,fa:.6,co:.4};
// conducción automática
export function drive(k,T,o,dt,lvl=1){
 const la=9+k.sp*.42,kk=T.k(k.s+la*1.25),w=T.w(k.s+la);let td=clamp(-kk*w*26,-w*.62,w*.62)+k.lane*(1-Math.min(1,Math.abs(kk)*45));if(o.avoid!==undefined)td=o.avoid;
 T.at(k.s+la,clamp(td,-w+1.2,w-1.2),o.t);const e=wrapA(Math.atan2(-(o.t.x-k.x),-(o.t.z-k.z))-(k.dr?Math.atan2(-k.vx,-k.vz):k.yaw));
 let st=clamp(-e*(k.dr?3.1:3),-1,1);const near=Math.abs(T.k(k.s+k.sp*.42)),here=Math.abs(T.k(k.s+5)),kd=Math.sign(-T.k(k.s+k.sp*.42));
 if(!k.bdr&&near>.017&&k.vf>23&&lvl>.4&&st*kd>.2&&k.gnd&&k.stun<=0)k.bdr=1;if(k.bdr&&k.pd&&!k.dr&&!k.ar&&k.gnd)k.bdr=0;if(k.bdr&&(near<.013&&here<.022||(k.dr&&(st*k.dr<-.6||kd*k.dr<0&&near>.01))))k.bdr=0;
 let m=0;for(let q=4;q<k.sp*.75;q+=5)m=Math.max(m,Math.abs(T.k(k.s+q))*(1-q/90));const vt=Math.sqrt((lvl>.4?54:42)/Math.max(.004,m));
 o.st=st;o.dr=!!k.bdr;o.brk=false;o.thr=k.vf>vt+3?0:1;o.brk=k.vf>vt+8&&k.boost<=0;return o}

// botón digital → volante: arranca suave, llega a fondo si se mantiene y vuelve solo al soltar
export const PR={k0:.6,a:6,b:6,m:.62,r:18};
export function press(x,s,dt){if(!s){const y=Math.abs(x)-PR.r*dt;return y>0?Math.sign(x)*y:0}let v=x*s;if(v<PR.k0)v=PR.k0;v+=(v<PR.m?PR.a:PR.b)*dt;return Math.min(1,v)*s}
