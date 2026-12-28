// Genera las miniaturas de los circuitos con el propio juego
const{serve,open}=require('./shot.cjs'),fs=require('fs');(async()=>{const{url,s}=await serve();const{b,p}=await open(url,undefined,'window.__q=0;window.__nr=1;window.__brokers=[]');await p.waitForFunction(()=>window.__ck&&__ck.mode==='lobby',null,{timeout:40000});
for(let i=0;i<6;i++){const[d,id]=await p.evaluate(i=>{__ck.setWorld(i);__ck.W.boxM.count=0;__ck.W.coinM.count=0;return[__ck.air(456,264,1.12),__ck.W.def.id]},i);fs.writeFileSync(`thumb/t-${id}.jpg`,Buffer.from(d.split(',')[1],'base64'))}await b.close();s.close()})();
