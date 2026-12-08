/* Toplam maliyet, kâr, birleşik teklif, sipariş listesi, arşiv, yedek ve Excel */
{
const SK=window.SK,M=window.SKMOD,{S,$,nf,tl,esc,num,sv,save,KG,GN,gsum,deliver,deliverFile}=SK;
if(!S.top)S.top={soket:true,liste:"A",lento:true,karatas:true,perde:true};
const DURUM=["Hazırlandı","Gönderildi","Onaylandı","Reddedildi"];
const today=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};

/* Bölümler */
function parts(){const o=[],t=S.top;
  if(t.soket){const p=SK.P(),X=SK.proj(p,t.liste);o.push({k:"soket",ad:"Soket · "+p.name,rows:SK.projRows(X),X})}
  if(t.lento){let rows=[];S.L.items.forEach(it=>{if(it.boy>0)rows=rows.concat(M.lcalc(it).rows.map(r=>[it.ad+" · "+r[0],r[1],r[2],r[3],r[4]]))});o.push({k:"lento",ad:"Lento / kiriş",rows})}
  if(t.karatas)o.push({k:"karatas",ad:"Karataş duvar",rows:M.kcalc().rows});
  if(t.perde)o.push({k:"perde",ad:"Perde duvar",rows:M.pcalc().rows});
  o.forEach(x=>{x.m=gsum(x.rows,"m");x.i=gsum(x.rows,"i");x.d=gsum(x.rows,"d");x.tot=x.m+x.i+x.d});return o}
function totals(){const P=parts(),m=P.reduce((a,x)=>a+x.m,0),i=P.reduce((a,x)=>a+x.i,0),d=P.reduce((a,x)=>a+x.d,0),mal=m+i+d,
  gg=mal*(S.kar.gg||0)/100,kar=(mal+gg)*(S.kar.kar||0)/100,tek=mal+gg+kar,kdv=tek*(S.tk.kdv||0)/100;return {P,m,i,d,mal,gg,kar,tek,kdv,top:tek+kdv}}

/* Sipariş listesi */
function siparis(){const t=S.top,dem={},bet=[];let cim=0,kum=0,mil=0,pdem=0;
  const add=(c,kg)=>{if(kg>0)dem[c]=(dem[c]||0)+kg};
  if(t.soket){const p=SK.P();let b=0;p.types.forEach(x=>{add(12,x.q12*x.n);add(14,x.q14*x.n);add(16,x.q16*x.n);b+=x.beton*x.n});if(b)bet.push(["Soket",b])}
  if(t.lento){let b=0;S.L.items.forEach(it=>{const c=M.lcalc(it);add(it.ec,c.eKg);add(it.dc,c.dKg);b+=c.V});if(b)bet.push(["Lento / kiriş",b])}
  if(t.karatas){const k=M.kcalc(),c=S.K.kt.k;cim+=k.V*c.cim;kum+=k.V*c.kum;mil+=k.V*c.mil;if(k.V*c.bet)bet.push(["Karataş duvar",k.V*c.bet])}
  if(t.perde){const q=M.pcalc();pdem+=q.dkg;if(q.V)bet.push(["Perde duvar",q.V])}
  const rows=[];Object.keys(dem).sort((a,b)=>a-b).forEach(c=>{const kg=dem[c];rows.push({ad:"İnşaat demiri Ø"+c,mik:kg,br:"kg",not:nf(kg/1000,2)+" ton · "+nf(Math.ceil(kg/((KG[c]||1)*12)),0)+" adet 12 m çubuk"})});
  if(pdem)rows.push({ad:"Perde duvar demiri (çap belirtilmemiş)",mik:pdem,br:"kg",not:nf(pdem/1000,2)+" ton"});
  const bt=bet.reduce((a,x)=>a+x[1],0);if(bt)rows.push({ad:"Hazır beton",mik:bt,br:"m³",not:bet.map(x=>x[0]+" "+nf(x[1])).join(" · ")});
  if(cim)rows.push({ad:"Çimento",mik:Math.ceil(cim),br:"torba",not:"karataş duvar"});
  if(kum)rows.push({ad:"Kum 0-5",mik:kum,br:"br",not:"karataş duvar"});
  if(mil)rows.push({ad:"Mil kum",mik:mil,br:"br",not:"karataş duvar"});
  return rows}
