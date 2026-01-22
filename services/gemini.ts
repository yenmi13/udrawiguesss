import { GoogleGenAI } from "@google/genai";

const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    console.error("API Key not found");
    throw new Error("API Key is missing");
  }
  return new GoogleGenAI({ apiKey });
};

// Generate a random word for the game
export const generateGameWord = async (): Promise<string> => {
  try {
    const client = getClient();
    const response = await client.models.generateContent({
      model: 'gemini-flash-latest',
      contents: "請給我一個適合『你畫我猜』遊戲的繁體中文名詞，不要太抽象，例如：『蘋果』、『飛機』、『大象』。只要回傳該詞彙即可，不要有其他解釋。",
      config: {
        temperature: 1,
      }
    });
    return response.text?.trim() || "貓咪";
  } catch (error) {
    console.error("Error generating word:", error);
    return "房子"; // Fallback
  }
};

// Guess what is in the drawing
export const guessDrawing = async (base64Image: string, currentWord: string): Promise<{ isCorrect: boolean; guess: string; funComment: string }> => {
  try {
    const client = getClient();
    
    // Remove header if present (data:image/png;base64,)
    const cleanBase64 = base64Image.replace(/^data:image\/(png|jpeg|jpg);base64,/, "");

    const prompt = `
      這是一個『你畫我猜』的遊戲。
      正確答案是：『${currentWord}』。
      請看這張圖，並作為一名**眼光嚴格、容易困惑的普通玩家**來猜測這是什麼。

      請嚴格遵守以下規則：
      1. **不要作弊**：雖然你知道答案，但如果畫得**很模糊、線條凌亂、太過抽象、或是只畫了一點點**，請務必**猜錯**（猜成其他看起來像的東西）。
      2. **視覺優先**：請忽略正確答案，只看圖案像什麼。例如：題目是『大象』但畫得像『老鼠』，請猜『老鼠』。
      3. **提高難度**：除非圖案特徵**非常明顯**且**完整**，否則 isCorrect 應該為 false。如果只是"有點像"，請當作猜錯。
      4. **評語風格**：如果畫得很醜或看不懂，請給予幽默且帶點疑惑的評語，例如『這...是外星生物嗎？』或『我看不太出來這是什麼...』。

      請回傳一個 JSON 格式：
      {
        "guess": "你根據圖案猜測的物品名稱 (繁體中文，若圖畫不清楚請猜別的)",
        "isCorrect": boolean (只有在圖畫得非常清楚且正確時才為 true，否則為 false),
        "funComment": "一句簡短有趣的評語 (繁體中文)"
      }
      
      嚴格遵守 JSON 格式。
    `;

    const response = await client.models.generateContent({
      model: 'gemini-flash-latest',
      contents: {
        parts: [
          { inlineData: { mimeType: 'image/png', data: cleanBase64 } },
          { text: prompt }
        ]
      },
      config: {
        responseMimeType: "application/json"
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");

    const result = JSON.parse(text);
    return {
      isCorrect: result.isCorrect,
      guess: result.guess,
      funComment: result.funComment
    };

  } catch (error) {
    console.error("Error guessing drawing:", error);
    return {
      isCorrect: false,
      guess: "我看不太出來...",
      funComment: "這有點難猜呢..."
    };
  }
};