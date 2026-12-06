/* Ekibim – veri katmanı. Uygulama sadece window.api'yi kullanır.
   DemoApi: sunucusuz deneme (localStorage).  FirebaseApi: gerçek sunucu (config.js doldurulunca). */
(function () {
  const CFG = window.EKIBIM_CONFIG || {};
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

  function normPhone(raw) {
    let d = String(raw || '').replace(/\D/g, '');
    if (d.startsWith('0090')) d = d.slice(4);
    else if (d.startsWith('90') && d.length === 12) d = d.slice(2);
    else if (d.startsWith('0')) d = d.slice(1);
    return /^5\d{9}$/.test(d) ? '+90' + d : null;
  }
  const geoMsg = r => ({
    mock: 'Sahte konum uygulaması algılandı. Kapatıp tekrar dene.',
    accuracy: 'Konum yeterince hassas değil. Açık bir yere çıkıp tekrar dene.',
    outside: `İş yeri alanının dışındasın (${r.distance} m uzakta).`,
    no_site: 'Sana atanmış bir iş yeri alanı yok. Yöneticine haber ver.'
  }[r.reason] || 'Giriş/çıkış yapılamadı.');

  /* ------------------------------------------------------------ DENEME MODU */
  function DemoApi() {
    const KEY = 'ekibim-v2';
    const seed = () => ({
      session: null, pendingPhone: null, consent: false,
      sites: [],
      punches: [],
      staff: [['Ahmet Kaya', 'Depo', 'in', '08:02'], ['Zeynep Arslan', 'Muhasebe', 'in', '08:47'], ['Mehmet Demir', 'Satış', 'off', ''],
        ['Ayşe Çelik', 'İnsan kaynakları', 'in', '07:58'], ['Can Öztürk', 'Depo', 'late', '09:21'], ['Selin Aydın', 'Satış', 'out', ''],
        ['Burak Şahin', 'Lojistik', 'in', '08:05'], ['Deniz Koç', 'Muhasebe', 'off', ''], ['Emre Yılmaz', 'Lojistik', 'late', '09:05'], ['Gizem Polat', 'Satış', 'in', '08:10']],
      pending: [{ id: 'p1', who: 'Can Öztürk', type: 'Yıllık izin', from: '2026-12-14', to: '2026-12-16', note: 'Aile ziyareti' },
        { id: 'p2', who: 'Zeynep Arslan', type: 'Fazla mesai', from: '2026-12-05', to: '2026-12-05', note: 'Ay sonu kapanışı, 3 saat' },
        { id: 'p3', who: 'Emre Yılmaz', type: 'Mazeret izni', from: '2026-12-08', to: '2026-12-08', note: 'Hastane randevusu' }],
      mine: [{ id: 'm1', type: 'Avans', from: '2026-11-20', to: '2026-11-20', note: '', status: 'ok' }],
      notif: [{ text: 'Ekibim deneme moduna hoş geldin', at: Date.now(), read: false }]
    });
    let S;
    try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    if (!S || !S.staff) S = seed();
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
    const delay = v => new Promise(r => setTimeout(() => r(v), 350));
    const fail = m => Promise.reject(new Error(m));

    return {
      mode: 'demo',
      async init() { return S.session ? { ...S.session, sites: S.sites, consent: S.consent } : null; },
      async sendCode(phone) {
        const p = normPhone(phone);
        if (!p) return fail('Geçerli bir cep telefonu numarası yaz (5XX XXX XX XX).');
        S.pendingPhone = p; save();
        return delay({ phone: p, hint: 'Deneme modu: kod 123456' });
      },
      async verifyCode(code) {
        if (String(code).trim() !== '123456') return fail('Kod hatalı. Deneme modunda kod 123456.');
        S.session = { employee: { id: 'demo', name: 'Elif Yıldız', department: 'Merkez şube', role: 'admin', phone: S.pendingPhone } };
        save();
        return delay({ ...S.session, sites: S.sites, consent: S.consent });
      },
      async saveConsent() { S.consent = true; save(); return delay(true); },
      async signOut() { S.session = null; S.consent = false; save(); },
      async punch(type, loc) {
        let note = '';
        if (!S.sites.length) {
          S.sites = [{ id: 'demo-site', name: 'Deneme iş yeri', polygon: Geo.squareAround(loc, 75), maxAccuracy: 150, tolerance: 25 }];
          note = 'Deneme modu: iş yeri alanı bulunduğun yerin çevresine (150 × 150 m) kuruldu. ';
        }
        const r = Geo.check(S.sites[0], loc);
        if (!r.ok) { save(); return fail(geoMsg(r)); }
        const last = S.punches[0];
        if (last && last.type === type) return fail(type === 'in' ? 'Zaten giriş yapmışsın.' : 'Zaten çıkış yapmışsın.');
        S.punches.unshift({ type, at: Date.now(), site: S.sites[0].name, lat: loc.lat, lng: loc.lng, accuracy: loc.accuracy });
        S.punches = S.punches.slice(0, 200);
        save();
        return delay({ site: S.sites[0].name, note });
      },
      async sites() { return S.sites; },
      async resetSite() { S.sites = []; save(); },
      async myPunches() { return S.punches; },
      async myRequests() { return S.mine; },
      async createRequest(r) { S.mine.unshift({ id: 'm' + Date.now(), ...r, status: 'wait' }); save(); return delay(true); },
      async deleteRequest(id) { S.mine = S.mine.filter(x => x.id !== id); save(); },
      async staff() { return S.staff.map(s => ({ name: s[0], department: s[1], status: s[2], inTime: s[3] })); },
      async pendingRequests() { return S.pending; },
      async decide(id, ok) {
        const r = S.pending.find(x => x.id === id);
        S.pending = S.pending.filter(x => x.id !== id);
        if (r) S.notif.unshift({ text: `${r.who} – ${r.type} ${ok ? 'onaylandı' : 'reddedildi'}`, at: Date.now(), read: false });
        save();
      },
      async notifications() { return S.notif; },
      async markRead() { S.notif.forEach(n => n.read = true); save(); },
      async reset() { S = seed(); save(); }
    };
  }

  /* ------------------------------------------------------------ FIREBASE MODU */
  function FirebaseApi(fbConfig) {
    const V = '10.14.1';
    const load = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('İnternet bağlantısı yok.')); document.head.appendChild(s); });
    let auth, fs, fn, confirmation = null, me = null;
    const call = async (name, data) => {
      try { return (await fn.httpsCallable(name)(data)).data; }
      catch (e) { throw new Error(e.message || 'Sunucuya ulaşılamadı.'); }
    };
    const ts = v => v && v.toMillis ? v.toMillis() : (v || 0);

    async function session(user) {
      const tok = await user.getIdTokenResult(true);
      if (!tok.claims.emp) return null;
      const empSnap = await fs.doc(`employees/${tok.claims.emp}`).get();
      const e = empSnap.data() || {};
      const sites = (await Promise.all((e.siteIds || []).map(id => fs.doc(`sites/${id}`).get())))
        .filter(s => s.exists).map(s => ({ id: s.id, ...s.data() }));
      const c = await fs.doc(`consents/${user.uid}`).get();
      me = { employee: { id: empSnap.id, name: e.name, department: e.department, role: tok.claims.admin ? 'admin' : 'staff', phone: e.phone }, sites, consent: c.exists && c.get('version') === CFG.consentVersion };
      return me;
    }

    return {
      mode: 'firebase',
      async init() {
        const base = `https://www.gstatic.com/firebasejs/${V}/`;
        await load(base + 'firebase-app-compat.js');
        await Promise.all(['auth', 'firestore', 'functions'].map(m => load(base + `firebase-${m}-compat.js`)));
        firebase.initializeApp(fbConfig);
        auth = firebase.auth(); auth.languageCode = 'tr';
        fs = firebase.firestore();
        fn = firebase.app().functions(CFG.region || 'europe-west1');
        const user = await new Promise(r => { const off = auth.onAuthStateChanged(u => { off(); r(u); }); });
        return user ? session(user) : null;
      },
      async sendCode(phone) {
        const p = normPhone(phone);
        if (!p) throw new Error('Geçerli bir cep telefonu numarası yaz (5XX XXX XX XX).');
        if (!window._rcv) window._rcv = new firebase.auth.RecaptchaVerifier('recaptcha', { size: 'invisible' });
        try { confirmation = await auth.signInWithPhoneNumber(p, window._rcv); }
        catch (e) { throw new Error(e.code === 'auth/too-many-requests' ? 'Çok fazla deneme yapıldı, biraz sonra tekrar dene.' : 'SMS gönderilemedi: ' + e.message); }
        return { phone: p, hint: '' };
      },
      async verifyCode(code) {
        if (!confirmation) throw new Error('Önce kod iste.');
        try { await confirmation.confirm(String(code).trim()); }
        catch (e) { throw new Error('Kod hatalı ya da süresi doldu.'); }
        await call('activateEmployee', {});
        return session(auth.currentUser);
      },
      async saveConsent() {
        await fs.doc(`consents/${auth.currentUser.uid}`).set({ version: CFG.consentVersion, at: firebase.firestore.FieldValue.serverTimestamp(), employeeId: me.employee.id });
        me.consent = true;
      },
      async signOut() { await auth.signOut(); me = null; },
      async punch(type, loc) {
        // Önce telefonda kontrol (hızlı geri bildirim), asıl karar sunucuda
        if (me.sites.length && !me.sites.some(s => Geo.check(s, loc).ok)) {
          const r = me.sites.map(s => Geo.check(s, loc)).sort((a, b) => (a.distance || 1e9) - (b.distance || 1e9))[0];
          throw new Error(geoMsg(r));
        }
        const r = await call('punch', { type, lat: loc.lat, lng: loc.lng, accuracy: loc.accuracy, mock: !!loc.mock });
        return { site: r.site, note: '' };
      },
      async sites() { return me.sites; },
      async resetSite() {},
      async myPunches() {
        const q = await fs.collection('attendance').where('employeeId', '==', me.employee.id).orderBy('at', 'desc').limit(50).get();
        return q.docs.map(d => ({ type: d.get('type'), at: ts(d.get('at')), site: d.get('siteName') }));
      },
      async myRequests() {
        const q = await fs.collection('requests').where('employeeId', '==', me.employee.id).orderBy('createdAt', 'desc').limit(50).get();
        return q.docs.map(d => ({ id: d.id, ...d.data() }));
      },
      async createRequest(r) {
        await fs.collection('requests').add({ ...r, employeeId: me.employee.id, employeeName: me.employee.name, status: 'wait', createdAt: firebase.firestore.FieldValue.serverTimestamp() });
      },
      async deleteRequest(id) { await fs.doc(`requests/${id}`).delete(); },
      async staff() {
        const today = ymd(new Date());
        const [emps, att] = await Promise.all([
          fs.collection('employees').get(),
          fs.collection('attendance').where('at', '>=', new Date(today + 'T00:00:00')).get()
        ]);
        const last = {};
        att.docs.map(d => d.data()).sort((a, b) => ts(a.at) - ts(b.at)).forEach(a => {
          const o = last[a.employeeId] || (last[a.employeeId] = {});
          if (a.type === 'in' && !o.first) o.first = ts(a.at);
          o.type = a.type;
        });
        return emps.docs.filter(d => d.get('role') !== 'admin').map(d => {
          const e = d.data(), o = last[d.id];
          const t = o && o.first ? new Date(o.first) : null;
          const status = e.status === 'invited' ? 'invited' : !o ? 'out' : o.type === 'out' ? 'left' : (t.getHours() * 60 + t.getMinutes() > 8 * 60 + 15 ? 'late' : 'in');
          return { name: e.name, department: e.department, status, inTime: t ? pad(t.getHours()) + ':' + pad(t.getMinutes()) : '' };
        });
      },
      async pendingRequests() {
        const q = await fs.collection('requests').where('status', '==', 'wait').get();
        return q.docs.map(d => ({ id: d.id, who: d.get('employeeName'), ...d.data() }));
      },
      async decide(id, ok) {
        await fs.doc(`requests/${id}`).update({ status: ok ? 'ok' : 'no', decidedBy: auth.currentUser.uid, decidedAt: firebase.firestore.FieldValue.serverTimestamp() });
      },
      async notifications() {
        const ids = [me.employee.id].concat(me.employee.role === 'admin' ? ['admins'] : []);
        const q = await fs.collection('notifications').where('employeeId', 'in', ids).orderBy('at', 'desc').limit(30).get();
        return q.docs.map(d => ({ id: d.id, text: d.get('text'), at: ts(d.get('at')), read: d.get('read') }));
      },
      async markRead() {},
      async reset() {}
    };
  }

  window.api = CFG.firebase ? FirebaseApi(CFG.firebase) : DemoApi();
  window.api.normPhone = normPhone;
})();