const sipText=()=>{const R=siparis(),T=S.tk;return ["Malzeme sipariş listesi"+(T.is?" — "+T.is:""),"Tarih: "+new Date().toLocaleDateString("tr-TR"),"",...R.map(r=>`• ${r.ad}: ${nf(r.mik,r.br==="torba"?0:2)} ${r.br}${r.not?" ("+r.not+")":""}`),"",T.firma?T.firma+(T.tel?" · "+T.tel:""):""].join("\n").trim()};

/* Görünüm */
const chk=(k,lab)=>`<label class="chk"><input type="checkbox" data-top="${k}"${S.top[k]?" checked":""}>${lab}</label>`;
const tk=(k,lab,o={})=>o.area?`<label class="f" style="grid-column:1/-1">${lab}<textarea data-tk="${k}" style="width:100%;min-height:90px;border:1px solid var(--line);border-radius:10px;padding:10px;font:inherit;font-size:16px;background:var(--in)">${esc(S.tk[k]||"")}</textarea></label>`
  :`<label class="f"${o.w?' style="grid-column:span 2"':""}>${lab}<input ${o.n?'inputmode="decimal"':'class="t"'} data-tk="${k}" ${o.n?"data-n=\"1\"":""} value="${esc(o.n?sv(S.tk[k]||0):(S.tk[k]||""))}"></label>`;
function imgBox(k,lab){const v=S.tk[k];return `<div class="f"><span>${lab}</span><div class="imgb">${v?`<img src="${v}" alt="${lab}">`:`<span class="note">Yok</span>`}</div>
  <div class="row" style="margin-top:6px"><label class="btn" style="display:inline-flex;align-items:center">Seç<input type="file" accept="image/*" data-img="${k}" hidden></label>${v?`<button class="btn d" data-imgdel="${k}">Kaldır</button>`:""}</div></div>`}
