// Banderas dibujadas en SVG: se ven igual en todos los móviles
const f=x=>'<svg class="fl" viewBox="0 0 27 19" preserveAspectRatio="none" aria-hidden="true">'+x+'</svg>',v=(a,b,c)=>f(`<path fill="${a}" d="M0 0h9v19H0z"/><path fill="${b}" d="M9 0h9v19H9z"/><path fill="${c}" d="M18 0h9v19h-9z"/>`);
export const FLAGS={
 en:f('<path fill="#012169" d="M0 0h27v19H0z"/><path stroke="#fff" stroke-width="4" d="m0 0 27 19M27 0 0 19"/><path stroke="#c8102e" stroke-width="1.500" d="m0 0 27 19M27 0 0 19"/><path stroke="#fff" stroke-width="6.500" d="M13.500 0v19M0 9.500h27"/><path stroke="#c8102e" stroke-width="3.800" d="M13.500 0v19M0 9.500h27"/>'),
 es:f('<path fill="#c60b1e" d="M0 0h27v19H0z"/><path fill="#ffc400" d="M0 4.750h27v9.500H0z"/><path fill="#c60b1e" d="M6 7h4.400v3.300a2.200 2.200 0 0 1-4.400 0z"/><path fill="#ad1519" d="M6 5.700h4.400v1H6zM4.300 6.800h.9v5.600h-.9zM11.200 6.800h.9v5.600h-.9z"/>'),
 fr:v('#0055a4','#fff','#ef4135'),
 de:f('<path d="M0 0h27v6.340H0z"/><path fill="#d00" d="M0 6.330h27v6.340H0z"/><path fill="#ffce00" d="M0 12.660h27V19H0z"/>'),
 it:v('#009246','#fff','#ce2b37'),
 pt:f('<path fill="#d00c27" d="M0 0h27v19H0z"/><path fill="#060" d="M0 0h10.800v19H0z"/><circle cx="10.800" cy="9.500" r="4" fill="#ffe000"/><path fill="#d00c27" d="M8.700 7h4.200v3a2.100 2.100 0 0 1-4.200 0z"/><path fill="#fff" d="M9.800 8.100H11.800v1.900a1 1 0 0 1-2 0z"/>')};
