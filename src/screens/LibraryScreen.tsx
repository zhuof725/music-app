import React from 'react';
import {
  View,
  Text,
  Pressable,
  FlatList,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import TrackPlayer from 'react-native-track-player';
import type { Track } from 'react-native-track-player';
import { usePlayerStore } from '../store/playerStore';

/**
 * 音源库页:
 * - 通过系统文件选择器挑选音频文件(iOS 用 Files,Android 用存储)
 * - 拷贝到 App 文档目录持久化,加入播放队列
 * - 点击列表项开始播放
 */
export default function LibraryScreen() {
  const navigation = useNavigation<any>();
  const queue = usePlayerStore((s) => s.queue);
  const setQueue = usePlayerStore((s) => s.setQueue);
  const setCurrentIndex = usePlayerStore((s) => s.setCurrentIndex);
  const [picking, setPicking] = React.useState(false);

  const pickAudio = async () => {
    setPicking(true);
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: 'audio/*',
        copyToCacheDirectory: false,
        multiple: true,
      });
      if (res.canceled) return;

      const dir = `${FileSystem.documentDirectory}audio/`;
      await FileSystem.makeDirectoryAsync(dir, { intermediates: true }).catch(() => {});

      const newTracks: Track[] = [];
      for (const asset of res.assets) {
        const dest = `${dir}${Date.now()}-${asset.name}`;
        await FileSystem.copyAsync({ from: asset.uri, to: dest });
        newTracks.push({
          id: dest,
          url: dest,
          title: asset.name.replace(/\.[^.]+$/, ''),
          artist: '本地文件',
        });
      }

      // 追加到 TrackPlayer 队列
      await TrackPlayer.add(newTracks);
      const q = await TrackPlayer.getQueue();
      setQueue(q);
    } catch (e) {
      Alert.alert('添加失败', (e as Error).message);
    } finally {
      setPicking(false);
    }
  };

  const playAt = async (index: number) => {
    await TrackPlayer.skip(index);
    await TrackPlayer.play();
    setCurrentIndex(index);
    navigation.navigate('Player');
  };

  const renderItem = ({ item, index }: { item: Track; index: number }) => (
    <Pressable style={styles.item} onPress={() => playAt(index)}>
      <View style={styles.itemText}>
        <Text style={styles.title} numberOfLines={1}>
          {item.title ?? '未命名'}
        </Text>
        <Text style={styles.subtitle} numberOfLines={1}>
          {item.artist ?? ''}
        </Text>
      </View>
    </Pressable>
  );

  return (
    <View style={styles.container}>
      <Pressable style={styles.addBtn} onPress={pickAudio} disabled={picking}>
        {picking ? (
          <ActivityIndicator color="#000" />
        ) : (
          <Text style={styles.addBtnText}>+ 添加本地音频</Text>
        )}
      </Pressable>

      <FlatList
        data={queue}
        keyExtractor={(item) => String(item.id ?? item.url)}
        renderItem={renderItem}
        ListEmptyComponent={
          <Text style={styles.empty}>
            还没有音源。{'\n'}点上方按钮,从系统文件里选择音频文件。
          </Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  addBtn: {
    backgroundColor: '#1db954',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 16,
  },
  addBtnText: { color: '#000', fontWeight: '700', fontSize: 16 },
  empty: { color: '#888', textAlign: 'center', marginTop: 60, lineHeight: 22 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#333',
  },
  itemText: { flex: 1 },
  title: { color: '#fff', fontSize: 16, fontWeight: '600' },
  subtitle: { color: '#888', fontSize: 13, marginTop: 2 },
});
