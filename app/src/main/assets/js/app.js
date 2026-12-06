{
const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hm = t => { const d = new Date(t); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
const fmtD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }); };
const cols = ['#1f4fd1', '#ff6a4d', '#0f8a6a', '#8a5cf6', '#d48a00', '#2b8fd6', '#c2416b'];
const stTag = { in: ['İş başında', 't-ok'], late: ['Geç kaldı', 't-wait'], off: ['İzinli', 't-off'], out: ['Gelmedi', 't-no'], left: ['Çıktı', 't-off'], invited: ['Aktivasyon bekliyor', 't-wait'] };
const rqTag = { wait: ['Bekliyor', 't-wait'], ok: ['Onaylandı', 't-ok'], no: ['Reddedildi', 't-no'] };
const titles = { home: 'Ana Ekran', staff: 'Personel Yönetimi', approve: 'Onay Bekleyen Talepler', reports: 'Raporlar', plan: 'Çalışma Planım', mine: 'Taleplerim', user: 'Kullanıcı İşlemlerim' };

let ME = null, cur = 'home', punches = [], busy = false;

const toast = (t, bad) => { const el = $('#toast'); el.textContent = t; el.classList.toggle('bad', !!bad); el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), bad ? 4200 : 2600); };

/* ---------------- Konum: Android köprüsü, yoksa tarayıcı ---------------- */
const locWait = {};
window.__loc = (id, json) => { const f = locWait[id]; delete locWait[id]; if (f) f(typeof json === 'string' ? JSON.parse(json) : json); };
function getLoc() {
  return new Promise((ok, no) => {
    const done = r => r.error ? no(new Error({ denied: 'Konum izni verilmedi. Ayarlar > Uygulamalar > Ekibim > İzinler bölümünden konuma izin ver.', off: 'Telefonun konum servisi kapalı. Açıp tekrar dene.', timeout: 'Konum alınamadı. Açık bir yere çıkıp tekrar dene.' }[r.error] || 'Konum alınamadı.')) : ok(r);
    if (window.EkibimNative) {
      const id = 'l' + Date.now();
      locWait[id] = done;
      EkibimNative.getLocation(id);
      setTimeout(() => locWait[id] && window.__loc(id, { error: 'timeout' }), 30000);
    } else if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        p => ok({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy, mock: false }),
        e => done({ error: e.code === 1 ? 'denied' : 'timeout' }),
        { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
    } else done({ error: 'off' });
  });
}

/* ---------------- Aktivasyon akışı ---------------- */
function showOb(step) {
  $$('.ob').forEach(o => o.hidden = o.id !== 'ob-' + step);
  $('#main').hidden = !!step;
  if (step === 'phone') setTimeout(() => $('#phone').focus(), 50);
  if (step === 'code') setTimeout(() => $('#code').focus(), 50);
}
document.addEventListener('click', e => { const b = e.target.closest('[data-ob]'); if (b) showOb(b.dataset.ob); });

