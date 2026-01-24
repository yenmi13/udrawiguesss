import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GoogleGenAI } from "@google/genai";

const getClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("API Key is missing");
  }
  return new GoogleGenAI({ apiKey });
};

export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,POST');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { base64Image, currentWord } = req.body;

    if (!base64Image || !currentWord) {
      return res.status(400).json({
        error: 'Missing required fields',
        isCorrect: false,
        guess: "我看不太出來...",
        funComment: "這有點難猜呢..."
      });
    }

    const client = getClient();

    // Remove header if present
    const cleanBase64 = base64Image.replace(/^data:image\/(png|jpeg|jpg);base64,/, "");

    const prompt = `
請看這張繁體中文簡筆畫圖片，猜猜畫的是什麼？

規則：
1. 用1-3個繁體中文字回答你認為這是什麼
2. 即使圖很抽象或簡單，也要給出你最好的猜測
3. 常見的猜測對象包括：動物、食物、物品、交通工具、自然景觀等
4. 如果圖片幾乎空白，猜測「線條」或「形狀」

請用這個 JSON 格式回答：
{
  "guess": "你的猜測（1-3個繁體中文字）",
  "funComment": "簡短有趣的評語"
}

範例：
- 圖中有圓形和線條 → {"guess": "太陽", "funComment": "看起來很溫暖！"}
- 圖中有三角形和方形 → {"guess": "房子", "funComment": "好可愛的小屋！"}
    `.trim();

    const response = await client.models.generateContent({
      model: 'gemini-2.0-flash-exp',
      contents: [{
        role: 'user',
        parts: [
          { text: prompt },
          { inlineData: { mimeType: 'image/png', data: cleanBase64 } }
        ]
      }],
      config: {
        responseMimeType: "application/json",
        temperature: 0.7,
        topK: 40
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");

    const result = JSON.parse(text);

    // Check if AI's guess matches the correct answer
    const isCorrect = result.guess === currentWord;

    return res.status(200).json({
      isCorrect: isCorrect,
      guess: result.guess,
      funComment: result.funComment
    });

  } catch (error) {
    console.error("Error guessing drawing:", error);
    return res.status(500).json({
      isCorrect: false,
      guess: "我看不太出來...",
      funComment: "這有點難猜呢..."
    });
  }
}