function render(){const p=SK.P();
  $("m-toplam").innerHTML=`<style>
  .jl{display:flex;gap:8px;overflow-x:auto;padding-bottom:4px;margin-bottom:12px}.jl a{flex:none;padding:8px 12px;border-radius:999px;background:var(--con);color:var(--ink);text-decoration:none;font-weight:700;font-size:14px}
  .imgb{height:90px;border:1px dashed var(--line);border-radius:10px;display:flex;align-items:center;justify-content:center;background:#fff;margin-top:4px;overflow:hidden}.imgb img{max-height:84px;max-width:100%}
  .ar{border-bottom:1px solid var(--line);padding:10px 0}.ar:last-child{border:0}.ar b{display:block}.ar .meta{font-size:13px;color:var(--mute)}
  .ar select{height:40px;font-size:14px}.wa{display:inline-flex;align-items:center;height:44px;padding:0 14px;border-radius:10px;background:#1f8f4e;color:#fff;font-weight:700;text-decoration:none}
  </style>
  <h2>Toplam maliyet</h2><p class="lead">Soket, lento ve karataş/perde hesaplarını tek işte toplar. Kâr ekler, tek teklif PDF'i, sipariş listesi ve Excel dosyası üretir.</p>
  <nav class="jl"><a href="#t-ozet">Özet</a><a href="#t-kar">Kâr</a><a href="#t-firma">Firma ve PDF</a><a href="#t-sip">Sipariş listesi</a><a href="#t-ars">Arşiv</a><a href="#t-yed">Yedek ve Excel</a></nav>
  <div class="card" id="t-ozet"><h3 class="gh">Hangi hesaplar dahil?</h3>
    ${chk("soket","Soket — "+esc(p.name))}<label class="f" style="margin:0 0 8px 32px">Soket fiyat listesi<select data-top="liste"><option value="A"${S.top.liste==="A"?" selected":""}>Soket fiyatları</option><option value="B"${S.top.liste==="B"?" selected":""}>Genel toplam fiyatları</option></select></label>
    ${chk("lento","Lento / kiriş")}${chk("karatas","Karataş duvar")}${chk("perde","Perde duvar")}
    <p class="note">Soket projesini Soket bölümünün üstündeki proje menüsünden seçersiniz.</p>
    <div style="margin-top:10px" id="t-tab"></div></div>
  <div class="card" id="t-kar"><h3 class="gh">Genel gider ve kâr</h3>
    <div class="grid"><label class="f">Genel gider (%)<input inputmode="decimal" data-kar="gg" value="${sv(S.kar.gg||0)}"></label><label class="f">Kâr (%)<input inputmode="decimal" data-kar="kar" value="${sv(S.kar.kar||0)}"></label>${tk("kdv","KDV (%)",{n:1})}</div>
    <div class="sum" id="t-kars" style="margin-top:12px"></div>
    <p class="note">Teklif PDF'lerinde birim fiyatlar bu oranlar eklenmiş olarak yazılır, müşteri kârı ayrıca görmez. Analiz PDF'inde maliyet ve kâr ayrı görünür. Oranlar soket, lento ve karataş tekliflerinin hepsinde geçerlidir.</p></div>
  <div class="card" id="t-firma"><h3 class="gh">Firma ve teklif bilgileri</h3>
    <div class="grid">${tk("firma","Firma adı",{w:1})}${tk("tel","Telefon")}${tk("musteri","Sayın (müşteri)",{w:1})}${tk("no","Belge no")}${tk("is","İş / proje adı",{w:1})}${tk("gun","Geçerlilik (gün)",{n:1})}${tk("not","Notlar ve şartlar",{area:1})}</div>
    <div class="grid" style="margin-top:12px">${imgBox("logo","Firma logosu")}${imgBox("kase","Kaşe / imza")}</div>
    <p class="note">Logo PDF'in sol üstüne, kaşe "Teklif veren" imza yerine basılır. Teklif PDF'i oluşturunca belge no kendiliğinden bir artar.</p>
    <div class="row"><button class="btn y" data-tp="teklif">Toplam teklif PDF'i</button><button class="btn" data-tp="analiz">Toplam analiz PDF'i</button></div><p class="note" id="t-pmsg" role="status"></p></div>
  <div class="card" id="t-sip"><h3 class="gh">Malzeme sipariş listesi</h3><div id="t-sipl"></div>
    <div class="row"><button class="btn y" id="t-sippdf">Sipariş PDF'i</button><button class="btn" id="t-sipcp">Metni kopyala</button><a class="wa" id="t-wa" target="_blank" rel="noopener">WhatsApp'ta gönder</a></div><p class="note" id="t-smsg" role="status"></p></div>
  <div class="card" id="t-ars"><h3 class="gh">Teklif arşivi</h3><div id="t-arsl"></div></div>
  <div class="card" id="t-yed"><h3 class="gh">Yedekleme ve Excel</h3>
    <p class="note" style="margin-top:0">Bütün projeler, fiyatlar, ölçüler ve arşiv tek dosyaya kaydedilir. Telefon değiştirince ya da başka cihazda aynı dosyayı geri yükleyin.</p>
    <div class="row"><button class="btn y" id="t-bak">Yedek al</button><label class="btn" style="display:inline-flex;align-items:center">Yedekten geri yükle<input type="file" id="t-res" hidden></label><button class="btn" id="t-xls">Excel'e aktar (.xlsx)</button></div>
    <p class="note" id="t-ymsg" role="status"></p></div>`;
  calc()}

