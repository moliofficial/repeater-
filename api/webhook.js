const https = require("https");

const TOKEN = process.env.BOT_TOKEN;
const API = `https://api.telegram.org/bot${TOKEN}`;

function tgPost(method, body) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const url = new URL(`${API}/${method}`);
    const req = https.request({
      hostname: url.hostname,
      path: url.pathname,
      method: "POST",
      headers: { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(data) },
    }, (res) => {
      let d = "";
      res.on("data", (c) => (d += c));
      res.on("end", () => resolve(JSON.parse(d)));
    });
    req.on("error", reject);
    req.write(data);
    req.end();
  });
}

function sendMessage(chat_id, text, extra = {}) {
  return tgPost("sendMessage", { chat_id, text, parse_mode: "HTML", ...extra });
}

// ── Session simpan state user (in-memory, cukup untuk Vercel serverless) ──
const sessions = {};

function getSession(id) {
  if (!sessions[id]) sessions[id] = { step: "idle", text: "", start: 1, end: 1000, sep: ". " };
  return sessions[id];
}

const SEPS = {
  "1": ". ",
  "2": ") ",
  "3": "- ",
  "4": ": ",
  "5": " | ",
  "6": "→ ",
};

const HELP = `<b>📋 REPEATER BOT</b> <i>by moliw</i>

Perintah yang tersedia:

/repeat — mulai generate teks
/set — atur konfigurasi (angka & separator)
/status — lihat setting saat ini
/help — bantuan ini
/cancel — batalkan proses

<i>Contoh hasil:</i>
1. halo dunia
2. halo dunia
3. halo dunia
...`;

