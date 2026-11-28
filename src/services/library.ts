import * as FileSystem from 'expo-file-system';
import type { Track } from 'react-native-track-player';

/**
 * 本地音源库。
 *
 * 目录结构:
 *   <documentDirectory>/audio/
 *     library.json          # 清单: [{ id, file, title, addedAt }]
 *     1730000000000-ab12.mp3
 *
 * 音频文件全部落在文档目录,重装前不会丢;清单只记录元数据,
 * 加载时逐个校验文件是否还在,避免"清单有、文件没了"的脏数据。
 */

const AUDIO_DIR = `${FileSystem.documentDirectory ?? ''}audio/`;
const INDEX_FILE = `${AUDIO_DIR}library.json`;
const SAFE_FILE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,80}$/;
const AUDIO_EXT = /\.(mp3|m4a|aac|wav|flac|ogg|opus|wma|aiff?|alac|caf|amr)$/i;

export interface LocalTrack {
  /** 稳定 id,等于磁盘文件名 */
  id: string;
  /** 磁盘文件名(不含目录) */
  file: string;
  /** 展示用标题 */
  title: string;
  /** 导入时间,大者更新 */
  addedAt: number;
}

function uriOf(track: LocalTrack) {
  return AUDIO_DIR + track.file;
}

/** 把本地曲目转成 TrackPlayer 认识的 Track */
export function toPlayerTrack(track: LocalTrack): Track {
  return {
    id: track.id,
    url: uriOf(track),
    title: track.title,
    artist: '本地文件',
  };
}

async function ensureDir() {
  const info = await FileSystem.getInfoAsync(AUDIO_DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(AUDIO_DIR, { intermediates: true });
    return;
  }
  if (!info.isDirectory) throw new Error('音频目录不可用');
}

async function isUsableFile(file: string) {
  if (!SAFE_FILE.test(file)) return false;
  try {
    const info = await FileSystem.getInfoAsync(AUDIO_DIR + file);
    return info.exists && !info.isDirectory && info.size > 0;
  } catch {
    return false;
  }
}

/** 清单丢失或损坏时,按目录里的音频文件重建 */
async function rebuildFromDisk(): Promise<LocalTrack[]> {
  const names = await FileSystem.readDirectoryAsync(AUDIO_DIR);
  const rebuild: LocalTrack[] = [];
  for (const file of names) {
    if (!AUDIO_EXT.test(file) || !SAFE_FILE.test(file)) continue;
    if (!(await isUsableFile(file))) continue;
    const stat = await FileSystem.getInfoAsync(AUDIO_DIR + file);
    rebuild.push({
      id: file,
      file,
      title: file.replace(/\.[^.]+$/, ''),
      addedAt: stat.exists && !stat.isDirectory ? stat.modificationTime ?? 0 : 0,
    });
  }
  rebuild.sort((a, b) => b.addedAt - a.addedAt);
  return rebuild;
}

/** 读取曲库:优先清单,失败则回退扫描目录 */
export async function loadLibrary(): Promise<LocalTrack[]> {
  await ensureDir();
  let raw: string | null = null;
  try {
    raw = await FileSystem.readAsStringAsync(INDEX_FILE);
  } catch {
    return rebuildFromDisk();
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return rebuildFromDisk();
  }
  if (!Array.isArray(parsed)) return rebuildFromDisk();

  const tracks: LocalTrack[] = [];
  for (const entry of parsed) {
    if (!entry || typeof entry !== 'object') continue;
    const item = entry as Partial<LocalTrack>;
    if (typeof item.file !== 'string' || !SAFE_FILE.test(item.file)) continue;
    if (!AUDIO_EXT.test(item.file)) continue;
    if (!(await isUsableFile(item.file))) continue;
    tracks.push({
      id: item.file,
      file: item.file,
      title: typeof item.title === 'string' && item.title.trim() ? item.title : item.file,
      addedAt: typeof item.addedAt === 'number' ? item.addedAt : 0,
    });
  }
  tracks.sort((a, b) => b.addedAt - a.addedAt);
  return tracks;
}

/** 写清单;用临时文件覆盖,避免写到一半掉电留下半截 JSON */
export async function saveLibrary(tracks: LocalTrack[]): Promise<void> {
  await ensureDir();
  const payload = JSON.stringify(
    tracks.map(({ file, title, addedAt }) => ({ file, title, addedAt })),
  );
  const temp = `${INDEX_FILE}.tmp`;
  await FileSystem.writeAsStringAsync(temp, payload);
  await FileSystem.moveAsync({ from: temp, to: INDEX_FILE });
}

export interface ImportResult {
  added: LocalTrack[];
  failed: number;
}

/** 把系统选择器返回的音频复制进曲库,逐个失败互不影响 */
export async function importAudio(
  assets: Array<{ uri: string; name?: string | null }>,
): Promise<ImportResult> {
  await ensureDir();
  const added: LocalTrack[] = [];
  let failed = 0;

  for (const asset of assets) {
    const name = (asset.name ?? '').trim() || '未命名音频';
    const ext = (/\.([A-Za-z0-9]{1,8})$/.exec(name)?.[1] ?? 'mp3').toLowerCase();
    const file = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`;
    const dest = AUDIO_DIR + file;

    try {
      await FileSystem.copyAsync({ from: asset.uri, to: dest });
      if (!(await isUsableFile(file))) throw new Error('音频文件为空');
      added.push({
        id: file,
        file,
        title: name.replace(/\.[^.]+$/, '').trim() || '未命名音频',
        addedAt: Date.now(),
      });
    } catch {
      failed += 1;
      await FileSystem.deleteAsync(dest, { idempotent: true }).catch(() => {});
    }
  }

  return { added, failed };
}
