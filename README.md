# Repeater Bot — by moliw

Bot Telegram untuk generate teks berulang dengan nomor otomatis.

## Fitur
- `/repeat` — ketik teks → langsung jadi 1. teks sampai 1000. teks
- `/set` — atur angka mulai, akhir, dan separator
- `/status` — lihat setting saat ini
- Otomatis kirim sebagai file .txt kalau hasilnya > 4000 karakter

## Deploy ke Vercel

### 1. Push ke GitHub
```bash
git init
git add .
git commit -m "first commit"
git remote add origin https://github.com/moliofficial/repeater-bot.git
git push -u origin main
```

### 2. Deploy di Vercel
- Buka https://vercel.com
- Import repo dari GitHub
- Tambah Environment Variable:
  - Key: `BOT_TOKEN`
  - Value: token bot kamu dari @BotFather

### 3. Pasang Webhook (jalankan SEKALI)
```bash
node setup-webhook.js <BOT_TOKEN> <VERCEL_URL>
```
Contoh:
```bash
node setup-webhook.js 123456789:AABBcc... https://repeater-bot-moliw.vercel.app
```

## Cara pakai bot
1. Chat bot → ketik `/start`
2. Ketik `/set` untuk atur angka (default 1-1000)
3. Ketik `/repeat` → kirim teks → hasil langsung keluar
