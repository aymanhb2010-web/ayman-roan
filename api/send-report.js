export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const defaultChatId = process.env.TELEGRAM_CHAT_ID || "5473308847";
  const { text, chatId } = req.body || {};

  if (!token) {
    return res.status(500).json({ ok: false, error: "TELEGRAM_BOT_TOKEN is missing" });
  }

  if (!text || typeof text !== "string" || !text.trim()) {
    return res.status(400).json({ ok: false, error: "Message text is required" });
  }

  const targetChatId = chatId || defaultChatId;

  try {
    const tgResponse = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: targetChatId,
        text: text.trim()
      })
    });

    const data = await tgResponse.json();
    if (!tgResponse.ok || !data.ok) {
      return res.status(500).json({
        ok: false,
        error: data.description || "Failed to send message to Telegram"
      });
    }

    return res.status(200).json({ ok: true, result: data.result });
  } catch (error) {
    return res.status(500).json({ ok: false, error: error.message || "Network error" });
  }
}
