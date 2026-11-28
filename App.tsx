import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import TrackPlayer from 'react-native-track-player';
import { setupPlayer } from './src/services/setupPlayer';
import { loadLibrary, toPlayerTrack } from './src/services/library';
import { usePlayerStore } from './src/store/playerStore';
import LibraryScreen from './src/screens/LibraryScreen';
import PlayerScreen from './src/screens/PlayerScreen';

const Stack = createNativeStackNavigator();

export default function App() {
  const [booted, setBooted] = useState(false);
  const setTracks = usePlayerStore((s) => s.setTracks);
  const setLoaded = usePlayerStore((s) => s.setLoaded);

  // 启动:初始化播放器 → 读磁盘曲库 → 灌回播放队列
  useEffect(() => {
    let alive = true;

    (async () => {
      try {
        await setupPlayer();
        const tracks = await loadLibrary();
        if (!alive) return;

        if (tracks.length > 0) {
          await TrackPlayer.reset();
          await TrackPlayer.add(tracks.map(toPlayerTrack));
        }
        if (!alive) return;
        setTracks(tracks);
      } catch (e) {
        console.warn('启动初始化失败', e);
      } finally {
        if (alive) {
          setLoaded(true);
          setBooted(true);
        }
      }
    })();

    return () => {
      alive = false;
    };
  }, [setTracks, setLoaded]);

  if (!booted) {
    return (
      <View style={styles.boot}>
        <StatusBar style="light" />
        <ActivityIndicator color="#1db954" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <StatusBar style="light" />
        <Stack.Navigator
          screenOptions={{
            headerStyle: { backgroundColor: '#111' },
            headerTintColor: '#fff',
            contentStyle: { backgroundColor: '#111' },
          }}
        >
          <Stack.Screen name="Library" component={LibraryScreen} options={{ title: '音源库' }} />
          <Stack.Screen name="Player" component={PlayerScreen} options={{ title: '正在播放' }} />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  boot: { flex: 1, backgroundColor: '#111', alignItems: 'center', justifyContent: 'center' },
});
