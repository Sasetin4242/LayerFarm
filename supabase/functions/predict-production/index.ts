// predict-production edge function
// Generates AI-powered 7-day and 30-day egg production forecasts per farm
// using historical trend data via OnSpace AI (Gemini Flash)

import { corsHeaders } from "../_shared/cors.ts";

interface ProductionPoint {
  date: string;
  eggs: number;
  mortality: number;
  feed: number;
}

interface FarmData {
  farmId: string;
  farmName: string;
  historicalData: ProductionPoint[];
}

interface PredictionPoint {
  date: string;
  predicted: number;
  lower: number;
  upper: number;
}

interface FarmPrediction {
  farmId: string;
  farmName: string;
  predictions7d: PredictionPoint[];
  predictions30d: PredictionPoint[];
  trend: "increasing" | "decreasing" | "stable";
  trendPct: number;
  insights: string[];
  avgCurrent: number;
  avgPredicted7d: number;
  avgPredicted30d: number;
}

Deno.serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  try {
    const apiKey = Deno.env.get("ONSPACE_AI_API_KEY");
    const baseUrl = Deno.env.get("ONSPACE_AI_BASE_URL");

    if (!apiKey || !baseUrl) {
      throw new Error("OnSpace AI credentials not configured");
    }

    const { farms } = await req.json() as { farms: FarmData[] };

    if (!farms || !Array.isArray(farms) || farms.length === 0) {
      return new Response(
        JSON.stringify({ error: "No farm data provided" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const results: FarmPrediction[] = [];

    for (const farm of farms) {
      const { farmId, farmName, historicalData } = farm;

      // Prepare data summary for AI
      const recentData = historicalData.slice(-14); // last 14 days
      const avgEggs = Math.round(recentData.reduce((s, d) => s + d.eggs, 0) / (recentData.length || 1));
      const avgMortality = (recentData.reduce((s, d) => s + d.mortality, 0) / (recentData.length || 1)).toFixed(1);
      const avgFeed = Math.round(recentData.reduce((s, d) => s + d.feed, 0) / (recentData.length || 1));

      // Calculate simple trend
      const firstHalf = recentData.slice(0, 7).reduce((s, d) => s + d.eggs, 0) / 7;
      const secondHalf = recentData.slice(7).reduce((s, d) => s + d.eggs, 0) / Math.max(recentData.slice(7).length, 1);
      const trendPct = firstHalf > 0 ? ((secondHalf - firstHalf) / firstHalf) * 100 : 0;
      const trend = Math.abs(trendPct) < 2 ? "stable" : trendPct > 0 ? "increasing" : "decreasing";

      // Format history for AI
      const historyText = recentData.map(d =>
        `${d.date}: ${d.eggs.toLocaleString()} eggs, ${d.mortality} mortality, ${d.feed}kg feed`
      ).join("\n");

      const prompt = `You are an expert poultry production analyst for a layer farm operation. Analyze the following 14-day egg production data for "${farmName}" and generate precise forecasts.

HISTORICAL DATA (last 14 days):
${historyText}

SUMMARY STATS:
- Average daily eggs: ${avgEggs.toLocaleString()}
- Average daily mortality: ${avgMortality} birds
- Average daily feed: ${avgFeed}kg
- Current trend: ${trend} (${trendPct.toFixed(1)}%)

Generate:
1. Daily egg production forecasts for the next 7 days (starting tomorrow)
2. Weekly average forecasts for weeks 1-4 of the next 30 days
3. 3 key actionable insights for farm management

Respond in this EXACT JSON format (no markdown, pure JSON):
{
  "next7days": [
    {"dayOffset": 1, "predicted": 9500, "lower": 9200, "upper": 9800},
    {"dayOffset": 2, "predicted": 9550, "lower": 9250, "upper": 9850},
    {"dayOffset": 3, "predicted": 9480, "lower": 9180, "upper": 9780},
    {"dayOffset": 4, "predicted": 9520, "lower": 9220, "upper": 9820},
    {"dayOffset": 5, "predicted": 9510, "lower": 9210, "upper": 9810},
    {"dayOffset": 6, "predicted": 9530, "lower": 9230, "upper": 9830},
    {"dayOffset": 7, "predicted": 9490, "lower": 9190, "upper": 9790}
  ],
  "next30dWeekly": [
    {"weekOffset": 1, "predicted": 9510, "lower": 9200, "upper": 9820},
    {"weekOffset": 2, "predicted": 9480, "lower": 9170, "upper": 9790},
    {"weekOffset": 3, "predicted": 9440, "lower": 9130, "upper": 9750},
    {"weekOffset": 4, "predicted": 9410, "lower": 9100, "upper": 9720}
  ],
  "insights": [
    "Insight 1 about production trend",
    "Insight 2 about feed efficiency or mortality",
    "Insight 3 about recommended action"
  ]
}`;

      console.log(`Generating prediction for farm: ${farmName}`);

      const aiResponse = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            {
              role: "system",
              content: "You are a precise poultry production forecasting AI. Always respond with valid JSON only, no markdown formatting, no code blocks.",
            },
            {
              role: "user",
              content: prompt,
            },
          ],
          temperature: 0.3,
        }),
      });

      if (!aiResponse.ok) {
        const errText = await aiResponse.text();
        console.error(`AI API error for ${farmName}: ${errText}`);
        throw new Error(`OnSpace AI error: ${errText}`);
      }

      const aiData = await aiResponse.json();
      const rawContent = aiData.choices?.[0]?.message?.content ?? "{}";

      console.log(`AI response for ${farmName}:`, rawContent.slice(0, 200));

      let parsed: {
        next7days: { dayOffset: number; predicted: number; lower: number; upper: number }[];
        next30dWeekly: { weekOffset: number; predicted: number; lower: number; upper: number }[];
        insights: string[];
      };

      try {
        // Strip any accidental markdown
        const cleaned = rawContent.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
        parsed = JSON.parse(cleaned);
      } catch (e) {
        console.error("Failed to parse AI response:", rawContent);
        // Fallback to calculated predictions
        parsed = {
          next7days: Array.from({ length: 7 }, (_, i) => ({
            dayOffset: i + 1,
            predicted: Math.round(avgEggs * (1 + (trendPct / 100) * ((i + 1) / 7))),
            lower: Math.round(avgEggs * 0.95),
            upper: Math.round(avgEggs * 1.05),
          })),
          next30dWeekly: Array.from({ length: 4 }, (_, i) => ({
            weekOffset: i + 1,
            predicted: Math.round(avgEggs * (1 + (trendPct / 100) * ((i + 1) / 4))),
            lower: Math.round(avgEggs * 0.93),
            upper: Math.round(avgEggs * 1.07),
          })),
          insights: [
            `Current 14-day average: ${avgEggs.toLocaleString()} eggs/day`,
            `Trend is ${trend} at ${Math.abs(trendPct).toFixed(1)}% over the analysis period`,
            "Monitor feed conversion and mortality daily for optimal performance",
          ],
        };
      }

      // Build dated prediction arrays
      const today = new Date();
      const predictions7d: PredictionPoint[] = parsed.next7days.map(p => {
        const d = new Date(today);
        d.setDate(d.getDate() + p.dayOffset);
        return {
          date: d.toISOString().split("T")[0],
          predicted: p.predicted,
          lower: p.lower,
          upper: p.upper,
        };
      });

      const predictions30d: PredictionPoint[] = parsed.next30dWeekly.map(p => {
        const d = new Date(today);
        d.setDate(d.getDate() + p.weekOffset * 7);
        return {
          date: d.toISOString().split("T")[0],
          predicted: p.predicted,
          lower: p.lower,
          upper: p.upper,
        };
      });

      const avgPredicted7d = Math.round(
        predictions7d.reduce((s, p) => s + p.predicted, 0) / predictions7d.length
      );
      const avgPredicted30d = Math.round(
        predictions30d.reduce((s, p) => s + p.predicted, 0) / predictions30d.length
      );

      results.push({
        farmId,
        farmName,
        predictions7d,
        predictions30d,
        trend,
        trendPct: parseFloat(trendPct.toFixed(1)),
        insights: parsed.insights || [],
        avgCurrent: avgEggs,
        avgPredicted7d,
        avgPredicted30d,
      });
    }

    return new Response(
      JSON.stringify({ success: true, predictions: results }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("predict-production error:", message);
    return new Response(
      JSON.stringify({ error: message }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
