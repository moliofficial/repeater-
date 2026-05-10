// setup-webhook.js — jalankan SEKALI setelah deploy
// Usage: node setup-webhook.js <BOT_TOKEN> <VERCEL_URL>
// Contoh: node setup-webhook.js 123456:ABC... https://repeater-bot.vercel.app

const https = require("https");

const [,, token, vercelUrl] = process.argv;

if (!token || !vercelUrl) {
  console.error("Usage: node setup-webhook.js <BOT_TOKEN> <VERCEL_URL>");
  process.exit(1);
}

const webhookUrl = `${vercelUrl.replace(/\/$/, "")}/api/webhook`;

https.get(`https://api.telegram.org/bot${token}/setWebhook?url=${encodeURIComponent(webhookUrl)}`, (res) => {
  let d = "";
  res.on("data", c => d += c);
  res.on("end", () => {
    const result = JSON.parse(d);
    if (result.ok) {
      console.log("✅ Webhook berhasil dipasang!");
      console.log("📡 URL:", webhookUrl);
    } else {
      console.error("❌ Gagal:", result.description);
    }
  });
});
