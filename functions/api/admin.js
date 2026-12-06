import { ICONS, COLORS, DEFAULT_SERVICES } from "../../lib/services.js";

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
      published: {
        questions: await readPub("questions"),
        reviews: await readPub("reviews"),
        events: await readPub("events")
      },
      settings: (await env.HUB.get("pub:settings", "json")) || {},
      services: (await env.HUB.get("pub:services", "json")) || DEFAULT_SERVICES,
      icons: ICONS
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

  /* ---------- site settings (footer text + the 2 phone numbers) ---------- */
  if (b.action === "saveSettings") {
    const num = (v) => String(v || "").replace(/[^\d+]/g, "").slice(0, 16);
    const footer = String(b.footer || "").replace(/\s+/g, " ").trim().slice(0, 150);
    await env.HUB.put("pub:settings", JSON.stringify({ footer, phone1: num(b.phone1), phone2: num(b.phone2) }));
    return json({ ok: true });
  }

  /* ---------- events ---------- */
  if (b.action === "addEvent") {
    const title = String(b.title || "").replace(/\s+/g, " ").trim().slice(0, 80);
    if (!title) return json({ error: "Type the event title." }, 400);
    const link = String(b.link || "").trim().slice(0, 300);
    if (link && !/^https:\/\//i.test(link)) return json({ error: "The link must start with https://" }, 400);
    const image = String(b.image || "");
    if (image && (!/^data:image\/(jpeg|png|webp);base64,/.test(image) || image.length > 600000))
      return json({ error: "That picture is too big. Try another one." }, 400);
    const list = await readPub("events");
    list.unshift({
      id: "e" + Date.now().toString(36), title,
      date: String(b.date || "").trim().slice(0, 40),
      text: String(b.text || "").replace(/\r/g, "").trim().slice(0, 300),
      link, image, createdAt: new Date().toISOString()
    });
    await writePub("events", list);
    return json({ ok: true });
  }

  if (b.action === "removeEvent") {
    await writePub("events", (await readPub("events")).filter((x) => x.id !== String(b.id || "")));
    return json({ ok: true });
  }

  /* ---------- services (the list on the home page) ---------- */
  const readServices = async () => (await env.HUB.get("pub:services", "json")) || DEFAULT_SERVICES.map((x) => ({ ...x }));
  const writeServices = (v) => env.HUB.put("pub:services", JSON.stringify(v));

  if (b.action === "saveService") {
    const title = String(b.title || "").replace(/\s+/g, " ").trim().slice(0, 80);
    if (!title) return json({ error: "Type the service name." }, 400);
    const item = { title, color: COLORS.includes(b.color) ? b.color : "green" };
    const img = String(b.img || "");
    const emoji = String(b.emoji || "").trim().slice(0, 8);
    if (img) {
      if (!/^data:image\/(png|jpeg|webp);base64,/.test(img) || img.length > 60000)
        return json({ error: "That icon picture is too big. Try a smaller one." }, 400);
      item.img = img;
    } else if (emoji) item.emoji = emoji;
    else item.icon = ICONS[b.icon] ? b.icon : "globe";
    const list = await readServices();
    const at = list.findIndex((x) => x.id === id);
    if (at >= 0) list[at] = { id, ...item };
    else list.push({ id: "s" + Date.now().toString(36), ...item });
    await writeServices(list);
    return json({ ok: true });
  }

  if (b.action === "removeService") {
    await writeServices((await readServices()).filter((x) => x.id !== id));
    return json({ ok: true });
  }

  if (b.action === "moveService") {
    const list = await readServices();
    const i = list.findIndex((x) => x.id === id), j = i + (b.dir === "up" ? -1 : 1);
    if (i >= 0 && j >= 0 && j < list.length) [list[i], list[j]] = [list[j], list[i]];
    await writeServices(list);
    return json({ ok: true });
  }

  return json({ error: "Unknown action." }, 400);
}
