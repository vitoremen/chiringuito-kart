// Materiales, postproceso y texturas
import*as T from'three';
export const U={t:{value:0},sunW:{value:new T.Vector3(0,1,0)},sunC:{value:new T.Color('#fff')},fogC:{value:new T.Color('#fff')},fogS:{value:new T.Color('#fff')},fogD:{value:.003},rim:{value:new T.Color('#fff')}};
export const FOG=`{float fd=distance(vWP,cameraPosition);vec3 vd=(vWP-cameraPosition)/fd;float ff=1.-exp(-pow(fd*uFogD,1.6));float su=pow(max(0.,dot(vd,uSunW)),5.);gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(uFogC,uFogS,su),ff*.97);}`;
export const FU={uT:U.t,uSunW:U.sunW,uSunC:U.sunC,uFogC:U.fogC,uFogS:U.fogS,uFogD:U.fogD,uRim:U.rim};
export const FD='uniform float uT,uFogD;uniform vec3 uSunW,uSunC,uFogC,uFogS,uRim;varying vec3 vWP;\n';
const WIND='float hh=max(position.y,0.)/7.;transformed.x+=(sin(uT*1.6+ip.x*.07+ip.z*.1)*.55+sin(uT*3.7+ip.x+position.y)*.12)*hh*hh;transformed.z+=cos(uT*1.3+ip.z*.09)*hh*hh*.35;';
const CODE={wind:WIND,grass:'float hh=position.y;transformed.x+=(sin(uT*2.2+ip.x*.12+ip.z*.17)*.3+sin(uT*5.+ip.z)*.07)*hh;transformed.z+=cos(uT*1.7+ip.z*.11)*hh*.2;',
 crowd:'transformed.y+=pow(abs(sin(uT*(4.5+mod(ip.x*3.1,2.5))+ip.x*7.+ip.z*3.)),1.6)*.45;transformed.x*=1.;',cloth:'transformed.z+=sin(uT*5.-position.x*2.4+ip.x)*.16*smoothstep(0.,1.5,abs(position.x));'};
// material estándar con rugosidad/metal/emisión por vértice, borde iluminado y niebla con sol
export function mk(o={}){
 const m=new T.MeshStandardMaterial({vertexColors:o.vc!==false,roughness:1,metalness:1,side:o.side||T.FrontSide,flatShading:!!o.flat,map:o.map||null,transparent:!!o.tr,opacity:o.op??1,envMapIntensity:o.env??1,emissive:o.em||'#000',color:o.col||'#fff'});
 if(o.off){m.polygonOffset=true;m.polygonOffsetFactor=m.polygonOffsetUnits=-o.off}
 const rm=o.rm;// [rug, metal, emis] fijos si no hay atributo
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,FU,o.u||{});
  s.vertexShader='uniform float uT;varying vec3 vWP;varying vec3 vRM;'+(rm?'':'attribute vec3 rm;')+(o.vh||'')+'\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRM='+(rm?`vec3(${rm.map(x=>x.toFixed(3))})`:'rm')+';\n#ifdef USE_INSTANCING\nvec3 ip=instanceMatrix[3].xyz;\n#else\nvec3 ip=vec3(0.);\n#endif\n'+(CODE[o.code]||'')+(o.vb||''))
   .replace('#include <project_vertex>','#include <project_vertex>\nvec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvWP=(modelMatrix*wq).xyz;');
  s.fragmentShader=FD+'varying vec3 vRM;'+(o.fh||'')+'\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+(o.fb||''))
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(vRM.x,.04,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=vRM.y;')
   .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*vRM.z*2.6;')
   .replace('#include <opaque_fragment>',`{vec3 nw=inverseTransformDirection(normal,viewMatrix);float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);outgoingLight+=uRim*fr*${(o.rim??.35).toFixed(2)}*smoothstep(-.4,.7,nw.y)*(.35+diffuseColor.rgb);}\n#include <opaque_fragment>`)
   .replace('#include <fog_fragment>',FOG)};
 m.customProgramCacheKey=()=>JSON.stringify([o.code,o.rim,rm,o.fb,o.vb]);return m}
