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
    const client = getClient();
    const response = await client.models.generateContent({
      model: 'gemini-flash-latest',
      contents: "請給我一個適合『你畫我猜』遊戲的繁體中文名詞，不要太抽象，例如：『蘋果』、『飛機』、『大象』。只要回傳該詞彙即可，不要有其他解釋。",
      config: {
        temperature: 1,
      }
    });

    const word = response.text?.trim() || "貓咪";
    return res.status(200).json({ word });
  } catch (error) {
    console.error("Error generating word:", error);
    return res.status(500).json({ word: "房子" }); // Fallback
  }
}
