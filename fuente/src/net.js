// Sala online sin cuentas: dos servidores MQTT públicos a la vez; si uno falla, sigue el otro.
// Cualquiera con el código de sala puede leer lo que se envía (apodo y posición).
import mqtt from'mqtt';
const BROKERS=['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'];
const AB='ABCDEFGHJKMNPQRSTUVWXYZ23456789',rand=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>AB[b%AB.length]).join('');
const read=()=>{const h=location.hash.slice(1).toUpperCase();return/^[A-Z0-9]{8}$/.test(h)?h:null};
export function connect(onChange){
 let code=read();if(!code){code=rand(8);history.replaceState(null,'','#'+code)}
 addEventListener('hashchange',()=>{const c=read();if(c&&c!==code)location.reload()});
 const id=rand(12).toLowerCase(),base='chiringuito-kart/v6/'+code+'/',peers=new Map;let pres={},seq=0,up=false,out=0,last=0;
 const net={id,code,peers,get up(){return up},set(p){Object.assign(pres,p);for(const k in pres)if(pres[k]===null)delete pres[k];if(!out)out=setTimeout(tx,Math.max(0,62-(Date.now()-last)))},on:null};
 const cs=(window.__brokers||BROKERS).map(u=>mqtt.connect(u,{clientId:'ck'+rand(16),clean:true,keepalive:20,reconnectPeriod:2500,connectTimeout:8000,will:{topic:base+id,payload:'',qos:0,retain:false}}));
 const state=()=>{const s=cs.some(c=>c.ready);if(s!==up){up=s;onChange()}};
 const pub=m=>{for(const c of cs)if(c.ready)c.publish(base+id,m,{qos:0})};
 function tx(){clearTimeout(out);out=0;last=Date.now();const m=JSON.stringify({n:++seq,d:pres});if(m.length<4500)pub(m)}
 const drop=p=>{if(peers.delete(p))onChange()};
 for(const c of cs){c.on('connect',()=>c.subscribe(base+'+',e=>{if(!e){c.ready=true;state();tx()}}));c.on('close',()=>{c.ready=false;state()});c.on('error',()=>{});
  c.on('message',(t,b)=>{const p=t.slice(base.length);if(p===id||!/^[a-z0-9]{12}$/.test(p)||b.length>4600)return;
   if(!b.length){const x=peers.get(p);if(x)x.wl=Date.now();return}
   let m;try{m=JSON.parse(b.toString())}catch{return}if(!m||!Number.isInteger(m.n)||!m.d||typeof m.d!=='object'||Array.isArray(m.d))return;if(m.bye){drop(p);return}
   const x=peers.get(p);if(x){x.t=Date.now();if(m.n<=x.n)return;x.n=m.n;x.d=m.d}else{if(peers.size>=23)return;peers.set(p,{id:p,d:m.d,n:m.n,t:Date.now()});net.set({});onChange()}net.on&&net.on(peers.get(p))})}
 setInterval(()=>{if(Date.now()-last>1800)tx();for(const[p,x]of peers)if(Date.now()-x.t>(x.wl>x.t?1400:8000))drop(p)},1000);
 addEventListener('pagehide',()=>pub(JSON.stringify({n:++seq,bye:1,d:{}})));addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
 return net}
