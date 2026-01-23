import React from 'react';
import { GameMode, GameState } from '../types';
import { SaveIcon } from './Icons';

interface GameResultProps {
    roundScore: number;
    currentWord: string;
    onSaveDrawing: () => void;
    mode: GameMode;
    round: number;
    maxRounds: number;
    onNextRound: () => void;
    onShowGameOver: () => void;
    aiGuessedCorrectly?: boolean;
}

export const GameResult: React.FC<GameResultProps> = ({
    roundScore,
    currentWord,
    onSaveDrawing,
    mode,
    round,
    maxRounds,
    onNextRound,
    onShowGameOver,
    aiGuessedCorrectly
}) => {
    return (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-gray-500/20 backdrop-blur-sm p-4 animate-bounce-in text-clay-text">
            <div className="clay-card p-8 max-w-md w-full flex flex-col items-center space-y-6 border border-white/50">
                <div className="text-6xl mb-2 animate-bounce">
                    {roundScore > 0 ? '👍' : '⏳'}
                </div>

                <h2 className="text-3xl font-black">
                    {roundScore > 0 ? (mode === GameMode.SINGLE_AI && aiGuessedCorrectly ? 'AI 答對了！' : '答對了！') : '時間到'}
                </h2>

                {roundScore > 0 && (
                    <div className="px-6 py-2 bg-yellow-100/50 rounded-full text-yellow-800 font-bold text-xl clay-inset">
                        +{roundScore} 分
                    </div>
                )}

                <div className="clay-inset p-6 w-full text-center bg-gray-50">
                    <p className="opacity-60 text-sm mb-2">正確答案</p>
                    <p className="text-4xl font-black tracking-widest">{currentWord}</p>
                </div>

                <div className="flex flex-col w-full space-y-3 pt-4">
                    {/* Save Button */}
                    <button onClick={onSaveDrawing} className="clay-btn w-full py-3 font-bold text-clay-text text-lg hover:bg-gray-200 flex items-center justify-center space-x-2">
                        <SaveIcon />
                        <span>保存畫作</span>
                    </button>

                    {(mode === GameMode.SINGLE_AI || mode === GameMode.LOCAL_P2P || mode === GameMode.REMOTE_HOST) && (
                        <div className="flex space-x-4 w-full">
                            {round < maxRounds ? (
                                <button onClick={onNextRound} className="clay-btn flex-1 py-4 font-bold text-clay-text text-lg hover:bg-gray-200">下一題</button>
                            ) : (
                                <button onClick={onShowGameOver} className="clay-btn flex-1 py-4 font-bold text-clay-text text-lg hover:bg-gray-200">查看總分</button>
                            )}
                        </div>
                    )}

                    {/* Waiting message for Joiner */}
                    {mode === GameMode.REMOTE_JOIN && (
                        <p className="opacity-60 animate-pulse mt-2 text-center text-sm">等待房主...</p>
                    )}
                </div>
            </div>
        </div>
    );
};
