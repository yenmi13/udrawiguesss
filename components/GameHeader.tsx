import React from 'react';
import { GameMode } from '../types';
import { HomeIcon } from './Icons';

interface GameHeaderProps {
    mode: GameMode;
    roomId: string;
    round: number;
    maxRounds: number;
    timeLeft: number;
    currentWord: string;
    totalScore: number;
    onExit: () => void;
}

export const GameHeader: React.FC<GameHeaderProps> = ({
    mode,
    roomId,
    round,
    maxRounds,
    timeLeft,
    currentWord,
    totalScore,
    onExit
}) => {
    return (
        <header className="flex-none dark-card px-4 py-3 flex justify-between items-center relative">
            <div className="flex items-center space-x-2">
                {/* Home Button */}
                <button
                    onClick={onExit}
                    className="w-10 h-10 rounded-xl dark-btn btn-danger-dark flex items-center justify-center text-white transition-colors"
                    title="回到主頁"
                >
                    <HomeIcon />
                </button>

                <div className="w-12 h-12 rounded-full bg-gray-700/50 border border-white/10 flex items-center justify-center font-bold text-white/70">
                    {round}/{maxRounds}
                </div>
                <div className={`text-2xl font-black tabular-nums ${timeLeft <= 10 ? 'text-red-400 animate-pulse' : 'text-white'}`}>
                    {timeLeft}s
                </div>
            </div>

            {/* Word Display */}
            <div className="dark-input px-6 py-2 min-w-0 flex-1 mx-2 text-center overflow-hidden flex flex-col justify-center min-h-[3.5rem]">
                <h1 className="text-xl font-black truncate leading-tight text-yellow-400">{currentWord || ''}</h1>
            </div>

            <div className="flex flex-col items-end">
                <span className="text-xs text-white/50 font-bold uppercase">Score</span>
                <span className="text-xl font-black text-yellow-400">{totalScore}</span>
            </div>
        </header>
    );
};
