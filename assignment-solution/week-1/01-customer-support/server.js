import express from "express";
import { ai, model } from "./geminiClient.js";
import { ALLOWED_TONES, buildSupportPrompt } from "./promptBuilder.js";

const app = express();
app.use(express.json());

app.post("/support/reply", async (req, res) => {
  const { customerName, complaint, tone } = req.body ?? {};

  // 1. Validate all required fields BEFORE making a paid Gemini API call
  if (typeof customerName !== "string" || !customerName.trim()) {
    return res.status(400).json({ error: "customerName must be a non-empty string." });
  }

  if (typeof complaint !== "string" || !complaint.trim()) {
    return res.status(400).json({ error: "complaint must be a non-empty string." });
  }

  if (typeof tone !== "string" || !ALLOWED_TONES.includes(tone.trim().toLowerCase())) {
    return res.status(400).json({
      error: `tone must be one of: ${ALLOWED_TONES.join(", ")}.`,
    });
  }

  const normalizedInput = {
    customerName: customerName.trim(),
    complaint: complaint.trim(),
    tone: tone.trim().toLowerCase(),
  };

  // 2. Build prompt and call Gemini
  try {
    const prompt = buildSupportPrompt(normalizedInput);

    const result = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        temperature: 0.3, // Lower temperature keeps replies consistent with policy
      },
    });

    const replyText = result.text?.trim();
    if (!replyText) {
      return res.status(502).json({ error: "AI service returned an empty response." });
    }

    // 3. Return only the final generated text in the response field
    return res.status(200).json({ response: replyText });
  } catch (error) {
    console.error("Gemini API error:", error.message);
    return res.status(502).json({ error: "Failed to generate support reply." });
  }
});

const PORT = process.env.PORT || 8082;
app.listen(PORT, () => {
  console.log(`Customer Support API running on http://localhost:${PORT}`);
});