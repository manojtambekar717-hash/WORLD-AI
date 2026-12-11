WORLD AI - setup guide

WHAT IS INCLUDED
- Your original mobile-friendly HTML and CSS design.
- A Node.js/Express backend.
- AI integration for Google Gemini or OpenAI.
- Web search integration for Tavily or Serper.
- Browser-local conversation history.

IMPORTANT
The app requires API keys to provide real AI answers and live web search.
The source code does not include paid credentials. Never paste API keys into
public frontend files or share them in screenshots.

RUN ON A COMPUTER
1. Install Node.js 18 or newer.
2. Extract this folder.
3. Copy .env.example to .env.
4. Add an AI provider API key to .env.
5. Add a web search API key if you want Web Search mode.
6. Open a terminal in this folder and run: npm install
7. Run: npm start
8. Visit http://localhost:3000

ANDROID PHONE NOTE
This project is a responsive web app, not an installed Android APK or iPhone
IPA yet. You can test it on a hosted Node.js service that supports environment
variables and server-side execution. Static hosting alone will not run this
backend. You can later make it installable as a PWA or wrap it as a mobile app.

API PROVIDERS
- AI_PROVIDER=gemini with GEMINI_API_KEY, or AI_PROVIDER=openai with OPENAI_API_KEY.
- SEARCH_PROVIDER=tavily with TAVILY_API_KEY, or SEARCH_PROVIDER=serper with SERPER_API_KEY.

LIMITATIONS IN THIS FIRST VERSION
- Image upload currently shows a preview only; image understanding is not connected.
- Voice input depends on browser speech-recognition support.
- Chat history is stored in the browser on that device, not synced across users/devices.
- Add authentication, rate limits, abuse protection, privacy disclosures, and
  production monitoring before making the app public.