let resendAt = 0;
async function sendCode() {
  const btn = $('#sendCode'); btn.disabled = true; $('#phoneErr').textContent = '';
  try {
    const r = await api.sendCode($('#phone').value);
    $('#codeInfo').textContent = `${r.phone.replace(/^\+90(\d{3})(\d{3})(\d{2})(\d{2})$/, '0$1 $2 $3 $4')} numarasına gönderdik. ${r.hint}`;
    $('#code').value = ''; $('#codeErr').textContent = '';
    resendAt = Date.now() + 60000; showOb('code');
  } catch (e) { $('#phoneErr').textContent = e.message; }
  btn.disabled = false;
}
$('#sendCode').onclick = sendCode;
$('#phone').onkeydown = e => { if (e.key === 'Enter') sendCode(); };
$('#resend').onclick = () => {
  const s = Math.ceil((resendAt - Date.now()) / 1000);
  if (s > 0) { $('#codeErr').textContent = `Yeni kod için ${s} saniye bekle.`; return; }
  sendCode();
};
async function verify() {
  const btn = $('#verify'); btn.disabled = true; $('#codeErr').textContent = '';
  try { ME = await api.verifyCode($('#code').value); afterLogin(); }
  catch (e) { $('#codeErr').textContent = e.message; }
  btn.disabled = false;
}
$('#verify').onclick = verify;
$('#code').oninput = e => { e.target.value = e.target.value.replace(/\D/g, ''); if (e.target.value.length === 6) verify(); };
$('#consentBtn').onclick = async () => {
  if (!$('#consentChk').checked) { $('#consentErr').textContent = 'Devam etmek için onay kutusunu işaretle.'; return; }
  try { await api.saveConsent(); ME.consent = true; showOb('loc'); } catch (e) { $('#consentErr').textContent = e.message; }
};
$('#locBtn').onclick = async () => {
  const b = $('#locBtn'); b.disabled = true; b.textContent = 'Konum alınıyor…'; $('#locErr').textContent = '';
  try { await getLoc(); try { localStorage.setItem('ekibim-loc-ok', '1'); } catch (e) {} enterApp(); }
  catch (e) { $('#locErr').textContent = e.message; }
  b.disabled = false; b.textContent = 'Konum iznini ver';
};
function afterLogin() {
  if (!ME) return showOb('phone');
  if (!ME.consent) return showOb('consent');
  let locOk = false; try { locOk = localStorage.getItem('ekibim-loc-ok') === '1'; } catch (e) {}
  if (!locOk) return showOb('loc');
  enterApp();
}

/* ---------------- Ana uygulama ---------------- */
function enterApp() {
  showOb(null);
  const isAdm = ME.employee.role === 'admin';
  $$('.adm').forEach(x => x.hidden = !isAdm);
  $$('.staffonly').forEach(x => x.hidden = isAdm);
  $$('.demoonly').forEach(x => x.hidden = api.mode !== 'demo');
  const n = ME.employee.name || '';
  const h = new Date().getHours();
  $('#helloT').textContent = (h < 12 ? 'Günaydın' : h < 18 ? 'İyi günler' : 'İyi akşamlar') + (n ? ', ' + n.split(' ')[0] : '');
  $('#uName').textContent = n; $('#uIni').textContent = n.split(' ').map(w => w[0]).join('').slice(0, 2) || '–';
  $('#uSub').textContent = [ME.employee.department, isAdm ? 'Yönetici' : 'Personel'].filter(Boolean).join(' · ');
  go(location.hash.slice(1) || 'home');
}

function go(v) {
  if (!titles[v]) v = 'home';
  if (ME && ME.employee.role !== 'admin' && ['staff', 'approve', 'reports'].includes(v)) v = 'home';
  cur = v;
  $$('.view').forEach(x => x.classList.toggle('on', x.id === 'v-' + v));
  $$('.nav').forEach(n => n.dataset.go === v ? n.setAttribute('aria-current', 'page') : n.removeAttribute('aria-current'));
  $('#ttl').textContent = titles[v];
  $('#shell').classList.remove('open');
  try { if (location.hash.slice(1) !== v) history.replaceState(null, '', '#' + v); } catch (e) {}
  window.scrollTo(0, 0);
  render(v);
}
document.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (!b) return; go(b.dataset.go); if (b.dataset.new) openForm(); });
$('#menuBtn').onclick = () => $('#shell').classList.add('open');
$('#scrim').onclick = () => $('#shell').classList.remove('open');

function render(v) {
  const r = { home: rHome, staff: rStaff, approve: rApprove, reports: rReports, plan: rPlan, mine: rMine, user: rUser }[v];
  Promise.resolve(r && r()).catch(e => toast(e.message, true));
  rBadges();
}
async function rBadges() {
  try {
    const nt = await api.notifications(); const un = nt.filter(n => !n.read).length;
    $('#bellN').textContent = un; $('#bellN').hidden = !un;
    if (ME.employee.role === 'admin') {
      const n = (await api.pendingRequests()).length;
      $('#qWait').textContent = n; $('#qWait').hidden = !n; $('#navWait').textContent = n; $('#navWait').hidden = !n;
    }
  } catch (e) {}
}