async function handleMessage(msg) {
  const chatId = msg.chat.id;
  const text = (msg.text || "").trim();
  const sess = getSession(chatId);

  // ── COMMANDS ──
  if (text === "/start") {
    sess.step = "idle";
    return sendMessage(chatId, `Halo! 👋\n\n${HELP}`);
  }

  if (text === "/help") {
    return sendMessage(chatId, HELP);
  }

  if (text === "/cancel") {
    sess.step = "idle";
    return sendMessage(chatId, "✅ Dibatalkan. Ketik /repeat untuk mulai lagi.");
  }

  if (text === "/status") {
    return sendMessage(chatId,
      `⚙️ <b>Setting saat ini:</b>\n\n` +
      `Mulai: <code>${sess.start}</code>\n` +
      `Akhir: <code>${sess.end}</code>\n` +
      `Separator: <code>${sess.sep.trim() || "(spasi)"}</code>\n` +
      `Total baris: <code>${(sess.end - sess.start + 1).toLocaleString("id")}</code>`
    );
  }

  if (text === "/repeat") {
    sess.step = "wait_text";
    return sendMessage(chatId,
      `✏️ <b>Kirim teks yang mau diulang:</b>\n\n<i>Contoh: halo dunia</i>`
    );
  }

  if (text === "/set") {
    sess.step = "set_start";
    return sendMessage(chatId,
      `⚙️ <b>Setting — Angka Mulai</b>\n\nKetik angka awal (sekarang: <code>${sess.start}</code>):`
    );
  }

  // ── FLOW: set config ──
  if (sess.step === "set_start") {
    const n = parseInt(text);
    if (isNaN(n)) return sendMessage(chatId, "❌ Harus angka! Coba lagi:");
    sess.start = n;
    sess.step = "set_end";
    return sendMessage(chatId, `✅ Mulai: <code>${n}</code>\n\n📍 Sekarang ketik angka <b>akhir</b> (sekarang: <code>${sess.end}</code>):`);
  }

  if (sess.step === "set_end") {
    const n = parseInt(text);
    if (isNaN(n)) return sendMessage(chatId, "❌ Harus angka! Coba lagi:");
    if (n < sess.start) return sendMessage(chatId, `❌ Harus lebih besar dari ${sess.start}! Coba lagi:`);
    if (n - sess.start + 1 > 5000) return sendMessage(chatId, `❌ Maksimal 5.000 baris per generate. Kurangi rentangnya:`);
    sess.end = n;
    sess.step = "set_sep";
    return sendMessage(chatId,
      `✅ Akhir: <code>${n}</code>\n\n📍 Pilih <b>separator</b>:\n\n` +
      `1 → <code>1. teks</code>\n` +
      `2 → <code>1) teks</code>\n` +
      `3 → <code>1- teks</code>\n` +
      `4 → <code>1: teks</code>\n` +
      `5 → <code>1 | teks</code>\n` +
      `6 → <code>1→ teks</code>\n\nKetik angka 1-6:`
    );
  }

  if (sess.step === "set_sep") {
    const s = SEPS[text.trim()];
    if (!s) return sendMessage(chatId, "❌ Ketik angka 1-6:");
    sess.sep = s;
    sess.step = "idle";
    return sendMessage(chatId,
      `✅ <b>Setting tersimpan!</b>\n\n` +
      `Mulai: <code>${sess.start}</code> | Akhir: <code>${sess.end}</code> | Sep: <code>${sess.sep.trim()}</code>\n\n` +
      `Ketik /repeat untuk generate sekarang!`
    );
  }

  // ── FLOW: repeat ──
  if (sess.step === "wait_text") {
    if (!text || text.startsWith("/")) return sendMessage(chatId, "❌ Kirim teks dulu (bukan command):");
    sess.text = text;
    sess.step = "idle";

    const count = sess.end - sess.start + 1;
    const lines = [];
    for (let i = sess.start; i <= sess.end; i++) lines.push(i + sess.sep + sess.text);
    const result = lines.join("\n");

    // Telegram max message 4096 char — kirim sebagai file kalau panjang
    if (result.length <= 4000) {
      await sendMessage(chatId,
        `✅ <b>${count.toLocaleString("id")} baris</b> siap!\n\n<code>${result}</code>`
      );
    } else {
      // Kirim sebagai dokumen .txt
      await sendAsDocument(chatId, result, `repeater-moliw-${Date.now()}.txt`,
        `✅ <b>${count.toLocaleString("id")} baris</b> — terlalu panjang, dikirim sebagai file 📄`
      );
    }
    return;
  }

  // ── DEFAULT ──
  return sendMessage(chatId, `Ketik /help untuk lihat daftar perintah.`);
}

async function sendAsDocument(chatId, content, filename, caption) {
  const boundary = "----BotFormBoundary" + Date.now();
  const fileBuffer = Buffer.from(content, "utf-8");

  const body = Buffer.concat([
    Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="chat_id"\r\n\r\n${chatId}\r\n` +
      `--${boundary}\r\nContent-Disposition: form-data; name="caption"\r\n\r\n${caption}\r\n` +
      `--${boundary}\r\nContent-Disposition: form-data; name="parse_mode"\r\n\r\nHTML\r\n` +
      `--${boundary}\r\nContent-Disposition: form-data; name="document"; filename="${filename}"\r\nContent-Type: text/plain\r\n\r\n`
    ),
    fileBuffer,
    Buffer.from(`\r\n--${boundary}--\r\n`),
  ]);

  return new Promise((resolve, reject) => {
    const url = new URL(`${API}/sendDocument`);
    const req = https.request({
      hostname: url.hostname,
      path: url.pathname,
      method: "POST",
      headers: {
        "Content-Type": `multipart/form-data; boundary=${boundary}`,
        "Content-Length": body.length,
      },
    }, (res) => {
      let d = "";
      res.on("data", (c) => (d += c));
      res.on("end", () => resolve(JSON.parse(d)));
    });
    req.on("error", reject);
    req.write(body);
    req.end();
  });
}

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(200).send("Repeater Bot by moliw 🟢");
  try {
    const { message, callback_query } = req.body;
    if (message) await handleMessage(message);
  } catch (e) {
    console.error(e);
  }
  res.status(200).json({ ok: true });
};
