export enum GameMode {
  MENU = 'MENU',
  SINGLE_AI = 'SINGLE_AI', // Player draws, AI guesses
  REMOTE_HOST = 'REMOTE_HOST', // Host a game
  REMOTE_JOIN = 'REMOTE_JOIN', // Join a game
}

export enum GameState {
  IDLE = 'IDLE',
  PREPARING = 'PREPARING', // Showing the word
  DRAWING = 'DRAWING',
  RESULT = 'RESULT',
  GAME_OVER = 'GAME_OVER',
}

export enum ToolType {
  PENCIL = 'PENCIL',
  ERASER = 'ERASER',
}

export interface ChatMessage {
  id: string;
  sender: 'AI' | 'PLAYER' | 'SYSTEM' | 'OPPONENT';
  text: string;
  isCorrect?: boolean; // If this message triggered a win
}

export interface Point {
  x: number;
  y: number;
}

export interface DrawingStep {
  points: Point[];
  color: string;
  width: number;
  tool: ToolType;
}

export const DRAWING_COLORS = [
  '#EF4444', // Red
  '#F59E0B', // Yellow
  '#10B981', // Green
  '#3B82F6', // Blue
  '#1F2937', // Black
];

// PeerJS Data Payload Types
export type PeerData =
  | { type: 'DRAW_START'; x: number; y: number; color: string; tool: ToolType; width: number }
  | { type: 'DRAW_MOVE'; x: number; y: number }
  | { type: 'DRAW_END' }
  | { type: 'CLEAR' }
  | { type: 'UNDO' }
  | { type: 'GUESS'; text: string; sender: string }
  | { type: 'GAME_STATE'; gameState: GameState; wordLength?: number; timeLeft: number; score: number; round: number; word?: string }
  | { type: 'WORD_REVEAL'; word: string }
  | { type: 'ROUND_START'; round: number; drawer: 'HOST' | 'JOINER'; word?: string; wordLength?: number }
  | { type: 'FORCE_WIN' }
  | { type: 'PING' }
  | { type: 'PONG' };