/* Ana ekran */
function tick() {
  $('#clock').textContent = hm(Date.now());
  const last = punches[0];
  if (last && last.type === 'in') { const m = Math.floor((Date.now() - last.at) / 60000); $('#pSub').textContent = `${Math.floor(m / 60)} sa ${m % 60} dk çalıştın`; }
}
async function rHome() {
  punches = await api.myPunches();
  const isIn = punches[0] && punches[0].type === 'in';
  $('#punch').classList.toggle('in', !!isIn);
  $('#pLbl').textContent = isIn ? 'Çıkış yap' : 'Giriş yap';
  if (!isIn) $('#pSub').textContent = 'Dokun, konumun kontrol edilsin';
  $('#log').innerHTML = punches.length ? punches.slice(0, 8).map(p => `<li><span>${p.type === 'in' ? 'Giriş' : 'Çıkış'}${p.site ? ' · ' + esc(p.site) : ''}</span><span class="num">${new Date(p.at).toDateString() === new Date().toDateString() ? '' : new Date(p.at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }) + ' '}${hm(p.at)}</span></li>`).join('') : '<li class="mut">Henüz giriş yapmadın</li>';
  if (ME.employee.role === 'admin') {
    const st = await api.staff();
    $('#sIn').textContent = st.filter(s => s.status === 'in' || s.status === 'late').length;
    $('#sLate').textContent = st.filter(s => s.status === 'late').length;
    $('#sOff').textContent = st.filter(s => s.status === 'off').length;
  }
  const sites = await api.sites();
  if (!sites.length && !$('#wDot').className) $('#wTxt').textContent = api.mode === 'demo' ? 'İlk girişte iş yeri alanı bulunduğun yere kurulacak (deneme)' : 'Sana atanmış iş yeri alanı yok';
  tick();
}
function setWhere(state, text) { $('#wDot').className = state || ''; $('#wTxt').textContent = text; }
$('#punch').onclick = async () => {
  if (busy) return; busy = true;
  const b = $('#punch'); b.classList.add('busy'); $('#pSub').textContent = 'Konum alınıyor…';
  const type = punches[0] && punches[0].type === 'in' ? 'out' : 'in';
  try {
    const loc = await getLoc();
    $('#pSub').textContent = 'Kontrol ediliyor…';
    const r = await api.punch(type, loc);
    setWhere('ok', `İş yeri alanının içindesin${r.site ? ' · ' + r.site : ''}`);
    toast(r.note + (type === 'in' ? 'Giriş' : 'Çıkış') + ' kaydedildi · ' + hm(Date.now()));
  } catch (e) {
    setWhere('no', e.message);
    toast(e.message, true);
  }
  b.classList.remove('busy'); busy = false; rHome();
};

/* Personel */
let filt = 'all';
const filters = [['all', 'Tümü'], ['in', 'İş başında'], ['late', 'Geç kalan'], ['off', 'İzinli'], ['out', 'Gelmedi'], ['invited', 'Aktivasyon bekleyen']];
let staffCache = [];
async function rStaff() { staffCache = await api.staff(); drawStaff(); }
function drawStaff() {
  $('#fchips').innerHTML = filters.map(([k, l]) => `<button class="chip" data-f="${k}" aria-pressed="${filt === k}">${l}</button>`).join('');
  const q = $('#q').value.toLocaleLowerCase('tr');
  const rows = staffCache.filter(s => (filt === 'all' || s.status === filt) && (s.name + ' ' + s.department).toLocaleLowerCase('tr').includes(q));
  $('#staffList').innerHTML = rows.length ? rows.map((s, i) => {
    const ini = s.name.split(' ').map(w => w[0]).join('').slice(0, 2); const [t, c] = stTag[s.status] || ['–', 't-off'];
    return `<div class="row"><div class="av" style="background:${cols[i % cols.length]}">${esc(ini)}</div><div class="nm"><b>${esc(s.name)}</b><span>${esc(s.department)}${s.inTime ? ' · giriş ' + esc(s.inTime) : ''}</span></div><span class="tag ${c}">${t}</span></div>`;
  }).join('') : '<div class="empty">Eşleşen personel yok</div>';
}
$('#q').oninput = drawStaff;
$('#fchips').onclick = e => { const b = e.target.closest('[data-f]'); if (b) { filt = b.dataset.f; drawStaff(); } };

