// Geometría procedural con color por vértice y atributo rm = (rugosidad, metal, emisión)
import*as T from'three';
export const V=(x,y,z)=>new T.Vector3(x,y,z);
export function P(g,col,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx){
 g=g.index?g.toNonIndexed():g.clone();g.applyMatrix4(new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),V(sx,sy,sz)));
 const n=g.attributes.position.count,a=new Float32Array(n*3),c=new T.Color(),r=new Float32Array(n*3);
 for(let i=0;i<n;i++){if(i%3===0)c.set(typeof col==='function'?col(i/3|0):col);a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b;r[i*3]=.5}
 g.setAttribute('color',new T.BufferAttribute(a,3));g.deleteAttribute('uv');g.setAttribute('rm',new T.BufferAttribute(r,3));return g}
export const as=(r,m,e,ps)=>{for(const g of ps){const a=g.attributes.rm.array;for(let i=0;i<a.length;i+=3){a[i]=r;a[i+1]=m;a[i+2]=e}}return ps};
export function merge(ps,ks=['position','normal','color','rm']){const o=new T.BufferGeometry();for(const k of ks){const L=ps.reduce((s,g)=>s+g.attributes[k].array.length,0),a=new Float32Array(L);let i=0;for(const g of ps){a.set(g.attributes[k].array,i);i+=g.attributes[k].array.length}o.setAttribute(k,new T.BufferAttribute(a,k==='uv'?2:3))}return o}
const Mx=new T.Matrix4,Qx=new T.Quaternion,Ex=new T.Euler;
export const move=(ps,x,y,z,ry=0,s=1,rx=0,rz=0)=>{Mx.compose(V(x,y,z),Qx.setFromEuler(Ex.set(rx,ry,rz,'YXZ')),V(s,s,s));for(const g of ps)g.applyMatrix4(Mx);return ps};
// caja con cantos biselados: 28 triángulos
export const rb=(x,y,z,r=.1,n=1)=>{r=Math.min(r,x*.49,y*.49,z*.49);const h=new T.Shape(),a=x/2-r,b=y/2-r;h.moveTo(-a,-b);h.lineTo(a,-b);h.lineTo(a,b);h.lineTo(-a,b);h.lineTo(-a,-b);const g=new T.ExtrudeGeometry(h,{depth:z-2*r,bevelEnabled:true,bevelThickness:r,bevelSize:r,bevelSegments:n,curveSegments:1});g.translate(0,0,r-z/2);return g};
export const box=(x,y,z)=>new T.BoxGeometry(x,y,z),cyl=(a,b,h,n=14,o=false)=>new T.CylinderGeometry(a,b,h,n,1,o),sph=(r,w=16,h=11)=>new T.SphereGeometry(r,w,h),cone=(r,h,n=12,o=false)=>new T.ConeGeometry(r,h,n,1,o),tor=(r,t,a=8,b=20)=>new T.TorusGeometry(r,t,a,b);
export const lathe=(p,n=18)=>new T.LatheGeometry(p.map(q=>new T.Vector2(q[0],q[1])),n);
export const tube=(p,r,n=24,k=7,cl=false)=>new T.TubeGeometry(new T.CatmullRomCurve3(p.map(q=>V(...q)),cl),n,r,k,cl);
export const poly=(pts,d,bv=0)=>{const s=new T.Shape(pts.map(p=>new T.Vector2(p[0],p[1])));const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:bv>0,bevelThickness:bv,bevelSize:bv,bevelSegments:1,curveSegments:8});g.translate(0,0,-d/2);return g};
// carrocería: secciones [z, semiancho, y0, y1, n, ancho arriba/abajo] unidas por una curva suave
export function shell(st,{seg=20,rows=22,arc=null,off=0}={}){
 const cr=(a,b,c,d,t)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a))),n=st.length,S=[];for(let i=0;i<=rows;i++){const u=i/rows*(n-1),k=Math.min(n-2,Math.floor(u)),t=u-k,g=j=>st[Math.max(0,Math.min(n-1,j))];S.push(st[0].map((_,q)=>cr(g(k-1)[q],g(k)[q],g(k+1)[q],g(k+2)[q],t)))}
 const pos=[],ix=[],[a0,a1]=arc||[0,Math.PI*2],full=!arc;for(const[z,w,y0,y1,e,tp]of S){const h=(y1-y0)/2,m=(y1+y0)/2;for(let j=0;j<=seg;j++){const a=a0+(a1-a0)*j/seg,c=Math.cos(a),s=Math.sin(a),px=Math.sign(c)*Math.abs(c)**(2/e),py=Math.sign(s)*Math.abs(s)**(2/e);pos.push(px*(w*(py>0?1+(tp-1)*py:1)+off),m+py*(h+off),z)}}
 const r=seg+1;for(let i=0;i<rows;i++)for(let j=0;j<seg;j++){const a=i*r+j;ix.push(a,a+1,a+r,a+1,a+r+1,a+r)}
 if(full)for(const[i,f]of[[0,1],[rows,0]]){const c=pos.length/3,s=S[i];pos.push(0,(s[2]+s[3])/2,s[0]);for(let j=0;j<seg;j++){const a=i*r+j;f?ix.push(c,a+1,a):ix.push(c,a,a+1)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();
 if(full){const N=g.attributes.normal;for(let i=0;i<=rows;i++){const a=i*r,b=a+seg,v=V(N.getX(a)+N.getX(b),N.getY(a)+N.getY(b),N.getZ(a)+N.getZ(b)).normalize();N.setXYZ(a,v.x,v.y,v.z);N.setXYZ(b,v.x,v.y,v.z)}}
 g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));return g}
