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
答案是『${currentWord}』

你要判斷:這張簡筆畫是不是『${currentWord}』?

規則很簡單:
1. 如果圖中有任何讓你想到『${currentWord}』的元素 → 回答 isCorrect: true
2. 如果完全空白或完全不像 → 回答 isCorrect: false

範例:
- 答案是"房子",圖中有屋頂形狀 → true
- 答案是"貓",圖中有圓+耳朵 → true
- 答案是"太陽",圖中有圓+線條 → true
- 完全空白 → false

請用最寬鬆的標準!這是小朋友畫的簡筆畫,不要要求完美!

JSON格式:
{"guess": "${currentWord}", "isCorrect": true或false, "funComment": "簡短評語"}
    `;

    const response = await client.models.generateContent({
      model: 'gemini-2.0-flash-thinking-exp-1219',
      contents: [{
        role: 'user',
        parts: [
          { text: prompt },
          { inlineData: { mimeType: 'image/png', data: cleanBase64 } }
        ]
      }],
      config: {
        responseMimeType: "application/json",
        temperature: 0,
        topK: 1
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");

    const result = JSON.parse(text);
    return res.status(200).json({
      isCorrect: result.isCorrect,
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
