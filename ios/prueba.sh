#!/bin/bash
# Abre la app en el simulador, juega sola y publica registro y capturas en la rama ios-capturas tras cada paso.
APP=io.github.vitoremen.clockworkkarts
mkdir -p out
lim() { perl -e 'alarm shift; exec @ARGV' "$@"; }   # límite de segundos para cada orden
say() { echo "$(date -u +%T) $*" | tee -a out/log.txt; }
pub() {
  rm -rf pub && cp -R out pub
  (cd pub && ls ./*.png > /dev/null 2>&1 && { sips -r 270 ./*.png; sips -Z 1300 ./*.png; } > /dev/null 2>&1
   git init -q -b ios-capturas
   git config user.name "github-actions[bot]"; git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
   git add -A && git commit -qm "Capturas de la app"
   lim 60 git push -qf "https://x-access-token:$TOKEN@github.com/$GITHUB_REPOSITORY" ios-capturas)
}
end() { say "FIN $1"; pub; exit "$2"; }

say "commit $GITHUB_SHA"; say "compilación para iPhone: $APP_RESULT"; pub
xcodebuild -project ios/ClockworkKarts.xcodeproj -scheme ClockworkKarts -configuration Debug \
  -destination 'generic/platform=iOS Simulator' -derivedDataPath build/sim build > build.log 2>&1
R=$?; grep -E " (error|warning):|\*\* BUILD" build.log | sort -u >> out/log.txt
[ $R -eq 0 ] || end "no compila" 1

ID=$(xcrun simctl list devices available -j | python3 -c "
import json,sys
d=[(r,x) for r,v in json.load(sys.stdin)['devices'].items() if 'iOS' in r for x in v if x['name'].startswith('iPhone') and 'SE' not in x['name']]
d.sort(key=lambda q:q[0]); r,x=d[-1]; print(x['name'],r.split('.')[-1],file=sys.stderr); print(x['udid'])" 2>> out/log.txt)
say arrancando; pub
lim 60 xcrun simctl boot "$ID"
lim 420 xcrun simctl bootstatus "$ID" -b > /dev/null && say arrancado || say "arranque sin terminar"
pub
for n in 1 2; do lim 180 xcrun simctl install "$ID" build/sim/Build/Products/Debug-iphonesimulator/ClockworkKarts.app && OK=1 && break; done
[ "$OK" ] && say instalada || end "no se pudo instalar" 1
pub
SIMCTL_CHILD_AUTOSTART=1 lim 120 xcrun simctl launch "$ID" $APP > launch.txt 2>&1 || say "launch sin respuesta"
cat launch.txt >> out/log.txt
DATA=$(lim 30 xcrun simctl get_app_container "$ID" $APP data)
for t in 1 2 3 4 5; do sleep 14; lim 40 xcrun simctl io "$ID" screenshot "out/$t.png" > /dev/null 2>&1 && say "captura $t"; done
pub
for i in $(seq 1 12); do [ -s "$DATA/Documents/carrera.txt" ] && break; sleep 5; done
for f in "$DATA"/Documents/*.txt; do [ -s "$f" ] && say "$(basename "$f") $(cat "$f")"; done
pgrep -f ClockworkKarts.app > /dev/null && say "la app sigue abierta" || say "LA APP NO SIGUE ABIERTA"
[ -s "$DATA/Documents/carrera.txt" ] && end bien 0 || end "la carrera no llegó a empezar" 1
