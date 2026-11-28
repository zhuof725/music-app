import React from 'react';
import {
  Alert,
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import * as DocumentPicker from 'expo-document-picker';
import TrackPlayer from 'react-native-track-player';
import { importAudio, saveLibrary, toPlayerTrack } from '../services/library';
import type { LocalTrack } from '../services/library';
import { usePlayerStore } from '../store/playerStore';

/**
 * 音源库页:
 * - 系统文件选择器挑音频(可多选)→ 复制进 App 文档目录 → 持久化清单
 * - 点击列表项开始播放
 * - 曲库顺序与 TrackPlayer 队列一致,下标可直接对应
 */
export default function LibraryScreen() {
  const navigation = useNavigation<any>();
  const tracks = usePlayerStore((s) => s.tracks);
  const loaded = usePlayerStore((s) => s.loaded);
  const setTracks = usePlayerStore((s) => s.setTracks);
  const setCurrentIndex = usePlayerStore((s) => s.setCurrentIndex);
  const [picking, setPicking] = React.useState(false);
  const busy = React.useRef(false);

  const pickAudio = async () => {
    if (busy.current || !loaded) return;
    busy.current = true;
    setPicking(true);

    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: 'audio/*',
        multiple: true,
        // iOS 必须复制到沙盒缓存,否则选择器关闭后原链接失效
        copyToCacheDirectory: true,
      });
      if (res.canceled) return;

      const { added, failed } = await importAudio(res.assets);
      if (added.length > 0) {
        // 插到队首,保持"最新导入在最上面"
        await TrackPlayer.add(added.map(toPlayerTrack), 0);
        const merged = [...added, ...tracks];
        setTracks(merged);
        await saveLibrary(merged);
      }

      if (failed > 0) {
        Alert.alert(
          '导入结果',
          `已保存 ${added.length} 首,${failed} 首保存失败(文件可能不可读)。`,
        );
      }
    } catch (e) {
      Alert.alert('添加失败', (e as Error).message || '无法读取所选文件');
    } finally {
      busy.current = false;
      setPicking(false);
    }
  };

  const playAt = async (index: number) => {
    try {
      await TrackPlayer.skip(index);
      await TrackPlayer.play();
      setCurrentIndex(index);
      navigation.navigate('Player');
    } catch (e) {
      Alert.alert('播放失败', (e as Error).message);
    }
  };

  const renderItem = ({ item, index }: { item: LocalTrack; index: number }) => (
    <Pressable
      style={styles.item}
      onPress={() => playAt(index)}
      android_ripple={{ color: '#333' }}
    >
      <View style={styles.itemText}>
        <Text style={styles.title} numberOfLines={1}>
          {item.title || '未命名'}
        </Text>
        <Text style={styles.subtitle} numberOfLines={1}>
          {item.file.split('.').pop()?.toUpperCase() ?? ''}
        </Text>
      </View>
      <Text style={styles.chevron}>›</Text>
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
        data={tracks}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={tracks.length === 0 ? styles.emptyWrap : undefined}
        ListEmptyComponent={
          <Text style={styles.empty}>
            {loaded
              ? '还没有音源。\n点上方按钮,从系统文件里选择音频文件。'
              : '正在读取曲库…'}
          </Text>
        }
      />

      {tracks.length > 0 && (
        <Text style={styles.footer}>
          共 {tracks.length} 首 · 音频存放在 App 文档目录,重开 App 仍可播放
        </Text>
      )}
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
  emptyWrap: { flexGrow: 1, justifyContent: 'center' },
  empty: { color: '#888', textAlign: 'center', lineHeight: 22 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#333',
  },
  itemText: { flex: 1 },
  title: { color: '#fff', fontSize: 16, fontWeight: '600' },
  subtitle: { color: '#888', fontSize: 12, marginTop: 2 },
  chevron: { color: '#555', fontSize: 22, marginLeft: 8 },
  footer: { color: '#666', fontSize: 12, textAlign: 'center', paddingVertical: 10 },
});
