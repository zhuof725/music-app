#!/usr/bin/env node
/**
 * 在 CI 中给 expo prebuild 生成的 android/ 目录注入 release 签名。
 * 从环境变量读取密钥库,写入 gradle.properties 并让 build.gradle 的
 * release buildType 使用 upload 密钥签名。
 */
const fs = require('fs');
const path = require('path');

const androidDir = path.join(__dirname, '..', 'android');
const propsFile = path.join(androidDir, 'gradle.properties');
const buildGradle = path.join(androidDir, 'app', 'build.gradle');

// 1. 把 base64 密钥库解码写盘
const b64 = process.env.ANDROID_KEYSTORE_BASE64;
if (!b64) {
  console.error('ANDROID_KEYSTORE_BASE64 not set');
  process.exit(1);
}
const ksPath = path.join(androidDir, 'app', 'upload-keystore.jks');
fs.writeFileSync(ksPath, Buffer.from(b64, 'base64'));

// 2. gradle.properties 写入密钥信息
let props = fs.existsSync(propsFile) ? fs.readFileSync(propsFile, 'utf8') : '';
props += [
  '',
  'MYAPP_UPLOAD_STORE_FILE=upload-keystore.jks',
  'MYAPP_UPLOAD_KEY_ALIAS=' + (process.env.ANDROID_KEY_ALIAS || 'upload'),
  'MYAPP_UPLOAD_STORE_PASSWORD=' + process.env.ANDROID_KEYSTORE_PASSWORD,
  'MYAPP_UPLOAD_KEY_PASSWORD=' + process.env.ANDROID_KEY_PASSWORD,
  '',
].join('\n');
fs.writeFileSync(propsFile, props);

// 3. 给 build.gradle 的 android{} 里插入 signingConfigs.release + release 用签名
let gradle = fs.readFileSync(buildGradle, 'utf8');
if (!gradle.includes('MYAPP_UPLOAD_STORE_FILE')) {
  const signingBlock = `
    signingConfigs {
        release {
            if (project.hasProperty('MYAPP_UPLOAD_STORE_FILE')) {
                storeFile file(MYAPP_UPLOAD_STORE_FILE)
                storePassword MYAPP_UPLOAD_STORE_PASSWORD
                keyAlias MYAPP_UPLOAD_KEY_ALIAS
                keyPassword MYAPP_UPLOAD_KEY_PASSWORD
            }
        }
    }
`;
  // 在 android { 之后插入 signingConfigs
  gradle = gradle.replace(/android\s*{/, 'android {' + signingBlock);
  // 只把 buildTypes 里的 release{} 指向 release 签名(避免误改 signingConfigs 里的 release)
  gradle = gradle.replace(
    /(buildTypes\s*{\s*)release(\s*\{)/,
    '$1release$2\n            signingConfig signingConfigs.release'
  );
  fs.writeFileSync(buildGradle, gradle);
}

console.log('Signing configured:', ksPath);