function calc(){const t=totals(),e=$("t-tab");if(!e)return t;
  e.innerHTML=`<table><thead><tr><th>Bölüm</th><th>Maliyet</th></tr></thead><tbody>`+t.P.map(x=>`<tr><td>${esc(x.ad)}<small class="sm">Malzeme ${tl(x.m)} · İşçilik ${tl(x.i)}${x.d?" · Diğer "+tl(x.d):""}</small></td><td class="num">${tl(x.tot)}</td></tr>`).join("")+
   `<tr class="st"><td>Malzeme toplamı</td><td class="num">${tl(t.m)}</td></tr><tr class="st"><td>İşçilik toplamı</td><td class="num">${tl(t.i)}</td></tr>${t.d?`<tr class="st"><td>Diğer giderler</td><td class="num">${tl(t.d)}</td></tr>`:""}</tbody>
   <tfoot><tr><td>Toplam maliyet</td><td class="num">${tl(t.mal)}</td></tr></tfoot></table>`;
  $("t-kars").innerHTML=`<span>Maliyet</span><b class="num">${tl(t.mal)}</b><span>Genel gider %${nf(S.kar.gg||0,0)}</span><b class="num">${tl(t.gg)}</b><span>Kâr %${nf(S.kar.kar||0,0)}</span><b class="num">${tl(t.kar)}</b>`+
   `<span>Teklif bedeli (KDV hariç)</span><b class="num">${tl(t.tek)}</b><span>KDV %${nf(S.tk.kdv||0,0)}</span><b class="num">${tl(t.kdv)}</b><span class="t">KDV dahil teklif</span><b class="t num">${tl(t.top)}</b>`;
  const R=siparis();$("t-sipl").innerHTML=R.length?`<table><thead><tr><th>Malzeme</th><th>Miktar</th></tr></thead><tbody>`+R.map(r=>`<tr><td>${esc(r.ad)}<small class="sm">${esc(r.not||"")}</small></td><td class="num">${nf(r.mik,r.br==="torba"?0:2)} ${r.br}</td></tr>`).join("")+`</tbody></table>`:`<p class="note">Dahil edilen hesaplarda malzeme yok. Soket adetlerini girin ya da lento/karataş ölçülerini doldurun.</p>`;
  $("t-wa").href="https://wa.me/?text="+encodeURIComponent(sipText());
  $("t-arsl").innerHTML=S.arsiv.length?S.arsiv.map((a,i)=>`<div class="ar" data-a="${i}"><b>${esc(a.no)} · ${a.tur==="teklif"?"Teklif":"Analiz"} · ${tl(a.tutar)}</b>
     <div class="meta">${esc(a.tarih)} · ${esc(a.kapsam)}${a.musteri?" · "+esc(a.musteri):""}</div>
     <div class="row" style="margin-top:6px"><select data-ad="${i}" aria-label="Durum">${DURUM.map(d=>`<option${d===a.durum?" selected":""}>${d}</option>`).join("")}</select>
     <button class="btn" data-aopen="${i}">Aç / revize et</button><button class="btn d" data-adel="${i}">Sil</button></div></div>`).join(""):`<p class="note">Henüz teklif yok. Bir teklif ya da analiz PDF'i oluşturduğunuzda buraya kaydedilir.</p>`;
  return t}

/* Üst alan */
function hero(){const t=totals(),R=siparis(),kg=R.filter(r=>r.br==="kg").reduce((a,r)=>a+r.mik,0),bt=(R.find(r=>r.ad==="Hazır beton")||{mik:0}).mik,mk=SK.fac()!==1;
  $("bigl").textContent=mk?"Teklif bedeli (KDV hariç)":"Toplam maliyet";$("bigv").textContent=tl(mk?t.tek:t.mal);
  $("bigs").textContent=mk?"Maliyet "+tl(t.mal)+" · kâr "+tl(t.gg+t.kar):t.P.length+" bölüm dahil";
  $("c1").textContent=nf(bt)+" m³ beton";$("c2").textContent=nf(kg,0)+" kg demir";$("c3").textContent="KDV dahil "+tl(t.top);
  const mx=Math.max(1,...t.P.map(x=>x.tot));let g="";t.P.forEach((x,i)=>{const y=14+i*44,w=Math.max(2,190*x.tot/mx);
    g+=`<text x="10" y="${y+12}" style="font-size:13px">${esc(x.ad.split(" · ")[0])}</text><rect x="10" y="${y+18}" width="${w}" height="14" fill="#121211"/><rect x="10" y="${y+18}" width="${w*(x.tot?x.m/x.tot:0)}" height="14" fill="#8a8a84"/>`});
  $("svH").setAttribute("viewBox","0 0 220 "+Math.max(60,t.P.length*44+20));$("svH").innerHTML=g}