/* Onay */
async function rApprove() {
  const list = await api.pendingRequests();
  $('#apList').innerHTML = list.length ? list.map(r => `<div class="card req"><div class="top2"><div><b>${esc(r.who)}</b><div class="mut">${esc(r.type)} · ${fmtD(r.from)}${r.to !== r.from ? ' – ' + fmtD(r.to) : ''}</div></div><span class="tag t-wait">Bekliyor</span></div><p>${esc(r.note || 'Açıklama yok')}</p><div class="acts"><button class="btn no" data-ap="${esc(r.id)}" data-a="no">Reddet</button><button class="btn" data-ap="${esc(r.id)}" data-a="ok">Onayla</button></div></div>`).join('') : '<div class="card empty">Onay bekleyen talep kalmadı</div>';
}
$('#apList').onclick = async e => {
  const b = e.target.closest('[data-ap]'); if (!b) return; b.disabled = true;
  try { const ok = b.dataset.a === 'ok'; await api.decide(b.dataset.ap, ok); toast(ok ? 'Talep onaylandı' : 'Talep reddedildi'); } catch (er) { toast(er.message, true); }
  render('approve');
};

/* Raporlar (örnek) */
function bars(el, data, max, unit, acc) { el.innerHTML = data.map(([l, v]) => `<div class="br"><span>${esc(l)}</span><div class="tr"><div class="fl${acc ? ' a' : ''}" style="width:${Math.round(v / max * 100)}%"></div></div><span class="num">${v}${unit}</span></div>`).join(''); }
function rReports() {
  bars($('#weekBars'), [['Pazartesi', 412], ['Salı', 405], ['Çarşamba', 398], ['Perşembe', 420], ['Cuma', 388], ['Cumartesi', 164]], 440, ' sa');
  bars($('#lateBars'), [['Can Ö.', 5], ['Emre Y.', 3], ['Zeynep A.', 2], ['Selin A.', 1]], 6, '', true);
}

/* Plan (örnek) */
let wOff = 0;
const shifts = ['08:00 – 17:00', '08:00 – 17:00', '12:00 – 21:00', '08:00 – 17:00', '08:00 – 17:00', '09:00 – 13:00', null];
function rPlan() {
  const t = new Date(); t.setHours(0, 0, 0, 0); const mon = new Date(t); mon.setDate(t.getDate() - ((t.getDay() + 6) % 7) + wOff * 7);
  const end = new Date(mon); end.setDate(mon.getDate() + 6);
  const f = d => d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
  $('#wkT').textContent = `${f(mon)} – ${f(end)}`;
  $('#planList').innerHTML = shifts.map((s, i) => {
    const d = new Date(mon); d.setDate(mon.getDate() + i); const now = ymd(d) === ymd(t);
    return `<div class="day${now ? ' now' : ''}"><div class="d">${d.toLocaleDateString('tr-TR', { weekday: 'short' })}<small>${f(d)}</small></div><div>${s ? '<b>' + s + '</b>' : '<span class="mut">Hafta tatili</span>'}</div>${now ? '<span class="tag t-ok">Bugün</span>' : ''}</div>`;
  }).join('');
}
$('#pPrev').onclick = () => { wOff--; rPlan(); }; $('#pNext').onclick = () => { wOff++; rPlan(); };

