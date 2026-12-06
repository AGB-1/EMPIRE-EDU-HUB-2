const json = (o, s = 200) =>
  new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });
const line = (v, max) => String(v || "").replace(/\s+/g, " ").trim().slice(0, max);
const text = (v, max) => String(v || "").replace(/\r/g, "").trim().slice(0, max);

export async function onRequestPost({ request, env }) {
  if (!env.HUB) return json({ error: "Storage is not connected yet." }, 500);
  let b;
  try { b = await request.json(); } catch { return json({ error: "Bad request" }, 400); }

  if (b.website) return json({ ok: true });

  const type = b.type === "review" ? "review" : b.type === "question" ? "question" : "";
  if (!type) return json({ error: "Bad request" }, 400);

  const item = { type, name: line(b.name, 60), createdAt: new Date().toISOString() };

  if (type === "question") {
    item.question = text(b.question, 500);
    if (item.question.length < 5) return json({ error: "Write your question." }, 400);
  } else {
    item.rating = parseInt(b.rating, 10);
    item.institution = line(b.institution, 80);
    item.review = text(b.review, 800);
    if (!(item.rating >= 1 && item.rating <= 5)) return json({ error: "Choose a star rating." }, 400);
    if (!item.name) return json({ error: "Enter your name." }, 400);
    if (item.review.length < 5) return json({ error: "Write your review." }, 400);
  }

  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const rlKey = "rl:" + ip;
  const last = await env.HUB.get(rlKey, "json");
  if (last && Date.now() - last.t < 20000) {
    return json({ error: "Wait a moment before sending again." }, 429);
  }

  item.id = type[0] + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  if (type === "review") {
    /* Reviews go live straight away. You can remove any of them in admin > Already published. */
    const list = (await env.HUB.get("pub:reviews", "json")) || [];
    list.unshift({
      id: item.id, name: item.name, institution: item.institution,
      rating: item.rating, review: item.review, createdAt: item.createdAt
    });
    await env.HUB.put("pub:reviews", JSON.stringify(list.slice(0, 200)));
  } else {
    /* Questions still wait for your answer in admin. */
    await env.HUB.put("pending:" + item.id, JSON.stringify(item));
  }
  await env.HUB.put(rlKey, JSON.stringify({ t: Date.now() }), { expirationTtl: 60 });
  return json({ ok: true });
}
