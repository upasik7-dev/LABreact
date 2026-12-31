# Публикация в RuStore по шагам

## 1. Репозиторий
1. Залейте содержимое этой папки в репозиторий `upasik7-dev/LABreact` (вместе со скрытой папкой `.github`).
2. Удалите файл `.nojekyll`, если он есть.
3. Settings -> Pages: включите публикацию из основной ветки.
4. Откройте https://upasik7-dev.github.io/LABreact/privacy и убедитесь, что политика видна.

Если репозиторий называется иначе, поменяйте ссылки в `app.config.json`.

## 2. Проверьте `app.config.json`
`appId` = `io.github.upasik7dev.labreact`. **После первой публикации изменить его нельзя.**

## 3. Ключи (один раз, на своём компьютере)
Нужен JDK 21 (или Android Studio, в ней есть `keytool`).
```
keytool -genkeypair -v -keystore signing.keystore -alias signing -keyalg RSA -keysize 2048 -validity 10000
keytool -genkeypair -v -keystore upload.keystore  -alias upload  -keyalg RSA -keysize 2048 -validity 10000
keytool -exportcert -rfc -keystore upload.keystore -alias upload -file upload_certificate.pem
```
Задайте один и тот же пароль хранилища и ключа. Сохраните оба файла и пароли в надёжном месте.
**Не загружайте ключи в репозиторий.**

## 4. Секреты GitHub
Settings -> Secrets and variables -> Actions -> New repository secret:
- `KEYSTORE_PASSWORD`: пароль от `upload.keystore`
- `UPLOAD_KEYSTORE_BASE64`: вывод команды
  - Windows PowerShell: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("upload.keystore"))`
  - macOS/Linux: `base64 < upload.keystore | tr -d '\n'`

## 5. Сборка
Actions -> RuStore AAB -> Run workflow. Готовый файл: артефакт `LABreact-rustore-aab` внизу страницы запуска.

## 6. Консоль RuStore
1. Зарегистрируйтесь в https://console.rustore.ru и создайте приложение.
2. **До загрузки AAB** загрузите подпись: ZIP с ключом `signing` (скачайте в консоли `pepk.jar` и выполните команду из окна консоли) и `upload_certificate.pem`.
3. Загрузите AAB, заполните карточку по файлу `listing.md`, добавьте скриншоты из `screenshots/`.
4. Значок: `icon-512.png`.
5. Перед отправкой установите сборку на телефон и проверьте ссылки, сохранение прогресса, звук и кнопку «Назад».

При следующем релизе увеличьте `build` в `app.config.json`.
