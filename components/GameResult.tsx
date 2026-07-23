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
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 animate-bounce-in">
            <div className="dark-card p-8 max-w-md w-full flex flex-col items-center space-y-6 border border-white/20">
                <div className="text-6xl mb-2 animate-bounce">
                    {roundScore > 0 ? '👍' : '⏳'}
                </div>

                <h2 className="text-3xl font-black text-white">
                    {roundScore > 0 ? (mode === GameMode.SINGLE_AI && aiGuessedCorrectly ? 'AI 答對了！' : '答對了！') : '時間到'}
                </h2>

                {roundScore > 0 && (
                    <div className="px-6 py-2 bg-yellow-400/20 rounded-full text-yellow-400 font-bold text-xl border border-yellow-400/30">
                        +{roundScore} 分
                    </div>
                )}

                <div className="dark-input p-6 w-full text-center">
                    <p className="text-white/60 text-sm mb-2">正確答案</p>
                    <p className="text-4xl font-black tracking-widest text-yellow-400">{currentWord}</p>
                </div>

                <div className="flex flex-col w-full space-y-3 pt-4">
                    {/* Save Button */}
                    <button onClick={onSaveDrawing} className="dark-btn btn-secondary-dark w-full py-3 font-bold text-lg flex items-center justify-center space-x-2">
                        <SaveIcon />
                        <span>保存畫作</span>
                    </button>

                    {(mode === GameMode.SINGLE_AI || mode === GameMode.REMOTE_HOST) && (
                        <div className="flex space-x-4 w-full">
                            {round < maxRounds ? (
                                <button onClick={onNextRound} className="dark-btn game-menu-btn-multiplayer flex-1 py-4 font-bold text-lg">下一題</button>
                            ) : (
                                <button onClick={onShowGameOver} className="dark-btn btn-success-dark flex-1 py-4 font-bold text-lg">查看總分</button>
                            )}
                        </div>
                    )}

                    {/* Waiting message for Joiner */}
                    {mode === GameMode.REMOTE_JOIN && (
                        <p className="text-white/60 animate-pulse mt-2 text-center text-sm">等待房主...</p>
                    )}
                </div>
            </div>
        </div>
    );
};
