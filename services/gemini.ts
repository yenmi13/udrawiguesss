// API endpoint base URL - change this to your Vercel deployment URL after deploying
const API_BASE = import.meta.env.PROD
  ? 'https://your-project.vercel.app/api'  // Update this after Vercel deployment
  : '/api';  // Local proxy during development

// Generate a random word for the game
export const generateGameWord = async (): Promise<string> => {
  try {
    const response = await fetch(`${API_BASE}/generate-word`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error('Failed to generate word');
    }

    const data = await response.json();
    return data.word || "貓咪";
  } catch (error) {
    console.error("Error generating word:", error);
    return "房子"; // Fallback
  }
};

// Guess what is in the drawing
export const guessDrawing = async (base64Image: string, currentWord: string): Promise<{ isCorrect: boolean; guess: string; funComment: string }> => {
  try {
    const response = await fetch(`${API_BASE}/guess-drawing`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        base64Image,
        currentWord
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to guess drawing');
    }

    const result = await response.json();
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