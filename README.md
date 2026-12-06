# Ekibim – personel devam takip

Personel telefonundan konumlu giriş/çıkış yapar; yönetici masaüstündeki panelden yönetir.

## Klasörler
| Klasör | Ne var |
|---|---|
| `app/` | Android uygulaması. Arayüz `app/src/main/assets/` içinde (HTML + JS); Android tarafı konum iznini ve sahte konum algılamayı sağlar. |
| `app/src/main/assets/js/config.js` | Sunucu ayarı. `firebase: null` iken uygulama **deneme modunda** çalışır. |
| `backend/` | Firebase altyapısı: güvenlik kuralları, veritabanı indeksleri, sunucu fonksiyonları. |
| `.github/workflows/` | Her yüklemede APK'yı derleyip **Releases** sayfasına koyar. |

## Nasıl çalışır
1. **Yönetici personeli ekler** (ad + cep numarası) → kayıt `davet edildi` durumunda açılır.
2. **Personel uygulamayı indirir**, numarasını yazar, SMS ile gelen 6 haneli kodu girer.
   Sunucu numarayı kayıtlarla eşleştirir, hesap `aktif` olur. Kayıtlı olmayan numara giremez.
   Personel telefon değiştirirse aynı numarayla yeniden girer; eski telefondaki oturum kapanır.
3. Personel **KVKK aydınlatma metnini onaylar** ve **konum izni** verir.
4. **Giriş/çıkış:** Düğmeye basınca konum bir kez alınır. Sunucu (`punch` fonksiyonu):
   - sahte konum uygulamasıyla gelen konumu,
   - hassasiyeti kötü (varsayılan 100 m'den fazla) konumu,
   - yöneticinin çizdiği alanın dışındaki konumu (kenara 25 m tolerans)
   reddeder; reddedilen denemeleri `attempts` koleksiyonuna yazar. Kayıtları sadece sunucu yazabilir.
5. Talep onaylanınca/reddedilince personele bildirim gider; yeni talepte yöneticilere bildirim düşer.

## Veri modeli (Firestore)
- `employees/{id}`: name, phone (+905…), department, role (staff|admin), status (invited|active|disabled), uid, siteIds[], fcmToken
- `sites/{id}`: name, polygon [{lat,lng}…], maxAccuracy, tolerance
- `attendance/{id}`: employeeId, type (in|out), at, lat, lng, accuracy, siteId, siteName
- `attempts/{id}`: reddedilen giriş/çıkış denemeleri ve nedeni
- `requests/{id}`: employeeId, employeeName, type, from, to, note, status (wait|ok|no)
- `notifications/{id}`: employeeId (veya `admins`), text, read, at
- `consents/{uid}`: KVKK onay sürümü ve zamanı
- `shifts/{id}`: vardiya planı (panelden doldurulacak)

## Firebase'i bağlama (sonraki adım)
1. https://console.firebase.google.com → **Proje ekle** → ad: `ekibim`. Konum: `europe-west1`.
2. **Blaze** (kullandıkça öde) planına geç — sunucu fonksiyonları için gerekli. Küçük ekiplerde aylık ücret genelde çok düşüktür; bütçe uyarısı koy.
3. **Authentication** → Sign-in method → **Telefon** ve **E-posta/Şifre**'yi aç.
   Authentication → Ayarlar → Yetkili alan adları → `appassets.androidplatform.net` ekle.
4. **Firestore Database** → Oluştur (europe-west1).
5. Proje ayarları → Uygulamalarım → **Web uygulaması ekle** → çıkan `firebaseConfig` değerlerini
   `app/src/main/assets/js/config.js` içine yaz.
6. `backend/.firebaserc` içine proje kimliğini yaz, sonra bilgisayarda:
   ```
   npm install -g firebase-tools
   cd backend/functions && npm install && cd ..
   firebase login
   firebase deploy
   node scripts/ilk-yonetici.js e-posta@sirket.com GucluBirSifre   # ilk yönetici
   ```
7. GitHub'a yükle → yeni APK Releases'ta çıkar.

## Henüz yapılmadı
- Yönetim panelinin (Ekibim panel) Firebase'e bağlanması: personel ekleme, haritada alan çizme, kayıt/rapor ekranları.
- Telefona anlık (push) bildirim: sunucu tarafı hazır (`fcmToken` varsa gönderir); Android tarafına Firebase Messaging eklenmesi gerekiyor. O zamana kadar bildirimler uygulama içinde görünür.
- Vardiya planı ve raporlar uygulamada şimdilik örnek veri gösteriyor.
- `firestore.rules` ve fonksiyonlar gerçek bir Firebase projesinde henüz denenmedi.

## Android Studio ile
Klasörü Android Studio'da aç → Gradle senkronizasyonu → Run ▶.
