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

**Bundle:** ~/workspace/makefun/entries/best-flight-game-20261220-1200-bundle.tar.gz (180.177 byte, sha256 0688654e2d6640fce3bad428e4bb5f4a31f29a0f4e05441e2ef42737b1e3cc13) — kit segar, --no-discover --session sesi builder 44c45119-0598-42ef-9fcb-9c55e764b33e (membawa sesi koordinator 754b2445 sebagai evidence; --parent-session main chat ditolak kit karena koordinator bukan spawn main chat, jadi pola remedy --prompt-file cron body --prompt-origin scheduled), --system-prompt uploaded, --harness muse-app --provider meta --model muse-spark-1.3 --effort default --mcp none. Bundle melaporkan **0 usage rows** (pola dikenal): agen utama WAJIB re-bundle dengan --muse-usage untuk sesi builder + koordinator sebelum submit, lalu kit check ulang.
**Kit check (builder, kit segar, commit 522d2bd8a119256382b376cf0c113eb8483a315b):** 16 passed, 1 failed, 7 skipped, 5 at-submission. Satu-satunya FAIL = thinking_priced (0 usage rows, pola dikenal — fix re-bundle --muse-usage oleh agen utama). thinking_reproduces 96,5% (1663/1722), transcripts_run_record PASS, thinking_revised PASS, repo_readme/screenshot_caps/entry_vendor/license PASS.

SIAP SUBMIT — menunggu agen utama
