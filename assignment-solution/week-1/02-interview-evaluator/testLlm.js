import { llm } from "./llmClient.js";

const aiMessage = await llm.invoke("In one sentence, what is a closure in JavaScript?");

console.log("Raw AIMessage keys:", Object.keys(aiMessage));
console.log("Text content:", aiMessage.content);