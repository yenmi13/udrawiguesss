import React from 'react';

interface GameOverProps {
    totalScore: number;
    onBackToMenu: () => void;
}

export const GameOver: React.FC<GameOverProps> = ({ totalScore, onBackToMenu }) => {
    return (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-gray-500/20 backdrop-blur-md p-4 animate-fade-in text-clay-text">
            <div className="clay-card p-8 max-w-md w-full flex flex-col items-center space-y-6">
                <span className="text-7xl">🏆</span>
                <h2 className="text-4xl font-black">遊戲結束</h2>
                <div className="text-center space-y-2">
                    <p className="opacity-60">最終得分</p>
                    <p className="text-6xl font-black text-clay-text drop-shadow-sm">{totalScore}</p>
                </div>
                <button onClick={onBackToMenu} className="clay-btn w-full py-4 font-bold hover:bg-gray-200">
                    回到主選單
                </button>
            </div>
        </div>
    );
};
