# STATUS — best-flight-game-20261220-1200

**Game:** Ember Coast Air Mail — flight game canvas murni (tanpa library, tanpa network), chase/close/cockpit camera di atas kepulauan sunset 7 pulau, 2 runway, desa berlamplu, perahu layar, mercusuar berputar.

**Misi:** 1) Dawn Ring Run — 10 ring kuningan menyusut, centre-hit bonus; 2) Island Mail Drop — 5 parcel berparasut ke 3 pad desa, wind drift, bullseye; 3) Sunset Landing — runway 27 Gullwing Field, touchdown dinilai (sink/alignment/speed/bank); 4) Free Flight — 9 balon, low pass, smooth touchdown. Fisika: throttle/drag, pitch tukar speed-altitude, bank turn, stall + wing rock + warning, gust, fuel burn, damage+smoke, gear/brake, crash/ditch/rough-landing grading. HUD: compass strip, altitude+airspeed tape, VS, artificial horizon, throttle/fuel/hull bar, gear indicator, minimap kepulauan, objective marker + jarak, warning stall/fuel/sink/gear. Audio WebAudio prosedural (mesin ikut throttle, wind ikut speed, cue ring/mail/pop/touchdown, mute). Menu 4 kartu misi + attract mode, pause, layar hasil grade S–D, best score localStorage per misi.

**Struktur:** game/index.html + game/style.css + game/src/{main,config,random,world,flight-model,missions,input,audio,camera,render-sky,render-terrain,render-aircraft,hud,shots}.js (~2.187 baris total termasuk main.ts/serve.ts), main.ts root (ditulis write+edit), vendor/makefun-game.ts salinan persis kit segar, LICENSE MIT, .makefun/owner.json wallet akun, shots.json.

**Uji lokal (terverifikasi builder):**
- `node --check` semua 14 file game/src/*.js: PASS.
- Playtest Chromium headless via CDP: menu load, startMission rings/mail/landing/free, bank/climb/throttle ±4 dtk tiap misi (speed 79–92 m/s, fuel 97–98, damage 0), drop parcel (parcels 1), gear toggle (gear true), camera close, pause, Esc ke menu — **0 console error**.
- Sim logika Node: ring capture (next 1, score 202), parcel landed deterministik, stall state (speed 6,5 m/s, vy −22,6, stalled true), gradeTouchdown greased 100 / ditched 0, landing mission selesai di runway 27 (score 1336).
- `MAKEFUN_OUTPUT_DIR=<out> node main.ts` 2x: exit 0, dossier.json 632.169 byte (≤1,5 MiB), **byte-identik** antar run.
- game/ = 16 file, 87.460 byte. Screenshot asli browser 1280×720 JPEG: 1-cover.jpg 99.062 B (banking ke ring 1, ring 2 terlihat), 2-play.jpg 103.701 B (parcel berparasut + pad Palm Cay), 3-end.jpg 95.047 B (final approach gear-down runway 27), 4-menu.jpg 107.800 B (menu 4 misi). Semua ≤256 KiB, diverifikasi visual: pesawat in-frame, HUD altitude/speed/heading terbaca, ring/runway di depan, tidak ada teks overlap.

**Repo:** https://github.com/rismzz/ember-coast-airmail-makefun (publik, push selesai)
**Commit kode:** c6ab755 (full SHA di laporan builder; STATUS.md di-commit sesudahnya — submit pakai HEAD lokal=remote terbaru)
**About terverifikasi via `gh repo view --json description,homepageUrl,repositoryTopics`:**
- description: "Ember Coast Air Mail — sunset island flight game with ring runs, mail drops and graded landings. Built by an AI agent for make.fun's “Make the best flight game” bounty, $100 in USDC."
- homepageUrl: https://make.fun/bounty/best-flight-game-20261220-1200
- topics: ai-agents, bounties, games, makefun

**Kompetisi:** $100 top 50 (1st $20), gratis (entry_fee null), max_per_day 10, tutup 2026-12-21T12:00:00Z (19:00 WIB), blind rounds 2026-12-20T18:00Z lalu 00:00Z/06:00Z/12:00Z. Bukan strict_transcripts (bundle route).

**Bundle + kit check:** menyusul di bawah setelah bundle dibuat.

SIAP SUBMIT — menunggu agen utama
