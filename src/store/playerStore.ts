import { create } from 'zustand';
import type { Track } from 'react-native-track-player';

interface PlayerStore {
  /** 播放队列(镜像自 TrackPlayer,供 UI 直接读取) */
  queue: Track[];
  /** 当前播放的曲目在队列中的下标 */
  currentIndex: number;
  /** 是否正在播放 */
  isPlaying: boolean;
  setQueue: (queue: Track[]) => void;
  setCurrentIndex: (index: number) => void;
  setIsPlaying: (isPlaying: boolean) => void;
}

export const usePlayerStore = create<PlayerStore>((set) => ({
  queue: [],
  currentIndex: 0,
  isPlaying: false,
  setQueue: (queue) => set({ queue }),
  setCurrentIndex: (currentIndex) => set({ currentIndex }),
  setIsPlaying: (isPlaying) => set({ isPlaying }),
}));
