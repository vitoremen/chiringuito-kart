# Clockwork Karts para iPhone

El proyecto lleva el juego dentro de la app: al compilar copia `index.html`, `game.js`, fuentes y miniaturas de la raíz del repositorio.

## Probarla en tu iPhone (gratis, necesita un Mac)
1. Instala Xcode y abre `ios/ClockworkKarts.xcodeproj`.
2. En *Signing & Capabilities*, elige tu Apple ID en *Team*. Si el identificador está ocupado, cámbialo.
3. Conecta el iPhone y pulsa ▶. Con una cuenta gratuita la app caduca a los pocos días y hay que volver a instalarla.

## Repartirla a amigos (TestFlight) o publicarla
Hace falta el Apple Developer Program (99 USD al año). Después: *Product → Archive → Distribute App*.

## Compilación automática
`.github/workflows/ios.yml` la compila en un Mac de GitHub con cada cambio, la abre en el simulador y deja las capturas en la rama `ios-capturas`.
