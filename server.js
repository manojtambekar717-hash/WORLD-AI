require("dotenv").config();
const express = require("express");
const path = require("path");
const { answerWithAI, enhanceImagePrompt } = require("./services/aiService");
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



app.post("/api/generate-image", async (req, res) => {
  try {
    const originalPrompt = String(req.body.prompt || "").trim();

    if (!originalPrompt) {
  return res.status(400).json({
    error: "Please describe the image you want."
  });
}

if (originalPrompt.length > 2000) {
  return res.status(400).json({
    error: "Image prompt must be under 2000 characters."
  });
}

    if (prompt.length > 2000) {
      return res.status(400).json({
        error: "Image prompt must be under 2000 characters."
      });
    }

    const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
    const apiToken = process.env.CLOUDFLARE_API_TOKEN;

    if (!accountId || !apiToken) {
      return res.status(500).json({
        error: "Cloudflare image generation is not configured."
      });
    }

    const model = "@cf/black-forest-labs/flux-2-dev";

    const form = new FormData();
    form.append("prompt", prompt);
    form.append("steps", "25");
    form.append("width", "1024");
    form.append("height", "1024");

    const response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${model}`,
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiToken}`
        },
        body: form
      }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      console.error("Cloudflare image API error:", data);
      return res.status(502).json({
        error: "Cloudflare could not generate the image. Check server logs."
      });
    }

    const imageBase64 = data.result?.image;

    if (!imageBase64) {
      return res.status(500).json({
        error: "No image was returned by Cloudflare."
      });
    }

    res.json({
      image: `data:image/png;base64,${imageBase64}`
    });

  } catch (err) {
    console.error("Cloudflare image generation error:", err);
    res.status(500).json({
      error: "Something went wrong while generating the image."
    });
  }
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`WORLD AI is running at http://localhost:${PORT}`);
});