export function canvasTex(w,h,f,o={}){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=o.an||8;return t}
// ---------- postproceso ----------
const VS='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
export function makePost(ren){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,2,0,0,2],2));
 const sc=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,0,1),q=new T.Mesh(g);q.frustumCulled=false;sc.add(q);
 const sm=(fs,u)=>new T.ShaderMaterial({vertexShader:VS,fragmentShader:fs,uniforms:u,depthTest:false,depthWrite:false});
 const O={type:T.HalfFloatType,depthBuffer:false},main=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4}),ds=[],us=[];for(let i=0;i<5;i++){ds.push(new T.WebGLRenderTarget(4,4,O));us.push(new T.WebGLRenderTarget(4,4,O))}
 const down=sm(`varying vec2 u;uniform sampler2D t;uniform vec2 p;uniform float k;vec3 g(vec2 o){vec3 c=min(texture2D(t,u+o*p).rgb,vec3(24.));if(k>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(1.05,2.6,l);}return c;}
void main(){vec3 c=g(vec2(0.))*.5+(g(vec2(-1.))+g(vec2(1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.)))*.125;gl_FragColor=vec4(c,1.);}`,{t:{value:null},p:{value:new T.Vector2},k:{value:0}});
 const upm=sm(`varying vec2 u;uniform sampler2D t,b;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){float w=(x==0?2.:1.)*(y==0?2.:1.);c+=texture2D(t,u+vec2(float(x),float(y))*p).rgb*w;}gl_FragColor=vec4(c/16.+texture2D(b,u).rgb,1.);}`,{t:{value:null},b:{value:null},p:{value:new T.Vector2}});
 const un={t:{value:null},b:{value:null},bl:{value:.5},rb:{value:0},ex:{value:1},sat:{value:1.12},tint:{value:new T.Color('#fff')},sh:{value:new T.Color('#000')},vg:{value:.3},hurt:{value:0},time:U.t};
 const comp=sm(`varying vec2 u;uniform sampler2D t,b;uniform float bl,rb,ex,sat,vg,hurt,time;uniform vec3 tint,sh;
void main(){vec2 d=u-vec2(.5,.46);float r=dot(d,d);vec3 c=texture2D(t,u).rgb;if(rb>.01){float a=rb*smoothstep(.02,.32,r)*.085;for(int i=1;i<7;i++)c+=texture2D(t,u-d*a*float(i)/2.2).rgb;c/=7.;}
c+=texture2D(b,u).rgb*bl;c*=ex*tint;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);float l=dot(c,vec3(.25,.65,.1));c=max(vec3(0.),mix(vec3(l),c,sat));c+=sh*(1.-l)*(1.-l);c*=1.-vg*smoothstep(.12,.62,r);c=mix(c,vec3(.9,.05,.12),hurt*smoothstep(.05,.45,r)*.6);
c=clamp(c,0.,1.);c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233))+time)*43758.5)-.5)/255.;gl_FragColor=vec4(c,1.);}`,un);
 const pass=(m,rt)=>{q.material=m;ren.setRenderTarget(rt);ren.render(sc,cam)};
 let bloom=true,W=4,H=4;
 return{un,main,set bloom(v){bloom=v},get bloom(){return bloom},
  size(w,h){W=w;H=h;main.setSize(w,h);let a=w,b=h;for(let i=0;i<5;i++){a=Math.max(2,a>>1);b=Math.max(2,b>>1);ds[i].setSize(a,b);us[i].setSize(a,b)}},
  samples(n){if(main.samples!==n){main.samples=n;main.dispose()}},
  render(scene,camera){ren.setRenderTarget(main);ren.clear();ren.render(scene,camera);const sh=ren.shadowMap.autoUpdate;ren.shadowMap.autoUpdate=false;
   if(bloom){let src=main;for(let i=0;i<5;i++){down.uniforms.t.value=src.texture;down.uniforms.p.value.set(1/src.width,1/src.height);down.uniforms.k.value=i?0:1;pass(down,ds[i]);src=ds[i]}
    let s=ds[4];for(let i=3;i>=0;i--){upm.uniforms.t.value=s.texture;upm.uniforms.b.value=ds[i].texture;upm.uniforms.p.value.set(1/s.width,1/s.height);pass(upm,us[i]);s=us[i]}un.b.value=s.texture;un.bl.value=.16}else un.bl.value=0,un.b.value=ds[0].texture;
   un.t.value=main.texture;pass(comp,null);ren.shadowMap.autoUpdate=sh}}}