/* Olaylar */
const host=$("m-toplam");
host.addEventListener("input",e=>{const el=e.target,d=el.dataset;
  if(d.top!==undefined){S.top[d.top]=el.type==="checkbox"?el.checked:el.value}
  else if(d.kar){S.kar[d.kar]=num(el.value)}
  else if(d.tk){S.tk[d.tk]=d.n?num(el.value):el.value}
  else if(d.ad!==undefined){S.arsiv[+d.ad].durum=el.value}
  else return;save();calc();hero();SK.fitBig()});
host.addEventListener("change",async e=>{const el=e.target;
  if(el.dataset.img){const f=el.files&&el.files[0];if(!f)return;S.tk[el.dataset.img]=await shrink(f,400);save();render();hero()}
  else if(el.id==="t-res"){const f=el.files&&el.files[0];if(f)restore(await f.text());el.value=""}});
host.addEventListener("click",async e=>{const b=e.target.closest("button");if(!b)return;const d=b.dataset;
  if(d.imgdel){delete S.tk[d.imgdel];save();render()}
  else if(d.tp)await topPdf(d.tp,b);
  else if(b.id==="t-sippdf")await sipPdf(b);
  else if(b.id==="t-sipcp"){$("t-smsg").textContent=await copy(sipText())?"Liste panoya kopyalandı.":"Kopyalanamadı; WhatsApp düğmesini kullanın."}
  else if(d.adel!==undefined){if(b.dataset.c!=="1"){b.dataset.c="1";b.textContent="Emin misiniz?";return}S.arsiv.splice(+d.adel,1);save();calc()}
  else if(d.aopen!==undefined){if(b.dataset.c!=="1"){b.dataset.c="1";b.textContent="Şu anki bilgilerin yerine yüklenecek. Tekrar dokunun";return}openArch(+d.aopen)}
  else if(b.id==="t-bak"){const n="Soket Hesabi yedek "+today()+".json";$("t-ymsg").textContent=await deliverFile(JSON.stringify({app:"soket-hesabi",v:1,tarih:new Date().toISOString(),data:S}),n,"application/json")}
  else if(b.id==="t-xls")await xls(b)});

function shrink(file,max){return new Promise(res=>{const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const k=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement("canvas");
  c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext("2d").drawImage(im,0,0,c.width,c.height);res(c.toDataURL("image/png"))};im.onerror=()=>res(null);im.src=r.result};r.readAsDataURL(file)})}
async function copy(t){try{await navigator.clipboard.writeText(t);return true}catch(e){}
  try{const a=document.createElement("textarea");a.value=t;a.style.position="fixed";a.style.opacity="0";document.body.appendChild(a);a.select();const ok=document.execCommand("copy");a.remove();return ok}catch(e){return false}}
function persist(obj){try{localStorage.setItem("soket-hesabi-v2",JSON.stringify(obj));return true}catch(e){return false}}
function restore(txt){const m=$("t-ymsg");let o;try{o=JSON.parse(txt)}catch(e){m.textContent="Dosya okunamadı. Soket Hesabı yedek dosyası (.json) seçin.";return}
  const d=o&&o.data;if(!d||!Array.isArray(d.projects)){m.textContent="Bu dosya bir Soket Hesabı yedeği değil.";return}
  if(!persist(d)){m.textContent="Bu ortamda geri yükleme yapılamıyor (kayıt alanı kapalı).";return}m.textContent="Yedek yüklendi, uygulama yenileniyor…";setTimeout(()=>location.reload(),400)}
function openArch(i){const a=S.arsiv[i],sn=JSON.parse(JSON.stringify(a.snap)),n=S.arsiv.filter(x=>String(x.no).startsWith(a.no+"-R")).length+1;
  const o={...S,...sn,tk:{...sn.tk,logo:S.tk.logo,kase:S.tk.kase,no:a.no+"-R"+n},arsiv:S.arsiv};
  if(!persist(o)){Object.assign(S,o);save()}location.reload()}

