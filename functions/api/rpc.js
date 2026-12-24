
export async function onRequestPost({ request, env }) {
  const json = (data, status = 200) =>
    new Response(JSON.stringify(data), {
      status,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store"
      }
    });

  if (!env.GAS_WEBAPP_URL) {
    return json({ ok: false, error: "GAS_WEBAPP_URL belum diatur di Cloudflare Pages." }, 500);
  }

  let payload = {};
  try {
    payload = await request.json();
  } catch {
    return json({ ok: false, error: "Format permintaan tidak valid." }, 400);
  }

  const method = String(
    payload.method || payload.action || payload.fn || "getCatalogPublic"
  ).trim();

  if (method !== "getCatalogPublic") {
    return json({
      ok: false,
      error: "Metode API belum didukung: " + method
    }, 400);
  }

  try {
    const target = new URL(env.GAS_WEBAPP_URL);
    target.searchParams.set("api", "getCatalogPublic");

    const upstream = await fetch(target.toString(), {
      method: "GET",
      headers: { "Accept": "application/json" },
      redirect: "follow"
    });

    const body = await upstream.text();

    if (!upstream.ok) {
      return json({
        ok: false,
        error: "Apps Script HTTP " + upstream.status,
        detail: body.slice(0, 500)
      }, 502);
    }

    let parsed;
    try {
      parsed = JSON.parse(body);
    } catch {
      return json({
        ok: false,
        error: "Respons Apps Script bukan JSON.",
        detail: body.slice(0, 500)
      }, 502);
    }

    return json(parsed);
  } catch (err) {
    return json({
      ok: false,
      error: "Tidak dapat terhubung ke Apps Script: " +
        (err && err.message ? err.message : String(err))
    }, 502);
  }
}
