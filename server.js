require("dotenv").config();
const express = require("express");
const path = require("path");
const { answerWithAI } = require("./services/aiService");
const { searchWeb } = require("./services/searchService");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    aiConfigured: Boolean(
      (process.env.AI_PROVIDER === "openai" && process.env.OPENAI_API_KEY) ||
      (process.env.AI_PROVIDER !== "openai" && process.env.GEMINI_API_KEY)
    ),
    searchConfigured: Boolean(
      (process.env.SEARCH_PROVIDER === "serper" && process.env.SERPER_API_KEY) ||
      (process.env.SEARCH_PROVIDER !== "serper" && process.env.TAVILY_API_KEY)
    )
  });
});

app.post("/api/search", async (req, res) => {
  try {
    const query = String(req.body.query || "").trim();
    if (!query) return res.status(400).json({ error: "Enter a search query." });
    const results = await searchWeb(query);
    res.json({ results });
  } catch (err) {
    res.status(500).json({ error: err.message || "Web search failed." });
  }
});

app.post("/api/chat", async (req, res) => {
  try {
    const message = String(req.body.message || "").trim();
    const history = Array.isArray(req.body.history) ? req.body.history.slice(-12) : [];
    const useSearch = Boolean(req.body.useSearch);
    if (!message) return res.status(400).json({ error: "Please enter a message." });

    let sources = [];
    let searchContext = "";
    if (useSearch) {
      sources = await searchWeb(message);
      searchContext = sources.length
        ? "\n\nWeb search results (use these as evidence, cite source titles/URLs in your answer):\n" +
          sources.map((s, i) => `${i + 1}. ${s.title}\nURL: ${s.url}\nSnippet: ${s.snippet}`).join("\n\n")
        : "\n\nNo web search results were returned. Be transparent that you could not verify current information.";
    }

    const answer = await answerWithAI({
      message: message + searchContext,
      history
    });
    res.json({ answer, sources });
  } catch (err) {
    console.error("Chat error:", err);
    res.status(500).json({ error: err.message || "The AI request failed." });
  }
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`WORLD AI is running at http://localhost:${PORT}`);
});
