/* Ekibim – sunucu fonksiyonları (Firebase Cloud Functions, 2. nesil)
   inviteEmployee   : yönetici telefon numarasıyla yeni personel ekler
   activateEmployee : personel SMS koduyla girdikten sonra hesabını etkinleştirir
   punch            : konumu doğrulayıp giriş/çıkış kaydı yazar (alan dışındaysa reddeder)
   setSite          : yönetici haritada çizdiği alanı kaydeder
   talep tetikleyicileri: yöneticilere ve personele bildirim gönderir */
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { onDocumentCreated, onDocumentUpdated } = require('firebase-functions/v2/firestore');
const { setGlobalOptions } = require('firebase-functions/v2');
const admin = require('firebase-admin');
const Geo = require('./geo');

admin.initializeApp();
setGlobalOptions({ region: 'europe-west1' });
const db = admin.firestore();
const FieldValue = admin.firestore.FieldValue;

// Türkiye numaralarını +90XXXXXXXXXX biçimine getirir
function normPhone(raw) {
  let d = String(raw || '').replace(/\D/g, '');
  if (d.startsWith('0090')) d = d.slice(4);
  else if (d.startsWith('90') && d.length === 12) d = d.slice(2);
  else if (d.startsWith('0')) d = d.slice(1);
  if (!/^5\d{9}$/.test(d)) return null; // cep telefonu: 5XX XXX XX XX
  return '+90' + d;
}

function requireAdmin(req) {
  if (!req.auth || req.auth.token.admin !== true) throw new HttpsError('permission-denied', 'Bu işlem için yönetici yetkisi gerekir.');
}

async function notify(employeeId, text, extra = {}) {
  await db.collection('notifications').add({ employeeId, text, read: false, at: FieldValue.serverTimestamp(), ...extra });
  // Telefona anlık bildirim (FCM jetonu kayıtlıysa)
  if (employeeId && employeeId !== 'admins') {
    const emp = await db.doc(`employees/${employeeId}`).get();
    const token = emp.exists && emp.get('fcmToken');
    if (token) {
      try { await admin.messaging().send({ token, notification: { title: 'Ekibim', body: text } }); }
      catch (e) { console.warn('FCM gönderilemedi', employeeId, e.code); }
    }
  }
}

/* ---------- Personel davet ---------- */
exports.inviteEmployee = onCall(async (req) => {
  requireAdmin(req);
  const { name, phone, department = '', siteIds = [], role = 'staff' } = req.data || {};
  const p = normPhone(phone);
  if (!name || !p) throw new HttpsError('invalid-argument', 'Ad ve geçerli bir cep telefonu numarası gerekli.');
  const dup = await db.collection('employees').where('phone', '==', p).limit(1).get();
  if (!dup.empty) throw new HttpsError('already-exists', 'Bu numara zaten kayıtlı.');
  const ref = await db.collection('employees').add({
    name: String(name).trim(), phone: p, department, siteIds, role: role === 'admin' ? 'admin' : 'staff',
    status: 'invited', uid: null, createdAt: FieldValue.serverTimestamp(), createdBy: req.auth.uid
  });
  return { id: ref.id, phone: p };
});

/* ---------- Aktivasyon (SMS kodu doğrulandıktan sonra) ---------- */
exports.activateEmployee = onCall(async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'Önce telefon numaranla giriş yapmalısın.');
  const phone = req.auth.token.phone_number;
  if (!phone) throw new HttpsError('failed-precondition', 'Telefon numarası doğrulanmamış.');
  const q = await db.collection('employees').where('phone', '==', phone).limit(1).get();
  if (q.empty) throw new HttpsError('not-found', 'Bu numara için kayıt yok. Yöneticine numaranı eklemesini söyle.');
  const doc = q.docs[0], e = doc.data();
  if (e.status === 'disabled') throw new HttpsError('permission-denied', 'Hesabın yönetici tarafından kapatılmış.');
  if (e.uid && e.uid !== req.auth.uid) {
    // Yeni telefona geçiş: eski cihazın oturumunu kapat
    try { await admin.auth().revokeRefreshTokens(e.uid); } catch (_) {}
  }
  await doc.ref.update({ uid: req.auth.uid, status: 'active', activatedAt: FieldValue.serverTimestamp() });
  await admin.auth().setCustomUserClaims(req.auth.uid, { emp: doc.id, admin: e.role === 'admin' });
  const sites = await Promise.all((e.siteIds || []).map(id => db.doc(`sites/${id}`).get()));
  return {
    employee: { id: doc.id, name: e.name, department: e.department, role: e.role },
    sites: sites.filter(s => s.exists).map(s => ({ id: s.id, ...s.data() }))
  };
});

