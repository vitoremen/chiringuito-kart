// Materiales ligeros: se dibuja directo a pantalla, sin postproceso
import*as T from'three';
export const U={t:{value:0},pool:{value:new T.Vector4(0,0,1,2)},poolA:{value:0},rim:{value:new T.Color('#fff')}};
const CODE={wind:'float hh=max(position.y,0.)/7.;transformed.x+=(sin(uT*1.6+ip.x*.07+ip.z*.1)*.5+sin(uT*3.7+ip.x)*.1)*hh*hh;',
 grass:'float hh=position.y;transformed.x+=sin(uT*2.2+ip.x*.12+ip.z*.17)*.12*hh;',
 crowd:'transformed.y+=pow(abs(sin(uT*(4.5+mod(ip.x*3.1,2.5))+ip.x*7.+ip.z*3.)),1.6)*.7;'};
// estándar con rugosidad/metal/emisión por vértice; "pool" oscurece fuera del foco de una lámpara
export function mk(o={}){
 const m=new T.MeshStandardMaterial({vertexColors:o.vc!==false,roughness:1,metalness:1,side:o.side||T.FrontSide,flatShading:!!o.flat,map:o.map||null,transparent:!!o.tr,opacity:o.op??1,envMapIntensity:o.env??1,color:o.col||'#fff',alphaTest:o.at||0});
 if(o.off){m.polygonOffset=true;m.polygonOffsetFactor=m.polygonOffsetUnits=-o.off}
 const rm=o.rm,ao=!!o.ao;
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uT:U.t,uPool:U.pool,uPA:U.poolA,uRim:U.rim});if(ao){s.uniforms.uAo={value:o.ao.t};s.uniforms.uAr={value:o.ao.r}}
  s.vertexShader='uniform float uT;varying vec2 vWX;varying vec3 vRM;'+(rm?'':'attribute vec3 rm;')+'\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRM='+(rm?`vec3(${rm.map(x=>x.toFixed(3))})`:'rm')+';\n#ifdef USE_INSTANCING\nvec3 ip=instanceMatrix[3].xyz;\n#else\nvec3 ip=vec3(0.);\n#endif\n'+(CODE[o.code]||''))
   .replace('#include <project_vertex>','#include <project_vertex>\nvec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvWX=(modelMatrix*wq).xz;');
  s.fragmentShader='uniform vec4 uPool;uniform float uPA;uniform vec3 uRim;varying vec2 vWX;varying vec3 vRM;'+(ao?'uniform sampler2D uAo;uniform vec4 uAr;':'')+'\n'+s.fragmentShader
   .replace('#include <color_fragment>','#include <color_fragment>\n'+(ao?'diffuseColor.rgb*=texture2D(uAo,(vWX-uAr.xy)/uAr.zw).r;':''))
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(vRM.x,.05,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=vRM.y;')
   .replace('#include <opaque_fragment>',`{float pl=mix(1.,mix(.34,1.25,smoothstep(uPool.w,uPool.z,distance(vWX,uPool.xy))),uPA);outgoingLight*=pl;${o.rim?`float fr=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);outgoingLight+=uRim*fr*fr*fr*${o.rim.toFixed(2)}*(.3+diffuseColor.rgb);`:''}outgoingLight+=diffuseColor.rgb*vRM.z*1.6;outgoingLight=max(vec3(0.),mix(vec3(dot(outgoingLight,vec3(.3,.59,.11))),outgoingLight,1.18));}\n#include <opaque_fragment>`)};
 m.customProgramCacheKey=()=>[o.code,o.rim,rm,ao].join('|');return m}
export function canvasTex(w,h,f,o={}){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);if(!o.lin)t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=o.clamp?T.ClampToEdgeWrapping:T.RepeatWrapping;t.anisotropy=o.an||4;if(o.nf)t.flipY=false;return t}
