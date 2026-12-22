const FALLBACK = "https://elective-snowplow-clustered.ngrok-free.dev/webhook/notizie";

export async function onRequestPost({ request, env }) {
  const json = (obj, status = 200) =>
    new Response(JSON.stringify(obj), {
      status,
      headers: { "Content-Type": "application/json" }
    });

  if (!env.ACCESS_CODE) return json({ error: "Accesso non configurato" }, 500);
  if (!env.N8N_SECRET) return json({ error: "Secret non configurato" }, 500);

  let body = {};
  try { body = await request.json(); } catch (e) {}

  if (String(body.codice || "").trim() !== String(env.ACCESS_CODE).trim()) {
    return json({ error: "Codice errato" }, 401);
  }

  const tema = String(body.tema || "").trim().slice(0, 80);
  if (!tema) return json({ error: "Tema mancante" }, 400);

  const lingua = ["it", "en", "de"].includes(body.lingua) ? body.lingua : "it";
  const periodo = ["1d", "7d", "30d"].includes(body.periodo) ? body.periodo : "7d";
  const dataOk = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ""));
  const dal = dataOk(body.dal) ? body.dal : "";
  const al = dataOk(body.al) ? body.al : "";

  const base = (env.N8N_WEBHOOK_URL || FALLBACK).replace(/\/notizie$/, "");

  try {
    const upstream = await fetch(base + "/notizie", {
      method: "POST",
      signal: AbortSignal.timeout(60000),
      headers: {
        "Content-Type": "application/json",
        "ngrok-skip-browser-warning": "true",
        "X-N8N-Secret": env.N8N_SECRET
      },
      body: JSON.stringify({ tema, lingua, periodo, dal, al })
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
    const timeout = e && e.name === "TimeoutError";
    return json({ error: timeout ? "n8n troppo lento (timeout)" : "n8n non raggiungibile" }, 502);
  }
}
