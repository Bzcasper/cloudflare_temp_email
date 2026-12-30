// Minimal Cloudflare Email Routing receiver named "reg-mail".
// The zone's enabled catch-all routing rule already targets this worker name;
// it simply stores incoming mail into the same D1 (reg-factory-temp-email)
// that reg-factory-temp-email serves via /api/mails.
export default {
  async email(message, env, ctx) {
    const to = String(message.to || "").trim().toLowerCase();
    if (!to || !to.includes("@")) {
      message.setReject("Bad recipient");
      return;
    }
    const raw = await new Response(message.raw).text();
    const messageId = message.headers.get("Message-ID");
    try {
      const res = await env.DB.prepare(
        "INSERT INTO raw_mails (source, address, raw, message_id) VALUES (?, ?, ?, ?)"
      )
        .bind(message.from, to, raw, messageId)
        .run();
      if (res && res.success === false) {
        message.setReject(`Failed save message to ${to}`);
      } else {
        console.log(`saved mail for ${to} (${message.from})`);
      }
    } catch (e) {
      message.setReject("save failed");
      console.error("save error", e);
    }
  },
  async fetch() {
    return new Response("reg-mail receiver OK");
  },
};