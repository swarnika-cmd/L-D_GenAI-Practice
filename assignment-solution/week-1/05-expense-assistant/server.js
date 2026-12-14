import express from "express";
import { expenseAgent } from "./agent.js";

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

app.post("/expenses/chat", async (req, res) => {
  const { prompt } = req.body ?? {};

  if (typeof prompt !== "string" || !prompt.trim()) {
    return res.status(400).json({ error: "prompt must be a non-empty string." });
  }

  try {
    const result = await expenseAgent.invoke({
      messages: [{ role: "user", content: prompt.trim() }],
    });

    const responseText = extractFinalText(result);
    if (!responseText) {
      return res.status(502).json({ error: "AI service returned an empty response." });
    }

    return res.status(200).json({ response: responseText });
  } catch (error) {
    console.error("Expense agent error:", error.message);
    return res.status(502).json({ error: "Failed to process expense request." });
  }
});

const PORT = process.env.PORT || 8085;
app.listen(PORT, () => {
  console.log(`Expense Assistant API running on http://localhost:${PORT}`);
});
