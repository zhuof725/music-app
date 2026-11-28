import React, { useEffect } from 'react';
import { View, Text, Pressable, StyleSheet, Alert } from 'react-native';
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
 * - 当前曲目、进度条、播放/暂停、上一首/下一首
 * - 进度来自 useProgress,控制走 TrackPlayer
 */
export default function PlayerScreen() {
  const progress = useProgress(250);
  const playbackState = usePlaybackState();
  const activeTrack = useActiveTrack();
  const tracks = usePlayerStore((s) => s.tracks);
  const setCurrentIndex = usePlayerStore((s) => s.setCurrentIndex);
  const setIsPlaying = usePlayerStore((s) => s.setIsPlaying);

  const isPlaying = playbackState.state === State.Playing;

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

  // 队列边界处 skipToNext/Previous 会抛错,这里兜住
  const guard = async (action: () => Promise<void>) => {
    try {
      await action();
    } catch {
      // 已经是第一首/最后一首
    }
  };

  const toggle = () => {
    if (tracks.length === 0) return;
    if (isPlaying) {
      TrackPlayer.pause();
    } else {
      TrackPlayer.play();
    }
  };

  const next = () => guard(() => TrackPlayer.skipToNext());
  const prev = () => guard(() => TrackPlayer.skipToPrevious());

  const seek = async (value: number) => {
    try {
      await TrackPlayer.seekTo(value);
    } catch (e) {
      Alert.alert('跳转失败', (e as Error).message);
    }
  };

  const title = activeTrack?.title ?? (tracks.length ? '未命名' : '暂无播放');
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
          onSlidingComplete={seek}
          minimumTrackTintColor="#1db954"
          maximumTrackTintColor="#333"
          thumbTintColor="#1db954"
        />

        <View style={styles.controls}>
          <Pressable onPress={prev} style={styles.ctrl}>
            <Text style={styles.ctrlIcon}>⏮</Text>
          </Pressable>
          <Pressable onPress={toggle} style={[styles.ctrl, styles.main]}>
            <Text style={[styles.ctrlIcon, styles.mainIcon]}>{isPlaying ? '⏸' : '▶'}</Text>
          </Pressable>
          <Pressable onPress={next} style={styles.ctrl}>
            <Text style={styles.ctrlIcon}>⏭</Text>
          </Pressable>
        </View>

        {tracks.length === 0 && (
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
  progress: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 28 },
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
