// Puente con la app de iPhone. En la web no hace nada.
const h=window.webkit&&window.webkit.messageHandlers&&window.webkit.messageHandlers.native;
export const IOS=!!h;
export const WEB=IOS?'https://vitoremen.github.io/chiringuito-kart/':location.href.split('#')[0];
export const post=m=>{if(!h)return false;h.postMessage(m);return true};
export const haptic=ms=>post({t:'haptic',v:ms<14?0:ms<30?1:2});
export const share=x=>post({t:'share',text:x.text,url:x.url});
if(IOS)document.documentElement.classList.add('ios');
