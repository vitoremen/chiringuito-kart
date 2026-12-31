// Textos en seis idiomas. El nombre del juego, los coches y los rivales no se traducen.
export const NAME=__NAME__;
export const LANGS=[['en','English'],['es','Español'],['fr','Français'],['de','Deutsch'],['it','Italiano'],['pt','Português']];
// una fila por texto, en el orden de LANGS
const S={
 player:['Player','Piloto','Pilote','Fahrer','Pilota','Piloto'],
 invite:['Invite','Invitar','Inviter','Einladen','Invita','Convidar'],
 copied:['Link copied','Enlace copiado','Lien copié','Link kopiert','Link copiato','Link copiado'],
 share:['Come race me! Room {0}','¡Ven a correr! Sala {0}','Viens courir ! Salon {0}','Fahr mit! Raum {0}','Vieni a correre! Stanza {0}','Vem correr! Sala {0}'],
 connecting:['Connecting…','Conectando…','Connexion…','Verbinde…','Connessione…','Conectando…'],
 room:['Room {0}','Sala {0}','Salon {0}','Raum {0}','Stanza {0}','Sala {0}'],
 inRoom:['{0} in the room','{0} en la sala','{0} dans le salon','{0} im Raum','{0} nella stanza','{0} na sala'],
 askCode:['Room code to join (yours is {0})','Código de la sala a la que quieres entrar (la tuya es {0})','Code du salon à rejoindre (le tien : {0})','Code des Raums (deiner: {0})','Codice della stanza (la tua: {0})','Código da sala (a tua: {0})'],
 badCode:['That code is not valid','Ese código no es válido','Code invalide','Ungültiger Code','Codice non valido','Código inválido'],
 askName:['Your name','Tu nombre','Ton nom','Dein Name','Il tuo nome','O teu nome'],
 you:['you','tú','toi','du','tu','tu'],
 vote:['{0} vote','{0} voto','{0} vote','{0} Stimme','{0} voto','{0} voto'],
 votes:['{0} votes','{0} votos','{0} votes','{0} Stimmen','{0} voti','{0} votos'],
 go:['Race!','¡A correr!','En piste !','Los geht’s!','Via!','Correr!'],
 goN:['Race, all {0}!','¡Corred los {0}!','En piste à {0} !','Los, alle {0}!','Via in {0}!','Correr os {0}!'],
 busy:['Race in progress','Carrera en curso','Course en cours','Rennen läuft','Gara in corso','Corrida em curso'],
 settings:['Settings','Ajustes','Réglages','Einstellungen','Impostazioni','Definições'],
 lang:['Language','Idioma','Langue','Sprache','Lingua','Idioma'],
 steer:['Steering','Volante','Direction','Lenkung','Sterzo','Direção'],
 slider:['Slider','Slider','Curseur','Regler','Cursore','Slider'],
 buttons:['Buttons','Botones','Boutons','Tasten','Pulsanti','Botões'],
 assist:['Steering assist','Ayuda al volante','Aide à la conduite','Lenkhilfe','Aiuto alla guida','Ajuda ao volante'],
 on:['On','Sí','Oui','An','Sì','Sim'],off:['Off','No','Non','Aus','No','Não'],
 rivals:['Computer rivals','Rivales automáticos','Rivaux ordinateur','Computergegner','Rivali computer','Rivais automáticos'],
 upto8:['Up to 8','Hasta 8','Jusqu’à 8','Bis zu 8','Fino a 8','Até 8'],none:['None','Ninguno','Aucun','Keine','Nessuno','Nenhum'],
 level:['Rival level','Nivel de los rivales','Niveau des rivaux','Stärke der Gegner','Livello dei rivali','Nível dos rivais'],
 easy:['Easy','Fácil','Facile','Leicht','Facile','Fácil'],mid:['Medium','Medio','Moyen','Mittel','Medio','Médio'],hard:['Hard','Difícil','Difficile','Schwer','Difficile','Difícil'],
 a2hs:['On iPhone: Share, “Add to Home Screen”, to play full screen.','En iPhone: Compartir, «Añadir a pantalla de inicio», y juegas a pantalla completa.','Sur iPhone : Partager, « Sur l’écran d’accueil », pour le plein écran.','iPhone: Teilen, „Zum Home-Bildschirm“, für Vollbild.','Su iPhone: Condividi, «Aggiungi alla schermata Home», per lo schermo intero.','No iPhone: Partilhar, «Ecrã principal», para ecrã inteiro.'],
 done:['Done','Listo','OK','Fertig','Fatto','Pronto'],
 quit:['Quit','Salir','Quitter','Ende','Esci','Sair'],sure:['Sure?','¿Seguro?','Sûr ?','Sicher?','Sicuro?','Certeza?'],
 rel:['Release!','¡Suelta!','Lâche !','Loslassen!','Rilascia!','Solta!'],
 drift:['Drift','Derrape','Dérapage','Drift','Derapata','Derrapar'],
 lobby:['Lobby','Vestíbulo','Accueil','Lobby','Atrio','Início'],again:['Race again','Otra carrera','Rejouer','Nochmal','Un’altra gara','Outra corrida'],wait:['Waiting…','Esperando…','En attente…','Warten…','Attendi…','À espera…'],
 lap:['Lap','Vuelta','Tour','Runde','Giro','Volta'],lapN:['Lap {0}','Vuelta {0}','Tour {0}','Runde {0}','Giro {0}','Volta {0}'],last:['Final lap!','¡Última vuelta!','Dernier tour !','Letzte Runde!','Ultimo giro!','Última volta!'],
 GO:['GO!','¡YA!','GO !','LOS!','VIA!','JÁ!'],
 tipStart:['Hold Drift just before green for a rocket start','Mantén Derrape justo antes del verde para salir con turbo','Maintiens Dérapage juste avant le vert pour un départ turbo','Halte Drift kurz vor Grün für einen Turbostart','Tieni Derapata poco prima del verde per partire col turbo','Segura Derrapar antes do verde para arrancar com turbo'],
 tipDrift:['Hold Drift: the car follows the bend. Steer to tighten or widen, release for a turbo','Mantén Derrape: el coche sigue la curva. Ciérrala o ábrela con el volante y suelta para el turbo','Maintiens Dérapage : la voiture suit le virage. Braque pour serrer ou élargir, lâche pour le turbo','Drift halten: Das Auto folgt der Kurve. Lenken macht sie enger oder weiter, loslassen zündet den Turbo','Tieni Derapata: l’auto segue la curva. Sterza per stringere o allargare, rilascia per il turbo','Segura Derrapar: o carro segue a curva. Vira para fechar ou abrir, solta para o turbo'],
 tip30:['Running at 30 fps: turn off Low Power Mode','Vas a 30 fps: quita el modo de bajo consumo','30 i/s : désactive le mode économie d’énergie','30 fps: Stromsparmodus ausschalten','30 fps: disattiva il risparmio energetico','30 fps: desliga o modo de pouca energia'],
 perfect:['Perfect start!','¡Salida perfecta!','Départ parfait !','Perfekter Start!','Partenza perfetta!','Arranque perfeito!'],
 trick:['Trick!','¡Pirueta!','Figure !','Trick!','Acrobazia!','Pirueta!'],slip:['Slipstream!','¡Rebufo!','Aspiration !','Windschatten!','Scia!','Cone de ar!'],
 finished:['{0} has finished','{0} ha llegado','{0} est arrivé·e','{0} ist im Ziel','{0} è al traguardo','{0} chegou'],
 behind:['Marble behind you!','¡Canica detrás!','Bille derrière toi !','Murmel hinter dir!','Biglia dietro di te!','Berlinde atrás!'],
 bub:['bubble','burbuja','bulle','Blase','bolla','bolha'],can:['marble','canica','bille','Murmel','biglia','berlinde'],chi:['gum','chicle','chewing-gum','Kaugummi','gomma','pastilha'],
 hadBub:['{0} had a bubble','{0} llevaba burbuja','{0} avait une bulle','{0} hatte eine Blase','{0} aveva una bolla','{0} tinha uma bolha'],
 youHit:['You hit {0}!','¡Le has dado a {0}!','Touché : {0} !','{0} getroffen!','Hai colpito {0}!','Acertaste em {0}!'],
 saved:['Saved by the bubble!','¡Te salva la burbuja!','Sauvé par la bulle !','Blase rettet dich!','Salvo grazie alla bolla!','A bolha salvou-te!'],
 hitCan:['Marble!','¡Canica!','Bille !','Murmel!','Biglia!','Berlinde!'],hitChi:['Gum!','¡Chicle!','Chewing-gum !','Kaugummi!','Gomma!','Pastilha!'],
 hitCanBy:['Marble from {0}!','¡Canica de {0}!','Bille de {0} !','Murmel von {0}!','Biglia di {0}!','Berlinde de {0}!'],hitChiBy:['Gum from {0}!','¡Chicle de {0}!','Chewing-gum de {0} !','Kaugummi von {0}!','Gomma di {0}!','Pastilha de {0}!'],
 ink:['Ink!','¡Tinta!','Encre !','Tinte!','Inchiostro!','Tinta!'],inkBy:['Ink from {0}!','¡Tinta de {0}!','Encre de {0} !','Tinte von {0}!','Inchiostro di {0}!','Tinta de {0}!'],inkOut:['Everyone ahead is inked!','¡Tintazo a los de delante!','Encre pour ceux de devant !','Tinte für alle vor dir!','Inchiostro a chi è davanti!','Tinta em quem vai à frente!'],
 ob0:['Spinning top!','¡Peonzazo!','Toupie !','Kreisel!','Trottola!','Pião!'],ob1:['Orange!','¡Naranjazo!','Orange !','Orange!','Arancia!','Laranja!'],ob2:['Robot!','¡Robotazo!','Robot !','Roboter!','Robot!','Robô!'],ob3:['Ladybird!','¡Mariquita!','Coccinelle !','Marienkäfer!','Coccinella!','Joaninha!'],ob4:['Rubber duck!','¡Patazo!','Canard !','Quietscheente!','Paperella!','Patinho!'],ob5:['Tyre!','¡Neumático!','Pneu !','Reifen!','Gomma!','Pneu!'],
 win:['You win!','¡Victoria!','Victoire !','Sieg!','Vittoria!','Vitória!'],place:['{0} place','{0} puesto','{0} place','{0} Platz','{0} posto','{0} lugar'],ofN:['{0} of {1}','{0} de {1}','{0} sur {1}','{0} von {1}','{0} di {1}','{0} de {1}'],timeUp:['Time’s up','Tiempo agotado','Temps écoulé','Zeit abgelaufen','Tempo scaduto','Tempo esgotado'],racing:['racing','en pista','en piste','fährt','in pista','em pista'],
 t_cuarto:['The Bedroom','El cuarto','La chambre','Kinderzimmer','La cameretta','O quarto'],t_cocina:['The Kitchen','La cocina','La cuisine','Die Küche','La cucina','A cozinha'],t_escritorio:['The Desk','El escritorio','Le bureau','Der Schreibtisch','La scrivania','A secretária'],t_jardin:['The Garden','El jardín','Le jardin','Der Garten','Il giardino','O jardim'],t_bano:['The Bathroom','El baño','La salle de bain','Das Bad','Il bagno','A casa de banho'],t_garaje:['The Garage','El garaje','Le garage','Die Garage','Il garage','A garagem'],
 g_cuarto:['Rug, blocks and a bear','Alfombra, bloques y un oso','Tapis, cubes et un ours','Teppich, Klötze, ein Bär','Tappeto, cubi e un orso','Tapete, blocos e um urso'],g_cocina:['Under the table','Por debajo de la mesa','Sous la table','Unterm Tisch durch','Sotto il tavolo','Por baixo da mesa'],g_escritorio:['Night, by lamplight','De noche, con el flexo','La nuit, sous la lampe','Nachts im Lampenlicht','Di notte, con la lampada','À noite, com o candeeiro'],g_jardin:['Hills and flowerpots','Cuestas entre macetas','Des côtes et des pots','Hügel und Blumentöpfe','Salite e vasi','Subidas entre vasos'],g_bano:['Wet and slippery','Mojado: resbala','Mouillé : ça glisse','Nass und rutschig','Bagnato: si scivola','Molhado: escorrega'],g_garaje:['Fast, with a bridge','Rápido y con puente','Rapide, avec un pont','Schnell, mit Brücke','Veloce, con ponte','Rápido e com ponte'],
 c0:['Showroom sports car','Deportivo de escaparate','Sportive de vitrine','Sportwagen aus der Vitrine','Sportiva da vetrina','Desportivo de montra'],c1:['Big wheels, no manners','Ruedas grandes, cero modales','Grosses roues, zéro manières','Große Räder, null Manieren','Ruote grandi, zero maniere','Rodas grandes, zero modos'],c2:['Always on holiday','Siempre va de vacaciones','Toujours en vacances','Immer im Urlaub','Sempre in vacanza','Sempre de férias'],c3:['A racing classic','Clásico de carreras','Un classique des circuits','Rennsport-Klassiker','Un classico delle corse','Clássico das corridas'],c4:['Gets there first','Llega antes que tú','Arrive avant toi','Schneller da als du','Arriva prima di te','Chega antes de ti'],c5:['Half car, half engine','Medio coche, medio motor','Mi-voiture, mi-moteur','Halb Auto, halb Motor','Metà auto, metà motore','Meio carro, meio motor'],c6:['Serves cold overtakes','Reparte frío y adelantamientos','Glaces et dépassements','Eiskalte Überholmanöver','Sorpassi al gelato','Ultrapassagens geladas'],c7:['Prototype, no brakes','Prototipo sin frenos','Prototype sans freins','Prototyp ohne Bremsen','Prototipo senza freni','Protótipo sem travões'],
 aSound:['Sound','Sonido','Son','Ton','Audio','Som'],aTrack:['Track','Circuito','Circuit','Strecke','Circuito','Circuito'],aCar:['Car','Coche','Voiture','Auto','Auto','Carro'],aName:['Change name','Cambiar nombre','Changer de nom','Name ändern','Cambia nome','Mudar nome'],aItem:['Use item','Usar objeto','Utiliser l’objet','Item benutzen','Usa oggetto','Usar objeto']};
let L=0;export const lang=()=>LANGS[L][0];
export function setLang(c){const i=LANGS.findIndex(l=>l[0]===c);L=i<0?0:i;document.documentElement.lang=lang();
 for(const e of document.querySelectorAll('[data-i]'))e.textContent=t(e.dataset.i);for(const e of document.querySelectorAll('[data-a]'))e.setAttribute('aria-label',t(e.dataset.a))}
export const guess=()=>{for(const l of navigator.languages||[navigator.language||'en']){const c=String(l).slice(0,2).toLowerCase();if(LANGS.some(x=>x[0]===c))return c}return'en'};
export const t=(k,...a)=>{const r=S[k];if(!r)return k;let s=r[L]||r[0];a.forEach((v,i)=>{s=s.split('{'+i+'}').join(v)});return s};
export const sup=n=>[()=>{const d=n%10,h=n%100;return d===1&&h!==11?'st':d===2&&h!==12?'nd':d===3&&h!==13?'rd':'th'},()=>'º',()=>n===1?'er':'e',()=>'.',()=>'º',()=>'º'][L]();
export const ord=n=>L===1||L===5?n+'.º':n+sup(n);
export const KEYS=S;
