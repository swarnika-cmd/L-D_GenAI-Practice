import express from "express";
import { llm } from "./llmClient.js";
import { buildEvaluationMessages } from "./evaluatorPrompt.js";

const app = express();
app.use(express.json());

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

app.post("/interview/evaluate", async (req, res) => {
  const { topic, difficulty, question, candidateAnswer, referenceAnswer } =
    req.body ?? {};

  // 1. Validate required fields before calling the LLM
  if (!isNonEmptyString(topic)) {
    return res.status(400).json({ error: "topic must be a non-empty string." });
  }
  if (!isNonEmptyString(difficulty)) {
    return res.status(400).json({ error: "difficulty must be a non-empty string." });
  }
  if (!isNonEmptyString(question)) {
    return res.status(400).json({ error: "question must be a non-empty string." });
  }
  if (!isNonEmptyString(candidateAnswer)) {
    return res.status(400).json({ error: "candidateAnswer must be a non-empty string." });
  }
  if (referenceAnswer !== undefined && !isNonEmptyString(referenceAnswer)) {
    return res.status(400).json({
      error: "referenceAnswer, if provided, must be a non-empty string.",
    });
  }

  // 2. Invoke LangChain ChatGoogle model
  try {
    const messages = buildEvaluationMessages({
      topic: topic.trim(),
      difficulty: difficulty.trim(),
      question: question.trim(),
      candidateAnswer: candidateAnswer.trim(),
      referenceAnswer: referenceAnswer?.trim(),
    });

    const aiMessage = await llm.invoke(messages);

    const responseText =
      typeof aiMessage.content === "string"
        ? aiMessage.content.trim()
        : Array.isArray(aiMessage.content)
          ? aiMessage.content
              .map((part) => (typeof part === "string" ? part : part?.text ?? ""))
              .join("")
              .trim()
          : "";

    if (!responseText) {
      return res.status(502).json({ error: "AI service returned an empty response." });
    }

    // 3. Return only the final evaluation text in the response field
    return res.status(200).json({ response: responseText });
  } catch (error) {
    console.error("LangChain invoke error:", error.message);
    return res.status(502).json({ error: "Failed to evaluate interview answer." });
  }
});

const PORT = process.env.PORT || 8082;
app.listen(PORT, () => {
  console.log(`Interview Evaluator API running on http://localhost:${PORT}`);
});