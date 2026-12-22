# GitHub par upload aur .aab banane ka tareeqa (sirf phone se)

Phone se GitHub par folders upload nahi hote, is liye ye aasan tareeqa hai: ek zip upload karein aur GitHub khud usay khol dega.

## Hissa A: Project GitHub par daalna

1. github.com par naya repository banayein (naam: `goods-match-3d`). **Public** rakhein (Pages ke liye).
2. Repo mein **Add file -> Upload files** dabayein aur `Goods-Match-3D-Project.zip` chunein. **Commit changes** dabayein.
3. **Add file -> Create new file** dabayein. Naam ke box mein ye likhein (slash ke saath):
   `.github/workflows/unzip-project.yml`
   Phir `unzip-project.yml` file ka poora text copy karke paste karein. **Commit changes**.
4. **Actions** tab -> **Unpack project zip** -> **Run workflow**. 1 minute baad sari files repo mein aa jayengi.
5. Phir se **Create new file** se in 2 files ko isi tarah banayein:
   - `.github/workflows/build-android.yml` (text `build-android.yml` se)
   - `.github/workflows/pages.yml` (text `pages.yml` se)
6. Repo **Settings -> Pages -> Source: GitHub Actions** select karein.

## Hissa B: Test APK (phone par install karne ke liye)

1. **Actions -> Build Android -> Run workflow**.
2. 5-10 minute baad run kholein, neeche **Artifacts** mein `goods-match-3d-debug-apk` download karein, zip kholein aur APK install karein.
   (Is se pehle ye bhi dekh lein ke `https://USERNAME.github.io/goods-match-3d/` par game chal raha hai.)

## Hissa C: Play Store wali signed .aab

Play Store ke liye signing key chahiye. Ye ek dafa banti hai aur **hamesha mehfooz** rakhni hai (kho gayi to app update nahi ho sakti).

1. Ek **naya PRIVATE repo** banayein (naam: `keystore-temp`). Isay private hi rakhein.
2. Us mein **Create new file**: `.github/workflows/create-keystore.yml`, text `create-keystore.yml` se paste karein.
3. **Actions -> Create keystore -> Run workflow**. Khatam hone par artifact `keystore-and-secrets` download karein.
4. Zip kholein. Usme 3 files hain: `secrets-to-add.txt`, `keystore_base64.txt`, `upload.keystore`. **In teeno ko apne paas safe jagah (Google Drive private / password manager) mein rakh lein.**
5. Apne **asli game repo** mein **Settings -> Secrets and variables -> Actions -> New repository secret** se 4 secrets banayein:

| Secret ka naam | Value |
|---|---|
| `KEYSTORE_BASE64` | `keystore_base64.txt` ka poora text |
| `KEYSTORE_PASSWORD` | `secrets-to-add.txt` mein `KEYSTORE_PASSWORD=` ke baad wala |
| `KEY_ALIAS` | `upload` |
| `KEY_PASSWORD` | `secrets-to-add.txt` mein `KEY_PASSWORD=` ke baad wala |

6. Ab `keystore-temp` repo aur artifact delete kar dein (copy aap ke paas safe hai).
7. Game repo mein **Actions -> Build Android -> Run workflow**. Is baar artifacts mein `goods-match-3d-release-aab` bhi milega. Wahi `.aab` Play Console mein upload hoti hai.

Pehli dafa Play Console mein **Play App Signing** ko "Continue" kar dein; Google aap ki upload key qabool kar leta hai.

## Zaroori baatein

- App ID `com.goodsmatch3d.game` hai. Agar badalna ho to **upload se pehle** `capacitor.config.json` mein `appId` aur `android/app/build.gradle` mein `namespace` aur `applicationId` badal dein. Play Store par ek dafa upload ke baad ID badal nahi sakti.
- Har build ka `versionCode` khud barhta hai (GitHub run number), is liye update upload karte waqt masla nahi hoga.
- Abhi game Phase 1 hai. AdMob (Phase 6) abhi shamil nahi hai; Play Store par daalne se pehle baqi phases mukammal karwayein.