/* Taleplerim */
function openForm() { $('#reqForm').hidden = false; const d = ymd(new Date()); if (!$('#fFrom').value) { $('#fFrom').value = d; $('#fTo').value = d; } }
$('#newBtn').onclick = openForm;
$('#fCancel').onclick = () => { $('#reqForm').hidden = true; $('#fErr').textContent = ''; };
$('#reqForm').onsubmit = async e => {
  e.preventDefault(); const from = $('#fFrom').value, to = $('#fTo').value || from;
  if (!from) { $('#fErr').textContent = 'Başlangıç tarihini seç'; return; }
  if (to < from) { $('#fErr').textContent = 'Bitiş, başlangıçtan önce olamaz'; return; }
  try {
    await api.createRequest({ type: $('#fType').value, from, to, note: $('#fNote').value.trim() });
    $('#fNote').value = ''; $('#fErr').textContent = ''; $('#reqForm').hidden = true; toast('Talebin yöneticine gönderildi'); rMine();
  } catch (er) { $('#fErr').textContent = er.message; }
};
async function rMine() {
  const list = await api.myRequests();
  $('#myList').innerHTML = list.length ? list.map(r => { const [t, c] = rqTag[r.status] || rqTag.wait; return `<div class="card req"><div class="top2"><div><b>${esc(r.type)}</b><div class="mut">${fmtD(r.from)}${r.to !== r.from ? ' – ' + fmtD(r.to) : ''}</div></div><span class="tag ${c}">${t}</span></div>${r.note ? `<p>${esc(r.note)}</p>` : ''}${r.status === 'wait' ? `<button class="btn ghost wide" data-del="${esc(r.id)}" style="margin-top:8px">Talebi geri çek</button>` : ''}</div>`; }).join('') : '<div class="card empty">Henüz talebin yok</div>';
}
$('#myList').onclick = async e => { const b = e.target.closest('[data-del]'); if (!b) return; try { await api.deleteRequest(b.dataset.del); toast('Talep geri çekildi'); } catch (er) { toast(er.message, true); } rMine(); };

/* Kullanıcı */
async function rUser() {
  const s = await api.sites();
  $('#uSite').textContent = s.length ? s.map(x => `${x.name} (${x.polygon.length} köşeli alan)`).join(', ') : (api.mode === 'demo' ? 'Henüz yok – ilk girişte bulunduğun yere kurulur.' : 'Atanmış alan yok. Yöneticine haber ver.');
}
$('#resetSite').onclick = async () => { await api.resetSite(); setWhere('', 'İş yeri alanı sıfırlandı. İlk girişte yeniden kurulacak.'); toast('Deneme alanı sıfırlandı'); rUser(); };
$('#logout').onclick = async () => { await api.signOut(); ME = null; try { localStorage.removeItem('ekibim-loc-ok'); } catch (e) {} showOb('welcome'); };
$('#reset').onclick = async () => { await api.reset(); ME = null; try { localStorage.removeItem('ekibim-loc-ok'); } catch (e) {} showOb('welcome'); toast('Deneme verileri sıfırlandı'); };

/* Bildirimler */
$('#bellBtn').onclick = async () => {
  const nt = await api.notifications();
  $('#nList').innerHTML = nt.length ? nt.map(n => `<li><span>${esc(n.text)}</span><span class="num mut">${n.at ? hm(n.at) : ''}</span></li>`).join('') : '<li class="mut">Bildirim yok</li>';
  $('#notif').classList.add('on'); await api.markRead(); rBadges();
};
$('#nClose').onclick = () => $('#notif').classList.remove('on');
$('#notif').onclick = e => { if (e.target.id === 'notif') e.currentTarget.classList.remove('on'); };

/* Geri tuşu (Android) */
window.onAndroidBack = () => {
  if ($('#notif').classList.contains('on')) { $('#notif').classList.remove('on'); return true; }
  if ($('#shell').classList.contains('open')) { $('#shell').classList.remove('open'); return true; }
  if (!$('#main').hidden && cur !== 'home') { go('home'); return true; }
  const ob = [...$$('.ob')].find(o => !o.hidden);
  if (ob && ob.id === 'ob-code') { showOb('phone'); return true; }
  if (ob && ob.id === 'ob-phone') { showOb('welcome'); return true; }
  return false;
};
addEventListener('keydown', e => { if (e.key === 'Escape') window.onAndroidBack(); });

/* Başlangıç */
$('#demoBar').hidden = api.mode !== 'demo';
$('#today').textContent = new Date().toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });
setInterval(tick, 15000);
api.init().then(s => { ME = s; if (ME) afterLogin(); else showOb('welcome'); })
  .catch(e => { showOb('welcome'); toast(e.message, true); });
}
