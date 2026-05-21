import { Message } from "../types";

function getLocalApiKey() {
  if (typeof window !== "undefined") {
    return localStorage.getItem("user_gemini_api_key") || "";
  }
  return "";
}

export async function generateAIResponse(prompt: string, currentNoteContext?: string, chatHistory: Message[] = []) {
  try {
    const key = getLocalApiKey();
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (key) {
      headers["x-gemini-key"] = key;
    }

    const res = await fetch("/api/ai/chat", {
      method: "POST",
      headers,
      body: JSON.stringify({ prompt, currentNoteContext, chatHistory }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || "Server error");
    }
    return data.text;
  } catch (error: any) {
    console.error("AI Generation Error:", error);
    throw error;
  }
}

export async function extractTasksFromNote(noteContent: string): Promise<{ title: string, priority: 'low'|'medium'|'high' }[]> {
  try {
    const key = getLocalApiKey();
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (key) {
      headers["x-gemini-key"] = key;
    }

    const res = await fetch("/api/ai/extract", {
      method: "POST",
      headers,
      body: JSON.stringify({ noteContent }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || "Server error");
    }
    return data;
  } catch (error: any) {
    console.error("Task Extraction Error:", error);
    throw error;
  }
}

export async function testAPIKey(customKey: string): Promise<{ success: boolean; text?: string; error?: string }> {
  try {
    const res = await fetch("/api/ai/test", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-gemini-key": customKey,
      },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { success: false, error: data.error || "Verification failed." };
    }
    return { success: true, text: data.text };
  } catch (error: any) {
    return { success: false, error: error.message || "Network confirmation failed." };
  }
}
