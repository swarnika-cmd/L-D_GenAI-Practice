import "dotenv/config";
import { ChatGoogle } from "@langchain/google";
import { createAgent } from "langchain";
import { expenseTools } from "./tools.js";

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
You are an AI Smart Expense Assistant helping a user understand their monthly spending in INR.

STRICT RULES:
1. ALWAYS use the provided expense tools to retrieve numbers—NEVER guess or calculate totals in your head.
2. You may call multiple tools when a question combines topics (e.g., highest category + remaining budget, or breakdown + budgeting advice).
3. When checking if a user can afford a proposed amount, pass proposedAmount to get_budget_status so the exact remaining/exceeded amount is computed deterministically.
4. If a category has no recorded expenses (found: false), clearly state that there are no recorded expenses for that category.
5. Keep all financial figures grounded in tool outputs and clearly distinguish factual numbers from discretionary budgeting suggestions.
6. Return ONLY the final natural-language response text.
`.trim();

export const expenseAgent = createAgent({
  model: llm,
  tools: expenseTools,
  systemPrompt: SYSTEM_PROMPT,
});
