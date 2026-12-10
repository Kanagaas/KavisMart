// Supabase Edge Function: ai-generate
// Deploy with JWT verification enabled. OPENAI_API_KEY is a server secret.
// Credit debits are atomic and user-scoped; failed provider calls are refunded once.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const DEFAULT_ORIGIN = "https://kavismart.com";
const ALLOWED_ORIGINS = new Set([
  DEFAULT_ORIGIN,
  "https://studio.kavismart.com",
  ...(Deno.env.get("APP_ORIGIN") ? [Deno.env.get("APP_ORIGIN")!] : []),
  ...(Deno.env.get("APP_ORIGINS") ?? "").split(",").map((value) => value.trim()).filter(Boolean),
]);
const cors = (origin: string) => ({
  "Access-Control-Allow-Origin": ALLOWED_ORIGINS.has(origin) ? origin : DEFAULT_ORIGIN,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-request-id",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});
const json = (body: unknown, status = 200, origin = DEFAULT_ORIGIN) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(origin), "Content-Type": "application/json", "Cache-Control": "no-store" } });

Deno.serve(async (req) => {
  const origin = req.headers.get("origin") ?? DEFAULT_ORIGIN;
  if (!ALLOWED_ORIGINS.has(origin)) return json({ error: "Origin not allowed." }, 403, DEFAULT_ORIGIN);
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(origin) });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405, origin);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const authHeader = req.headers.get("Authorization");
  if (!supabaseUrl || !anonKey || !serviceKey) return json({ error: "Credit service is not configured." }, 503, origin);
  if (!authHeader?.startsWith("Bearer ")) return json({ error: "Unauthorized" }, 401, origin);

  const supabase = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return json({ error: "Unauthorized" }, 401, origin);

  const body = await req.json().catch(() => null);
  const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
  const feature = typeof body?.feature === "string" ? body.feature.trim().slice(0, 80) : "ebook";
  if (!prompt || prompt.length > 12000) return json({ error: "Invalid prompt." }, 400, origin);

  const apiKey = Deno.env.get("OPENAI_API_KEY");
  if (!apiKey) return json({ error: "AI service is not configured." }, 503, origin);
  const parsedCost = Number(Deno.env.get("AI_CREDIT_COST") ?? "1");
  const creditCost = Number.isInteger(parsedCost) && parsedCost > 0 && parsedCost <= 100 ? parsedCost : 1;
  const requestId = crypto.randomUUID();

  // The RPC uses auth.uid() from this user's JWT and performs a single atomic debit.
  const { data: balance, error: debitError } = await supabase.rpc("consume_credits", {
    p_amount: creditCost,
    p_description: `AI generation: ${feature}`,
    p_reference_id: requestId,
  });
  if (debitError) {
    console.warn("AI credit reservation rejected", debitError.code || "unknown");
    return json({ error: "Insufficient AI credits or credit account unavailable." }, 402, origin);
  }

  try {
    const upstream = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: Deno.env.get("OPENAI_MODEL") ?? "gpt-5",
        input: [{ role: "user", content: [{ type: "input_text", text: prompt }] }],
        max_output_tokens: 4000,
      }),
    });
    if (!upstream.ok) {
      console.error("AI provider error", upstream.status);
      const { error: refundError } = await admin.rpc("refund_credits", {
        p_user_id: user.id,
        p_amount: creditCost,
        p_description: "Refund: AI provider request failed",
        p_reference_id: requestId,
      });
      if (refundError) console.error("AI credit refund failed", refundError.code || "unknown");
      return json({ error: "AI generation failed. Any reserved credits have been returned when refund processing succeeded." }, 502, origin);
    }

    const result = await upstream.json();
    const output = (result.output ?? []).flatMap((item: any) => item.content ?? [])
      .filter((item: any) => item.type === "output_text").map((item: any) => item.text).join("\n");
    if (!output) {
      const { error: refundError } = await admin.rpc("refund_credits", {
        p_user_id: user.id,
        p_amount: creditCost,
        p_description: "Refund: empty AI response",
        p_reference_id: requestId,
      });
      if (refundError) console.error("AI credit refund failed", refundError.code || "unknown");
      return json({ error: "AI returned an empty response. Reserved credits were submitted for refund." }, 502, origin);
    }
    return json({ output, feature, request_id: requestId, credits_used: creditCost, credits_remaining: balance }, 200, origin);
  } catch (error) {
    console.error("AI generation request failed", error instanceof Error ? error.message : "unknown");
    const { error: refundError } = await admin.rpc("refund_credits", {
      p_user_id: user.id,
      p_amount: creditCost,
      p_description: "Refund: AI request exception",
      p_reference_id: requestId,
    });
    if (refundError) console.error("AI credit refund failed", refundError.code || "unknown");
    return json({ error: "AI generation failed. Please retry after checking your credit balance." }, 502, origin);
  }
});
