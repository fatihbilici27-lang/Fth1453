/* Ekibim – bağlantı ayarları
   firebase: null  → DENEME MODU (sunucusuz, veriler sadece bu telefonda, SMS kodu 123456)
   Firebase projesini açınca aşağıdaki değerleri Firebase konsolu > Proje ayarları > Uygulamalarım > Web uygulaması
   bölümünden kopyalayıp null yerine yaz. Sonra GitHub'a yükle, yeni APK kendiliğinden derlenir. */
window.EKIBIM_CONFIG = {
  firebase: null,
  // firebase: {
  //   apiKey: "...",
  //   authDomain: "PROJE.firebaseapp.com",
  //   projectId: "PROJE",
  //   appId: "..."
  // },
  region: 'europe-west1',
  consentVersion: '2026-12'
};
