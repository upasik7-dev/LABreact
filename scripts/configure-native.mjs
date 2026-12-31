// Переносит настройки из app.config.json в android/ и ios/. Можно запускать повторно.
import {readFileSync as read, writeFileSync as write, existsSync} from 'node:fs';
const cfg = JSON.parse(read('app.config.json','utf8'));
const platform = process.argv[2];
const edit = (file, fn) => { const a = read(file,'utf8'), b = fn(a); if (a !== b) write(file, b); };
const must = (s, re, to) => { if (!re.test(s)) throw new Error('Не найдено: ' + re); return s.replace(re, to); };

const cap = JSON.parse(read('capacitor.config.json','utf8'));
if (cap.appId !== cfg.appId || cap.appName !== cfg.appName) {
  write('capacitor.config.json', JSON.stringify({...cap, appId:cfg.appId, appName:cfg.appName}, null, 2) + '\n');
}

if (platform === 'android' && existsSync('android')) {
  edit('android/app/build.gradle', s => {
    s = must(s, /applicationId "[^"]*"/, () => `applicationId "${cfg.appId}"`);
    s = must(s, /versionCode \d+/, () => `versionCode ${cfg.build}`);
    s = must(s, /versionName "[^"]*"/, () => `versionName "${cfg.version}"`);
    if (!s.includes('keystore.properties')) {
      s = must(s, /android \{\n/, () => `def keystoreFile = rootProject.file('keystore.properties')
def keystore = new Properties()
if (keystoreFile.exists()) keystoreFile.withInputStream { keystore.load(it) }

android {
    signingConfigs {
        release {
            if (keystoreFile.exists()) {
                storeFile rootProject.file(keystore['storeFile'])
                storePassword keystore['storePassword']
                keyAlias keystore['keyAlias']
                keyPassword keystore['keyPassword']
            }
        }
    }
`);
      s = must(s, /buildTypes \{\n\s*release \{\n/, m => m + '            if (keystoreFile.exists()) signingConfig signingConfigs.release\n');
    }
    return s;
  });
  edit('android/app/src/main/AndroidManifest.xml', s => s.includes('android.permission.VIBRATE') ? s :
    must(s, /<uses-permission android:name="android.permission.INTERNET" \/>/, m => m + '\n    <uses-permission android:name="android.permission.VIBRATE" />'));
}

if (platform === 'ios' && existsSync('ios')) {
  const P = 'ios/App/App.xcodeproj/project.pbxproj';
  edit('ios/App/App/Info.plist', s => {
    if (!s.includes('ITSAppUsesNonExemptEncryption'))
      s = must(s, /<key>LSRequiresIPhoneOS<\/key>/, m => '<key>ITSAppUsesNonExemptEncryption</key>\n\t<false/>\n\t' + m);
    return s.replace(/(<key>CFBundleDevelopmentRegion<\/key>\s*<string>)en(<\/string>)/, '$1ru$2');
  });
  if (!existsSync('ios/App/App/PrivacyInfo.xcprivacy')) write('ios/App/App/PrivacyInfo.xcprivacy', `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>NSPrivacyTracking</key><false/>
  <key>NSPrivacyTrackingDomains</key><array/>
  <key>NSPrivacyCollectedDataTypes</key><array/>
  <key>NSPrivacyAccessedAPITypes</key>
  <array>
    <dict>
      <key>NSPrivacyAccessedAPIType</key><string>NSPrivacyAccessedAPICategoryFileTimestamp</string>
      <key>NSPrivacyAccessedAPITypeReasons</key><array><string>C617.1</string></array>
    </dict>
  </array>
</dict>
</plist>
`);
  edit(P, s => {
    s = s.replace(/CURRENT_PROJECT_VERSION = [^;]+;/g, `CURRENT_PROJECT_VERSION = ${cfg.build};`)
         .replace(/MARKETING_VERSION = [^;]+;/g, `MARKETING_VERSION = ${cfg.version};`)
         .replace(/PRODUCT_BUNDLE_IDENTIFIER = [^;]+;/g, `PRODUCT_BUNDLE_IDENTIFIER = ${cfg.appId};`);
    if (!s.includes('PrivacyInfo.xcprivacy')) {
      const REF = 'AB0000000000000000000001', BF = 'AB0000000000000000000002';
      s = must(s, /\/\* Begin PBXBuildFile section \*\/\n/, m => `${m}\t\t${BF} /* PrivacyInfo.xcprivacy in Resources */ = {isa = PBXBuildFile; fileRef = ${REF} /* PrivacyInfo.xcprivacy */; };\n`);
      s = must(s, /\/\* Begin PBXFileReference section \*\/\n/, m => `${m}\t\t${REF} /* PrivacyInfo.xcprivacy */ = {isa = PBXFileReference; lastKnownFileType = text.xml; path = PrivacyInfo.xcprivacy; sourceTree = "<group>"; };\n`);
      s = must(s, /\t+\w+ \/\* config\.xml \*\/,\n/, m => m + `\t\t\t\t${REF} /* PrivacyInfo.xcprivacy */,\n`);
      s = must(s, /\t+\w+ \/\* config\.xml in Resources \*\/,\n/, m => m + `\t\t\t\t${BF} /* PrivacyInfo.xcprivacy in Resources */,\n`);
    }
    return s;
  });
}
console.log(`Настройки перенесены в ${platform}: ${cfg.appId} ${cfg.version} (${cfg.build})`);
