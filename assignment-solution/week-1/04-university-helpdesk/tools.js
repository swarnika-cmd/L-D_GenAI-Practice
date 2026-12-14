import { tool } from "langchain";
import { z } from "zod";

const universityInformation = [
  { topic: "attendance", information: "Students must maintain a minimum attendance of 75%." },
  { topic: "examination", information: "End-term examinations begin on December 15." },
  { topic: "fees", information: "The semester fee payment deadline is December 5." },
  { topic: "library", information: "The library is open from 8 AM to 10 PM." },
  { topic: "assignments", information: "Late submissions carry a penalty of 10% per day." },
  { topic: "scholarship", information: "Students with a CGPA above 9 are eligible to apply for a merit scholarship." },
];

export function lookupUniversityInformation(topic) {
  const normalized = topic.trim().toLowerCase();
  const match = universityInformation.find(
    (entry) =>
      entry.topic.toLowerCase() === normalized ||
      entry.topic.toLowerCase().includes(normalized) ||
      normalized.includes(entry.topic.toLowerCase())
  );

  if (!match) {
    return {
      found: false,
      topic: normalized,
      message: `No university policy found for topic "${normalized}".`,
    };
  }

  return {
    found: true,
    topic: match.topic,
    information: match.information,
  };
}

export const getUniversityInformationTool = tool(
  async ({ topic }) => {
    console.log(`[TOOL] get_university_information called with topic="${topic}"`);
    return JSON.stringify(lookupUniversityInformation(topic));
  },
  {
    name: "get_university_information",
    description:
      "Retrieves official university policy information for a given topic. Available topics: attendance, examination, fees, library, assignments, scholarship.",
    schema: z.object({
      topic: z
        .string()
        .min(1)
        .describe(
          "The university policy topic to look up (e.g., attendance, examination, fees, library, assignments, scholarship)."
        ),
    }),
  }
);
