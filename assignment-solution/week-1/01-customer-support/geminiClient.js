import "dotenv/config";
import { GoogleGenAI } from "@google/genai";

if (!process.env.GEMINI_API_KEY) {
  throw new Error("Missing GEMINI_API_KEY in .env");
}

export const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

// Reusable client created once at startup, outside the request handler.    
export const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});