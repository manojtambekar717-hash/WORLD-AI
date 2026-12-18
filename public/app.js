(() => {
  const $ = id => document.getElementById(id);
  const input = $("promptInput");
  const sendBtn = $("sendBtn");
  const messagesList = $("messagesList");
  const homeHero = $("homeHero");
  const historyKey = "worldai_conversations_v1";
  let conversations = loadConversations();
  let activeId = null;
  let useSearch = false;
  let attachedImage = null;

  function loadConversations() {
    try { return JSON.parse(localStorage.getItem(historyKey) || "[]"); }
    catch { return []; }
  }
  function save() { localStorage.setItem(historyKey, JSON.stringify(conversations)); }
  function current() {
    let chat = conversations.find(c => c.id === activeId);
    if (!chat) {
      chat = { id: String(Date.now()), title: "New conversation", messages: [] };
      conversations.unshift(chat);
      activeId = chat.id;
    }
    return chat;
  }
  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, c => ({
      "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
    }[c]));
  }
  function formatText(value) {
  return escapeHtml(value)
    .replace(/✦/g, '<span class="gold-star">✦</span>')
    .replace(/\n/g, "<br>");
}
  function showToast(message) {
    const toast = $("toast");
    toast.textContent = message;
    toast.classList.remove("hidden");
    setTimeout(() => toast.classList.add("hidden"), 2800);
  }
  function renderHistory() {
    const list = $("historyList");
    list.innerHTML = "";
    conversations.forEach(chat => {
      const li = document.createElement("li");
      li.className = "history-item" + (chat.id === activeId ? " active" : "");
      const title = document.createElement("span");
      title.className = "history-item-title";
      title.textContent = chat.title;
      title.addEventListener("click", () => openChat(chat.id));
      const del = document.createElement("button");
      del.className = "history-delete-btn";
      del.type = "button";
      del.textContent = "×";
      del.setAttribute("aria-label", "Delete conversation");
      del.addEventListener("click", e => {
        e.stopPropagation();
        conversations = conversations.filter(c => c.id !== chat.id);
        if (activeId === chat.id) activeId = null;
        save(); renderHistory(); renderChat();
      });
      li.append(title, del);
      list.appendChild(li);
    });
  }
  function renderChat() {
    const chat = conversations.find(c => c.id === activeId);
    const messages = chat?.messages || [];
    const empty = messages.length === 0;
    homeHero.classList.toggle("hidden", !empty);
    messagesList.classList.toggle("hidden", empty);
    messagesList.innerHTML = "";
    messages.forEach(m => addMessageElement(m.role, m.content, m.sources || []));
    $("chatContainer").scrollTop = $("chatContainer").scrollHeight;
    renderHistory();
  }
  function addMessageElement(role, content, sources = [], typing = false) {
    const row = document.createElement("div");
    row.className = `message-row ${role}`;
    const bubble = document.createElement("div");
    bubble.className = "message-bubble";
    if (role === "assistant") {
      const head = document.createElement("div");
      head.className = "assistant-header";
      head.textContent = "✦ WORLD AI";
      bubble.appendChild(head);
    }
    const body = document.createElement("div");
    body.className = "message-content";
    if (typing) {
      body.innerHTML = '<span class="typing-indicator">WORLD AI is thinking <span class="typing-dots"><span>•</span><span>•</span><span>•</span></span></span>';
    } else {
      body.innerHTML = `<p>${formatText(content)}</p>`;
    }
    bubble.appendChild(body);
    row.appendChild(bubble);

    if (role === "assistant" && sources.length) {
      const block = document.createElement("div");
      block.className = "sources-block";
      const heading = document.createElement("div");
      heading.className = "sources-heading";
      heading.textContent = "Sources";
      const grid = document.createElement("div");
      grid.className = "sources-grid";
      sources.forEach(source => {
        const a = document.createElement("a");
        a.className = "source-card";
        a.href = source.url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        const domain = document.createElement("span");
        domain.className = "source-domain";
        try { domain.textContent = new URL(source.url).hostname; } catch { domain.textContent = "Website"; }
        const title = document.createElement("span");
        title.className = "source-title";
        title.textContent = source.title;
        const snippet = document.createElement("span");
        snippet.className = "source-snippet";
        snippet.textContent = source.snippet || "";
        a.append(domain, title, snippet);
        grid.appendChild(a);
      });
      block.append(heading, grid);
      row.appendChild(block);
    }
    messagesList.appendChild(row);
    $("chatContainer").scrollTop = $("chatContainer").scrollHeight;
    return row;
  }
  function openChat(id) {
    activeId = id;
    renderChat();
    closeSidebar();
  }
  function newChat() {
    activeId = null;
    renderChat();
    input.focus();
    closeSidebar();
  }
  function closeSidebar() {
    $("sidebar").classList.remove("open");
    $("drawerBackdrop").classList.remove("visible");
  }
  
  async function generateImage() {
    const prompt = input.value.trim();

    if (!prompt) {
      showToast("Describe the image you want first.");
      input.focus();
      return;
    }

    const button = $("generateImageBtn");
    button.disabled = true;
    button.textContent = "Creating...";

    const chat = current();
    chat.messages.push({
      role: "user",
      content: "Create image: " + prompt
    });

    save();
    renderChat();

    const loadingRow = addMessageElement(
      "assistant",
      "WORLD AI is creating your image..."
    );

    try {
      const response = await fetch("/api/generate-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Image generation failed.");
      }

      loadingRow.remove();

      const row = document.createElement("div");
      row.className = "message-row assistant";

      const bubble = document.createElement("div");
      bubble.className = "message-bubble";

      const heading = document.createElement("div");
      heading.className = "assistant-header";
      heading.textContent = "✦ WORLD AI";

      const image = document.createElement("img");
      image.src = data.image;
      image.alt = "AI generated image";
      image.style.width = "100%";
      image.style.borderRadius = "14px";
      image.style.marginTop = "10px";

      bubble.append(heading, image);
      row.appendChild(bubble);
      messagesList.appendChild(row);

      $("chatContainer").scrollTop =
        $("chatContainer").scrollHeight;

      showToast("Image generated successfully!");

    } catch (error) {
      loadingRow.remove();
      addMessageElement(
        "assistant",
        "Image generation failed: " + error.message
      );
    } finally {
      button.disabled = false;
      button.innerHTML = "<span>✦</span><span>Create Image</span>";
    }
  }

  async function sendMessage(prefill) {
    const message = String(prefill ?? input.value).trim();
    if (!message || sendBtn.disabled && !prefill) return;
    input.value = "";
    sendBtn.disabled = true;
    const chat = current();
    if (!chat.messages.length) chat.title = message.slice(0, 42);
    chat.messages.push({ role: "user", content: message });
    save();
    renderChat();
    const typingRow = addMessageElement("assistant", "", [], true);

    
try {
  let history = chat.messages.slice(-13, -1).map(m => ({
    role: m.role,
    content: m.content
  }));

  let response = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message,
      history,
      useSearch
    })
  });

      
