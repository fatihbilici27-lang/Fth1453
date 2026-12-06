# Ekibim – Android

Personel devam takip uygulaması (örnek verilerle). Arayüz `app/src/main/assets/index.html` içinde, Android tarafı bunu bir WebView'da açar.

## APK'yı GitHub'da derlemek (bilgisayar gerekmez)
1. GitHub'da yeni bir depo aç ve bu klasörün içeriğini yükle (`.github` klasörü dahil).
2. **Actions** sekmesinde "APK derle" işi kendiliğinden çalışır (~3-5 dk).
3. Bittiğinde işin sayfasındaki **Artifacts** bölümünden `Ekibim-apk` dosyasını indir, zip'i aç, `app-debug.apk`'yı telefona kur.
   (Telefon "bilinmeyen kaynaklar" izni isteyebilir.)

## Android Studio ile
Klasörü Android Studio'da aç → Gradle senkronizasyonu → Run ▶ veya Build › Build APK(s).
