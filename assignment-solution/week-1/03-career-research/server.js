import express from "express";
import { careerAgent } from "./agent.js";

const app = express();
app.use(express.json());

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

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

app.post("/career/analyze", async (req, res) => {
  const {
    targetRole,
    currentSkills,
    experienceLevel,
    location,
    weeksAvailable,
  } = req.body ?? {};

  if (!isNonEmptyString(targetRole)) {
    return res.status(400).json({ error: "targetRole must be a non-empty string." });
  }
  if (!isNonEmptyString(experienceLevel)) {
    return res.status(400).json({ error: "experienceLevel must be a non-empty string." });
  }
  if (!isNonEmptyString(location)) {
    return res.status(400).json({ error: "location must be a non-empty string." });
  }
  if (
    !Array.isArray(currentSkills) ||
    !currentSkills.every((skill) => isNonEmptyString(skill))
  ) {
    return res.status(400).json({
      error: "currentSkills must be an array of non-empty strings (an empty array is allowed).",
    });
  }
  if (
    weeksAvailable !== undefined &&
    (!Number.isInteger(weeksAvailable) || weeksAvailable <= 0)
  ) {
    return res.status(400).json({
      error: "weeksAvailable, if provided, must be a positive integer.",
    });
  }

  const profilePrompt = `
Analyze the following student profile and research current job market requirements:
- Target Role: ${targetRole.trim()}
- Current Skills: ${currentSkills.length > 0 ? currentSkills.map((s) => s.trim()).join(", ") : "None (complete beginner)"}
- Experience Level: ${experienceLevel.trim()}
- Location: ${location.trim()}
- Roadmap Duration: ${weeksAvailable ? `${weeksAvailable} weeks` : "4 weeks"}
`.trim();

  try {
    const result = await careerAgent.invoke({
      messages: [{ role: "user", content: profilePrompt }],
    });

    const responseText = extractFinalText(result);
    if (!responseText) {
      return res.status(502).json({ error: "AI service returned an empty response." });
    }

    return res.status(200).json({ response: responseText });
  } catch (error) {
    console.error("Career agent error:", error.message);
    return res.status(502).json({ error: "Failed to analyze career profile." });
  }
});

const PORT = process.env.PORT || 8083;
app.listen(PORT, () => {
  console.log(`Career Research API running on http://localhost:${PORT}`);
});
