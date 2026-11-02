# MusicApp — iOS / Android 双端音乐播放器(React Native + Expo)

一套 TypeScript 代码同时跑 iOS 和 Android,播放内核用 **react-native-track-player**,
支持后台播放、锁屏/通知栏控制、音频焦点协同。

## 目录结构

```
music-app/
├── App.tsx                     # 根组件 + 导航
├── index.js                    # 入口,注册播放服务
├── app.json                    # Expo 配置(iOS 后台音频 / Android 权限)
├── src/
│   ├── services/
│   │   ├── setupPlayer.ts      # 播放器初始化(能力、音频会话、后台行为)
│   │   └── playbackService.ts  # 后台远程控制事件(锁屏/通知栏/线控)
│   ├── screens/
│   │   ├── LibraryScreen.tsx   # 音源库:系统文件选择器选音频 → 入队
│   │   └── PlayerScreen.tsx    # 播放器:进度条 + 播放控制
│   ├── store/playerStore.ts    # zustand 播放队列/状态
│   └── utils/format.ts         # 时间格式化
```

## 运行

```bash
cd music-app
npm install
# 用 expo 自动对齐依赖版本(可选,推荐)
npx expo install --fix
npx expo start
# 按提示按 i(iOS 模拟器)/ a(Android 模拟器),或用 Expo Go 扫码真机
```

> 注意:`react-native-track-player` 需要**真机**或原生构建才能完整验证后台播放,
> 在模拟器上可跑,但锁屏控制表现可能不同。

## 打包上架(EAS)

```bash
npm install -g eas-cli
eas login
eas build --platform ios --profile production   # iOS
eas build --platform android --profile production # Android
```

首次运行会让你填 `app.json` 里的 `bundleIdentifier`(iOS) / `package`(Android),
已预置为 `com.example.musicapp`,上架前改成你自己的域名反写。

## 双端音频要点(已在此项目预配置)

| 能力 | iOS | Android |
|---|---|---|
| 后台播放 | `app.json` → `infoPlist.UIBackgroundModes = ["audio"]` | TrackPlayer 自动拉起前台服务 |
| 锁屏控制 | 自动,由 `updateOptions.capabilities` 决定 | 通知栏,`compactCapabilities` |
| 音频焦点 | `IOSCategory.Playback` | 监听系统 audio focus 自动暂停/恢复 |
| 文件来源 | 系统 Files 选择器(`expo-document-picker`) | 存储选择器,无需额外权限 |
| 通知/服务权限 | 无 | `FOREGROUND_SERVICE` 由插件自动加 |

## 下一步扩展方向

- 在线流:把 `Track.url` 换成 http(s) URL 即可,注意服务端支持 `Range`/断点续传
- 封面:Track 加 `artwork` 字段,锁屏会自动显示
- 歌单持久化:用 `expo-sqlite` 或 `AsyncStorage` 存队列
- 播放列表循环/随机:`TrackPlayer.setRepeatMode` / `setQueue` 洗牌
- 系统媒体库扫描(Android):`expo-media-library` 枚举本机音频
