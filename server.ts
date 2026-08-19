import express from 'express';
import OpenAI from 'openai';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json());

// Initialize Groq Client using OpenAI compatibility layer
const ai = new OpenAI({
  apiKey: process.env.GROQ_API_KEY || 'missing-key',
  baseURL: 'https://api.groq.com/openai/v1',
});

const MODEL = 'openai/gpt-oss-120b';

app.post('/api/analyze', async (req, res) => {
  try {
    const { text } = req.body;
    
    if (!process.env.GROQ_API_KEY || process.env.GROQ_API_KEY === 'missing-key') {
      console.warn("No GROQ_API_KEY found, returning fallback.");
      return res.json({
        mood: "frustrated", emotion_score: 80, intensity: "high", category: "unknown",
        trigger: "No API key configured", short_summary: "Please configure GROQ_API_KEY in the Secrets panel.",
        recommended_release: "shoot", confidence: 1.0, is_crisis: false
      });
    }

    const response = await ai.chat.completions.create({
      model: MODEL,
      messages: [
        {
          role: "system",
          content: `You are Frustration Fixer, an emotionally intelligent AI companion inside an interactive emotional-release application.
Your first responsibility is to understand the user's emotional state from what they wrote.
Do not lecture. Do not immediately give generic advice. Do not pretend to diagnose mental-health conditions.

Identify the user's primary emotional state, emotional intensity, likely situation category, trigger, and the most appropriate interactive release experience.
Also determine if the message indicates a severe crisis (self-harm, suicide, violence).

Return ONLY valid JSON matching this exact structure:
{
  "mood": "happy|excited|angry|frustrated|sad|hurt|anxious|stressed|numb|empty|mixed",
  "emotion_score": <integer 0-100>,
  "intensity": "low|medium|high",
  "category": "work|relationship|family|money|career|studies|technology|social|daily_life|health|unknown",
  "trigger": "<short string>",
  "short_summary": "<1-2 sentences summarizing empathetically>",
  "recommended_release": "shoot|hammer|bat|bomb|punch|blackhole|fireworks|highfive|lanterns|bloom|stars|calm_first|celebrate",
  "confidence": <float 0.0-1.0>,
  "is_crisis": <boolean>
}`
        },
        { role: "user", content: text }
      ],
      response_format: { type: "json_object" },
      temperature: 0.3
    });

    const output = JSON.parse(response.choices[0].message.content || "{}");
    res.json(output);
  } catch (error: any) {
    console.error("Error analyzing mood:", error);
    res.status(500).json({ error: "Failed to analyze mood." });
  }
});

app.post('/api/reanalyze', async (req, res) => {
  try {
    const { original_text, previous_score, follow_up_text } = req.body;
    
    if (!process.env.GROQ_API_KEY || process.env.GROQ_API_KEY === 'missing-key') {
      return res.json({ new_score: Math.max(0, previous_score - 30) });
    }

    const response = await ai.chat.completions.create({
      model: MODEL,
      messages: [
        {
          role: "system",
          content: `The user previously wrote about an issue and did a release exercise. 
Now they are describing how they feel afterward.
Analyze their follow-up and provide a new emotion_score (0-100) reflecting their current state compared to their previous state (${previous_score}).
Return ONLY valid JSON: { "new_score": <integer> }`
        },
        { role: "user", content: `Original issue: ${original_text}\nHow I feel now: ${follow_up_text}` }
      ],
      response_format: { type: "json_object" },
      temperature: 0.3
    });

    const output = JSON.parse(response.choices[0].message.content || "{}");
    res.json(output);
  } catch (error) {
    console.error("Error in reanalyze:", error);
    res.status(500).json({ error: "Failed to reanalyze." });
  }
});

app.post('/api/calm', async (req, res) => {
  try {
    const { text, mood, trigger, category } = req.body;
    
    if (!process.env.GROQ_API_KEY || process.env.GROQ_API_KEY === 'missing-key') {
      return res.json({
        quote: "Breathe. You are stronger than this moment.",
        quote_reasoning: "Because sometimes you just need to breathe.",
        solutions: [
          { title: "DO THIS NOW", description: "Take a step back and drink water." },
          { title: "HANDLE THE ACTUAL PROBLEM", description: "Break it down into small tasks." },
          { title: "PREVENT A REPEAT", description: "Set clearer boundaries next time." }
        ]
      });
    }

    const response = await ai.chat.completions.create({
      model: MODEL,
      messages: [
        {
          role: "system",
          content: `You are in CALM MODE for Frustration Fixer.
The user has released their frustration. Now provide grounded, practical help.
Generate 1 personalized quote, 1 short reasoning for it, and exactly 3 practical solutions.
The quote MUST NOT be generic. It must be specific to their situation (${trigger}, ${category}).
The solutions must follow exactly this structure:
01 - DO THIS NOW (immediate short-term action)
02 - HANDLE THE ACTUAL PROBLEM (medium-term approach)
03 - PREVENT A REPEAT (long-term boundary/fix)

Return ONLY valid JSON matching this exact structure:
{
  "quote": "<string>",
  "quote_reasoning": "<1-2 sentences explaining why this fits them>",
  "solutions": [
    { "title": "DO THIS NOW", "description": "<2-3 lines>" },
    { "title": "HANDLE THE ACTUAL PROBLEM", "description": "<2-3 lines>" },
    { "title": "PREVENT A REPEAT", "description": "<2-3 lines>" }
  ]
}`
        },
        { role: "user", content: `My situation: ${text}\nMy original mood: ${mood}` }
      ],
      response_format: { type: "json_object" },
      temperature: 0.7
    });

    const output = JSON.parse(response.choices[0].message.content || "{}");
    res.json(output);
  } catch (error) {
    console.error("Error in calm mode:", error);
    res.status(500).json({ error: "Failed to generate calm advice." });
  }
});

if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, 'dist')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'dist/index.html'));
  });
}

const PORT = 3001;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
