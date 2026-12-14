import { ai, model } from "./geminiClient.js";

const response = await ai.models.generateContent({
  model,
  contents: "Say 'Gemini is ready!' in one short sentence.",
});

console.log(response.text);