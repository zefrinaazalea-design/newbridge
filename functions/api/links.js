export async function onRequest(context) {
  const { request, env } = context;
  const corsHeaders = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-Admin-Pin"
  };

  if (request.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  // Validasi PIN dari header request (Cocokkan dengan Environment Variable atau default)
  const adminPin = env.ADMIN_PIN || "1234";
  const providedPin = request.headers.get("X-Admin-Pin");

  if (providedPin !== adminPin) {
    return new Response(JSON.stringify({ error: "PIN tidak valid" }), {
      status: 401,
      headers: corsHeaders
    });
  }

  try {
    // GET: Ambil 30 link terbaru
    if (request.method === "GET") {
      const { results } = await env.DB.prepare(
        "SELECT slug, target_url, title, thumb_url, clicks, created_at FROM links ORDER BY created_at DESC LIMIT 30"
      ).all();
      return new Response(JSON.stringify({ links: results }), { headers: corsHeaders });
    }

    // POST: Buat link pendek baru
    if (request.method === "POST") {
      const body = await request.json();
      const targetUrl = (body.target_url || "").trim();
      const title = (body.title || "Tayangan Video HD Siap Diputar").trim();
      const thumbUrl = (body.thumb_url || "").trim();
      let slug = (body.custom_slug || "").trim().toLowerCase().replace(/[^a-z0-9-]/g, "");

      if (!targetUrl.startsWith("http://") && !targetUrl.startsWith("https://")) {
        return new Response(JSON.stringify({ error: "URL tujuan harus diawali http:// atau https://" }), {
          status: 400,
          headers: corsHeaders
        });
      }

      if (!slug) {
        slug = Math.random().toString(36).substring(2, 8);
      }

      await env.DB.prepare(
        "INSERT INTO links (slug, target_url, title, thumb_url) VALUES (?, ?, ?, ?)"
      ).bind(slug, targetUrl, title, thumbUrl).run();

      return new Response(JSON.stringify({ success: true, slug }), { headers: corsHeaders });
    }

    // DELETE: Hapus link
    if (request.method === "DELETE") {
      const url = new URL(request.url);
      const slug = url.searchParams.get("slug");
      if (!slug) {
        return new Response(JSON.stringify({ error: "Slug kosong" }), { status: 400, headers: corsHeaders });
      }
      await env.DB.prepare("DELETE FROM links WHERE slug = ?").bind(slug).run();
      return new Response(JSON.stringify({ success: true }), { headers: corsHeaders });
    }

    return new Response(JSON.stringify({ error: "Method tidak didukung" }), { status: 405, headers: corsHeaders });
  } catch (err) {
    const msg = err.message.includes("UNIQUE") ? "Slug kustom sudah dipakai, gunakan nama lain." : err.message;
    return new Response(JSON.stringify({ error: msg }), { status: 500, headers: corsHeaders });
  }
}