/* ---------- Konumlu giriş/çıkış ---------- */
exports.punch = onCall(async (req) => {
  const empId = req.auth && req.auth.token.emp;
  if (!empId) throw new HttpsError('unauthenticated', 'Hesabın etkin değil.');
  const { type, lat, lng, accuracy, mock = false } = req.data || {};
  if (!['in', 'out'].includes(type)) throw new HttpsError('invalid-argument', 'Geçersiz işlem.');
  if (![lat, lng, accuracy].every(Number.isFinite)) throw new HttpsError('invalid-argument', 'Konum alınamadı.');

  const empSnap = await db.doc(`employees/${empId}`).get();
  const emp = empSnap.data();
  if (!emp || emp.status !== 'active') throw new HttpsError('permission-denied', 'Hesabın etkin değil.');

  const sites = (await Promise.all((emp.siteIds || []).map(id => db.doc(`sites/${id}`).get())))
    .filter(s => s.exists).map(s => ({ id: s.id, ...s.data() }));
  if (!sites.length) throw new HttpsError('failed-precondition', 'Sana atanmış bir iş yeri alanı yok.');

  const loc = { lat, lng, accuracy, mock: !!mock };
  let hit = null, nearest = null;
  for (const s of sites) {
    const r = Geo.check(s, loc);
    if (r.ok) { hit = { site: s, r }; break; }
    if (!nearest || (r.distance || Infinity) < (nearest.r.distance || Infinity)) nearest = { site: s, r };
  }

  // Reddedilen denemeleri de kayda geçir (yönetici görür)
  if (!hit) {
    await db.collection('attempts').add({ employeeId: empId, type, lat, lng, accuracy, mock: !!mock,
      reason: nearest.r.reason, distance: nearest.r.distance || null, at: FieldValue.serverTimestamp() });
    const msg = { mock: 'Sahte konum uygulaması algılandı.', accuracy: 'Konum yeterince hassas değil, açık alana çıkıp tekrar dene.',
      outside: `İş yeri alanının dışındasın (${nearest.r.distance} m uzakta).`, no_site: 'İş yeri alanı tanımlı değil.' }[nearest.r.reason];
    throw new HttpsError('failed-precondition', msg || 'Giriş/çıkış yapılamadı.', { reason: nearest.r.reason, distance: nearest.r.distance });
  }

  // Ardışık aynı işlemi engelle (iki kez giriş gibi)
  const last = await db.collection('attendance').where('employeeId', '==', empId).orderBy('at', 'desc').limit(1).get();
  if (!last.empty && last.docs[0].get('type') === type)
    throw new HttpsError('failed-precondition', type === 'in' ? 'Zaten giriş yapmışsın.' : 'Zaten çıkış yapmışsın.');

  const ref = await db.collection('attendance').add({
    employeeId: empId, uid: req.auth.uid, type, siteId: hit.site.id, siteName: hit.site.name || '',
    lat, lng, accuracy, at: FieldValue.serverTimestamp()
  });
  return { id: ref.id, site: hit.site.name || '', serverTime: Date.now() };
});

/* ---------- Alan kaydetme (yönetici paneli) ---------- */
exports.setSite = onCall(async (req) => {
  requireAdmin(req);
  const { id, name, polygon, maxAccuracy = 100, tolerance = 25 } = req.data || {};
  if (!name || !Array.isArray(polygon) || polygon.length < 3 || polygon.length > 100 ||
      !polygon.every(p => Number.isFinite(p.lat) && Number.isFinite(p.lng)))
    throw new HttpsError('invalid-argument', 'Alan en az 3 köşeli olmalı.');
  const data = { name, polygon: polygon.map(p => ({ lat: p.lat, lng: p.lng })), maxAccuracy, tolerance,
    updatedAt: FieldValue.serverTimestamp(), updatedBy: req.auth.uid };
  const ref = id ? db.doc(`sites/${id}`) : db.collection('sites').doc();
  await ref.set(data, { merge: true });
  return { id: ref.id };
});

/* ---------- Talep bildirimleri ---------- */
exports.onRequestCreated = onDocumentCreated('requests/{id}', async (ev) => {
  const r = ev.data.data();
  const emp = await db.doc(`employees/${r.employeeId}`).get();
  await notify('admins', `${emp.get('name') || 'Bir personel'} ${r.type} talebi gönderdi`, { requestId: ev.params.id });
});

exports.onRequestUpdated = onDocumentUpdated('requests/{id}', async (ev) => {
  const a = ev.data.before.data(), b = ev.data.after.data();
  if (a.status === b.status || b.status === 'wait') return;
  await notify(b.employeeId, `${b.type} talebin ${b.status === 'ok' ? 'onaylandı' : 'reddedildi'}`, { requestId: ev.params.id });
});
