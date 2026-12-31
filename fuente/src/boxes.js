// Cápsulas sorpresa: base de color, cúpula de cristal irisado, «?» que siempre te mira y un halo en el suelo
import*as T from'three';import{P,as,merge,tor,cyl}from'./geo.js';import{mk,canvasTex,U}from'./gfx.js';
export const BCOL=['#ff2f45','#1f7bff','#13c25b','#ff7a00','#a03bff','#ff4fa3','#00b8c4'];
const HP=Math.PI/2,CUT=Math.PI*.56,M=new T.Matrix4,Q=new T.Quaternion,E=new T.Euler,A=new T.Vector3,B=new T.Vector3,C=new T.Color;
export const bcol=i=>BCOL[(i%4+(i>>2)*3)%BCOL.length];
export function makeBoxes(n){const g=new T.Group,im=(geo,mat,o=0)=>{const m=new T.InstancedMesh(geo,mat,n);m.frustumCulled=false;m.renderOrder=o;g.add(m);return m};
 const base=im(merge([...as(.18,0,.1,[P(new T.SphereGeometry(1.06,24,9,0,Math.PI*2,CUT,Math.PI-CUT),'#ffffff')]),...as(.3,0,.05,[P(cyl(.5,.42,.16,18),'#dfe3ee',0,-1.0,0)])]),mk({env:1.3,rim:.7})),
  y=1.06*Math.cos(CUT),r=1.06*Math.sin(CUT),band=im(merge([...as(.25,0,.12,[P(tor(r,.105,7,28),'#ffffff',0,y,0,HP)]),...as(.2,.85,.12,[0,1,2,3].map(k=>P(cyl(.17,.17,.12,12),'#ffc629',Math.sin(k*HP)*(r+.08),y,Math.cos(k*HP)*(r+.08),HP,k*HP,0)))]),mk({env:1.3})),
  tex=canvasTex(128,128,x=>{x.font='400 118px "Bagel Fat One",Rubik,sans-serif';x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';x.lineWidth=11;x.strokeStyle='#17161c';x.strokeText('?',64,72);x.fillStyle='#fff';x.fillText('?',64,72)},{clamp:true}),
  mark=im(new T.PlaneGeometry(1.72,1.72),new T.MeshBasicMaterial({map:tex,alphaTest:.5}),1),
  glass=im(new T.SphereGeometry(1.06,26,14,0,Math.PI*2,0,CUT),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:U.t},vertexShader:'varying vec3 n,v;void main(){vec4 m=modelViewMatrix*instanceMatrix*vec4(position,1.);n=normalize(mat3(modelViewMatrix)*mat3(instanceMatrix)*normal);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}',
   fragmentShader:'uniform float t;varying vec3 n,v;void main(){vec3 N=normalize(n);float f=pow(1.-max(0.,dot(N,normalize(v))),1.7);vec3 c=.55+.45*cos(6.283*(f*.9+N.y*.35+t*.22+vec3(0.,.33,.67)));float s=smoothstep(.955,.985,dot(N,normalize(vec3(-.5,.72,.55))))+.6*smoothstep(.985,.995,dot(N,normalize(vec3(.45,.35,.8))));gl_FragColor=vec4(mix(c,vec3(1.),clamp(s+f*.25,0.,1.)),clamp(.14+f*.8+s*.9,0.,.96));\n#include <colorspace_fragment>\n}'}),4),
  halo=im(new T.PlaneGeometry(4.4,4.4).rotateX(-HP),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-10,polygonOffsetUnits:-10,uniforms:{t:U.t},vertexShader:'varying vec2 u;varying vec3 c;void main(){u=uv*2.-1.;c=instanceColor;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
   fragmentShader:'uniform float t;varying vec2 u;varying vec3 c;void main(){float r=length(u),p=fract(t*.55),w=.09;float a=smoothstep(1.,.1,r)*.42+smoothstep(w,0.,abs(r-p))*(1.-p)*.8;gl_FragColor=vec4(c*a+a*a*.15,a);\n#include <colorspace_fragment>\n}'}),2);
 halo.instanceColor=new T.InstancedBufferAttribute(new Float32Array(n*3),3);for(let i=0;i<n;i++){C.set(bcol(i));base.setColorAt(i,C);halo.setColorAt(i,C)}
 const all=[base,band,mark,glass,halo];
 return{g,tex,set(i,b,s,t,cam){const w=Math.sin(t*2.4+i),y=b.y+1.45+w*.16,q=s||.0001;A.set(b.x,y,b.z);E.set(Math.sin(t*1.7+i)*.13,t*1.3+i,Math.cos(t*1.4+i)*.13,'XYZ');M.compose(A,Q.setFromEuler(E),B.setScalar(q));base.setMatrixAt(i,M);band.setMatrixAt(i,M);glass.setMatrixAt(i,M);
   // el signo mira a la cámara y se balancea
   E.set(0,Math.atan2(cam.x-b.x,cam.z-b.z)+Math.sin(t*2+i)*.35,Math.sin(t*3+i)*.1);A.y=y+.2;M.compose(A,Q.setFromEuler(E),B);mark.setMatrixAt(i,M);
   E.set(Math.atan(b.sl),b.a,0,'YXZ');A.y=b.y+.12;M.compose(A,Q.setFromEuler(E),B.setScalar(Math.min(1,q)*(1-w*.06)));halo.setMatrixAt(i,M)},
  flush(){for(const m of all)m.instanceMatrix.needsUpdate=true}}}
