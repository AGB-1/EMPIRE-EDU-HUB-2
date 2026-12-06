import { DEFAULT_SERVICES, shape } from "../../lib/services.js";

export async function onRequestGet({ env }) {
  const get = async (k, d) => (env.HUB ? (await env.HUB.get(k, "json")) || d : d);
  const questions = await get("pub:questions", []);
  const reviews = await get("pub:reviews", []);
  const events = (await get("pub:events", [])).slice(0, 4);
  const settings = await get("pub:settings", {});
  const services = (await get("pub:services", null)) || DEFAULT_SERVICES;
  return new Response(
    JSON.stringify({ questions, reviews, events, settings, services: services.map(shape) }),
    { headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } }
  );
}
