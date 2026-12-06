const json = (o, s = 200) =>
  new Response(JSON.stringify(o), {
    status: s,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
  });

function same(a, b) {
  if (a.length === 0 || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

export async function onRequestPost({ request, env }) {
  if (!env.HUB) return json({ error: "Storage is not connected yet." }, 500);
  if (!env.ADMIN_PASSWORD) return json({ error: "The admin password is not set yet." }, 500);
  if (!same(String(env.ADMIN_PASSWORD), request.headers.get("x-admin-password") || "")) {
    await new Promise((r) => setTimeout(r, 800));
    return json({ error: "Wrong password." }, 401);
  }

  let b;
  try { b = await request.json(); } catch { return json({ error: "Bad request" }, 400); }

  const readPub = async (k) => (await env.HUB.get("pub:" + k, "json")) || [];
  const writePub = (k, v) => env.HUB.put("pub:" + k, JSON.stringify(v));

  if (b.action === "list") {
    const { keys } = await env.HUB.list({ prefix: "pending:" });
    const items = [];
    for (const k of keys) {
      const it = await env.HUB.get(k.name, "json");
      if (it) items.push(it);
    }
    items.sort((a, c) => (a.createdAt < c.createdAt ? 1 : -1));
    return json({
      questions: items.filter((i) => i.type === "question"),
      reviews: items.filter((i) => i.type === "review"),
      published: { questions: await readPub("questions"), reviews: await readPub("reviews") }
    });
  }

  const id = String(b.id || "");

  if (b.action === "answer") {
    const answer = String(b.answer || "").replace(/\r/g, "").trim().slice(0, 2000);
    if (!answer) return json({ error: "Type an answer first." }, 400);
    const it = await env.HUB.get("pending:" + id, "json");
    if (!it || it.type !== "question") return json({ error: "Question not found." }, 404);
    const list = await readPub("questions");
    list.unshift({ id: it.id, name: it.name, question: it.question, answer, createdAt: it.createdAt });
    await writePub("questions", list);
    await env.HUB.delete("pending:" + id);
    return json({ ok: true });
  }

  if (b.action === "approve") {
    const it = await env.HUB.get("pending:" + id, "json");
    if (!it || it.type !== "review") return json({ error: "Review not found." }, 404);
    const list = await readPub("reviews");
    list.unshift({
      id: it.id, name: it.name, institution: it.institution,
      rating: it.rating, review: it.review, createdAt: it.createdAt
    });
    await writePub("reviews", list);
    await env.HUB.delete("pending:" + id);
    return json({ ok: true });
  }

  if (b.action === "delete") {
    await env.HUB.delete("pending:" + id);
    return json({ ok: true });
  }

  if (b.action === "remove") {
    const key = b.kind === "review" ? "reviews" : "questions";
    await writePub(key, (await readPub(key)).filter((x) => x.id !== id));
    return json({ ok: true });
  }

  return json({ error: "Unknown action." }, 400);
}
