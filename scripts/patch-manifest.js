#!/usr/bin/env node
/**
 * 手动给 expo prebuild 生成的 AndroidManifest.xml 注入
 * react-native-track-player 需要的前台服务声明和权限。
 * 用于绕过 track-player 4.1.x config plugin 在 Node ESM 下的崩溃问题。
 */
const fs = require('fs');
const path = require('path');

const manifest = path.join(
  __dirname,
  '..',
  'android',
  'app',
  'src',
  'main',
  'AndroidManifest.xml'
);

if (!fs.existsSync(manifest)) {
  console.error('AndroidManifest.xml not found:', manifest);
  process.exit(1);
}

let xml = fs.readFileSync(manifest, 'utf8');
let changed = false;

// 1. 权限
const permissions = [
  'android.permission.WAKE_LOCK',
  'android.permission.FOREGROUND_SERVICE',
];
for (const p of permissions) {
  const tag = `<uses-permission android:name="${p}" />`;
  if (!xml.includes(p)) {
    // 插到 <manifest ...> 之后、第一个子元素之前
    xml = xml.replace(/(<manifest[^>]*>)/, `$1\n    ${tag}`);
    changed = true;
  }
}

// 2. MusicService 前台服务(在 <application> 内)
const serviceTag =
  '<service android:name="com.doublesymmetry.trackplayer.service.MusicService" ' +
  'android:foregroundServiceType="mediaPlayback" android:exported="false" />';
if (!xml.includes('trackplayer.service.MusicService')) {
  xml = xml.replace(/<\/application>/, `    ${serviceTag}\n  </application>`);
  changed = true;
}

// 3. 添加 MediaButtonReceiver(锁屏/耳机线控)
const receiverTag =
  '<receiver android:name="com.doublesymmetry.trackplayer.widget.MediaButtonReceiver" ' +
  'android:exported="false">' +
  '<intent-filter><action android:name="android.intent.action.MEDIA_BUTTON" /></intent-filter>' +
  '</receiver>';
if (!xml.includes('trackplayer.widget.MediaButtonReceiver')) {
  xml = xml.replace(/<\/application>/, `    ${receiverTag}\n  </application>`);
  changed = true;
}

fs.writeFileSync(manifest, xml);
console.log(changed ? 'AndroidManifest patched (service + permissions)' : 'No change needed');
