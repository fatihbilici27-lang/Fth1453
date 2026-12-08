/* Bulut eşitleme: Claude içindeki sürümde, aynı hesapla açılan telefon ve bilgisayar arasında.
   Veriler kişinin özel alanında (data/users/<id>) durur; başka kimse göremez. */
{
const SK=window.SK,{S,$}=SK,KEY="soket-hesabi-v2",LIM=240000;
let mute=false,C=null,ready=false,lastKey=null,pushed={},timer=null,writing=false,again=false,latest=null,unsub=null;
const st=t=>{const e=$("syncst");if(e)e.textContent=t};
const saat=()=>new Date().toLocaleTimeString("tr-TR",{hour:"2-digit",minute:"2-digit"});
function content(){const o={...S};delete o.ts;delete o.arsiv;o.tk={...S.tk};delete o.tk.logo;delete o.tk.kase;return JSON.stringify(o)}
const img=v=>v&&v.length<LIM?v:"";
function docs(){const d={durum:{ts:S.ts||0,v:content()},logo:{v:img(S.tk.logo)},kase:{v:img(S.tk.kase)}};
  (S.arsiv||[]).forEach(a=>{const s=JSON.stringify(a);if(s.length<LIM)d["a_"+a.id]={v:s}});return d}
const keyNow=()=>content()+"|"+JSON.stringify((S.arsiv||[]).map(a=>[a.id,a.durum]))+"|"+(S.tk.logo||"").length+"|"+(S.tk.kase||"").length;

async function push(){if(!ready||!C)return;if(writing){again=true;return}writing=true;
  try{const D=docs();for(const k in D){const s=JSON.stringify(D[k]);if(pushed[k]!==s){await C.doc(k).set(D[k]);pushed[k]=s}}
    for(const k of Object.keys(pushed)){if(!D[k]){await C.doc(k).delete();delete pushed[k]}}
    st("Bulutla eşitlendi · "+saat())}
  catch(e){st(e&&e.code==="quota_exceeded"?"Bulut alanı doldu; arşivden eski teklifleri silin.":"Eşitlenemedi; bir sonraki değişiklikte tekrar denenecek.")}
  writing=false;if(again){again=false;schedule()}}
function schedule(){clearTimeout(timer);timer=setTimeout(push,1500)}
function dirty(){if(!ready||mute)return;const k=keyNow();if(k===lastKey)return;lastKey=k;S.ts=Date.now();
  try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}st("Değişiklik buluta gönderiliyor…");schedule()}

function remoteArch(R){return Object.keys(R).filter(k=>k.startsWith("a_")).map(k=>{try{return JSON.parse(R[k].v)}catch(e){return null}}).filter(Boolean)}
function mergeArch(list,extra){const ids=new Set(list.map(a=>a.id));return list.concat(extra.filter(a=>!ids.has(a.id))).sort((a,b)=>b.id-a.id)}
function takeRemote(R){let o=null;try{o=JSON.parse(R.durum.v)}catch(e){}if(!o||!Array.isArray(o.projects))return false;
  o.ts=R.durum.ts||0;o.tk=o.tk||{};if(R.logo&&R.logo.v)o.tk.logo=R.logo.v;else if(S.tk&&S.tk.logo&&!(R.logo))o.tk.logo=S.tk.logo;
  if(R.kase&&R.kase.v)o.tk.kase=R.kase.v;else if(S.tk&&S.tk.kase&&!(R.kase))o.tk.kase=S.tk.kase;
  o.arsiv=mergeArch(remoteArch(R),S.arsiv||[]);
  Object.keys(S).forEach(k=>delete S[k]);Object.assign(S,o);try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}
  mute=true;try{SK.rerender()}finally{mute=false}return true}
function first(R){const rts=R.durum?(R.durum.ts||0):0,lts=S.ts||0;
  Object.keys(R).forEach(k=>pushed[k]=JSON.stringify(R[k]));
  if(R.durum&&rts>lts){takeRemote(R);st("Buluttaki son kayıt yüklendi · "+saat())}
  else{S.arsiv=mergeArch(S.arsiv||[],remoteArch(R));if(!S.ts)S.ts=Date.now()}
  ready=true;lastKey=keyNow();schedule()}
function bar(show){let b=$("syncbar");if(!show){if(b)b.remove();return}
  if(!b){b=document.createElement("div");b.id="syncbar";b.setAttribute("role","status");
    b.style.cssText="position:fixed;left:12px;right:12px;top:12px;z-index:20;background:#121211;color:#ffe600;border-radius:12px;padding:10px 12px;display:flex;gap:10px;align-items:center;justify-content:space-between;font-weight:700;box-shadow:0 6px 20px rgba(0,0,0,.25)";
    b.innerHTML=`<span>Diğer cihazınızda daha yeni bir kayıt var.</span><button style="height:40px;border:0;border-radius:9px;background:#ffe600;color:#121211;font-weight:800;padding:0 14px;cursor:pointer">Getir</button>`;
    b.querySelector("button").onclick=()=>{if(latest&&takeRemote(latest)){Object.keys(latest).forEach(k=>pushed[k]=JSON.stringify(latest[k]));lastKey=keyNow();st("Diğer cihazdaki kayıt yüklendi · "+saat())}bar(false)};
    document.body.appendChild(b)}}

async function init(){if(window.AndroidBridge||window.desktopBridge){st("");return}
  if(!(window.claude&&window.claude.use)){st("");return}
  st("Bulut eşitleme bağlanıyor…");let got=false;const to=setTimeout(()=>{if(!got)st("Buluta henüz ulaşılamadı; bilgiler bu cihazda saklanıyor.")},10000);
  let db=null,uid=null;try{db=await window.claude.use("db");const u=await window.claude.use("user");uid=u?await u.id():null}catch(e){}
  if(!db||!uid){clearTimeout(to);st("Bulut eşitleme kapalı: Claude hesabıyla açılmadı.");return}
  C=db.collection("data/users/"+uid);
  unsub=C.onSnapshot(qs=>{if(qs.metadata&&qs.metadata.fromCache)return;got=true;clearTimeout(to);
      const R={};qs.docs.forEach(d=>{const x=d.data();if(x)R[d.id]=x});
      if(!ready){first(R);return}
      latest=R;if(R.durum&&(R.durum.ts||0)>(S.ts||0)&&!writing)bar(true)},
    e=>{clearTimeout(to);st(e&&e.code==="revoked"?"Bulut eşitleme bu oturumda kapandı.":"Bulut eşitleme kullanılamıyor; bilgiler bu cihazda saklanıyor.")});
}
window.SKSYNC={dirty};
init();
}