const data = await response.json();

if (!response.ok) {
  throw new Error(data.error || "Request failed.");
}

typingRow.remove();

chat.messages.push({
  role: "assistant",
  content: data.answer,
  sources: data.sources || []
});

save();
renderChat();

} catch (error) {
  typingRow.remove();
  addMessageElement(
    "assistant",
    `I couldn't complete that request. ${error.message}\n\nCheck that the server is running and your AI API key is configured.`
  );
  } finally {
    sendBtn.disabled = !input.value.trim();
  }
}
  

  input.addEventListener("input", () => {
    sendBtn.disabled = !input.value.trim();
    input.style.height = "auto";
    input.style.height = Math.min(input.scrollHeight, 150) + "px";
  });
  input.addEventListener("keydown", e => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  });
  sendBtn.addEventListener("click", () => sendMessage());
  $("generateImageBtn").addEventListener("click", generateImage);
  $("newChatBtn").addEventListener("click", newChat);
  $("mobileNewChatBtn").addEventListener("click", newChat);
  $("menuBtn").addEventListener("click", () => {
    $("sidebar").classList.add("open");
    $("drawerBackdrop").classList.add("visible");
  });
  $("closeSidebarBtn").addEventListener("click", closeSidebar);
  $("drawerBackdrop").addEventListener("click", closeSidebar);
  $("searchToggleBtn").addEventListener("click", () => {
    useSearch = !useSearch;
    $("searchToggleBtn").classList.toggle("active", useSearch);
    $("searchToggleBtn").setAttribute("aria-pressed", String(useSearch));
    showToast(useSearch ? "Web Search enabled" : "Web Search disabled");
  });
  document.querySelectorAll(".suggestion-card").forEach(card => {
    card.addEventListener("click", () => {
      useSearch = card.dataset.search === "true";
      $("searchToggleBtn").classList.toggle("active", useSearch);
      $("searchToggleBtn").setAttribute("aria-pressed", String(useSearch));
      sendMessage(card.dataset.prompt);
    });
  });
  $("openSettingsBtn").addEventListener("click", () => $("settingsModal").classList.remove("hidden"));
  $("closeSettingsBtn").addEventListener("click", () => $("settingsModal").classList.add("hidden"));
  $("settingsModal").addEventListener("click", e => {
    if (e.target === $("settingsModal")) $("settingsModal").classList.add("hidden");
  });
  $("clearHistoryBtn").addEventListener("click", () => {
    if (confirm("Delete all saved conversations on this device?")) {
      conversations = []; activeId = null; save(); renderChat();
      $("settingsModal").classList.add("hidden");
    }
  });
  $("imageUploadInput").addEventListener("change", e => {
    const file = e.target.files?.[0];
    if (!file) return;
    attachedImage = file;
    $("imagePreviewThumb").src = URL.createObjectURL(file);
    $("imagePreviewName").textContent = file.name;
    $("imagePreviewBar").classList.remove("hidden");
    showToast("Image preview added. Image analysis will be enabled in a later version.");
  });
  $("removeImageBtn").addEventListener("click", () => {
    attachedImage = null;
    $("imageUploadInput").value = "";
    $("imagePreviewThumb").src = "";
    $("imagePreviewBar").classList.add("hidden");
  });
  $("voiceBtn").addEventListener("click", () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return showToast("Voice input is not supported by this browser.");
    const recognition = new SpeechRecognition();
    recognition.lang = $("voiceLangSelect").value || "en-IN";
    recognition.onresult = e => {
      input.value = e.results[0][0].transcript;
      input.dispatchEvent(new Event("input"));
    };
    recognition.onerror = () => showToast("Voice input could not start. Check microphone permission.");
    recognition.start();
  });

  fetch("/api/health").then(r => r.json()).then(status => {
    $("statusText").textContent = status.aiConfigured ? "AI backend ready" : "AI setup required";
    $("statusBadge").querySelector(".status-dot").classList.toggle("live", status.aiConfigured);
    $("settingsBackendDetail").textContent =
      `AI: ${status.aiConfigured ? "configured" : "API key missing"} · Web Search: ${status.searchConfigured ? "configured" : "API key missing"}`;
  }).catch(() => {
    $("statusText").textContent = "Backend unavailable";
    $("settingsBackendDetail").textContent = "Start the Node.js server to connect WORLD AI.";
  });

  renderChat();
})();
