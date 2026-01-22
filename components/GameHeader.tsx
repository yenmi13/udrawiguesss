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
            <div className="flex items-center space-x-4">
                {/* Home Button */}
                <button
                    onClick={onExit}
                    className="w-10 h-10 rounded-xl clay-btn flex items-center justify-center text-clay-text/50 hover:text-red-500 hover:bg-red-50 transition-colors"
                    title="回到主頁"
                >
                    <HomeIcon />
                </button>

                <div className="w-px h-8 bg-gray-300 opacity-50"></div>


                <div className="w-12 h-12 rounded-full clay-inset flex items-center justify-center font-bold opacity-60">
                    {round}/{maxRounds}
                </div>
                <div className={`text-2xl font-black tabular-nums ${timeLeft <= 10 ? 'text-red-500 animate-pulse' : ''}`}>
                    {timeLeft}s
                </div>
            </div>

            {/* Word Display */}
            <div className="clay-inset px-6 py-2 bg-gray-200 min-w-[150px] text-center">
                {(mode === GameMode.SINGLE_AI || mode === GameMode.REMOTE_HOST) ? (
                    <h1 className="text-xl font-black">{currentWord}</h1>
                ) : (
                    <div className="flex space-x-2 justify-center items-center h-full">
                        <span className="text-xl font-black opacity-75">
                            {currentWord.length || '?'} 個字
                        </span>
                    </div>
                )}
            </div>

            <div className="flex flex-col items-end">
                <span className="text-xs opacity-50 font-bold uppercase">Score</span>
                <span className="text-xl font-black text-clay-text">{totalScore}</span>
            </div>
        </header>
    );
};
