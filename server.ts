import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";

dotenv.config();

// Lazy initialize Gemini client to avoid crashes if API key is missing during startup
let aiClient: GoogleGenAI | null = null;
function getGenAIClient(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      console.warn("WARNING: GEMINI_API_KEY environment variable is not set. AI capabilities will be unavailable.");
      throw new Error("GEMINI_API_KEY environment variable is required for this action.");
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API 1: Generate Usability Test Plan
  app.post("/api/generate-plan", async (req, res) => {
    try {
      const { productTitle, productDescription, targetAudience } = req.body;
      if (!productTitle || !productDescription) {
        return res.status(400).json({ error: "Product title and description are required." });
      }

      const client = getGenAIClient();
      const prompt = `Generate a comprehensive usability testing plan for the following digital product:
- Product Title: ${productTitle}
- Description: ${productDescription}
- Target Audience: ${targetAudience || "General web users"}

Provide your plan in JSON, including:
1. goals: A list of 3-4 key usability goals they want to measure.
2. hypotheses: A list of 2-3 specific usability hypotheses (e.g. "We suspect users might fail to see the checkout button because it lives below the fold on mobile").
3. tasks: A list of 3-5 realistic test scenarios/tasks for the user to attempt. Each task should have:
   - title
   - description (what the user is requested to do)
   - expectedSuccessCriteria (measurable success endpoint)
   - difficulty ("Easy", "Medium", or "Hard")

Strictly return the JSON structure specified.`;

      const response = await client.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              goals: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "List of core usability testing goals."
              },
              hypotheses: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Usability hypotheses to validate."
              },
              tasks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING, description: "Short descriptive name of the task." },
                    description: { type: Type.STRING, description: "Scenario overview script explaining the task for the user." },
                    expectedSuccessCriteria: { type: Type.STRING, description: "Specific success criteria for task completion." },
                    difficulty: { type: Type.STRING, enum: ["Easy", "Medium", "Hard"], description: "The estimate of difficulty level." }
                  },
                  required: ["title", "description", "expectedSuccessCriteria", "difficulty"]
                }
              }
            },
            required: ["goals", "hypotheses", "tasks"]
          }
        }
      });

      const text = response.text;
      if (!text) {
        throw new Error("No response content generated from Gemini.");
      }
      res.json(JSON.parse(text));
    } catch (error: any) {
      console.error("Error in /api/generate-plan:", error);
      res.status(500).json({ error: error.message || "Failed to generate plan." });
    }
  });

  // API 2: Simulate Session Run Step
  app.post("/api/simulate-step", async (req, res) => {
    try {
      const { task, persona, currentTextLog } = req.body;
      if (!task || !persona) {
        return res.status(400).json({ error: "Task details and persona are required." });
      }

      const client = getGenAIClient();
      const prompt = `You are a usability test participant. You must simulate doing a specific task in a think-aloud usability session.
Task Details:
- Title: ${task.title}
- Scenario description: ${task.description}
- Success criteria: ${task.expectedSuccessCriteria}
- Difficulty: ${task.difficulty}

Your Persona:
- Name: ${persona.name}
- Age: ${persona.age}
- Occupation: ${persona.occupation}
- Technical Level: ${persona.techLevel}
- Personality: ${persona.personality}
- Quote: ${persona.quote}
- Normal behaviors: ${persona.behaviors.join(", ")}

Previous transcript details in this session so far:
${currentTextLog || "None - starting the session now."}

Write the next verbal run (think-aloud transcript block) of your attempt, representing how you browse, click, what questions arise, what pain points you encounter, or if you succeed or fail.
Provide:
1. transcriptSegment: What you verbally say out loud as you try, expressing your actual screen interactions, confusion, hesitation, or breakthroughs (about 100-150 words). Make it sound highly authentic to your persona!
2. actionTaken: A sentence describing your screen action (e.g. "Clicks the main search input and typing 'shoes' inside").
3. observations: A list of 1-2 professional observations a moderating UX researcher would log during this short segment. Each observation MUST match:
   - type: one of "confusion" (getting lost), "verbal" (verbal complaints/praises), "success_marker" (gets to goals), "error_marker" (makes a user error), "general"
   - notes: clear, descriptive UX summary (e.g., "Participant struggled to locate search results due to small font sizes")
   - severity: "critical", "major", "minor", or "positive"
4. isTaskCompleted: true if the user successfully completed the task criteria, false if they are still struggling or gave up.
5. completionStatus: "success", "assisted" (if persona has techLevel 'Low' and needed guidance), or "failed" if they got completely stuck.

Strictly return the JSON structure specified.`;

      const response = await client.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              transcriptSegment: { type: Type.STRING, description: "Verbal statement of participant." },
              actionTaken: { type: Type.STRING, description: "Concrete technical UI action took by participant." },
              observations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    type: { type: Type.STRING, enum: ["confusion", "verbal", "success_marker", "error_marker", "general"] },
                    notes: { type: Type.STRING },
                    severity: { type: Type.STRING, enum: ["critical", "major", "minor", "positive"] }
                  },
                  required: ["type", "notes", "severity"]
                }
              },
              isTaskCompleted: { type: Type.BOOLEAN, description: "Check if success criteria was fulfilled entirely." },
              completionStatus: { type: Type.STRING, enum: ["success", "assisted", "failed"], description: "Usability completion code." }
            },
            required: ["transcriptSegment", "actionTaken", "observations", "isTaskCompleted", "completionStatus"]
          }
        }
      });

      const text = response.text;
      if (!text) {
        throw new Error("No response contents generated from Gemini.");
      }
      res.json(JSON.parse(text));
    } catch (error: any) {
      console.error("Error in /api/simulate-step:", error);
      res.status(500).json({ error: error.message || "Failed to simulate session step." });
    }
  });

  // API 3: Generate Usability Analysis Report
  app.post("/api/generate-report", async (req, res) => {
    try {
      const { plan, sessions } = req.body;
      if (!plan || !sessions || !sessions.length) {
        return res.status(400).json({ error: "Usability test plan and at least one session are required." });
      }

      const client = getGenAIClient();
      const prompt = `As an expert UX Researcher and Usability Analyst, write a professional Usability Evaluation & Analysis Report based on the following testing plan and recorded sessions.

Plan:
- Title: ${plan.title}
- Description: ${plan.description}
- Goals: ${JSON.stringify(plan.goals)}
- Hypotheses: ${JSON.stringify(plan.hypotheses)}

Sessions summary data:
${JSON.stringify(sessions.map((s: any) => ({
  participantName: s.participantName,
  participantPersona: s.participantPersona,
  susScore: s.susScore,
  overallNotes: s.overallNotes,
  positives: s.positives,
  painPoints: s.painPoints,
  taskResults: s.taskResults.map((tr: any) => ({
    taskId: tr.taskId,
    status: tr.status,
    durationSeconds: tr.durationSeconds,
    observations: tr.observations.map((o: any) => `${o.type} (${o.severity}): ${o.notes}`).join("; ")
  }))
})))}

Generate an extensive UX report.
Strictly respond with a JSON object holding:
1. executiveSummary: A high-level overview of findings, key takeaways, and an assessment of whether hypotheses were validated (around 150-200 words).
2. susAnalysis: Comprehensive explanation of the average System Usability Scale (SUS) score and its industry adjective rating (e.g. Excellent, Good, OK, Poor).
3. completionAnalysis: Detail how task completion rate holds up across different personas, stating what difficulties Kai, Sarah, or Alex encountered.
4. majorIssues: An array of 3 actionable major usability issues found during testing, each with:
   - title
   - description
   - severity ("Critical", "Major", or "Minor")
   - evidence (referencing session observations or quotes)
   - recommendation (how to fix it structurally)
5. designSuggestions: An array of 3 specific UI layout/design changes comparing 'before' and 'after' with clear logic, each with:
   - element: name of component/view
   - before: description of bad state
   - after: description of proposed optimized layout/state
   - reasoning: explanation based on cognitive psychology/interaction principles

Structure your output precisely in JSON.`;

      const response = await client.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              executiveSummary: { type: Type.STRING },
              susAnalysis: { type: Type.STRING },
              completionAnalysis: { type: Type.STRING },
              majorIssues: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    description: { type: Type.STRING },
                    severity: { type: Type.STRING, enum: ["Critical", "Major", "Minor"] },
                    evidence: { type: Type.STRING },
                    recommendation: { type: Type.STRING }
                  },
                  required: ["title", "description", "severity", "evidence", "recommendation"]
                }
              },
              designSuggestions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    element: { type: Type.STRING },
                    before: { type: Type.STRING },
                    after: { type: Type.STRING },
                    reasoning: { type: Type.STRING }
                  },
                  required: ["element", "before", "after", "reasoning"]
                }
              }
            },
            required: ["executiveSummary", "susAnalysis", "completionAnalysis", "majorIssues", "designSuggestions"]
          }
        }
      });

      const text = response.text;
      if (!text) {
        throw new Error("No response content generated from Gemini.");
      }
      res.json(JSON.parse(text));
    } catch (error: any) {
      console.error("Error in /api/generate-report:", error);
      res.status(500).json({ error: error.message || "Failed to generate usability analysis report." });
    }
  });

  // Vite Integration
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    // Serve HTML for SPA Route Handling
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Usability Testing Server booted on http://localhost:${PORT}`);
  });
}

startServer();
