export async function onRequestPost({ request, env }) {
  if (!env.GAS_WEBAPP_URL) return Response.json({ ok: false, error: "GAS_WEBAPP_URL belum diatur di Cloudflare Pages." }, { status: 500 });
  let payload;
  try { payload = await request.json(); }
  catch { return Response.json({ ok: false, error: "Format permintaan tidak valid." }, { status: 400 }); }
  try {
    const upstream = await fetch(env.GAS_WEBAPP_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      redirect: "manual"
    });
    // Apps Script ContentService commonly redirects its response to script.googleusercontent.com.
    // Follow that response URL with GET; a blind 302-follow on POST can drop the JSON request body.
    let finalResponse = upstream;
    if (upstream.status >= 300 && upstream.status < 400) {
      const location = upstream.headers.get("Location");
      if (!location) throw new Error("Apps Script mengembalikan redirect tanpa alamat tujuan.");
      finalResponse = await fetch(location, { method: "GET", redirect: "follow" });
    }
    const body = await finalResponse.text();
    return new Response(body, { status: finalResponse.ok ? 200 : finalResponse.status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
  } catch (err) {
    return Response.json({ ok: false, error: "Tidak dapat terhubung ke backend Apps Script: " + (err?.message || String(err)) }, { status: 502 });
  }
}
