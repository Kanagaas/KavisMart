// Supabase Edge Function: ai-generate
// Deploy with JWT verification enabled. OPENAI_API_KEY is a server secret.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": Deno.env.get("APP_ORIGIN") ?? "https://kavismart.com",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: cors });

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return new Response("Unauthorized", { status: 401, headers: cors });

  const supabase = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: authHeader } } });
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return new Response("Unauthorized", { status: 401, headers: cors });

  const body = await req.json().catch(() => null);
  const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
  const feature = typeof body?.feature === "string" ? body.feature.slice(0, 80) : "ebook";
  if (!prompt || prompt.length > 12000) return new Response("Invalid prompt", { status: 400, headers: cors });

  const apiKey = Deno.env.get("OPENAI_API_KEY");
  if (!apiKey) return new Response("AI service is not configured", { status: 503, headers: cors });

  // TODO production: atomically reserve credits with a database RPC before model call;
  // reject requests exceeding plan limits; record token usage and refund failed reservations.
  const upstream = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: Deno.env.get("OPENAI_MODEL") ?? "gpt-5",
      input: [{ role: "user", content: [{ type: "input_text", text: prompt }] }],
      max_output_tokens: 4000
    })
  });
  if (!upstream.ok) {
    const detail = await upstream.text();
    console.error("AI provider error", upstream.status, detail.slice(0, 500));
    return new Response("AI generation failed", { status: 502, headers: cors });
  }
  const result = await upstream.json();
  const output = (result.output ?? []).flatMap((item: any) => item.content ?? [])
    .filter((item: any) => item.type === "output_text").map((item: any) => item.text).join("\n");
  // Insert usage records server-side after the credit reservation system is implemented.
  return new Response(JSON.stringify({ output, feature }), {
    headers: { ...cors, "Content-Type": "application/json" }
  });
});
