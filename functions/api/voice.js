export async function onRequestPost({ request, env }) {
  if (!env.CODE_VOICE || request.headers.get("X-Access-Code") !== env.CODE_VOICE) {
    return new Response("Codice errato", { status: 401 });
  }

  const res = await fetch(env.N8N_VOICE_URL, {
    method: "POST",
    headers: {
      "Content-Type": request.headers.get("Content-Type"),
      "X-N8N-Secret": env.N8N_SECRET,
    },
    body: await request.arrayBuffer(),
  });

  return new Response(res.body, {
    status: res.status,
    headers: { "Content-Type": res.headers.get("Content-Type") || "application/octet-stream" },
  });
}
