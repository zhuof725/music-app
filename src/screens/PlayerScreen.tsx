import React, { useEffect } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import Slider from '@react-native-community/slider';
import TrackPlayer, {
  useProgress,
  usePlaybackState,
  useActiveTrack,
  Event,
  State,
} from 'react-native-track-player';
import { usePlayerStore } from '../store/playerStore';
import { formatTime } from '../utils/format';

/**
 * 播放器页:
 * - 显示当前曲目、进度条、播放/暂停、上一首/下一首
 * - 进度来自 useProgress(自动刷新),控制走 TrackPlayer
 */
export default function PlayerScreen() {
  const progress = useProgress(250);
  const playbackState = usePlaybackState();
  const activeTrack = useActiveTrack();
  const queue = usePlayerStore((s) => s.queue);
  const setCurrentIndex = usePlayerStore((s) => s.setCurrentIndex);
  const setIsPlaying = usePlayerStore((s) => s.setIsPlaying);

  const isPlaying = playbackState.state === State.Playing;

  // 切歌时同步队列下标 + 播放状态
  useEffect(() => {
    const sub = TrackPlayer.addEventListener(Event.PlaybackActiveTrackChanged, async () => {
      const idx = await TrackPlayer.getActiveTrackIndex();
      setCurrentIndex(idx ?? 0);
    });
    return () => sub.remove();
  }, [setCurrentIndex]);

  useEffect(() => {
    setIsPlaying(isPlaying);
  }, [isPlaying, setIsPlaying]);

  const toggle = () => (isPlaying ? TrackPlayer.pause() : TrackPlayer.play());
  const next = () => TrackPlayer.skipToNext();
  const prev = () => TrackPlayer.skipToPrevious();

  const title = activeTrack?.title ?? (queue.length ? '未命名' : '暂无播放');
  const artist = activeTrack?.artist ?? '';

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title} numberOfLines={2}>
          {title}
        </Text>
        {artist ? <Text style={styles.artist}>{artist}</Text> : null}

        <View style={styles.progress}>
          <Text style={styles.time}>{formatTime(progress.position)}</Text>
          <Text style={styles.time}>{formatTime(progress.duration)}</Text>
        </View>
        <Slider
          style={styles.slider}
          minimumValue={0}
          maximumValue={progress.duration || 1}
          value={progress.position}
          onSlidingComplete={(v) => TrackPlayer.seekTo(v)}
          minimumTrackTintColor="#1db954"
          maximumTrackTintColor="#333"
          thumbTintColor="#1db954"
        />

        <View style={styles.controls}>
          <Pressable onPress={prev} style={styles.ctrl}>
            <Text style={styles.ctrlIcon}>⏮</Text>
          </Pressable>
          <Pressable onPress={toggle} style={[styles.ctrl, styles.main]}>
            <Text style={[styles.ctrlIcon, styles.mainIcon]}>
              {isPlaying ? '⏸' : '▶'}
            </Text>
          </Pressable>
          <Pressable onPress={next} style={styles.ctrl}>
            <Text style={styles.ctrlIcon}>⏭</Text>
          </Pressable>
        </View>

        {queue.length === 0 && (
          <Text style={styles.hint}>回到音源库添加音频后开始播放</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 24 },
  card: { backgroundColor: '#1a1a1a', borderRadius: 16, padding: 24 },
  title: { color: '#fff', fontSize: 22, fontWeight: '700', textAlign: 'center' },
  artist: { color: '#888', fontSize: 15, textAlign: 'center', marginTop: 8 },
  progress: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 28,
  },
  time: { color: '#888', fontSize: 12 },
  slider: { width: '100%', height: 40 },
  controls: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
    gap: 24,
  },
  ctrl: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#222',
    alignItems: 'center',
    justifyContent: 'center',
  },
  main: { backgroundColor: '#1db954' },
  ctrlIcon: { color: '#fff', fontSize: 22 },
  mainIcon: { color: '#000', fontSize: 26 },
  hint: { color: '#555', textAlign: 'center', marginTop: 24 },
});