/* PDF'ler */
async function topPdf(tur,btn){const msg=$("t-pmsg");btn.disabled=true;msg.textContent="PDF hazırlanıyor…";
  try{const teklif=tur==="teklif",t=totals();if(!t.P.length)throw new Error("Hiçbir bölüm dahil değil");
    const title=teklif?"FİYAT TEKLİFİ":"METRAJ ANALİZİ",konu=t.P.map(x=>x.ad.split(" · ")[0]).join(", "),c=SK.pdfNew(title,"Toplam"),{doc,at,M:Mg,T}=c,fk=teklif?SK.fac():1,ft=v=>tl(v*fk);
    c.kv("Sayın",T.musteri);c.kv("İş",T.is||"Toplam iş");c.kv("Kapsam",konu);if(teklif&&T.gun)c.kv("Geçerlilik",T.gun+" gün");c.y+=3;
    c.H("Özet");at({startY:c.y,margin:{left:Mg,right:Mg},styles:c.bs,headStyles:c.th,theme:"grid",head:[["Bölüm","Malzeme","İşçilik","Diğer","Toplam"]],
      body:t.P.map(x=>[x.ad,ft(x.m),ft(x.i),x.d?ft(x.d):"–",ft(x.tot)]),columnStyles:{1:{halign:"right"},2:{halign:"right"},3:{halign:"right"},4:{halign:"right"}}});c.y=doc.lastAutoTable.finalY+9;
    for(const x of t.P){if(!x.rows.length)continue;c.H(x.ad,40);const body=[];
      ["m","i","d"].filter(g=>x.rows.some(r=>r[4]===g)).forEach(g=>{body.push([{content:GN[g],colSpan:5,styles:{fillColor:[255,230,0],fontStyle:"bold"}}]);
        x.rows.filter(r=>r[4]===g).forEach(r=>body.push([r[0],nf(r[1]),r[2],ft(r[3]),ft(r[1]*r[3])]));
        body.push([{content:GN[g]+" toplamı",colSpan:4,styles:{fontStyle:"bold"}},{content:ft(gsum(x.rows,g)),styles:{fontStyle:"bold",halign:"right"}}])});
      at({startY:c.y,margin:{left:Mg,right:Mg},styles:c.bs,headStyles:c.th,theme:"grid",head:[["Kalem","Miktar","Birim","Birim fiyat","Tutar"]],body,columnStyles:{1:{halign:"right"},3:{halign:"right"},4:{halign:"right"}}});c.y=doc.lastAutoTable.finalY+8}
    const rows=teklif?[["Malzeme toplamı",ft(t.m)],["İşçilik toplamı",ft(t.i)]].concat(t.d?[["Diğer giderler",ft(t.d)]]:[],[["Ara toplam",tl(t.tek)]],T.kdv?[["KDV %"+nf(T.kdv,0),tl(t.kdv)]]:[],[["GENEL TOPLAM",tl(t.top)]])
      :[["Malzeme toplamı",tl(t.m)],["İşçilik toplamı",tl(t.i)]].concat(t.d?[["Diğer giderler",tl(t.d)]]:[],[["Toplam maliyet",tl(t.mal)],["Genel gider %"+nf(S.kar.gg||0,0),tl(t.gg)],["Kâr %"+nf(S.kar.kar||0,0),tl(t.kar)],["Teklif bedeli (KDV hariç)",tl(t.tek)]],T.kdv?[["KDV %"+nf(T.kdv,0),tl(t.kdv)]]:[],[["KDV DAHİL TEKLİF",tl(t.top)]]);
    c.tot(rows);const ab=SK.pdfTail(c,teklif),nm=((teklif?"Teklif ":"Analiz ")+T.no+" Toplam "+(T.is||"")).replace(/[^\p{L}\p{N} _-]/gu,"").replace(/\s+/g," ").trim()+".pdf";
    msg.textContent=await deliver(ab,nm);SK.archiveAdd(tur,"Toplam: "+konu,teklif?t.top:t.top);calc()}catch(e){msg.textContent="PDF oluşturulamadı: "+(e&&e.message||e)}btn.disabled=false}
