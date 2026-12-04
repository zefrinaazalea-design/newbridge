function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export async function onRequestGet(context) {
  const { params, env, request, waitUntil } = context;
  const slug = params.slug;
  const url = new URL(request.url);

  const row = await env.DB.prepare(
    "SELECT target_url, title, thumb_url FROM links WHERE slug = ?"
  ).bind(slug).first();

  if (!row) {
    return Response.redirect(url.origin + "/", 302);
  }

  // Tambah counter klik di latar belakang tanpa memperlambat loading halaman
  waitUntil(
    env.DB.prepare("UPDATE links SET clicks = clicks + 1 WHERE slug = ?").bind(slug).run()
  );

  const safeTitle = escapeHtml(row.title);
  const safeTarget = escapeHtml(row.target_url);
  const defaultThumb = "https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=800&q=80";
  const safeThumb = escapeHtml(row.thumb_url && row.thumb_url.startsWith("http") ? row.thumb_url : defaultThumb);
  const pageUrl = escapeHtml(url.href);

  const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${safeTitle}</title>
  <meta name="description" content="Klik untuk memutar tayangan video lengkap dengan kualitas HD.">
  
  <!-- Dynamic Open Graph untuk Crawler Facebook -->
  <meta property="og:type" content="article">
  <meta property="og:title" content="${safeTitle}">
  <meta property="og:description" content="Tonton video selengkapnya di pemutar media.">
  <meta property="og:image" content="${safeThumb}">
  <meta property="og:url" content="${pageUrl}">

  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: system-ui, -apple-system, sans-serif; }
    body { background: #0f172a; color: #f8fafc; display: flex; justify-content: center; align-items: center; min-height: 100vh; padding: 20px; }
    .card { background: #1e293b; max-width: 480px; width: 100%; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.4); border: 1px solid #334155; }
    .thumb-wrap { position: relative; width: 100%; aspect-ratio: 16/9; background: #000; overflow: hidden; display: block; }
    .thumb-wrap img { width: 100%; height: 100%; object-fit: cover; opacity: 0.88; }
    .play-badge { position: absolute; inset: 0; display: flex; justify-content: center; align-items: center; background: rgba(0,0,0,0.28); }
    .play-icon { width: 64px; height: 64px; background: #2563eb; border-radius: 50%; display: flex; justify-content: center; align-items: center; box-shadow: 0 4px 15px rgba(37,99,235,0.5); }
    .play-icon svg { width: 28px; height: 28px; fill: #fff; margin-left: 4px; }
    .content { padding: 24px; text-align: center; }
    h1 { font-size: 1.2rem; margin-bottom: 10px; line-height: 1.4; }
    p { font-size: 0.9rem; color: #94a3b8; margin-bottom: 24px; line-height: 1.5; }
    .btn { display: inline-block; width: 100%; padding: 14px 20px; background: #2563eb; color: #fff; text-decoration: none; font-weight: 600; border-radius: 10px; transition: background 0.2s; }
    .btn:hover { background: #1d4ed8; }
    .footer { margin-top: 20px; padding-top: 15px; border-top: 1px solid #334155; font-size: 0.75rem; color: #64748b; }
    .footer a { color: #94a3b8; text-decoration: none; margin: 0 8px; }
  </style>
</head>
<body>
  <div class="card">
    <a href="${safeTarget}" class="thumb-wrap" rel="noopener noreferrer">
      <img src="${safeThumb}" alt="${safeTitle}">
      <div class="play-badge">
        <div class="play-icon">
          <svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
        </div>
      </div>
    </a>
    <div class="content">
      <h1>${safeTitle}</h1>
      <p>Klik tombol di bawah untuk melanjutkan ke pemutar video.</p>
      <a href="${safeTarget}" class="btn" rel="noopener noreferrer">Lanjutkan Menonton</a>
      <div class="footer">
        <a href="/privacy.html">Privacy Policy</a> • 
        <a href="/terms.html">Terms of Service</a>
      </div>
    </div>
  </div>
</body>
</html>`;

  return new Response(html, {
    headers: { "Content-Type": "text/html; charset=UTF-8" }
  });
}
