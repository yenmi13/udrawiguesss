import React, { useState, useEffect, useRef, useMemo } from 'react';
import Peer, { DataConnection } from 'peerjs';
import Swal from 'sweetalert2';
import Canvas, { CanvasHandle } from './components/Canvas';
import { GameMode, GameState, ToolType, DRAWING_COLORS, ChatMessage, PeerData } from './types';
import { generateGameWord, guessDrawing } from './services/gemini';
import { getRandomHardcodedWord, getShuffledWords } from './constants';

import { GameMenu } from './components/GameMenu';
import { Lobby } from './components/Lobby';
import { GameHeader } from './components/GameHeader';
import { GameResult } from './components/GameResult';
import { GameOver } from './components/GameOver';
import { PencilIcon, EraserIcon, TrashIcon, UndoIcon } from './components/Icons';

// Helper to generate a random 4-digit room code
const generateRoomId = () => Math.floor(1000 + Math.random() * 9000).toString();

const App: React.FC = () => {
  const [mode, setMode] = useState<GameMode>(GameMode.MENU);
  const [gameState, setGameState] = useState<GameState>(GameState.IDLE);

  // PeerJS State
  const [peer, setPeer] = useState<Peer | null>(null);
  const [conn, setConn] = useState<DataConnection | null>(null);
  const [roomId, setRoomId] = useState<string>("");
  const [joinInput, setJoinInput] = useState<string>("");
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [connectionStatus, setConnectionStatus] = useState<string>("");

  // Stability State
  const [lastPingTime, setLastPingTime] = useState<number>(Date.now());
  const heartbeatInterval = useRef<NodeJS.Timeout | null>(null);
  const [reconnectAttempts, setReconnectAttempts] = useState(0);
  const MAX_RECONNECT_ATTEMPTS = 5;

  // Game Data
  const [currentWord, setCurrentWord] = useState<string>("");
  const [usedWords, setUsedWords] = useState<string[]>([]);
  const [shuffledWords, setShuffledWords] = useState<string[]>([]);
  const [wordIndex, setWordIndex] = useState<number>(0);

  const [timeLeft, setTimeLeft] = useState<number>(180);
  const [totalScore, setTotalScore] = useState<number>(0);
  const [roundScore, setRoundScore] = useState<number>(0);
  const [round, setRound] = useState<number>(1);
  const MAX_ROUNDS = 20;

  // Drawing State
  // New: Determine if "I" am the drawer for this round
  const [isDrawer, setIsDrawer] = useState<boolean>(false);
  const [activeColor, setActiveColor] = useState<string>(DRAWING_COLORS[0]);
  const [activeTool, setActiveTool] = useState<ToolType>(ToolType.PENCIL);
  const [brushSize, setBrushSize] = useState<number>(8);
  const [hasDrawn, setHasDrawn] = useState<boolean>(false);
  const canvasRef = useRef<CanvasHandle>(null);

  // Chat / Guessing State
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [userGuessInput, setUserGuessInput] = useState<string>("");
  const [isAiThinking, setIsAiThinking] = useState<boolean>(false);
  const [aiGuessedCorrectly, setAiGuessedCorrectly] = useState<boolean>(false);
  const [aiWrongGuessesLeft, setAiWrongGuessesLeft] = useState<number>(0);

  // Ref to avoid closure stale state in PeerJS callbacks
  // We need to define handleRemoteData before using it in the ref, but refs execute later.
  // Actually, handleRemoteData is defined below. 
  // Wait, in functional components, variables are scoped. 
  // I need to define the ref first, then assign it.
  const handleRemoteDataRef = useRef<(data: PeerData) => void>(() => { });
  const [aiGuessedWords, setAiGuessedWords] = useState<Set<string>>(new Set());
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Derived state for Drawer identity based on Round number
  // Round 1 (Odd) -> Host Draws, Round 2 (Even) -> Joiner Draws
  const isRoundBasedDrawer = useMemo(() => {
    if (mode === GameMode.SINGLE_AI) return true;
    if (mode === GameMode.REMOTE_HOST) return round % 2 !== 0; // Host draws odd
    if (mode === GameMode.REMOTE_JOIN) return round % 2 === 0; // Joiner draws even
    return false;
  }, [mode, round]);

  // Use this for UI rendering instead of the potentially flaky isDrawer state
  const isEffectiveDrawer = isRoundBasedDrawer;

  // Refs to avoid useEffect dependency issues (prevent infinite re-render)
  const timeLeftRef = useRef(timeLeft);
  const totalScoreRef = useRef(totalScore);
  const roundRef = useRef(round);
  const hasDrawnRef = useRef(hasDrawn);
  const isAiThinkingRef = useRef(isAiThinking);

  // Keep refs in sync with state
  useEffect(() => { timeLeftRef.current = timeLeft; }, [timeLeft]);
  useEffect(() => { totalScoreRef.current = totalScore; }, [totalScore]);
  useEffect(() => { roundRef.current = round; }, [round]);
  useEffect(() => { hasDrawnRef.current = hasDrawn; }, [hasDrawn]);
  useEffect(() => { isAiThinkingRef.current = isAiThinking; }, [isAiThinking]);

  // Scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  // -- SweetAlert2 Popup for Drawer --
  // Ensures the drawer sees the word even if Header is glitches
  const lastPoppedWord = useRef<string>("");

  useEffect(() => {
    // Only popup if I am effectively the drawer and I have a valid word (not masked)
    // and I haven't popped up for this word yet.
    if (isEffectiveDrawer && currentWord && !currentWord.includes('?') && currentWord !== lastPoppedWord.current) {
      // Also check if game state is correct (DRAWING or PREPARING)
      if (gameState === GameState.DRAWING || gameState === GameState.PREPARING) {
        Swal.fire({
          title: '輪到你畫畫！',
          text: `題目是：${currentWord}`,
          icon: 'info',
          timer: 3000,
          timerProgressBar: true,
          showConfirmButton: false,
          toast: true,
          position: 'top-end',
          background: '#ebf8ff', // Clay-ish blue
          color: '#1e3a8a'
        });
        lastPoppedWord.current = currentWord;
      }
    }

    // Reset ref when round changes or role changes?
    // Actually simplest is: if !isEffectiveDrawer, reset?
    // No, cause role changes.
    // If currentWord changes to something else, we popup again.
    // If currentWord resets to "", we don't popup.
  }, [isEffectiveDrawer, currentWord, gameState]);

  // -- Visibility & Reconnection Logic --
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        // Page back to foreground
        if (peer && peer.disconnected) {
          setConnectionStatus("偵測到斷線，嘗試重連...");
          peer.reconnect();
        } else if (conn && !isConnected) {
          // Connection dropped but peer might be ok
          setConnectionStatus("嘗試恢復連線...");
          // Logic to maybe re-establish data connection if needed, 
          // usually basic peer reconnection handles it or we rely on user to refresh if totally dead
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [peer, conn, isConnected]);

  // -- Heartbeat Logic --
  useEffect(() => {
    if (isConnected && conn) {
      heartbeatInterval.current = setInterval(() => {
        // Send PING
        sendData({ type: 'PING' });

        // Check timeout (15s)
        if (Date.now() - lastPingTime > 15000) {
          setConnectionStatus("連線不穩定...");
        }
      }, 5000);
    }

    return () => {
      if (heartbeatInterval.current) {
        clearInterval(heartbeatInterval.current);
      }
    };
  }, [isConnected, conn, lastPingTime]);

  // -- URL Auto-Join Logic --
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get('room');

    if (roomParam) {
      setJoinInput(roomParam);
      setMode(GameMode.REMOTE_JOIN);
      // Auto trigger join
      joinGame(roomParam);
    }
  }, []);

  // -- PeerJS Initialization & Logic --
  useEffect(() => {
    return () => {
      peer?.destroy();
    };
  }, []); // Cleanup on unmount

  const initializeHost = () => {
    const id = generateRoomId();
    setRoomId(id);

    // Update URL without reloading
    const url = new URL(window.location.href);
    url.searchParams.set('room', id);
    window.history.pushState({}, '', url);

    const newPeer = new Peer(`clay-draw-${id}`, {
      config: {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' },
          { urls: 'turn:openrelay.metered.ca:80', username: 'openrelayproject', credential: 'openrelayproject' },
          { urls: 'turn:openrelay.metered.ca:443', username: 'openrelayproject', credential: 'openrelayproject' }
        ]
      }
    });

    setConnectionStatus("正在建立房間...");

    newPeer.on('open', (id) => {
      setConnectionStatus("等待對手加入...");
      setPeer(newPeer);
    });

    newPeer.on('disconnected', () => {
      setConnectionStatus("與伺服器斷線，嘗試重連...");
      setTimeout(() => {
        if (!newPeer.destroyed) newPeer.reconnect();
      }, 1000);
    });

    newPeer.on('connection', (connection) => {
      setConn(connection);
      setIsConnected(true);
      setConnectionStatus("對手已加入！");
      setupConnectionHandlers(connection);

      // Host immediately starts game preparation
      setTimeout(() => startRemoteGame(connection), 1000);
    });

    newPeer.on('error', (err) => {
      console.error(err);
      setConnectionStatus("連線錯誤，請重試");
    });
  };

  const joinGame = (specificRoomId?: string) => {
    const roomToJoin = specificRoomId || joinInput;
    if (!roomToJoin) return;

    const newPeer = new Peer(undefined, {
      config: {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' },
          { urls: 'turn:openrelay.metered.ca:80', username: 'openrelayproject', credential: 'openrelayproject' },
          { urls: 'turn:openrelay.metered.ca:443', username: 'openrelayproject', credential: 'openrelayproject' }
        ]
      }
    });
    setConnectionStatus("正在連線...");

    newPeer.on('open', () => {
      const connection = newPeer.connect(`clay-draw-${roomToJoin}`);
      setConn(connection);
      setPeer(newPeer);
      setRoomId(roomToJoin);

      newPeer.on('disconnected', () => {
        setConnectionStatus("與伺服器斷線，嘗試重連...");
        setTimeout(() => {
          if (!newPeer.destroyed) newPeer.reconnect();
        }, 1000);
      });

      connection.on('open', () => {
        setIsConnected(true);
        setConnectionStatus("已連線！等待房主開始");
        setupConnectionHandlers(connection);
      });

      connection.on('close', () => {
        setIsConnected(false);
        setConnectionStatus("對方已斷線，嘗試重連...");
        setTimeout(() => joinGame(specificRoomId), 2000); // Retry joining
      });

      connection.on('error', (err) => {
        console.error(err);
        setConnectionStatus("找不到房間或是連線失敗");
        // Clear URL if failed
        const url = new URL(window.location.href);
        url.searchParams.delete('room');
        window.history.pushState({}, '', url);
      });
    });
  };

  const setupConnectionHandlers = (connection: DataConnection) => {
    connection.on('data', (data: any) => {
      const payload = data as PeerData;
      handleRemoteDataRef.current(payload);
    });

    connection.on('close', () => {
      setIsConnected(false);
      setConnectionStatus("對方已斷線");
      addSystemMessage("對方已斷線");
    });

    connection.on('error', (err) => {
      console.error("Connection Error:", err);
      setConnectionStatus("連線發生錯誤");
    });
  };

  const sendData = (data: PeerData) => {
    if (conn && isConnected) {
      conn.send(data);
    }
  };

  const handleRemoteData = (data: PeerData) => {
    switch (data.type) {
      case 'DRAW_START':
        canvasRef.current?.remoteDrawStart(data.x, data.y, data.color, data.tool, data.width);
        break;
      case 'DRAW_MOVE':
        canvasRef.current?.remoteDrawMove(data.x, data.y);
        break;
      case 'DRAW_END':
        canvasRef.current?.remoteDrawEnd();
        break;
      case 'CLEAR':
        canvasRef.current?.clear();
        break;
      case 'GUESS':
        handleRemoteGuess(data.text, data.sender);
        break;
        break;
      case 'ROUND_START':
        setRound(data.round);
        if (data.drawer === 'HOST') {
          // Host is drawing
          if (mode === GameMode.REMOTE_HOST) {
            setIsDrawer(true);
            // Host already knows the word
          } else {
            setIsDrawer(false);
            setCurrentWord("?".repeat(data.wordLength || 3));
            addSystemMessage(`回合 ${data.round}：輪到房主畫畫！`);
          }
        } else {
          // Joiner is drawing
          if (mode === GameMode.REMOTE_HOST) {
            setIsDrawer(false);
            setCurrentWord("你是房主 - 猜題中");
            addSystemMessage(`回合 ${data.round}：輪到對手畫畫！`);
          } else {
            setIsDrawer(true);
            if (data.word) setCurrentWord(data.word);
            addSystemMessage(`回合 ${data.round}：輪到你畫畫！`);
          }
        }
        setGameState(GameState.DRAWING);
        setTimeLeft(180);
        setHasDrawn(false);
        canvasRef.current?.clear();
        break;
      case 'GAME_STATE':
        // Sync state from Host to Joiner
        setGameState(data.gameState);
        setTimeLeft(data.timeLeft);
        setTotalScore(data.score);
        setRound(data.round);
        // Fix "0 length" bug: Sync word placeholder if missing
        if (data.wordLength && mode === GameMode.REMOTE_JOIN) {
          if (!currentWord || currentWord.length !== data.wordLength || currentWord === "") {
            setCurrentWord("?".repeat(data.wordLength));
          }
        }

        // Fix "???" bug: If Host sends the full word (because I am the drawer), use it.
        if (data.word && mode === GameMode.REMOTE_JOIN) {
          setCurrentWord(data.word);
        }
        break;
      case 'FORCE_WIN':
        if (mode === GameMode.REMOTE_HOST) {
          handleWin();
        }
        break;
      case 'WORD_REVEAL':
        setCurrentWord(data.word);
        if (mode === GameMode.REMOTE_JOIN && gameState !== GameState.RESULT && !data.word?.includes('?')) {
          addSystemMessage(`答案是：${data.word}`);
        }
        break;
      case 'PING':
        sendData({ type: 'PONG' });
        setLastPingTime(Date.now());
        break;
      case 'PONG':
        setLastPingTime(Date.now());
        if (connectionStatus === "連線不穩定...") {
          setConnectionStatus("已連線！");
        }
        break;
    }
  };
  handleRemoteDataRef.current = handleRemoteData;

  // -- Game Logic --

  // Only Host runs the timer - FIXED: removed timeLeft from dependencies to prevent infinite re-render
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;

    // Timer logic for Host (Remote) or Single/Local
    const isHostOrLocal = mode === GameMode.SINGLE_AI || mode === GameMode.REMOTE_HOST;

    if (gameState === GameState.DRAWING && isHostOrLocal) {
      interval = setInterval(() => {
        setTimeLeft((prev) => {
          const nextTime = prev - 1;

          if (mode === GameMode.REMOTE_HOST) {
            // Sync time to peer - use refs to get current values
            sendData({
              type: 'GAME_STATE',
              gameState: GameState.DRAWING,
              timeLeft: nextTime,
              score: totalScoreRef.current,
              round: roundRef.current,
              wordLength: currentWord.length, // Sync word length to fix "0 length" bug
              word: (roundRef.current % 2 === 0) ? currentWord : undefined // Sync full word only if Joiner is drawing (Round 2, 4...)
            });
          }

          if (nextTime <= 0) {
            handleTimeUp();
            return 0;
          }
          return nextTime;
        });

        // AI Guessing - Only if user has drawn something (every 3 seconds)
        // Use refs to avoid dependency issues
        const currentTimeLeft = timeLeftRef.current;
        if (mode === GameMode.SINGLE_AI && hasDrawnRef.current && currentTimeLeft % 3 === 0 && currentTimeLeft !== 180 && !isAiThinkingRef.current) {
          triggerAiGuess();
        }

      }, 1000);
    }
    return () => clearInterval(interval);
  }, [gameState, mode]); // Removed timeLeft, totalScore, round, etc. - using refs instead

  const addSystemMessage = (text: string) => {
    const msg: ChatMessage = { id: Date.now().toString(), sender: 'SYSTEM', text };
    setChatMessages(prev => [...prev, msg]);
  };

  const handleTimeUp = () => {
    setGameState(GameState.RESULT);
    setRoundScore(0);
    addSystemMessage(`時間到！答案是：${currentWord}`);

    if (mode === GameMode.REMOTE_HOST) {
      sendData({ type: 'WORD_REVEAL', word: currentWord });
      sendData({ type: 'GAME_STATE', gameState: GameState.RESULT, timeLeft: 0, score: totalScore, round: round });
    }
  };

  const startRemoteGame = async (connection?: DataConnection) => {
    // Host Logic to start game
    setTotalScore(0);
    setUsedWords([]);
    setShuffledWords(getShuffledWords());
    setWordIndex(0);
    setRound(1);
    startRound(GameMode.REMOTE_HOST);
  };

  // Modified startRound for Turn-Based Logic
  const startRound = async (overrideMode?: GameMode, explicitRound?: number) => {
    const currentMode = overrideMode || mode;
    const currentRound = explicitRound || round;

    setGameState(GameState.PREPARING);
    setRoundScore(0);
    setChatMessages([]);
    canvasRef.current?.clear();
    setTimeLeft(180);
    setAiGuessedCorrectly(false);
    setAiWrongGuessesLeft(0);
    setAiGuessedWords(new Set());

    if (currentMode === GameMode.REMOTE_HOST) {
      sendData({ type: 'CLEAR' });
    }

    // Fetch word
    try {
      let word = "";

      // Use shuffled words list if available
      if (shuffledWords.length > 0 && wordIndex < shuffledWords.length) {
        word = shuffledWords[wordIndex];
        setWordIndex(prev => prev + 1);
      } else {
        // Fallback to random word if shuffled list is exhausted
        try {
          word = await generateGameWord();
        } catch {
          word = getRandomHardcodedWord(usedWords);
        }
      }

      setUsedWords(prev => [...prev, word]);

      // Determine Drawer Logic
      if (currentMode === GameMode.SINGLE_AI) {
        setCurrentWord(word);
        setIsDrawer(true);
        setGameState(GameState.DRAWING); // Immediate start for single player
      } else if (currentMode === GameMode.REMOTE_HOST) {
        // Round 1 (Odd) -> Host Draws
        // Round 2 (Even) -> Joiner Draws
        const currentDrawer = (currentRound % 2 !== 0) ? 'HOST' : 'JOINER';

        if (currentDrawer === 'HOST') {
          setIsDrawer(true);
          setCurrentWord(word);
          // Notify Joiner: Host is drawing
          sendData({
            type: 'ROUND_START',
            round: currentRound,
            drawer: 'HOST',
            wordLength: word.length
          });
          addSystemMessage(`回合 ${currentRound}：輪到你畫畫！題目：${word}`);
        } else {
          setIsDrawer(false);
          setCurrentWord(word); // Host stores word for checking answer
          // Notify Joiner: Joiner is drawing (Send the word!)
          sendData({
            type: 'ROUND_START',
            round: currentRound,
            drawer: 'JOINER',
            word: word
          });
          addSystemMessage(`回合 ${currentRound}：輪到對手畫畫！`);
        }

        // Auto start drawing state after short prep
        setTimeout(() => {
          setGameState(GameState.DRAWING);
          sendData({
            type: 'GAME_STATE',
            gameState: GameState.DRAWING,
            timeLeft: 180,
            score: totalScore,
            round: currentRound,
            wordLength: word.length // Initial sync
          });
        }, 2000);
      }
    } catch (e) {
      const fallback = getRandomHardcodedWord(usedWords);
      setCurrentWord(fallback);
      setIsDrawer(true);
      setGameState(GameState.DRAWING);
    }
  };

  const startGame = (selectedMode: GameMode) => {
    setMode(selectedMode);
    setTotalScore(0);
    setUsedWords([]);
    setShuffledWords(getShuffledWords());
    setWordIndex(0);
    setRound(1);
    startRound(selectedMode);
  };

  const confirmStartDrawing = () => {
    // Deprecated: startRound handles transitioning to DRAWING now automatically
    // But keeping this if we have a "Ready" step intermediate
    // For now, let's just ensure state is syncing if needed
  };

  // -- Drawing Interaction --
  const handleCanvasInteract = (type: 'START' | 'MOVE' | 'END', x: number, y: number) => {
    // Mark that user has drawn something
    if (type === 'START' && !hasDrawn) {
      setHasDrawn(true);
    }

    // Only send data if I am the drawer and connected
    if ((mode === GameMode.REMOTE_HOST || mode === GameMode.REMOTE_JOIN) && isEffectiveDrawer) {
      if (type === 'START') sendData({ type: 'DRAW_START', x, y, color: activeColor, tool: activeTool, width: brushSize });
      if (type === 'MOVE') sendData({ type: 'DRAW_MOVE', x, y });
      if (type === 'END') sendData({ type: 'DRAW_END' });
    }
  };

  // Helper function to generate a similar wrong guess based on the correct word
  const generateSimilarWrongGuess = (correctWord: string): string => {
    const wordCategories: { [key: string]: string[] } = {
      '貓': ['狗', '老鼠', '兔子', '獅子', '老虎'],
      '狗': ['貓', '狼', '熊', '豹', '馬'],
      '魚': ['蝦', '烏賊', '螃蟹', '貝殼', '海星'],
      '鳥': ['蝴蝶', '蜜蜂', '烏鴉', '鶴', '鴨'],
      '兔子': ['松鼠', '刺蝟', '貓', '狐狸', '浣熊'],
      '蘋果': ['橙子', '梨', '香蕉', '葡萄', '檸檬'],
      '香蕉': ['橙子', '檸檬', '蘋果', '草莓', '葡萄'],
      '蛋糕': ['派', '冰淇淋', '餅乾', '甜甜圈', '巧克力'],
      '壽司': ['飯團', '春卷', '湯圓', '水餃', '年糕'],
      '太陽': ['月亮', '星星', '雲', '彩虹', '閃電'],
      '月亮': ['太陽', '星星', '雲', '彩虹', '流星'],
      '星星': ['月亮', '太陽', '鑽石', '寶石', '金幣'],
      '樹': ['花', '草', '灌木', '仙人掌', '松樹'],
      '花': ['草', '樹葉', '玫瑰', '向日葵', '蓮花'],
      '草': ['樹', '灌木', '花', '蕨類', '香蕉樹'],
      '房子': ['城堡', '教堂', '帳篷', '小屋', '塔'],
      '車': ['公車', '火車', '飛機', '船', '摩托車'],
      '飛機': ['直升機', '火箭', '鳥', '熱氣球', '無人機'],
      '船': ['帆船', '潛艇', '獨木舟', '筏', '遊艇'],
      '心': ['星星', '鑽石', '王冠', '玫瑰', '愛心'],
      '王冠': ['帽子', '皇冠', '寶石', '金牌', '王杖'],
      '滅火器': ['垃圾桶', '郵筒', '罐子', '桶子', '瓶子'],
      '闔簾': ['窗簾', '門簾', '布簾', '竹簾', '紗簾'],
      '門': ['窗', '牆', '樓梯', '電梯', '走廊'],
      '窗': ['門', '牆', '簾子', '百葉窗', '窗簾']
    };

    let similar = wordCategories[correctWord];
    if (!similar) {
      // 如果沒有特定分類，使用通用清單
      similar = ['星星', '月亮', '太陽', '樹', '花', '魚', '鳥', '貓', '狗', '房子', '車', '飛機'];
    }

    // 找一個還沒猜過的詞
    const available = similar.filter(w => !aiGuessedWords.has(w));
    if (available.length > 0) {
      const guess = available[Math.floor(Math.random() * available.length)];
      setAiGuessedWords(prev => new Set([...prev, guess]));
      return guess;
    }

    // 如果全部都猜過了，隨機選一個
    const guess = similar[Math.floor(Math.random() * similar.length)];
    setAiGuessedWords(prev => new Set([...prev, guess]));
    return guess;
  };

  // -- AI Guessing --
  const triggerAiGuess = async () => {
    if (!canvasRef.current || isAiThinking || gameState !== GameState.DRAWING) return;

    // Check if canvas is mostly empty (too early to guess meaningfully)
    const dataUrl = canvasRef.current.getDataUrl();

    setIsAiThinking(true);
    const result = await guessDrawing(dataUrl, currentWord);
    setIsAiThinking(false);

    // AI now relies on actual image analysis
    // Only answer correctly if the API actually recognized it
    const isCorrectGuess = result.guess === currentWord;
    let displayGuess = result.guess;

    // If AI already guessed correctly before, don't keep guessing
    if (aiGuessedCorrectly) return;

    const message: ChatMessage = {
      id: Date.now().toString(),
      sender: 'AI',
      text: `${displayGuess}${result.funComment ? ` (${result.funComment})` : ''}`,
      isCorrect: isCorrectGuess
    };
    setChatMessages(prev => [...prev, message]);

    if (isCorrectGuess) {
      setAiGuessedCorrectly(true);
      handleWin();
    } else {
      addSystemMessage('不對唷再猜看看');
    }
  };

  // -- Manual Guessing (Local & Remote) --
  const handleManualGuess = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userGuessInput.trim() || gameState !== GameState.DRAWING) return;

    const guess = userGuessInput.trim();
    const isCorrect = guess === currentWord;

    // Add my message
    const message: ChatMessage = {
      id: Date.now().toString(),
      sender: 'PLAYER',
      text: guess,
      isCorrect
    };
    setChatMessages(prev => [...prev, message]);

    // If remote, send guess (Only guesser sends guesses)
    if ((mode === GameMode.REMOTE_JOIN || mode === GameMode.REMOTE_HOST) && !isDrawer) {
      sendData({ type: 'GUESS', text: guess, sender: 'OPPONENT' });
    }

    setUserGuessInput("");

    if (isCorrect) {
      handleWin();
    } else {
      addSystemMessage('不對唷再猜看看');
    }
  };

  const handleRemoteGuess = (text: string, sender: string) => {
    // Received a guess from the other player
    const isCorrect = text === currentWord;
    setChatMessages(prev => [...prev, {
      id: Date.now().toString(),
      sender: 'OPPONENT',
      text: text,
      isCorrect
    }]);

    if (isCorrect && mode === GameMode.REMOTE_HOST) {
      // Host handles Win verification
      handleWin();
    }
  };

  const handleWin = () => {
    const points = 1;
    setRoundScore(points);
    setTotalScore(prev => prev + points);
    setGameState(GameState.RESULT);
    addSystemMessage(`答對了！答案是 ${currentWord} (+${points}分)`);

    if (mode === GameMode.REMOTE_HOST) {
      sendData({ type: 'WORD_REVEAL', word: currentWord });
      sendData({ type: 'GAME_STATE', gameState: GameState.RESULT, timeLeft: 0, score: totalScore + points, round: round });

      // Auto Next Round after 3 seconds
      setTimeout(() => {
        nextRound();
      }, 3000);
    }
  };

  const nextRound = () => {
    if (round >= MAX_ROUNDS) {
      setGameState(GameState.GAME_OVER);
      if (mode === GameMode.REMOTE_HOST) {
        sendData({ type: 'GAME_STATE', gameState: GameState.GAME_OVER, timeLeft: 0, score: totalScore, round: round });
      }
    } else {
      const nextR = round + 1;
      setRound(nextR);
      startRound(undefined, nextR);
    }
  };

  const handleBackToMenu = () => {
    // Cleanup PeerJS
    if (peer) {
      peer.destroy();
      setPeer(null);
    }
    setConn(null);
    setIsConnected(false);
    setConnectionStatus("");
    setRoomId("");
    setJoinInput("");

    // Remove room param from URL
    const url = new URL(window.location.href);
    url.searchParams.delete('room');
    window.history.pushState({}, '', url);

    // Reset Game State
    setMode(GameMode.MENU);
    setGameState(GameState.IDLE);
  };

  const handleSaveDrawing = () => {
    if (canvasRef.current) {
      const dataUrl = canvasRef.current.getDataUrl();
      const link = document.createElement('a');
      link.download = `clay-draw-${currentWord}-${new Date().toISOString().slice(0, 10)}.png`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  // -- Render Components logic migrated --

  // Main UI
  if (mode === GameMode.MENU) {
    return <GameMenu
      onStartGame={startGame}
      onStartRemoteSetup={() => { setMode(GameMode.REMOTE_HOST); initializeHost(); }}
    />;
  }

  if ((mode === GameMode.REMOTE_HOST || mode === GameMode.REMOTE_JOIN) && !isConnected) {
    return <Lobby
      mode={mode}
      roomId={roomId}
      isConnected={isConnected}
      connectionStatus={connectionStatus}
      onStartGame={() => startRound()}
      onCancel={handleBackToMenu}
    />;
  }

  if (gameState === GameState.PREPARING) {
    // Inline preparing because it's simple enough or extract?
    // Let's keep inline but clean it up or extract to separate too. 
    // Actually it's cleaner to keep the main views extracted.
    // But for now let's just render the old way with cleaner code or create a Preparing component?
    // I didn't create a Preparing component in the plan explicitly, but it makes sense.
    // Let's just inline it cleanly here using the styles.

    return (
      <div className="flex flex-col items-center justify-center h-dvh p-4 text-clay-text overflow-hidden">
        <div className="clay-card p-10 flex flex-col items-center space-y-6 max-w-lg w-full text-center">
          <div className="flex justify-between w-full opacity-60 font-bold uppercase text-sm tracking-wider">
            <span>Round {round}/{MAX_ROUNDS}</span>
            <span>Score: {totalScore}</span>
          </div>

          {(isDrawer) ? (
            <>
              <p className="opacity-80 text-lg">輪到你畫畫了！題目是：</p>
              <div className="clay-inset py-12 px-12 bg-gray-200 w-full">
                <h1 className="text-5xl font-black text-clay-text tracking-widest">{currentWord}</h1>
              </div>
            </>
          ) : (
            <>
              <p className="opacity-80 text-lg">準備猜題！</p>
              <div className="clay-inset py-12 px-12 bg-gray-200 w-full">
                <h1 className="text-5xl font-black opacity-50 tracking-widest">
                  {currentWord.includes('?') ? '?'.repeat(currentWord.length) : '???'}
                </h1>
              </div>
              <p className="opacity-60">等待房主開始作畫...</p>
            </>
          )}



          {(isDrawer) && (
            <button
              onClick={confirmStartDrawing}
              className="clay-btn bg-green-100 text-green-800 w-full py-4 text-2xl font-black mt-8 hover:brightness-105 active:scale-95 transition-all"
            >
              開始作畫！
            </button>
          )}
        </div>
      </div>
    );
  }

  if (gameState === GameState.GAME_OVER) {
    return <GameOver totalScore={totalScore} onBackToMenu={handleBackToMenu} />;
  }

  return (
    <div className="h-dvh font-sans text-clay-text overflow-hidden select-none flex flex-col">

      {/* Result Overlay */}
      {gameState === GameState.RESULT && (
        <GameResult
          roundScore={roundScore}
          currentWord={currentWord}
          onSaveDrawing={handleSaveDrawing}
          mode={mode}
          round={round}
          maxRounds={MAX_ROUNDS}
          onNextRound={nextRound}
          onShowGameOver={() => setGameState(GameState.GAME_OVER)}
          aiGuessedCorrectly={aiGuessedCorrectly}
        />
      )}

      {/* Main Game Interface */}
      <div className="flex flex-col md:flex-row flex-1 overflow-hidden md:max-w-7xl md:mx-auto w-full p-1 md:p-4 gap-2 md:gap-4 box-border">

        {/* Left Column: Canvas & Tools */}
        <div className="flex-1 flex flex-col h-full min-h-0 gap-4">
          {/* Header Info */}
          <GameHeader
            mode={mode}
            roomId={roomId}
            round={round}
            maxRounds={MAX_ROUNDS}
            timeLeft={timeLeft}
            currentWord={(isEffectiveDrawer || gameState === GameState.RESULT) ? currentWord : (currentWord.length + " 個字")}
            totalScore={totalScore}
            onExit={() => {
              if (window.confirm("確定要結束遊戲回到主頁嗎？")) {
                handleBackToMenu();
              }
            }}
          />

          {/* Canvas Container */}
          <div className="flex-1 clay-card p-2 relative min-h-0 shadow-inner bg-gray-50">
            <Canvas
              ref={canvasRef}
              color={activeColor}
              tool={activeTool}
              lineWidth={brushSize}
              disabled={gameState !== GameState.DRAWING || !isEffectiveDrawer} // Disable if not my turn
              onInteract={handleCanvasInteract}
            />

            {mode === GameMode.SINGLE_AI && gameState === GameState.DRAWING && (
              <button
                onClick={triggerAiGuess}
                disabled={isAiThinking}
                className="absolute top-4 right-4 clay-btn w-12 h-12 flex items-center justify-center rounded-full bg-yellow-100/80 hover:scale-110 active:scale-95 transition-all z-10 font-bold text-xs"
                title="叫 AI 猜"
              >
                {isAiThinking ? '...' : '猜'}
              </button>
            )}
          </div>

          {/* Toolbar - Only visible for drawer */}
          {(isEffectiveDrawer) ? (
            <div className="flex-none clay-card py-2 px-1 sm:px-3 flex flex-row items-center justify-center gap-1 sm:gap-4 select-none overflow-x-auto box-border">
              {/* Colors */}
              <div className="flex items-center space-x-1 sm:space-x-2">
                {DRAWING_COLORS.map(color => (
                  <button
                    key={color}
                    onClick={() => { setActiveColor(color); setActiveTool(ToolType.PENCIL); }}
                    className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full transition-transform border-2 ${activeColor === color && activeTool === ToolType.PENCIL ? 'scale-110 border-white shadow-md z-10' : 'border-transparent hover:scale-105'}`}
                    style={{ backgroundColor: color, boxShadow: activeColor === color ? '' : 'inset 2px 2px 5px rgba(0,0,0,0.2)' }}
                  />
                ))}
              </div>

              <div className="w-px h-8 bg-gray-300 opacity-50 flex-shrink-0"></div>

              {/* Tools */}
              <div className="flex items-center space-x-1 sm:space-x-2">
                <button
                  onClick={() => { setActiveTool(ToolType.PENCIL); }}
                  className={`p-2 rounded-xl transition-all ${activeTool === ToolType.PENCIL ? 'bg-white shadow-sm' : 'opacity-50 hover:opacity-100'}`}
                >
                  <PencilIcon />
                </button>

                <button
                  onClick={() => { setActiveTool(ToolType.ERASER); setActiveColor('#ffffff'); }}
                  className={`p-2 rounded-xl transition-all ${activeTool === ToolType.ERASER ? 'bg-white shadow-sm' : 'opacity-50 hover:opacity-100'}`}
                >
                  <EraserIcon />
                </button>

                {/* Brush Size */}
                <button
                  onClick={() => setBrushSize(3)}
                  className={`px-2 py-2 rounded-xl transition-all ${brushSize === 3 ? 'bg-white shadow-sm' : 'opacity-50 hover:opacity-100'}`}
                  title="小筆刷"
                >
                  <div className="w-1.5 h-1.5 rounded-full bg-gray-600"></div>
                </button>

                <button
                  onClick={() => setBrushSize(8)}
                  className={`px-2 py-2 rounded-xl transition-all ${brushSize === 8 ? 'bg-white shadow-sm' : 'opacity-50 hover:opacity-100'}`}
                  title="中筆刷"
                >
                  <div className="w-3 h-3 rounded-full bg-gray-600"></div>
                </button>

                <button
                  onClick={() => canvasRef.current?.clear()}
                  className="p-2 rounded-xl opacity-50 hover:opacity-100 hover:bg-red-50 hover:text-red-500 transition-all"
                  title="清空畫布"
                >
                  <TrashIcon />
                </button>
              </div>



            </div>
          ) : (
            <div className="flex-none clay-card py-4 flex items-center justify-center">
              <p className="opacity-50 font-bold">目前是猜測模式，無法作畫</p>
            </div>
          )}
        </div>

        {/* Right Column: Chat/Guessing */}
        <div className="h-48 md:h-auto md:w-80 flex-none flex flex-col gap-4 min-h-0 min-w-0">
          <div className="flex-1 clay-card p-4 overflow-hidden flex flex-col bg-white/50 backdrop-blur-sm">
            <div className="flex-1 overflow-y-auto space-y-3 pr-2 scrollbar-thin">
              {chatMessages.length === 0 && (
                <div className="text-center opacity-30 mt-10 font-bold">
                  盡情猜測！<br />輸入答案並送出
                </div>
              )}
              {chatMessages.map(msg => (
                <div key={msg.id} className={`flex flex-col ${msg.sender === 'PLAYER' ? 'items-end' : 'items-start'} animate-fade-in`}>
                  <div className={`px-4 py-2 rounded-2xl max-w-[90%] text-sm font-bold shadow-sm border border-white/50
                                ${msg.sender === 'SYSTEM' ? 'bg-gray-200 text-gray-500 text-xs self-center' : ''}
                                ${msg.sender === 'PLAYER' ? 'bg-blue-100 text-blue-900 rounded-br-none' : ''}
                                ${msg.sender === 'AI' ? 'bg-purple-100 text-purple-900 rounded-bl-none' : ''}
                                ${msg.sender === 'OPPONENT' ? 'bg-orange-100 text-orange-900 rounded-bl-none' : ''}
                                ${msg.isCorrect ? 'bg-green-100 text-green-800 ring-2 ring-green-400' : ''}
                            `}>
                    {msg.sender !== 'PLAYER' && msg.sender !== 'SYSTEM' && <span className="text-xs opacity-50 block mb-1">{msg.sender}</span>}
                    {msg.text}
                  </div>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>

            {isDrawer ? (
              <div className="mt-4 p-4 text-center bg-blue-50 clay-card opacity-80">
                <span className="font-bold text-gray-400">你正在畫畫，等待對方猜題...</span>
              </div>
            ) : (
              <form onSubmit={handleManualGuess} className="mt-4 flex gap-2">
                <input
                  type="text"
                  value={userGuessInput}
                  onChange={(e) => setUserGuessInput(e.target.value)}
                  placeholder={gameState === GameState.DRAWING ? "輸入答案..." : "等待中..."}
                  disabled={gameState !== GameState.DRAWING}
                  className="flex-1 clay-inset px-4 py-2 outline-none focus:ring-2 ring-blue-200 transition-all bg-white/50"
                />
                <button
                  type="submit"
                  disabled={!userGuessInput.trim() || gameState !== GameState.DRAWING}
                  className="clay-btn px-4 bg-blue-50 hover:bg-blue-100 text-blue-600 disabled:opacity-50 whitespace-nowrap flex-shrink-0"
                >
                  送出
                </button>
              </form>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default App;