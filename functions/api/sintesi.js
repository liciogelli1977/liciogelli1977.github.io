const FALLBACK = "https://elective-snowplow-clustered.ngrok-free.dev/webhook/notizie";

export async function onRequestPost({ request, env }) {
  const json = (obj, status = 200) =>
    new Response(JSON.stringify(obj), {
      status,
      headers: { "Content-Type": "application/json" }
    });

  if (!env.ACCESS_CODE) return json({ error: "Accesso non configurato" }, 500);

  let body = {};
  try { body = await request.json(); } catch (e) {}

  if (String(body.codice || "").trim() !== String(env.ACCESS_CODE).trim()) {
    return json({ error: "Codice errato" }, 401);
  }

  const tema = String(body.tema || "").trim().slice(0, 80);
  const testo = String(body.testo || "").slice(0, 6000);
  const lingua = ["it", "en", "de"].includes(body.lingua) ? body.lingua : "it";
  if (!tema || !testo) return json({ error: "Dati mancanti" }, 400);

  const base = (env.N8N_WEBHOOK_URL || FALLBACK).replace(/\/notizie$/, "");

  try {
    const upstream = await fetch(base + "/notizie-sintesi", {
      method: "POST",
      signal: AbortSignal.timeout(90000),
      headers: {
        "Content-Type": "application/json",
        "ngrok-skip-browser-warning": "true",
         "X-N8N-Secret": env.N8N_SECRET, 
      },
      body: JSON.stringify({ tema, testo, lingua })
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
    return json({ error: "Sintesi non disponibile" }, 502);
  }
}
