import express from "express";
import { helpdeskAgent } from "./agent.js";

const app = express();
app.use(express.json());

function extractFinalText(result) {
  const lastMessage = result?.messages?.at(-1);
  if (!lastMessage) return "";
  if (typeof lastMessage.content === "string") {
    return lastMessage.content.trim();
  }
  if (Array.isArray(lastMessage.content)) {
    return lastMessage.content
      .map((part) => (typeof part === "string" ? part : part?.text ?? ""))
      .join("")
      .trim();
  }
  return "";
}

app.post("/helpdesk/chat", async (req, res) => {
  const { prompt } = req.body ?? {};

  if (typeof prompt !== "string" || !prompt.trim()) {
    return res.status(400).json({ error: "prompt must be a non-empty string." });
  }

  try {
    const result = await helpdeskAgent.invoke({
      messages: [{ role: "user", content: prompt.trim() }],
    });

    const responseText = extractFinalText(result);
    if (!responseText) {
      return res.status(502).json({ error: "AI service returned an empty response." });
    }

    return res.status(200).json({ response: responseText });
  } catch (error) {
    console.error("Helpdesk agent error:", error.message);
    return res.status(502).json({ error: "Failed to process helpdesk request." });
  }
});

const PORT = process.env.PORT || 8084;
app.listen(PORT, () => {
  console.log(`University Helpdesk API running on http://localhost:${PORT}`);
});
