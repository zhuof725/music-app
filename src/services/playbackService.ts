import TrackPlayer, { Event } from 'react-native-track-player';

/**
 * 后台播放服务。
 * 由 index.js 注册,App 进入后台/被杀后依然存活,
 * 专门监听锁屏、通知栏、耳机线控、蓝牙等发来的远程控制事件。
 */
export async function playbackService() {
  TrackPlayer.addEventListener(Event.RemotePlay, () => TrackPlayer.play());
  TrackPlayer.addEventListener(Event.RemotePause, () => TrackPlayer.pause());
  TrackPlayer.addEventListener(Event.RemoteNext, () => TrackPlayer.skipToNext());
  TrackPlayer.addEventListener(Event.RemotePrevious, () => TrackPlayer.skipToPrevious());
  TrackPlayer.addEventListener(Event.RemoteSeek, ({ position }) =>
    TrackPlayer.seekTo(position)
  );
  TrackPlayer.addEventListener(Event.RemoteStop, () => TrackPlayer.stop());
}
