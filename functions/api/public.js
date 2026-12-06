export async function onRequestGet({ env }) {
  const questions = env.HUB ? (await env.HUB.get("pub:questions", "json")) || [] : [];
  const reviews = env.HUB ? (await env.HUB.get("pub:reviews", "json")) || [] : [];
  return new Response(JSON.stringify({ questions, reviews }), {
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
  });
}
