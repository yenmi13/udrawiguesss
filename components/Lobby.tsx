import React, { useState } from 'react';
import { GameMode } from '../types';

interface LobbyProps {
    mode: GameMode;
    roomId: string;
    isConnected: boolean;
    connectionStatus: string;
    onStartGame: () => void;
    onCancel: () => void;
}

const CopyIcon = () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M8 5H6C4.89543 5 4 5.89543 4 7V19C4 20.1046 4.89543 21 6 21H16C17.1046 21 18 20.1046 18 19V17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M10 5H8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="8" y="3" width="12" height="12" rx="2" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeWidth="2" />
    </svg>
);

const CheckIcon = () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M20 6L9 17L4 12" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

export const Lobby: React.FC<LobbyProps> = ({
    mode,
    roomId,
    isConnected,
    connectionStatus,
    onStartGame,
    onCancel
}) => {
    const [isCopied, setIsCopied] = useState(false);

    const copyInviteLink = () => {
        const url = window.location.href;
        navigator.clipboard.writeText(url);
        setIsCopied(true);
        setTimeout(() => setIsCopied(false), 2000);
    };

    return (
        <div className="flex flex-col items-center justify-center h-dvh p-4 text-clay-text overflow-hidden">
            <div className="clay-card p-10 flex flex-col items-center space-y-6 max-w-lg w-full text-center">
                <h2 className="text-2xl font-bold opacity-80">
                    {mode === GameMode.REMOTE_HOST ? "邀請朋友" : "連線中..."}
                </h2>

                {mode === GameMode.REMOTE_HOST && (
                    <div className="flex flex-col items-center space-y-4 w-full">
                        <p className="opacity-60">分享此連結給朋友即可加入</p>

                        <div className="flex flex-col sm:flex-row w-full gap-2">
                            <div className="flex-1 clay-inset px-4 py-3 text-xs sm:text-sm font-bold opacity-60 overflow-hidden text-ellipsis whitespace-nowrap leading-8 bg-gray-50">
                                {window.location.href}
                            </div>
                            <button
                                onClick={copyInviteLink}
                                className={`clay-btn px-6 py-3 transition-all font-bold whitespace-nowrap ${isCopied ? 'bg-green-100 text-green-700' : 'bg-blue-50 text-blue-600'}`}
                            >
                                {isCopied ? (
                                    <span className="flex items-center gap-2"><CheckIcon /> 已複製!</span>
                                ) : (
                                    <span className="flex items-center gap-2"><CopyIcon /> 複製連結</span>
                                )}
                            </button>
                        </div>

                        <div className="text-xs opacity-40 font-bold uppercase tracking-widest mt-2">
                            Room ID: {roomId}
                        </div>
                    </div>
                )}

                <div className="py-4">
                    <span className={`text-lg font-bold ${isConnected ? 'text-green-700' : 'text-gray-500 animate-pulse'}`}>
                        {connectionStatus || "初始化中..."}
                    </span>
                </div>

                {mode === GameMode.REMOTE_HOST && isConnected && (
                    <button onClick={onStartGame} className="clay-btn bg-green-100 text-green-800 w-full py-4 text-xl font-black">
                        開始遊戲
                    </button>
                )}

                <button onClick={onCancel} className="opacity-50 underline mt-4 hover:opacity-100">取消</button>
            </div>
        </div>
    );
};
