import { registerRootComponent } from 'expo';
import TrackPlayer from 'react-native-track-player';
import App from './App';
import { playbackService } from './src/services/playbackService';

// 注册后台播放服务:负责锁屏/通知栏的远程控制事件
TrackPlayer.registerPlaybackService(() => playbackService());

// 注册 App 根组件
registerRootComponent(App);
