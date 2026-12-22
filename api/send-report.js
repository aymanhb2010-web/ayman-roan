export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  const syncSecret = process.env.MAH-DHARA_SYNC_SECRET || process.env.API_SYNC_SECRET;
  if (syncSecret) {
    const provided = req.headers["x-sync-key"];
    if (provided !== syncSecret) {
      return res.status(401).json({ ok: false, error: "Unauthorized" });
    }
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const defaultChatId = process.env.TELEGRAM_CHAT_ID || "5473308847";
  const allowedChatIds = (process.env.TELEGRAM_ALLOWED_CHAT_IDS || defaultChatId)
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);

  const body = typeof req.body === "string" ? safeJsonParse(req.body) : (req.body || {});
  const { text, chatId } = body;

  if (!token) {
    return res.status(500).json({ ok: false, error: "TELEGRAM_BOT_TOKEN is missing" });
  }

  if (!text || typeof text !== "string" || !text.trim()) {
    return res.status(400).json({ ok: false, error: "Message text is required" });
  }

  const targetChatId = String(chatId || defaultChatId).trim();
  if (!allowedChatIds.includes(targetChatId)) {
    return res.status(403).json({ ok: false, error: "Target chat is not allowed" });
  }

  const cleanText = text.trim().slice(0, 4096);

  try {
    const tgResponse = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: targetChatId,
        text: cleanText,
        disable_web_page_preview: true
      })
    });

    const data = await tgResponse.json();
    if (!tgResponse.ok || !data.ok) {
      return res.status(502).json({
        ok: false,
        error: data.description || "Failed to send message to Telegram"
      });
    }

    return res.status(200).json({
      ok: true,
      messageId: data.result?.message_id ?? null
    });
  } catch (error) {
    return res.status(500).json({ ok: false, error: error.message || "Network error" });
  }
}

function safeJsonParse(raw) {
  try {
    return JSON.parse(raw);
  } catch (_) {
    return {};
  }
}