/* İlk yönetici hesabını oluşturur (bir kez çalıştırılır).
   Kullanım:  cd backend/functions && npm install && cd ..
              GOOGLE_APPLICATION_CREDENTIALS=servis-hesabi.json node scripts/ilk-yonetici.js e-posta@ornek.com GucluSifre123
   servis-hesabi.json: Firebase konsolu > Proje ayarları > Hizmet hesapları > Yeni özel anahtar oluştur */
const admin = require('./../functions/node_modules/firebase-admin');
admin.initializeApp();
(async () => {
  const [email, password] = process.argv.slice(2);
  if (!email || !password) { console.error('E-posta ve şifre ver.'); process.exit(1); }
  let user;
  try { user = await admin.auth().getUserByEmail(email); }
  catch { user = await admin.auth().createUser({ email, password, displayName: 'Yönetici' }); }
  const ref = await admin.firestore().collection('employees').add({
    name: 'Yönetici', phone: null, email, role: 'admin', status: 'active', uid: user.uid, siteIds: [],
    createdAt: admin.firestore.FieldValue.serverTimestamp()
  });
  await admin.auth().setCustomUserClaims(user.uid, { admin: true, emp: ref.id });
  console.log('Hazır: yönetici', email, 'uid', user.uid);
  process.exit(0);
})().catch(e => { console.error(e.message); process.exit(1); });
