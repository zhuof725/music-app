import { create } from 'zustand';
import type { LocalTrack } from '../services/library';

interface PlayerStore {
  /** 曲库(与 TrackPlayer 队列顺序保持一致) */
  tracks: LocalTrack[];
  /** 曲库是否已从磁盘读完 */
  loaded: boolean;
  /** 当前播放的曲目在队列中的下标 */
  currentIndex: number;
  /** 是否正在播放 */
  isPlaying: boolean;
  setTracks: (tracks: LocalTrack[]) => void;
  setLoaded: (loaded: boolean) => void;
  setCurrentIndex: (index: number) => void;
  setIsPlaying: (isPlaying: boolean) => void;
}

export const usePlayerStore = create<PlayerStore>((set) => ({
  tracks: [],
  loaded: false,
  currentIndex: 0,
  isPlaying: false,
  setTracks: (tracks) => set({ tracks }),
  setLoaded: (loaded) => set({ loaded }),
  setCurrentIndex: (currentIndex) => set({ currentIndex }),
  setIsPlaying: (isPlaying) => set({ isPlaying }),
}));
