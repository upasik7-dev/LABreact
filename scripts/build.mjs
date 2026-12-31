// node scripts/build.mjs <web|android|ios> [--release]
// web     -> обновляет index.html в корне (для GitHub Pages)
// android -> www/ с донатом
// ios     -> www/ без единого упоминания доната
import {readFileSync as read, writeFileSync as write, mkdirSync, rmSync, copyFileSync, existsSync, cpSync} from 'node:fs';

const [platform, flag] = process.argv.slice(2);
if (!['web','android','ios'].includes(platform)) { console.error('Укажите платформу: web | android | ios'); process.exit(1); }
const cfg = JSON.parse(read('app.config.json','utf8'));

const bad = Object.entries(cfg)
  .filter(([k,v]) => !(platform === 'ios' && ['boostyUrl','telegram','githubProfile'].includes(k)))
  .filter(([,v]) => /YOUR_|\.yourname\./.test(String(v))).map(([k]) => k);
if (platform !== 'ios' && /^https:\/\/boosty\.to\/?$/.test(cfg.boostyUrl)) bad.push('boostyUrl (нет адреса вашей страницы)');
if (bad.length) {
  console.warn('Не заполнено в app.config.json: ' + bad.join(', '));
  if (flag === '--release') { console.error('Релизная сборка остановлена.'); process.exit(1); }
}

const START = '/*STORE-BEGIN*/', END = '/*STORE-END*/', BOOT = 'initStage();checkAwards(true);draw();';
let html = read('index.html','utf8').replace(/\/\*STORE-BEGIN\*\/[\s\S]*?\/\*STORE-END\*\/\n?/g,'')
  .replace(/\n<style id="store-css">[\s\S]*?<\/style>/g,'');
if (!html.includes(BOOT)) throw new Error('В index.html не найдена строка запуска: ' + BOOT);

// в конфиг каждой платформы попадает только то, что ей нужно
const pub = {...cfg};
if (platform === 'ios') { delete pub.boostyUrl; delete pub.telegramDonate; delete pub.githubProfile; }
else delete pub.iosProjectUrl;

const js = [START,
  read('src-store/common.js','utf8').replace('__CFG__', () => JSON.stringify(pub)).replace('__PLATFORM__', platform),
  read(`src-store/${platform === 'ios' ? 'ios' : 'android'}.js`,'utf8'),
  'const lrRender=render;render=function(){lrRender();lrDecorate(donateButton)};',
  END].join('\n') + '\n';

html = html.replace(BOOT, () => js + BOOT)
  .replace('</style>', () => '</style>\n<style id="store-css">\n' + read('src-store/store.css','utf8') + '</style>');

if (platform === 'web') { write('index.html', html); console.log('index.html обновлён'); process.exit(0); }

// в приложении не нужны service worker и установка PWA
const SW = "if(location.protocol.startsWith('http')&&navigator.serviceWorker)";
if (!html.includes(SW)) throw new Error('Не найдена регистрация service worker');
html = html.replace(SW, 'if(false)');

rmSync('www', {recursive:true, force:true});
mkdirSync('www');
write('www/index.html', html);
for (const f of ['manifest.json','icon-192.png','icon-512.png']) copyFileSync(f, 'www/' + f);
if (existsSync('assets')) cpSync('assets', 'www/assets', {recursive:true});

if (platform === 'ios') {
  const hit = html.match(/boosty|донат|пожертв/i);
  if (hit) { rmSync('www', {recursive:true, force:true}); throw new Error('В iOS-сборке найдено: ' + hit[0]); }
}
console.log(`www/ готова (${platform}, ${cfg.version}, сборка ${cfg.build})`);
