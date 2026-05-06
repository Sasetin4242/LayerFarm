import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders } from "../_shared/cors.ts";

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const apiKey = Deno.env.get("ONSPACE_AI_API_KEY");
    const baseUrl = Deno.env.get("ONSPACE_AI_BASE_URL");

    const body = await req.json();
    const { farmData } = body;

    const {
      totalEggsYesterday = 0,
      totalEggsToday = 0,
      avgEggs30d = 0,
      mortalityYesterday = 0,
      lowStockItems = [],
      revenueThisMonth = 0,
      pendingPayments = 0,
      activeFarms = 0,
      topFarm = "",
    } = farmData || {};

    const productionChange = avgEggs30d > 0
      ? (((totalEggsYesterday - avgEggs30d) / avgEggs30d) * 100).toFixed(1)
      : "0";

    const prompt = `You are an agricultural AI assistant for LayerFarm Cloud, a Philippine poultry farm management SaaS.

Generate a concise, friendly, and actionable daily farm briefing based on this data:

Farm Summary:
- Active farms: ${activeFarms}
- Eggs yesterday: ${totalEggsYesterday.toLocaleString()}
- 30-day average eggs/day: ${avgEggs30d.toLocaleString()}
- Production vs average: ${productionChange}%
- Mortality yesterday: ${mortalityYesterday} birds
- Revenue this month: ₱${revenueThisMonth.toLocaleString()}
- Pending payments: ${pendingPayments} transactions
- Low stock items: ${lowStockItems.length > 0 ? lowStockItems.join(", ") : "None"}
- Top performing farm: ${topFarm || "N/A"}

Respond with a JSON object in this exact format (no markdown, pure JSON):
{
  "headline": "One sentence overall status (positive or cautionary tone)",
  "production_summary": "2-3 sentences on egg production performance and what it means",
  "alerts": "1-2 sentences on any urgent issues (low stock, high mortality, pending payments). Say 'All systems normal' if none.",
  "recommendations": [
    "Specific action 1 with reason",
    "Specific action 2 with reason", 
    "Specific action 3 with reason"
  ],
  "outlook": "One optimistic sentence about today's potential"
}`;

    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: "You are an expert poultry farm advisor. Always respond with valid JSON only, no markdown." },
          { role: "user", content: prompt },
        ],
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`AI API error: ${errText}`);
    }

    const data = await response.json();
    const rawContent = data.choices?.[0]?.message?.content ?? "{}";

    // Strip markdown fences if present
    const cleaned = rawContent.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();

    let briefing;
    try {
      briefing = JSON.parse(cleaned);
    } catch {
      briefing = {
        headline: "Farm operations are running smoothly today.",
        production_summary: `Yesterday's collection of ${totalEggsYesterday.toLocaleString()} eggs is ${Number(productionChange) >= 0 ? "above" : "below"} your 30-day average.`,
        alerts: lowStockItems.length > 0 ? `Low stock detected: ${lowStockItems.join(", ")}.` : "All systems normal.",
        recommendations: [
          "Review yesterday's production logs for any anomalies.",
          "Check inventory levels and reorder low-stock items.",
          "Follow up on pending customer payments to improve cash flow.",
        ],
        outlook: "Today presents another opportunity to maximize egg production across all farms.",
      };
    }

    return new Response(JSON.stringify({ briefing }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("daily-briefing error:", err);
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
