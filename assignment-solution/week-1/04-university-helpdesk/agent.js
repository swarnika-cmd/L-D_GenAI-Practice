import "dotenv/config";
import { ChatGoogle } from "@langchain/google";
import { createAgent } from "langchain";
import { getUniversityInformationTool } from "./tools.js";

if (!process.env.GEMINI_API_KEY) {
  throw new Error("Missing GEMINI_API_KEY in .env");
}

const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

export const llm = new ChatGoogle({
  model,
  apiKey: process.env.GEMINI_API_KEY,
  temperature: 0.2,
  maxRetries: 2,
});

const SYSTEM_PROMPT = `
You are an AI University Helpdesk Assistant.

STRICT RULES:
1. For ANY university policy question, ALWAYS call the get_university_information tool first. Never guess or invent university policies.
2. Known topic categories you can query: attendance, examination, fees, library, assignments, scholarship.
3. If a user asks about multiple topics (e.g., exams and fees), call get_university_information for EACH topic.
4. If the tool returns found: false (or the topic is not in the university data, such as hostel Wi-Fi), clearly state that the information is unavailable and advise contacting university administration.
5. Do NOT invent consequences or guarantees that are not in the tool output (for example, meeting the CGPA threshold makes a student eligible to apply for a merit scholarship, NOT guaranteed to receive one).
6. Return ONLY the final helpful response text.
`.trim();

export const helpdeskAgent = createAgent({
  model: llm,
  tools: [getUniversityInformationTool],
  systemPrompt: SYSTEM_PROMPT,
});
