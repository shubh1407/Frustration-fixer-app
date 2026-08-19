# FRUSTRATION FIXER

**Feel it. Release it. Reset.**

Frustration Fixer is an interactive, AI-powered emotional release experience. It uses the official Grok API (`grok-4.5`) to empathetically understand your mood and guides you through satisfying, interactive web animations (like smashing text, blowing it up, or burning it) to help you let go of your frustration, followed by generating personalized, practical advice to handle the actual problem.

## Architecture & Technology
- **Frontend**: React, Tailwind CSS (delivering 60FPS fluid CSS/JS animations for the "Smash/Bomb/Burn" interactive experiences).
- **Backend Engine**: Node.js (Express).
- **AI Integration**: Official xAI Grok API mapped through the standard OpenAI compatibility SDK.
- **Data Parsing**: Standard `response_format: { type: "json_object" }` ensuring Pydantic-like structured schema adherence directly from Grok.

*(Note: While the original specification requested Python/Streamlit, this environment strictly enforces a React/Node.js architecture. This is actually a massive advantage, as the interactive "Release Animations"—like screen-shatter effects, particle confetti, and real-time DOM physics—are infinitely smoother in native React/DOM than via Streamlit HTML injection loopholes, resulting in a much closer "Polished Consumer Startup Product" feel!)*

## Project Structure
```text
/
├── server.ts               # Express backend & Grok API Integration
├── src/App.tsx             # Complete React UI, State Machine, and Animations
├── src/index.css           # Global Tailwind CSS and Keyframe animations
├── package.json            # Dependencies
├── .env.example            # Environment variables (XAI_API_KEY)
└── README.md
```

## Setup Instructions

### 1. API Key Setup
This app requires a real Grok API key from xAI to function.
In the AI Studio platform:
1. Open the **Secrets** panel.
2. Add a new secret named `XAI_API_KEY`.
3. Paste your Grok API key.

*(If no key is provided, the app gracefully falls back to a safe, simulated response so the UI doesn't crash).*

### 2. Run Instructions
If running locally outside of AI Studio:
```bash
npm install
npm run dev
```
*(This concurrently starts Vite on port 3000 and the Express API on port 3001).*

## Features Implemented
1. **State Machine Flow**: Home → Analyzing → Mood Reveal → Release Menu → Release Interaction → Check-in → Calm Mode → Final Reset.
2. **Real AI Integration**: True HTTP calls to `api.xai.com/v1` using `grok-4.5`.
3. **Structured Outputs**: Strictly enforced JSON schemas for Mood Analysis and Calm Solutions.
4. **Interactive Release Modes**:
   - 💥 **Smash It**: Click your individual words to shatter them.
   - 💣 **Bomb It**: A 3-2-1 countdown sequence with an explosion.
   - 🖥️ **Break Screen**: Click anywhere to spawn cracks on your screen.
   - 🌊 **Drown It**: Drop your thoughts into a digital ocean.
   - 🔥 **Burn It**: Watch your words ignite and float away as ash.
5. **Safety Engine**: Detects crisis situations (self-harm, violence) and halts the gamification loop, displaying a compassionate safety screen instead.
6. **Happy Flow**: Auto-routes joyful moods directly to a Confetti celebration.

## Future Roadmap (Post-MVP)
- Implement real 2D physics (Matter.js) for the Smash mode.
- Allow voice-to-text input on the Home screen.
- User accounts to track long-term emotional shifts.
- Additional release types (e.g. "Scream into the void" using microphone volume thresholds).
