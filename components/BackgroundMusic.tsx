import React, { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../i18n';

// 使用可靠的开源音乐源 (Mixkit Free Assets 或类似)
// 备选: "https://assets.mixkit.co/music/preview/mixkit-tech-house-vibes-130.mp3"
// 备选2: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3" (往往较慢)
// 我们这里使用一个较轻快的游戏风格背景音乐链接
const BGM_URL = "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3"; 

export const BackgroundMusic: React.FC = () => {
    const audioRef = useRef<HTMLAudioElement>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [volume, setVolume] = useState(0.3);
    const { t } = useLanguage();

    useEffect(() => {
        // 尝试自动播放 (通常会被浏览器阻止，需要用户交互)
        const playPromise = audioRef.current?.play();
        if (playPromise !== undefined) {
            playPromise.then(() => {
                setIsPlaying(true);
            }).catch(error => {
                // Auto-play was prevented
                console.log("Autoplay prevented. User interaction needed.");
                setIsPlaying(false);
            });
        }
    }, []);

    const togglePlay = () => {
        if (!audioRef.current) return;
        
        if (isPlaying) {
            audioRef.current.pause();
        } else {
            audioRef.current.play();
        }
        setIsPlaying(!isPlaying);
    };
    
    // 监听音量变化
    useEffect(() => {
        if(audioRef.current) {
            audioRef.current.volume = volume;
        }
    }, [volume]);

    return (
        <div className="fixed bottom-4 left-4 z-[100] flex items-center gap-2 bg-black/50 backdrop-blur-md p-2 rounded-full border border-white/10 transition-all hover:opacity-100 opacity-60">
            <audio 
                ref={audioRef} 
                src={BGM_URL} 
                loop 
                preload="auto"
            />
            
            <button 
                onClick={togglePlay}
                className="w-10 h-10 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
                title={isPlaying ? "Mute" : "Play Music"}
            >
                {isPlaying ? (
                    <span className="animate-pulse">🔊</span>
                ) : (
                    <span className="text-gray-400">🔇</span>
                )}
            </button>
            
            {/* 简单的音量滑块 */}
            <input 
                type="range" 
                min="0" 
                max="1" 
                step="0.1" 
                value={volume}
                onChange={(e) => setVolume(parseFloat(e.target.value))}
                className="w-20 h-2 bg-white/20 rounded-lg appearance-none cursor-pointer accent-green-500"
                title="Volume"
            />
        </div>
    );
};
