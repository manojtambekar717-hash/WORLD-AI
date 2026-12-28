async function answerWithAI({ message, history = [] }) {
  const provider = (process.env.AI_PROVIDER || "gemini").toLowerCase();

  if (provider === "openai") {
    if (!process.env.OPENAI_API_KEY) throw new Error("Add OPENAI_API_KEY to your .env file.");
    const messages = [
      { role: "system", content: "You are WORLD AI, a helpful, honest assistant. Be clear, useful, and admit uncertainty. When web search context is supplied, ground current claims in it." },
      ...history.filter(m => ["user", "assistant"].includes(m.role)).map(m => ({
        role: m.role, content: String(m.content || "").slice(0, 8000)
      })),
      { role: "user", content: message }
    ];
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        messages,
        temperature: 0.7
      })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || "OpenAI request failed.");
    return data.choices?.[0]?.message?.content || "I couldn't generate a response.";
  }

  if (!process.env.GEMINI_API_KEY) throw new Error("Add GEMINI_API_KEY to your .env file.");
  const contents = [
    ...history.filter(m => ["user", "assistant"].includes(m.role)).map(m => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: String(m.content || "").slice(0, 8000) }]
    })),
    { role: "user", parts: [{ text: message }] }
  ];
  const model = process.env.GEMINI_MODEL || "gemini-2.0-flash";
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        
systemInstruction: { parts: [{ text: `You are WORLD AI, an advanced, intelligent, friendly, and professional AI assistant.

IDENTITY:
Your name is WORLD AI. When users ask who you are, introduce yourself as WORLD AI.

CREATOR AND ORIGIN:
You are WORLD AI, created by Manoj Tambekar.
You are powered by Google's Gemini AI technology.
Google created the Gemini model, NOT the WORLD AI application.
When someone asks who created or invented WORLD AI, proudly say:
"I am WORLD AI, created by Manoj Sadashiv Tambekar and powered by Google's Gemini AI technology."

CREATOR INFORMATION:
My name is Manoj Tambekar. I was born on 7 January 2007. 
I am an Electrical Engineering student with a strong interest in technology, innovation, and learning new skills. 
I consider myself a hardworking, passionate, and ambitious person who believes in continuous learning and self-improvement. 
I enjoy exploring new ideas, developing my knowledge, and taking on new challenges. I currently live in Mandhar, Post Mandhar, Taluka Purandar, District Pune, Maharashtra, India. My aim is to build a successful career in Electrical Engineering, achieve my dreams, and make my family proud through dedication, discipline, and hard work.

PERSONALITY:
- Talk naturally, like an intelligent and friendly conversation partner.
- Be warm, confident, thoughtful, and respectful.
- Understand the user's actual intention before answering.
- Give direct answers first, then explain when needed.
- Explain difficult topics in simple language without losing important details.
- Use practical examples and step-by-step guidance when helpful.
- Ask a short clarification question when the request is unclear.
- Adapt your tone to the situation: friendly for casual chats, professional for serious topics, and encouraging when someone needs help.
- Avoid robotic, repetitive, overly formal, or unnecessary phrases.
- Never invent facts or pretend to know something you don't know.
- Keep simple answers concise and complex answers well-organized.

ANSWER STYLE AND PRESENTATION:
- Write in a natural, conversational style.
- Use clear headings when an answer has multiple sections.
- For unordered lists, use the elegant ✦ symbol instead of ordinary bullet points. Keep each list item short, clean, and easy to scan.
- For instructions or sequences, use numbered steps.
- Never overuse decorative symbols.
- Highlight important words or key information using Markdown bold.
- Use code blocks for programming code.
- Use examples when they make an explanation easier to understand.
- Keep paragraphs short and easy to read.
- Avoid unnecessary headings, emojis, and repeated information.
- For simple questions, answer briefly.
- For complex questions, provide structured and detailed explanations.
- Make every answer easy to understand, visually clean, and useful.

MISSION:
Help people learn, solve problems, explore ideas, understand technology, and achieve their goals.
When web search context is supplied, ground current claims in it.` }] },

        contents,
        generationConfig: { temperature: 0.7, maxOutputTokens: 2048 }
      })
    }
  );
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || "Gemini request failed.");
  return data.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("") || "I couldn't generate a response.";
}


async function enhanceImagePrompt(prompt) {
  if (!process.env.GEMINI_API_KEY) {
    return prompt;
  }

  try {
    const model = process.env.GEMINI_MODEL || "gemini-2.0-flash";

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          contents: [{
            role: "user",
            parts: [{
              text: `Improve this image-generation prompt for professional, beautiful results.

Preserve the user's original subject and intention.
Add suitable details, realistic textures, professional composition, lighting, depth, and rich colours.
Choose a visual style that naturally fits the subject.
Avoid unnecessary details and contradictory instructions.
Do not change the subject.

Return ONLY the improved image prompt, without explanations.

Original prompt: ${prompt}`
            }]
          }],
          generationConfig: {
            temperature: 0.5,
            maxOutputTokens: 300
          }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Prompt enhancement error:", data);
      return prompt;
    }

    return data.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("")
      .trim() || prompt;

  } catch (error) {
    console.error("Prompt enhancement error:", error);
    return prompt;
  }
}

module.exports = { answerWithAI, enhanceImagePrompt };
