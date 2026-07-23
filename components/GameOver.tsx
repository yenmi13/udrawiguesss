import React from 'react';

interface GameOverProps {
    totalScore: number;
    onBackToMenu: () => void;
}

export const GameOver: React.FC<GameOverProps> = ({ totalScore, onBackToMenu }) => {
    return (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-md p-4 animate-fade-in">
            <div className="dark-card p-8 max-w-md w-full flex flex-col items-center space-y-6">
                <span className="text-7xl">🏆</span>
                <h2 className="text-4xl font-black text-white">遊戲結束</h2>
                <div className="text-center space-y-2">
                    <p className="text-white/60">最終得分</p>
                    <p className="text-6xl font-black text-yellow-400 drop-shadow-sm">{totalScore}</p>
                </div>
                <button onClick={onBackToMenu} className="dark-btn btn-danger-dark w-full py-4 font-bold">
                    回到主選單
                </button>
            </div>
        </div>
    );
};
