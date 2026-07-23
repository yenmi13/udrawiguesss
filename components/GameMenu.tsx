import React from 'react';
import { GameMode } from '../types';

interface GameMenuProps {
    onStartGame: (mode: GameMode) => void;
    onStartRemoteSetup: () => void;
}

export const GameMenu: React.FC<GameMenuProps> = ({ onStartGame, onStartRemoteSetup }) => {
    return (
        <div className="flex flex-col items-center justify-center h-dvh p-4 space-y-12 animate-fade-in overflow-hidden chalkboard-bg">
            <div className="text-center space-y-3">
                <h1 className="text-6xl md:text-7xl font-black tracking-wide relative inline-block">
                    <span className="text-yellow-400">你畫我來猜</span>
                    <div className="absolute -bottom-2 left-1/2 transform -translate-x-1/2 w-full h-2 bg-cyan-400 rounded-full"></div>
                </h1>
                <p className="text-xl md:text-2xl font-bold tracking-widest uppercase text-white mt-6">
                    U DRAW, I GUESS
                </p>
            </div>

            <div className="flex flex-col space-y-5 w-full max-w-md items-center">
                <button
                    onClick={() => onStartGame(GameMode.SINGLE_AI)}
                    className="game-menu-btn game-menu-btn-ai w-full py-4 px-8 text-xl font-bold"
                >
                    與 AI 玩
                </button>

                <button
                    onClick={onStartRemoteSetup}
                    className="game-menu-btn game-menu-btn-multiplayer w-full py-4 px-8 text-xl font-bold"
                >
                    雙人遊玩
                </button>

                <p className="text-sm text-white/70 text-center mt-4">
                    或點擊朋友分享的連結加入遊戲
                </p>
            </div>
        </div>
    );
};
