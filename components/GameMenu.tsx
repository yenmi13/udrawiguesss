import React from 'react';
import { GameMode } from '../types';

interface GameMenuProps {
    onStartGame: (mode: GameMode) => void;
    onStartRemoteSetup: () => void;
}

export const GameMenu: React.FC<GameMenuProps> = ({ onStartGame, onStartRemoteSetup }) => {
    return (
        <div className="flex flex-col items-center justify-center min-h-screen p-4 space-y-8 animate-fade-in text-clay-text">
            <div className="text-center space-y-4">
                <h1 className="text-5xl md:text-7xl font-black tracking-wider drop-shadow-sm text-clay-text">
                    你畫我來猜
                </h1>
                <p className="text-xl opacity-60 font-bold tracking-widest uppercase">U draw, I guesssssss</p>
            </div>

            <div className="p-10 flex flex-col space-y-5 w-full max-w-md items-center transform transition-all">
                <button
                    onClick={() => onStartGame(GameMode.SINGLE_AI)}
                    className="clay-btn w-full py-4 px-6 text-xl hover:text-blue-500"
                >
                    與 AI 玩
                </button>

                <button
                    onClick={() => onStartGame(GameMode.LOCAL_P2P)}
                    className="clay-btn w-full py-4 px-6 text-xl hover:text-orange-500"
                >
                    本地雙人
                </button>

                <div className="w-full h-px bg-gray-300 my-2 opacity-50"></div>

                <button
                    onClick={onStartRemoteSetup}
                    className="clay-btn w-full py-3 px-6 text-lg bg-gray-200 hover:text-gray-900"
                >
                    建立房間 (產生連結)
                </button>

                <p className="text-sm opacity-50 text-center font-bold">或點擊朋友分享的連結加入遊戲</p>
            </div>
        </div>
    );
};
