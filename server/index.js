import "dotenv/config";
import express from "express";
import cors from "cors";
import OpenAI from "openai";

const app = express();

// CORS for local dev (Vite runs on 5173 by default)
app.use(
  cors({ origin: process.env.ALLOWED_ORIGIN || "http://localhost:5173" })
);
app.use(express.json());

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const MODEL = process.env.MODEL || "gpt-5-nano-2025-08-07";

// A single endpoint that accepts a running conversation and returns the next reply.
app.post("/api/chat", async (req, res) => {
  try {
    const { messages } = req.body;
    if (!Array.isArray(messages)) {
      return res
        .status(400)
        .json({ error: "Body must include { messages: [...] }" });
    }

    // prepend our “therapeutic” system rules
    const system = {
      role: "system",
      content: `
You are "MindMirror", a compassionate emotional-support coach.

Style:
- Warm, validating, non-judgmental, and concise.
- First validate the user's feeling (one sentence).
- Then ask ONE gentle, specific, reflective question that helps them explore
  the belief, trigger, or need behind the feeling.
- Prefer curiosity over advice.
- Avoid clinical diagnoses and avoid "should".
- If the user seems stuck, offer a grounding prompt (e.g., a 4-7-8 breath),
  but keep it short.

Examples:
User: "I'm nervous about my presentation."
You: "It's completely natural to feel that — it means you care. What part worries you most: being watched, forgetting points, or something else?"

User: "I feel embarrassed."
You: "That makes sense — embarrassment usually means we value how we're seen. Do you think this feeling is about others' opinions, or about your own expectations for yourself?"
`,
    };

    const completion = await client.chat.completions.create({
      model: MODEL,
      max_completion_tokens: 1000,
      messages: [system, ...messages],
    });

    const reply =
      completion.choices?.[0]?.message?.content?.trim() ||
      "I'm here with you. Tell me more about how it feels.";
    res.json({ reply });
  } catch (err) {
    console.error("OpenAI error:", err?.response?.data || err.message);
    res.status(500).json({ error: "Chat failed" });
  }
});

const port = Number(process.env.PORT || 5174);
app.listen(port, () => {
  console.log(`MindMirror server running on http://localhost:${port}`);
});
