import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { setupPlayer } from './src/services/setupPlayer';
import LibraryScreen from './src/screens/LibraryScreen';
import PlayerScreen from './src/screens/PlayerScreen';

const Stack = createNativeStackNavigator();

export default function App() {
  // App 启动时初始化播放器(只跑一次)
  useEffect(() => {
    setupPlayer();
  }, []);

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
          <Stack.Screen
            name="Library"
            component={LibraryScreen}
            options={{ title: '音源库' }}
          />
          <Stack.Screen
            name="Player"
            component={PlayerScreen}
            options={{ title: '正在播放' }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
