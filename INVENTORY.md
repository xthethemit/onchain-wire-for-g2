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
