# Inventaris bangun ulang — 28 Nov 2026

Diperiksa: ~/workspace/pre-restore-2026-11-25/ (hanya berkas inti: AGENTS/MEMORY/SOUL/dll),
~/workspace/museng-backup-lean/ (core, crons, goals, memory, skills, wallet-backup),
seluruh ~/workspace dan mesin ini.

## Selamat (dapat dipakai lagi)
1. Spesifikasi bangunan asli lengkap — catatan grup Even Realities + GOAL.md di repo lean
   (tumpukan, batasan firmware 63 byte/baris, ASCII-safe, restart simulator sesudah edit,
   SDK pin 0.0.16, alur 3 layar, alur pairing bot, hasil uji hari ke-3).
2. Metode pipeline berita @xdropseeker (5 edisi/hari) — badan cron edisi Berita X utuh di
   repo lean (standar: berita besar, verifikasi >=2 sumber tepercaya, kredit sumber di copy).
3. Toolchain resmi tersedia lagi dari npm: @evenrealities/even_hub_sdk 0.0.16 (persis pin asli),
   @evenrealities/evenhub-cli, @evenrealities/evenhub-simulator. Node v24.22.1 + npm 10.9.4 ada.
4. Bot Telegram @onchainwirebot MASIH ADA di sisi Telegram (dibuat via BotFather 25 Nov) —
   yang hilang hanya tokennya di sisi kita (lihat bawah).
5. Akun Telegram Muse @xthethemit untuk uji live (sesi rig, pola yang sama seperti uji asli).

## Hilang total (tidak ditemukan di mana pun)
1. Folder proyek ~/workspace/even-realities lama: kode app kacamata, backend, bot, tes — HILANG.
2. Folder ~/workspace/berita-x/ (salinan edisi umpan yang dulu dibundel ke proyek) — HILANG.
   Umpan dibangun ulang segar memakai metode pipeline yang sama (berita asli terverifikasi
   >=2 sumber), BUKAN data mock — dicatat di REUSE.md.
3. Token bot @onchainwirebot — tidak ada di berkas lokal mana pun (pencarian pola token
   Telegram di seluruh workspace: nihil). Jalur pemulihan: BotFather -> /mybots ->
   @onchainwirebot -> API Token (tangan imam, +-2 menit). Semua pekerjaan lain diselesaikan
   dulu; uji live bot menunggu token.
4. CLI Even Hub + simulator instalasi lama — HILANG (diinstal ulang dari npm resmi).
5. Binding pairing lama (chat @xthethemit <-> backend) — HILANG bersama backend; pairing
   diulang pada uji live sesudah token pulih.

## Hasil bangun ulang — 28 Nov 2026
- App + backend + bot dibangun ulang penuh mengikuti spesifikasi di atas.
- Uji logika bot: 22/22 lulus (backend/test.js) — menyamai angka asli.
- Uji simulator (API otomasi resmi + tangkapan layar X): 11/11 lulus,
  termasuk render digest data asli, tap terbaca sebagai event, navigasi
  digest -> story -> send (kode pairing terbit) -> back -> back.
  Bukti: docs/simulator/01..04 PNG. Catatan: endpoint /api/screenshot/glasses
  mengembalikan frame hijau polos di lingkungan Xvfb ini (quirk readback);
  jendela simulator sendiri terverifikasi menggambar dengan benar lewat
  tangkapan layar X (ffmpeg x11grab) — skrip smoke test memakai jalur itu.
- Cacat pemotongan Telegram DIPERBAIKI: formatStoryMessage memakai judul +
  ringkasan penuh (terverifikasi tes 16-18); halaman story kacamata juga
  memuat teks penuh (464-590 byte < batas 999 byte, tanpa pemotongan).
- Paket onchain-wire-for-g2.ehpk terbangun (evenhub pack, SDK 0.0.16).
- Repo git lokal rapi, 2 commit. README + REUSE.md lengkap.
- TERSISA (penghalang): token bot @onchainwirebot — uji live pairing + kirim
  story ke @xthethemit hanya bisa jalan sesudah token dipulihkan imam via
  BotFather (/mybots -> @onchainwirebot -> API Token, +-2 menit), lalu
  taruh di backend/.bot-token (mode 600). Sesudah itu: nyalakan backend,
  minta kode pairing dari layar send, /pair dari @xthethemit, kirim story,
  verifikasi message_id di GET /api/log.
- Belum dikerjakan (tahap berikutnya sesuai brief): registrasi DoraHacks,
  video demo <=3 menit, submit (target 29 Nov 20:00 WIB).
