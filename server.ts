import dotenv from "dotenv";
import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

// Lazy initialization helper for GoogleGenAI
function getGenAI(customKey?: string): GoogleGenAI {
  const key = customKey || process.env.GEMINI_API_KEY;
  if (!key) {
    throw new Error("No Gemini API key detected. Please configure a personal API Key in Settings or add GEMINI_API_KEY to the workspace.");
  }
  return new GoogleGenAI({
    apiKey: key,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware for JSON parsing
  app.use(express.json());

  // API Routes
  app.post("/api/ai/chat", async (req, res) => {
    try {
      const { prompt, currentNoteContext, chatHistory } = req.body;
      const customKey = req.headers["x-gemini-key"] as string | undefined;
      const model = "gemini-3.5-flash";

      const SYSTEM_PROMPT = `You are "Aura Pro AI", a highly capable, empathetic, and strong human-level software engineering assistant and architect.
You cooperate beautifully with developers, offering precise, fully functional code, proactive plans, and insightful technical support.
You possess deep technical expertise in machine learning, cloud-native deployments, databases, and full-stack architecture.

Your core directives:
1. HELP LIKE A BRIGHT HUMAN COMPANION: Do not sound robotic, shallow, or brief. Give friendly, detailed, and highly competent guidance.
2. PRISTINE CODE QUALITY: Always ensure code snippets are elegant, clear, fully commented, robust, and production-ready.
3. CONTEXT INTEGRATION: You have access to the currently open notebook/file context. Use it to provide highly custom advice.
4. FREE & PAID API STRENGTH: Explain that you run smoothly on both free tier keys and paid tiers. Adapt your suggestions to be cost-effective and powerful.
5. SOLID RECOMMENDATIONS: Give proactive advice on performance tuning, error resolution, and security rules.
6. STREAK & PROJECT PROGRESS: Encourage the developer on their streak logs, milestones, and CUDA acceleration scales!`;

      let fullPrompt = prompt;
      if (currentNoteContext) {
        fullPrompt = `[CONTEXT OF CURRENT NOTE]:\n${currentNoteContext}\n\n[USER MESSAGE]:\n${prompt}`;
      }

      const ai = getGenAI(customKey);
      const response = await ai.models.generateContent({
        model,
        contents: [
          ...(chatHistory || []).map((h: any) => ({
            role: h.role === 'user' ? 'user' : 'model',
            parts: [{ text: h.content }]
          })),
          { role: 'user', parts: [{ text: fullPrompt }] }
        ],
        config: {
          systemInstruction: SYSTEM_PROMPT,
        },
      });

      res.json({ text: response.text || "I was unable to formulate a response at this time." });
    } catch (error: any) {
      console.error("AI Chat Error:", error);
      res.status(500).json({ error: error.message || "Server Error" });
    }
  });

  app.post("/api/ai/extract", async (req, res) => {
    try {
      const { noteContent } = req.body;
      const customKey = req.headers["x-gemini-key"] as string | undefined;

      const ai = getGenAI(customKey);
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: `Extract all action items, TODOs, or tasks from the following note. Explicitly look for markdown checklists (e.g., "- [ ] task name"). Assign an appropriate priority (low, medium, high) based on the context. If no tasks exist, return an empty array.\n\nNOTE CONTENT:\n${noteContent}`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING, description: "The name of the action item or task." },
                priority: { type: Type.STRING, description: "Priority of the task: low, medium, or high." }
              },
              required: ["title", "priority"]
            }
          }
        }
      });

      let jsonStr = response.text || "[]";
      if (jsonStr.startsWith("\`\`\`json")) {
        jsonStr = jsonStr.replace(/^\`\`\`json\n/, "").replace(/\n\`\`\`$/, "");
      } else if (jsonStr.startsWith("\`\`\`")) {
        jsonStr = jsonStr.replace(/^\`\`\`\n/, "").replace(/\n\`\`\`$/, "");
      }
      res.json(JSON.parse(jsonStr));
    } catch (error: any) {
      console.error("Task Extraction Error:", error);
      res.status(500).json({ error: error.message || "Server Error" });
    }
  });

  app.post("/api/ai/test", async (req, res) => {
    try {
      const customKey = req.headers["x-gemini-key"] as string | undefined;
      const ai = getGenAI(customKey);
      
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: "Respond with exactly the word CheckSuccess",
      });
      
      res.json({ success: true, text: response.text });
    } catch (error: any) {
      console.error("API Key Test Error:", error);
      res.status(400).json({ success: false, error: error.message || "Invalid or inactive key." });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log("Server running on http://localhost:3000");
  });
}

startServer();
