import TrackPlayer, {
  Capability,
  AppKilledPlaybackBehavior,
  IOSCategory,
  IOSCategoryMode,
} from 'react-native-track-player';

let ready: Promise<void> | null = null;

/**
 * 初始化播放器,返回同一个 Promise。
 * 曲库恢复和 UI 都依赖它,重复调用不会重复 setup。
 */
export function setupPlayer(): Promise<void> {
  if (!ready) {
    ready = init();
    ready.catch(() => {
      // 失败后允许下次重试
      ready = null;
    });
  }
  return ready;
}

async function init() {
  try {
    await TrackPlayer.setupPlayer();
  } catch (e) {
    // 原生侧已经初始化过会抛 "already" 之类,忽略
    if (!(e as Error).message?.toLowerCase().includes('already')) throw e;
  }

  await TrackPlayer.updateOptions({
    // Android:App 被杀死后停止播放并移除通知
    android: {
      appKilledPlaybackBehavior: AppKilledPlaybackBehavior.StopPlaybackAndRemoveNotification,
    },
    // iOS:playback 类别,支持后台播放
    ios: {
      category: IOSCategory.Playback,
      categoryMode: IOSCategoryMode.Default,
    },
    capabilities: [
      Capability.Play,
      Capability.Pause,
      Capability.SkipToNext,
      Capability.SkipToPrevious,
      Capability.SeekTo,
      Capability.Stop,
    ],
    compactCapabilities: [Capability.Play, Capability.Pause, Capability.SkipToNext],
    // 进度回调间隔(秒)
    progressUpdateEventInterval: 1,
  });
}
