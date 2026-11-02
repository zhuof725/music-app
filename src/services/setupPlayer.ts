import TrackPlayer, {
  Capability,
  AppKilledPlaybackBehavior,
  IOSCategory,
  IOSCategoryMode,
} from 'react-native-track-player';

let initialized = false;

/**
 * 初始化播放器。
 * - 在 App 启动时调用一次
 * - 配置后台播放行为、锁屏/通知栏能力、音频会话类别
 */
export async function setupPlayer() {
  if (initialized) return;
  try {
    await TrackPlayer.setupPlayer();
    initialized = true;
  } catch (e) {
    // 重复调用 setupPlayer 会抛错,忽略即可(已在别处初始化)
    if ((e as Error).message?.includes('already')) return;
    throw e;
  }

  await TrackPlayer.updateOptions({
    // Android:App 被杀死后停止播放并移除通知
    android: {
      appKilledPlaybackBehavior: AppKilledPlaybackBehavior.StopPlaybackAndRemoveNotification,
    },
    // iOS:音频会话类别 —— playback 表示"音乐播放器",支持后台、与系统混音策略协同
    ios: {
      category: IOSCategory.Playback,
      categoryMode: IOSCategoryMode.Default,
    },
    // 锁屏 / 通知栏展示的能力
    capabilities: [
      Capability.Play,
      Capability.Pause,
      Capability.SkipToNext,
      Capability.SkipToPrevious,
      Capability.SeekTo,
      Capability.Stop,
    ],
    // 折叠状态下显示哪些按钮(Android 通知栏)
    compactCapabilities: [Capability.Play, Capability.Pause, Capability.SkipToNext],
    // 进度回调间隔(毫秒),供进度条刷新
    progressUpdateEventInterval: 1,
  });
}
