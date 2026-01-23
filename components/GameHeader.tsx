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
        <header className="flex-none clay-card px-4 py-3 flex justify-between items-center relative">
            <div className="flex items-center space-x-2">
                {/* Home Button */}
                <button
                    onClick={onExit}
                    className="w-10 h-10 rounded-xl clay-btn flex items-center justify-center text-clay-text/50 hover:text-red-500 hover:bg-red-50 transition-colors"
                    title="回到主頁"
                >
                    <HomeIcon />
                </button>

                <div className="w-12 h-12 rounded-full clay-inset flex items-center justify-center font-bold opacity-60">
                    {round}/{maxRounds}
                </div>
                <div className={`text-2xl font-black tabular-nums ${timeLeft <= 10 ? 'text-red-500 animate-pulse' : ''}`}>
                    {timeLeft}s
                </div>
            </div>

            {/* Word Display */}
            <div className="clay-inset px-6 py-2 bg-gray-200 min-w-0 flex-1 mx-2 text-center overflow-hidden flex flex-col justify-center min-h-[3.5rem]">
                <h1 className="text-xl font-black truncate leading-tight">{currentWord || ''}</h1>
            </div>

            <div className="flex flex-col items-end">
                <span className="text-xs opacity-50 font-bold uppercase">Score</span>
                <span className="text-xl font-black text-clay-text">{totalScore}</span>
            </div>
        </header>
    );
};
