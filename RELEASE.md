# Релиз LABreact

## Что нужно установить
- Node.js 22+
- Android: Android Studio 2025.2.1+ (с Android SDK 36), JDK 21
- iOS: Mac, Xcode 26+, платный Apple Developer Program

## 1. Заполните настройки
1. `app.config.json`: замените всё с `YOUR_` и `yourname`, впишите адрес своей страницы Boosty.
   `appId` задайте **до** `android:init` / `ios:init` и после первой публикации не меняйте.
2. `privacy.md` и `privacy-en.md`: замените `[...]`.
3. Удалите из репозитория файл `.nojekyll`, иначе GitHub Pages не превратит `.md` в страницу.
4. `npm install`, затем `npm run web`. Закоммитьте и проверьте, что `/privacy` и `/privacy-en` открываются.
5. Замените `resources/logo.png` на чёткий значок 1024×1024 без прозрачности (сейчас увеличенный из 512).

## 2. Первый запуск
```bash
npm run android:init   # один раз, создаёт android/
npm run ios:init       # один раз, на Mac, создаёт ios/
```
Папки `android/` и `ios/` можно коммитить. Ключи и `keystore.properties` коммитить нельзя.

Перед каждым новым релизом увеличьте `build` (и при необходимости `version`) в `app.config.json`.

## 3. RuStore: подписанный AAB
Создайте два ключа (храните копии и пароли отдельно от репозитория):
```bash
cd android
keytool -genkeypair -v -keystore signing.keystore -alias signing -keyalg RSA -keysize 2048 -validity 10000
keytool -genkeypair -v -keystore upload.keystore  -alias upload  -keyalg RSA -keysize 2048 -validity 10000
keytool -exportcert -rfc -keystore upload.keystore -alias upload -file upload_certificate.pem
```
Файл `android/keystore.properties`:
```properties
storeFile=upload.keystore
storePassword=ВАШ_ПАРОЛЬ
keyAlias=upload
keyPassword=ВАШ_ПАРОЛЬ
```
Сборка (macOS/Linux), из корня проекта:
```bash
npm run android:aab
```
Windows:
```bat
node scripts/build.mjs android --release
npx cap sync android
node scripts/configure-native.mjs android
cd android && gradlew.bat clean bundleRelease
```
Проверка и результат:
```bash
jarsigner -verify android/app/build/outputs/bundle/release/app-release.aab
```
Без `keystore.properties` AAB соберётся **неподписанным**.

В Консоли RuStore **до загрузки AAB** загрузите подпись: ZIP с ключом `signing` (скачайте там `pepk.jar` и скопируйте команду из окна консоли) и `upload_certificate.pem`.

## 4. App Store: архив
```bash
npm run ios:release
npx cap open ios        # в Xcode: Signing & Capabilities -> ваша Team
```
В Xcode: Any iOS Device -> Product -> Archive -> Distribute App.

Или из терминала (впишите Team ID, в `ExportOptions.plist` тоже):
```bash
xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Release \
  -destination 'generic/platform=iOS' -archivePath build/LABreact.xcarchive \
  -allowProvisioningUpdates DEVELOPMENT_TEAM=YOUR_TEAM_ID archive

xcodebuild -exportArchive -archivePath build/LABreact.xcarchive \
  -exportOptionsPlist ExportOptions.plist -exportPath build/export -allowProvisioningUpdates
```
Вторая команда загружает сборку в App Store Connect.

**Не запускайте `npx cap sync` или `npx cap copy` без предшествующей сборки под ту же платформу:** папка `www/` общая, и донат может попасть в iOS. Пользуйтесь `npm run ios` / `npm run android`.

## 5. Перед отправкой на модерацию

### RuStore
- [ ] Boosty указан в Консоли как платёжное решение / внешний ресурс (п. 9.1 требований)
- [ ] Комментарий модератору: «Ссылка на Boosty — добровольное пожертвование, ничего не открывает и открывается во внешнем браузере»
- [ ] Ссылка на политику конфиденциальности в карточке и контакт поддержки
- [ ] Возрастной рейтинг (с учётом темы химии разумно 12+)
- [ ] Проверено на устройстве с Android 8+

### App Store
- [ ] Privacy Policy URL и Support URL в App Store Connect
- [ ] App Privacy: приложение само ничего не собирает
- [ ] Скриншоты для iPhone и iPad
- [ ] На странице по `iosProjectUrl` и в репозитории нет кнопок и призывов доната (README, `.github/FUNDING.yml`, ссылка на веб-версию в блоке About)
- [ ] В заметках для ревью: работает офлайн, своя механика лаборатории и задания (против отказа по 4.2)

### Обе платформы на реальном телефоне
- [ ] Ссылки открываются во внешнем браузере; почта открывается
- [ ] Сохранение и загрузка прогресса
- [ ] Звук, вибрация, кнопка «Назад», вырез экрана
- [ ] Права на все картинки и звуки принадлежат вам
