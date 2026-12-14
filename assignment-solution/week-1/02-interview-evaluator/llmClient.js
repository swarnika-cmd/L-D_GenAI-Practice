import "dotenv/config";
import { ChatGoogle } from "@langchain/google";

if (!process.env.GEMINI_API_KEY) {
  throw new Error("Missing GEMINI_API_KEY in .env");
}

const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

// Reusable LangChain chat model initialized once outside the route handler.
export const llm = new ChatGoogle({
  model,
  apiKey: process.env.GEMINI_API_KEY,
  temperature: 0.2, // Lower temperature for more consistent rubric evaluation
  maxRetries: 2,
});