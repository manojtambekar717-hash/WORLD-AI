async function searchWeb(query) {
  const provider = (process.env.SEARCH_PROVIDER || "tavily").toLowerCase();

  if (provider === "serper") {
    if (!process.env.SERPER_API_KEY) throw new Error("Add SERPER_API_KEY to your .env file.");
    const response = await fetch("https://google.serper.dev/search", {
      method: "POST",
      headers: {
        "X-API-KEY": process.env.SERPER_API_KEY,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ q: query, num: 5 })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Serper search failed.");
    return (data.organic || []).slice(0, 5).map(item => ({
      title: item.title || "Search result",
      url: item.link,
      snippet: item.snippet || ""
    })).filter(item => item.url);
  }

  if (!process.env.TAVILY_API_KEY) throw new Error("Add TAVILY_API_KEY to your .env file.");
  const response = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      api_key: process.env.TAVILY_API_KEY,
      query,
      search_depth: "basic",
      max_results: 5,
      include_answer: false
    })
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.detail || data.message || "Tavily search failed.");
  return (data.results || []).slice(0, 5).map(item => ({
    title: item.title || "Search result",
    url: item.url,
    snippet: item.content || ""
  })).filter(item => item.url);
}

module.exports = { searchWeb };