async function sipPdf(btn){const msg=$("t-smsg");btn.disabled=true;
  try{const R=siparis();if(!R.length)throw new Error("Listede malzeme yok");const c=SK.pdfNew("SİPARİŞ LİSTESİ","Malzeme"),{doc,at,M:Mg,T}=c;
    c.kv("İş",T.is||"");c.kv("Kapsam",parts().map(x=>x.ad.split(" · ")[0]).join(", "));c.y+=3;
    at({startY:c.y,margin:{left:Mg,right:Mg},styles:c.bs,headStyles:c.th,theme:"grid",head:[["Malzeme","Miktar","Birim","Açıklama"]],
      body:R.map(r=>[r.ad,nf(r.mik,r.br==="torba"?0:2),r.br,r.not||""]),columnStyles:{1:{halign:"right"}}});c.y=doc.lastAutoTable.finalY+9;
    const svT=T.not;T.not="";const ab=SK.pdfTail(c,false);T.not=svT;
    msg.textContent=await deliver(ab,("Siparis listesi "+today()+" "+(T.is||"")).replace(/[^\p{L}\p{N} _-]/gu,"").trim()+".pdf")}catch(e){msg.textContent="PDF oluşturulamadı: "+(e&&e.message||e)}btn.disabled=false}

/* Excel */
async function xls(btn){const msg=$("t-ymsg");btn.disabled=true;
  try{const X=window.XLSX;if(!X)throw new Error("Excel modülü yüklenemedi");const t=totals(),wb=X.utils.book_new(),r2=v=>Math.round(v*100)/100;
    const oz=[["Bölüm","Malzeme (TL)","İşçilik (TL)","Diğer (TL)","Toplam (TL)"],...t.P.map(x=>[x.ad,r2(x.m),r2(x.i),r2(x.d),r2(x.tot)]),["Toplam maliyet",r2(t.m),r2(t.i),r2(t.d),r2(t.mal)],[],
      ["Genel gider %",S.kar.gg||0,"","",r2(t.gg)],["Kâr %",S.kar.kar||0,"","",r2(t.kar)],["Teklif bedeli (KDV hariç)","","","",r2(t.tek)],["KDV %",S.tk.kdv||0,"","",r2(t.kdv)],["KDV dahil teklif","","","",r2(t.top)]];
    const ws=X.utils.aoa_to_sheet(oz);ws["!cols"]=[{wch:34},{wch:16},{wch:16},{wch:14},{wch:16}];X.utils.book_append_sheet(wb,ws,"Özet");
    t.P.forEach(x=>{const a=[["Grup","Kalem","Miktar","Birim","Birim fiyat (TL)","Tutar (TL)"],...x.rows.map(r=>[GN[r[4]],r[0],r2(r[1]),r[2],r2(r[3]),r2(r[1]*r[3])]),["","Toplam","","","",r2(x.tot)]];
      const w=X.utils.aoa_to_sheet(a);w["!cols"]=[{wch:14},{wch:36},{wch:12},{wch:8},{wch:16},{wch:16}];X.utils.book_append_sheet(wb,w,x.ad.split(" · ")[0].replace(/[\\/?*[\]:]/g,"-").slice(0,31))});
    const R=siparis(),ws2=X.utils.aoa_to_sheet([["Malzeme","Miktar","Birim","Açıklama"],...R.map(r=>[r.ad,r2(r.mik),r.br,r.not||""])]);ws2["!cols"]=[{wch:36},{wch:12},{wch:8},{wch:50}];X.utils.book_append_sheet(wb,ws2,"Sipariş listesi");
    const out=X.write(wb,{bookType:"xlsx",type:"array"});
    msg.textContent=await deliverFile(out instanceof ArrayBuffer?out:out.buffer,("Soket Hesabi "+(S.tk.is||"maliyet")+" "+today()).replace(/[^\p{L}\p{N} _-]/gu,"").trim()+".xlsx","application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")}
  catch(e){msg.textContent="Excel dosyası oluşturulamadı: "+(e&&e.message||e)}btn.disabled=false}

window.SKTOP={render,hero,totals,siparis};
if(S.mod==="toplam"){render();hero()}
}
