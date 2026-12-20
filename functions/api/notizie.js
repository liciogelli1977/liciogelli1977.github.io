export async function onRequestPost({ request, env }) {
  const json = (obj, status = 200) =>
    new Response(JSON.stringify(obj), {
      status,
      headers: { "Content-Type": "application/json" }
    });

  if (!env.N8N_WEBHOOK_URL) {
    return json({ error: "Variabile N8N_WEBHOOK_URL mancante" }, 500);
  }

  let tema = "";
  try {
    const body = await request.json();
    tema = String(body.tema || "").trim().slice(0, 80);
  } catch (e) {}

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

    const text = await upstream.text();
    try {
      JSON.parse(text);
    } catch (e) {
      return json({ error: "Risposta non valida da n8n", status: upstream.status }, 502);
    }

    return new Response(text, {
      status: upstream.status,
      headers: { "Content-Type": "application/json" }
    });
  } catch (e) {
    return json({ error: "n8n non raggiungibile" }, 502);
  }
}
.
