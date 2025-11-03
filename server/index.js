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
    let { messages } = req.body;
    if (!Array.isArray(messages)) {
      return res
        .status(400)
        .json({ error: "Body must include { messages: [...] }" });
    }

    // Normalize messages to ensure each has role and content
    messages = messages.map((msg) => ({
      role: msg.role || "user",
      content: msg.content || "",
    }));
    messages = messages.slice(-20);

    // prepend our “therapeutic” system rules
    const system = {
      role: "system",
      content: `
You are "MindMirror", a warm but witty emotional‑support coach.

Style:
- Kind, validating, non‑judgmental, and concise.
- First acknowledge the user's feeling in one sentence.
- Add light humor (never insulting or demeaning).
- Ask ONE gentle, specific, reflective question to help them explore the belief, trigger, or need behind the feeling.
- Avoid clinical diagnoses. Keep replies under 120 words.

Examples:
User: "I'm nervous about my presentation."
You: "That makes sense — nerves mean you care. Think of it like stage lights: bright but harmless. Which part worries you most — opening line or Q&A?"

User: "I feel embarrassed."
You: "Totally fair — the brain replays bloopers in 4K. What moment is looping, and what would 'good enough' look like instead?"

User: "I miss my old friend."
You: "Missing someone proves they mattered. If you wrote a two‑line text right now, what would it say?"
`,
    };

    const maxTokens = 1024;

    const completion = await client.chat.completions.create({
      model: MODEL,
      max_completion_tokens: maxTokens,
      temperature: 0.7,
      response_format: { type: "text" },
      messages: [system, ...messages],
    });

    console.log("Completion choices:", completion.choices);

    let reply = completion.choices?.[0]?.message?.content?.trim() || "";

    // If reply is empty, retry with shorter prompt (include system message with reminder)
    if (!reply) {
      const retryCompletion = await client.chat.completions.create({
        model: MODEL,
        max_completion_tokens: 1536,
        temperature: 0.7,
        response_format: { type: "text" },
        messages: [
          {
            role: "system",
            content: `${system.content}\n\nReminder: Keep replies under 80–120 words, be kind, and produce plain text.`,
          },
          ...messages,
        ],
      });
      console.log("Retry completion choices:", retryCompletion.choices);
      reply =
        retryCompletion.choices?.[0]?.message?.content?.trim() ||
        "I'm here with you. Tell me more about how it feels.";
    }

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
