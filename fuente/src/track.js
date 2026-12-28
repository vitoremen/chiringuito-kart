// Trazado: de puntos de control a una cinta 3D con peralte, anchura y rampas.
// Convenio: yaw 0 mira a -z; yaw positivo gira a la izquierda; d positivo = derecha.
import{CatmullRomCurve3,Vector3}from'three';
import{clamp,lerp,smooth,wrapA,rng}from'./util.js';
export const SHOULDER=3.4;
export function buildTrack(def,seed=1){
 const c=new CatmullRomCurve3(def.p.map(p=>new Vector3(p[0],p[2],p[1])),true,'centripetal');c.arcLengthDivisions=2400;
 let n=Math.round(c.getLength()/1.25),P=[];for(let i=0;i<n;i++)P.push(c.getPointAt(i/n));
 for(let t=0;t<3;t++)P=P.map((_,i)=>{const o=new Vector3;for(let j=-8;j<=8;j++)o.add(P[(i+j+n)%n]);return o.multiplyScalar(1/17)});
 // remuestreo uniforme tras suavizar
 const cum=[0];for(let i=0;i<n;i++)cum.push(cum[i]+Math.hypot(P[(i+1)%n].x-P[i].x,P[(i+1)%n].z-P[i].z));
 const L=cum[n],N=Math.round(L/1.25),ds=L/N,X=new Float32Array(N),Y=new Float32Array(N),Z=new Float32Array(N);
 for(let i=0,j=0;i<N;i++){const s=i*ds;while(cum[j+1]<s)j++;const t=(s-cum[j])/(cum[j+1]-cum[j]),a=P[j],b=P[(j+1)%n];X[i]=lerp(a.x,b.x,t);Y[i]=lerp(a.y,b.y,t);Z[i]=lerp(a.z,b.z,t)}
 const A=new Float32Array(N),K=new Float32Array(N),S=new Float32Array(N),B=new Float32Array(N),Wd=new Float32Array(N),br=new Uint8Array(N),hs=[];
 const at=i=>((i%N)+N)%N;
 for(let i=0;i<N;i++){const a=at(i-2),b=at(i+2);A[i]=Math.atan2(-(X[b]-X[a]),-(Z[b]-Z[a]));S[i]=(Y[b]-Y[a])/(4*ds)}
 for(let i=0;i<N;i++)K[i]=wrapA(A[at(i+3)]-A[at(i-3)])/(6*ds);
 for(let i=0;i<N;i++){let q=0;for(let j=-14;j<=14;j++)q+=K[at(i+j)];q/=29;B[i]=clamp(q*9.5,-.3,.3);Wd[i]=(def.w||8)+Math.min(2.2,Math.abs(q)*70)}
 // rectas aprovechables: se ordenan todas por curvatura y se reparten rampas y lomas
 const pick=(a,b,mx,gap,n,out,others)=>{const c=[];for(let s=0;s<L;s+=5){let m=0;for(let q=-a;q<b;q+=3)m=Math.max(m,Math.abs(K[at(Math.round((s+q)/ds))]));let v=(s+L/2)%L-L/2;if(m<mx&&!(v>-60&&v<26))c.push([m,s])}c.sort((x,y)=>x[0]-y[0]);
  for(const[,s]of c){if(out.length>=n)break;const far=(u,g)=>{let q=Math.abs(u-s)%L;return Math.min(q,L-q)>g};if(out.every(u=>far(u,gap))&&others.every(u=>far(u,75)))out.push(s)}return out};
 const js=pick(6,40,.0175,L/5,3,[],[]);pick(14,26,.014,L/6,3,hs,js);
 for(const h of hs){const b=Math.round(h/ds);for(let j=-34;j<=34;j++)Y[at(b+j)]+=2.5*Math.exp(-((j*ds/10.5)**2))}
 if(hs.length)for(let i=0;i<N;i++)S[i]=(Y[at(i+2)]-Y[at(i-2)])/(4*ds);
 // puentes: tramos que pasan por encima de otro tramo
 for(let i=0;i<N;i++)for(let j=0;j<N;j+=2){const q=Math.abs(i-j);if(Math.min(q,N-q)<50)continue;if((X[i]-X[j])**2+(Z[i]-Z[j])**2<27**2&&Y[i]-Y[j]>4){br[i]=1;break}}
 const T={def,N,L,ds,X,Y,Z,A,K,S,B,Wd,br,ramps:[],pads:[],boxes:[],coins:[],obs:[],humps:hs,
  wrap:s=>((s%L)+L)%L, wd:(a,b)=>{let q=(a-b)%L;if(q>L/2)q-=L;if(q<-L/2)q+=L;return q},
  idx:s=>{const q=((s%L)+L)%L/ds;return Math.floor(q)%N},
  k:s=>K[T.idx(s)],w:s=>Wd[T.idx(s)],
  // altura de la superficie
  h(s,d){const q=((s%L)+L)%L/ds,i=Math.floor(q)%N,j=(i+1)%N,t=q-Math.floor(q),w=lerp(Wd[i],Wd[j],t),e=Math.abs(d)-w;
   let y=lerp(Y[i],Y[j],t)+d*lerp(B[i],B[j],t)-(e>0?e*.05:0);
   for(const r of T.ramps){let u=T.wd(s,r.s);if(u<0||u>r.len)continue;u/=r.len;const m=1-smooth(r.hw-.15,r.hw+.25,Math.abs(d-r.d));if(m>0)y+=r.h*(u*.55+u*u*.45)*m}
   return y},
  // posición del mundo
  at(s,d,o){const q=((s%L)+L)%L/ds,i=Math.floor(q)%N,j=(i+1)%N,t=q-Math.floor(q),a=A[i]+wrapA(A[j]-A[i])*t;o.a=a;o.x=lerp(X[i],X[j],t)+Math.cos(a)*d;o.z=lerp(Z[i],Z[j],t)-Math.sin(a)*d;o.y=T.h(s,d);o.sl=lerp(S[i],S[j],t);o.b=lerp(B[i],B[j],t);return o},
  // proyección mundo -> pista, buscando cerca de la última posición (permite puentes)
  loc(x,z,i,o,R=8){let bi=i,bd=1e9;for(let j=-R;j<=R;j++){const q=at(i+j),v=(X[q]-x)**2+(Z[q]-z)**2;if(v<bd){bd=v;bi=q}}
   const a=A[bi],u=x-X[bi],v=z-Z[bi];o.i=bi;o.a=a;o.d=u*Math.cos(a)-v*Math.sin(a);o.s=T.wrap(bi*ds+(-u*Math.sin(a)-v*Math.cos(a)));return o}};
 // --- colocación de elementos ---
 const R=rng(def.seed||seed*77+5),calmAt=(s,a=8,b=30,k=.011)=>{for(let q=-a;q<b;q+=3)if(Math.abs(T.k(s+q))>k)return false;return true};
 const used=hs.slice(),free=(s,m)=>used.every(u=>Math.abs(T.wd(u,s))>m)&&Math.abs(T.wd(s,0))>34;
 js.forEach((s,i)=>{T.ramps.push({s,d:[0,-2.6,2.6][i%3],hw:3.6,len:8,h:1.75});used.push(s+14)});
 for(const f of[.09,.34,.62,.88])for(let q=0;q<80;q+=4){const s=f*L+q;if(calmAt(s,4,12,.022)&&free(s,20)){for(const d of[-5.4,-1.8,1.8,5.4])T.boxes.push({s:T.wrap(s),d});used.push(s);break}}
 for(const f of[.05,.16,.28,.43,.57,.7,.82,.94])for(let q=0;q<60;q+=4){const s=f*L+q;if(free(s,17)&&Math.abs(T.k(s))<.02){T.pads.push({s:T.wrap(s),d:[-4.2,4.2,0][T.pads.length%3]});used.push(s);break}}
 for(let f=.12;f<1;f+=.11){const s0=f*L;if(!free(s0+8,10))continue;const k=T.k(s0+8),side=k>0?-1:1,b=Math.min(1,Math.abs(k)*60);for(let j=0;j<7;j++)T.coins.push({s:T.wrap(s0+j*3),d:side*(b*5+(1-b)*Math.sin(j*.9+f*20)*4)})}
 for(const f of[.24,.38,.48,.66,.76,.91])for(let q=0;q<60;q+=4){const s=f*L+q;if(free(s,17)&&Math.abs(T.k(s))<.02){T.obs.push({s:T.wrap(s),ph:R()*6.28});used.push(s);break}}
 return T}
