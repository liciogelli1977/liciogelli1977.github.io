export async function onRequestPost({ request, env }) {
  const json = (obj, status = 200) =>
    new Response(JSON.stringify(obj), {
      status,
      headers: { "Content-Type": "application/json" }
    });

  let tema = "";
  try {
    const body = await request.json();
    tema = String(body.tema || "").trim().slice(0, 80);
  } catch {}

  if (!tema) return json({ error: "Tema mancante" }, 400);

  try {
    const upstream = await fetch(env.N8N_WEBHOOK_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "ngrok-skip-browser-warning": "true"
      },
      body: JSON.stringify({ tema })
    });
    return new Response(upstream.body, {
      status: upstream.status,
      headers: { "Content-Type": "application/json" }
    });
  } catch (e) {
    return json({ error: "n8n non raggiungibile" }, 502);
  }
}
