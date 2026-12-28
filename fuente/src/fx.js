// Partículas, marcas de neumático y props
import*as T from'three';
const rnd=a=>(Math.random()-.5)*2*a;
function system(n,add){const p=new Float32Array(n*3),c=new Float32Array(n*4),s=new Float32Array(n),q=Array.from({length:n},()=>({l:0,m:1,x:0,y:0,z:0,g:0,d:0,s:0,gr:0,a:1}));let i0=0,h=0;
 const g=new T.BufferGeometry(),A=(k,a,z)=>{const b=new T.BufferAttribute(a,z);b.setUsage(T.DynamicDrawUsage);g.setAttribute(k,b);return b};const bp=A('position',p,3),bc=A('col',c,4),bs=A('sz',s,1);
 const uh={value:600},m=new T.ShaderMaterial({uniforms:{h:uh},transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending,vertexShader:'attribute vec4 col;attribute float sz;uniform float h;varying vec4 c;void main(){c=col;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(420.,sz*h/max(.6,-m.z));if(col.a<=0.)gl_Position=vec4(2.);}',
  fragmentShader:add?'varying vec4 c;void main(){float r=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,0.,r);gl_FragColor=vec4(c.rgb*(a*a+smoothstep(.45,0.,r)*1.5),a*c.a);}':'varying vec4 c;void main(){vec2 u=gl_PointCoord-.5;float r=length(u)*2.;float a=smoothstep(1.,.35,r);vec3 q=c.rgb*(.86+.28*(.5-gl_PointCoord.y+.5*(.5-r)));gl_FragColor=vec4(q,a*c.a);}'});
 const o=new T.Points(g,m);o.frustumCulled=false;o.renderOrder=add?6:5;const k=new T.Color();
 return{o,uh,add(x,y,z,vx,vy,vz,col,life,size,gr=0,grow=0,drag=0,al=1){const i=i0;i0=(i0+1)%n;const e=q[i];e.l=e.m=life;e.x=vx;e.y=vy;e.z=vz;e.g=gr;e.gr=grow;e.d=drag;e.s=size;e.a=al;p[i*3]=x;p[i*3+1]=y;p[i*3+2]=z;k.set(col);const b=add?1.7:1;c[i*4]=k.r*b;c[i*4+1]=k.g*b;c[i*4+2]=k.b*b;c[i*4+3]=al},
  step(dt){for(let i=0;i<n;i++){const e=q[i];if(e.l<=0){if(c[i*4+3]!==0)c[i*4+3]=0;continue}e.l-=dt;const f=Math.exp(-e.d*dt);e.y-=e.g*dt;e.x*=f;e.y*=f;e.z*=f;p[i*3]+=e.x*dt;p[i*3+1]+=e.y*dt;p[i*3+2]+=e.z*dt;const t=Math.max(0,e.l/e.m);e.s+=e.gr*dt;s[i]=e.s;c[i*4+3]=e.l<=0?0:e.a*(add?t:Math.min(1,t*1.6))}bp.needsUpdate=bc.needsUpdate=bs.needsUpdate=true},clear(){for(const e of q)e.l=0}}}
export function makeFx(scene){const S=system(420,false),L=system(700,true);scene.add(S.o,L.o);
 // marcas de neumático: anillo de cuadriláteros
 const N=900,vp=new Float32Array(N*18),va=new Float32Array(N*6),g=new T.BufferGeometry(),bp=new T.BufferAttribute(vp,3),ba=new T.BufferAttribute(va,1);bp.setUsage(T.DynamicDrawUsage);ba.setUsage(T.DynamicDrawUsage);g.setAttribute('position',bp);g.setAttribute('a',ba);
 const mk=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,side:T.DoubleSide,vertexShader:'attribute float a;varying float v;void main(){v=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float v;void main(){gl_FragColor=vec4(.02,.02,.035,v);}'}));mk.frustumCulled=false;mk.renderOrder=1;scene.add(mk);let mi=0,dirty=false;
 return{S,L,rnd,
  skid(last,x,y,z,nx,nz,a){const w=.2,c=[x-nx*w,y+.03,z-nz*w,x+nx*w,y+.03,z+nz*w];if(last.p&&(last.x-x)**2+(last.z-z)**2<9){const i=mi;mi=(mi+1)%N;const b=last.p;vp.set([...b.slice(0,3),...b.slice(3),...c.slice(0,3),...c.slice(0,3),...b.slice(3),...c.slice(3)],i*18);va.set([last.a,last.a,a,a,last.a,a],i*6);dirty=true}last.p=c;last.a=a;last.x=x;last.z=z},
  burst(x,y,z,n,v,cols,life,size,gr,sys=L){for(let i=0;i<n;i++){const t=Math.random()*6.28,u=Math.random()*.9+.1,q=v*(.4+Math.random()*.6);sys.add(x,y,z,Math.cos(t)*q*(1-u*.4),q*u,Math.sin(t)*q*(1-u*.4),cols[i%cols.length],life*(.6+Math.random()*.6),size*(.6+Math.random()*.7),gr,0,.8)}},
  step(dt){S.step(dt);L.step(dt);if(dirty){bp.needsUpdate=ba.needsUpdate=true;dirty=false}},
  clear(){S.clear();L.clear();va.fill(0);ba.needsUpdate=true},height(h,f){S.uh.value=L.uh.value=h/(2*Math.tan(f*Math.PI/360))}}}
