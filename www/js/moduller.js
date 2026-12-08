/* Lento / kiriş ve Karataş / perde duvar modülleri */
{
const {S,$,nf,tl,esc,num,sv,save,cm,hd,vd,svgPng,deliver,KG,GN,gsum,update,fitBig}=window.SK;
GN.d="Diğer giderler";
const CAPS=Object.keys(KG);

/* Excel'deki değerler */
const DEF_L=()=>({items:[
  {ad:"Lento",adet:1,boy:94,g:.3,h:.3,ec:8,ea:.3,dn:4,dc:14,harf:false,p:{beton:390,kalip:30,diss:15,demir:12,bdok:10,sul:10,harf:4}},
  {ad:"Bağ kirişleri",adet:1,boy:750,g:.5,h:.6,ec:8,ea:.2,dn:8,dc:14,harf:true,p:{beton:2750,kalip:350,diss:250,demir:27,bdok:100,sul:30,harf:20}},
  {ad:"Rüzgar kolan kapılar",adet:2,boy:0,g:.5,h:.5,ec:8,ea:.26,dn:8,dc:14,harf:false,p:{beton:190,kalip:0,diss:0,demir:3.9,bdok:6,sul:3,harf:0}}]});
const DEF_K=()=>({kt:{A:1,B:.8,C:.6,D:2,F:1,H:4.5,L:168,k:{cim:.238,kum:.014,mil:.0048,bet:.215},p:{tas:450,cim:210,kum:250,mil:400,bet:3450,kep:160,sair:22}},
  pd:{A:.2,H:4.1,C:.4,B:1.5,L:599,gro:.1,dkg:35,p:{beton:2300,kalip:20,diss:6,demir:3.3,kepce:35000,sul:12}}});
if(!S.L)S.L=DEF_L();
if(!S.K)S.K=DEF_K();

/* Yol ile değer okuma/yazma: "L.items.0.p.beton" */
const get=pa=>pa.split(".").reduce((o,k)=>o==null?o:o[k],S);
function put(pa,v){const k=pa.split("."),l=k.pop(),o=k.reduce((o,x)=>o[x],S);o[l]=v}
const F=(lab,pa,o={})=>{const v=get(pa);
  if(o.sel)return `<label class="f">${lab}<select data-p="${pa}" data-n="1">${o.sel.map(c=>`<option value="${c}"${+c===+v?" selected":""}>Ø${c}</option>`).join("")}</select></label>`;
  if(o.chk)return `<label class="chk" style="grid-column:span 2"><input type="checkbox" data-p="${pa}"${v?" checked":""}>${lab}</label>`;
  if(o.txt)return `<label class="f" style="grid-column:span 2">${lab}<input class="t" data-p="${pa}" value="${esc(v)}"></label>`;
  return `<label class="f">${lab}<input inputmode="decimal" data-p="${pa}" data-n="1" value="${sv(v)}"></label>`};

/* Hesaplar */
function lcalc(it){const A=it.adet,L=it.boy,p=it.p;
  const V=L*it.g*it.h*A,eLen=(it.g*2-.2)+(it.h*2-.2)+.1,eN=it.ea>0?L/it.ea:0,eKg=eN*eLen*(KG[it.ec]||0)*A,dKg=L*it.dn*(KG[it.dc]||0)*A,kg=eKg+dKg,m=L*A;
  const rows=[["Beton",V,"m³",p.beton,"m"],["Demir",kg,"kg",p.demir,"m"],["Kalıp işçiliği",m,"m",p.kalip,"i"],["Demir işçiliği",m,"m",p.diss,"i"],["Beton döküm işçiliği",m,"m",p.bdok,"i"],["Beton sulama",m,"m",p.sul,"i"]];
  if(it.harf)rows.push(["Harfiyat",m,"m",p.harf,"i"]);
  return {V,eLen,eN:eN*A,eKg,dKg,kg,m,rows,tot:rows.reduce((a,r)=>a+r[1]*r[3],0),eBar:eN*eLen*A/12,dBar:L*it.dn*A/12}}
function kcalc(){const k=S.K.kt,c=k.k,p=k.p,Vm=(k.F+k.D)*k.H/2+k.A*k.B+k.C*k.D,V=Vm*k.L;
  const rows=[["Çimento",V*c.cim,"torba",p.cim,"m"],["Kum 0-5",V*c.kum,"br",p.kum,"m"],["Mil kum",V*c.mil,"br",p.mil,"m"],["Beton",V*c.bet,"m³",p.bet,"m"],
    ["Karataş duvar örgüsü",V,"m³",p.tas,"i"],["Kepçe (JBS)",V,"m³",p.kep,"i"],["Sair giderler ve yemek",V,"m³",p.sair,"d"]];
  return {Vm,V,rows,tot:rows.reduce((a,r)=>a+r[1]*r[3],0)}}
function pcalc(){const d=S.K.pd,p=d.p,Vm=d.C*d.B+d.H*d.A+d.B*d.gro,V=Vm*d.L,kal=d.H*d.L*2,dkg=d.H*d.L*d.dkg;
  const rows=[["Beton",V,"m³",p.beton,"m"],["Demir",dkg,"kg",p.demir,"m"],["Kalıp işçiliği",kal,"m²",p.kalip,"i"],["Demir işçiliği",kal,"m²",p.diss,"i"],["Kepçe (götürü)",1,"götürü",p.kepce,"i"],["Sulama",d.L,"sefer",p.sul,"i"]];
  return {Vm,V,kal,dkg,rows,tot:rows.reduce((a,r)=>a+r[1]*r[3],0)}}

/* Malzeme / işçilik tablosu */
function costHTML(rows,lab){const gs=["m","i","d"].filter(g=>rows.some(r=>r[4]===g));
  return `<table><thead><tr><th>Kalem</th><th>Tutar</th></tr></thead><tbody>`+gs.map(g=>`<tr class="gr"><td colspan="2">${GN[g]}</td></tr>`+
    rows.filter(r=>r[4]===g).map(r=>`<tr><td>${r[0]}<small class="sm num">${nf(r[1])} ${r[2]} × ${tl(r[3])}</small></td><td class="num">${tl(r[1]*r[3])}</td></tr>`).join("")+
    `<tr class="st"><td>${GN[g]} toplamı</td><td class="num">${tl(gsum(rows,g))}</td></tr>`).join("")+
    `</tbody><tfoot><tr><td>${lab}</td><td class="num">${tl(rows.reduce((a,r)=>a+r[1]*r[3],0))}</td></tr></tfoot></table>`}

/* Çizimler (ölçüler cm) */
function lsvg(it){const W=340,H=250,s=Math.min(150/Math.max(it.g,.05),150/Math.max(it.h,.05)),w=it.g*s,h=it.h*s,x=110-w/2,y=50,c=Math.max(5,.03*s);
  let g=`<rect class="con" x="${x}" y="${y}" width="${w}" height="${h}"/><rect x="${x+c}" y="${y+c}" width="${w-2*c}" height="${h-2*c}" rx="3" fill="none" stroke="#121211" stroke-width="2"/>`;
  const n=Math.max(0,Math.round(it.dn)),top=Math.floor(n/2),bot=n-top,rr=Math.min(8,Math.max(3.5,it.dc/1000*s/2)),xi=x+c+rr+1,xw=w-2*c-2*rr-2;
  const row=(k,yy)=>{let o="";for(let i=0;i<k;i++){const xx=k===1?x+w/2:xi+xw*i/(k-1);o+=`<circle cx="${xx}" cy="${yy}" r="${rr}" fill="#121211"/>`}return o};
  g+=row(top,y+c+rr+1)+row(bot,y+h-c-rr-1);
  g+=hd(x,x+w,y+h+20,y+h+2,cm(it.g),false)+vd(x-14,y,y+h,x-2,cm(it.h),true);
  g+=`<text x="${x+w+18}" y="${y+18}">Etriye Ø${it.ec}</text><text x="${x+w+18}" y="${y+36}">aralık ${cm(it.ea)} cm</text><text x="${x+w+18}" y="${y+64}">Düz ${n}Ø${it.dc}</text>`+
    `<text class="d" x="${x+w+18}" y="${y+92}">Boy ${nf(it.boy,it.boy%1?2:0)} m</text><text x="${x+w+18}" y="${y+110}">Adet ${nf(it.adet,0)}</text>`;
  return {vb:`0 0 ${W} ${H}`,g}}
function ksvg(){const k=S.K.kt,mw=Math.max(k.D,k.B,k.F,.1),th=Math.max(k.C+k.H+k.A,.1),s=Math.min(190/mw,240/th),x0=96,y0=290;
  const yb=y0-k.C*s,yt=yb-k.H*s,yc=yt-k.A*s;
  let g=`<line class="gr" x1="8" y1="${y0}" x2="332" y2="${y0}"/><rect class="con" x="${x0}" y="${yb}" width="${k.D*s}" height="${k.C*s}"/>`+
    `<polygon class="ped" points="${x0},${yb} ${x0+k.D*s},${yb} ${x0+k.F*s},${yt} ${x0},${yt}"/><rect class="con" x="${x0}" y="${yc}" width="${k.B*s}" height="${k.A*s}"/>`;
  g+=hd(x0,x0+k.D*s,y0+20,y0+2,"D "+cm(k.D),false)+hd(x0,x0+k.B*s,yc-12,yc-2,"B "+cm(k.B),true);
  g+=vd(x0-14,yb,y0,x0-2,"C "+cm(k.C),true)+vd(x0-14,yt,yb,x0-2,"H "+cm(k.H),true)+vd(x0-14,yc,yt,x0-2,"A "+cm(k.A),true);
  g+=`<text class="d" x="${x0+k.F*s+8}" y="${yt+16}">F ${cm(k.F)}</text><text x="${x0+k.D*s+10}" y="${yb-8}">L ${nf(k.L,0)} m</text>`;
  return {vb:"0 0 340 330",g}}
function psvg(){const d=S.K.pd,mw=Math.max(d.B,d.A,.1),th=Math.max(d.H+d.C+d.gro,.1),s=Math.min(170/mw,240/th),cx=150,y0=290;
  const yg=y0-d.gro*s,yb=yg-d.C*s,yt=yb-d.H*s,bx=cx-d.B*s/2,ax=cx-d.A*s/2;
  let g=`<line class="gr" x1="8" y1="${y0}" x2="332" y2="${y0}"/><rect class="hole" x="${bx}" y="${yg}" width="${d.B*s}" height="${d.gro*s}"/>`+
    `<rect class="con" x="${bx}" y="${yb}" width="${d.B*s}" height="${d.C*s}"/><rect class="ped" x="${ax}" y="${yt}" width="${d.A*s}" height="${d.H*s}"/>`;
  g+=hd(bx,bx+d.B*s,y0+20,y0+2,"B "+cm(d.B),false)+hd(ax,ax+d.A*s,yt-12,yt-2,"A "+cm(d.A),true);
  g+=vd(bx+d.B*s+14,yb,yg,bx+d.B*s+2,"C "+cm(d.C),false)+vd(ax+d.A*s+14,yt,yb,ax+d.A*s+2,"H "+cm(d.H),false);
  g+=`<text x="${bx-6}" y="${yg+d.gro*s/2+4}" text-anchor="end">grobeton ${cm(d.gro)}</text><text x="${bx}" y="${yt+14}" text-anchor="end">L ${nf(d.L,0)} m</text>`;
  return {vb:"0 0 340 330",g}}
const svgEl=(id,o)=>`<div class="figs"><figure><svg id="${id}" viewBox="${o.vb}" role="img" aria-label="Ölçülü çizim">${o.g}</svg></figure></div>`;
const setSvg=(id,o)=>{const e=$(id);if(e){e.setAttribute("viewBox",o.vb);e.innerHTML=o.g}};

/* Ortak alt kısım: özet + PDF */
const foot=(m)=>`<div class="card sum" id="${m}-sum"></div>
  <div class="row"><button class="btn y" data-pdf="teklif">Teklif PDF'i oluştur ve paylaş</button><button class="btn" data-pdf="analiz">Analiz PDF'i</button></div>
  <p class="note" id="${m}-msg" role="status"></p>
  <p class="note">Firma, müşteri, belge no, KDV ve notlar Soket bölümündeki Teklif sekmesinden alınır.</p>`;

/* LENTO */
function renderL(){const L=S.L;
  $("m-lento").innerHTML=`<h2>Lento / kiriş metrajı</h2><p class="lead">Excel'deki lento hesabı sayfası. Her eleman için ölçü, donatı ve birim fiyatları girin; beton, demir ve maliyet anında hesaplanır.</p>`+
  L.items.map((it,i)=>`<div class="card" data-i="${i}"><h3 class="gh" style="font-size:19px">${esc(it.ad)}</h3>
    <div class="grid">${F("Eleman adı",`L.items.${i}.ad`,{txt:1})}${F("Adet",`L.items.${i}.adet`)}
    ${F("Boy (m)",`L.items.${i}.boy`)}${F("Genişlik (m)",`L.items.${i}.g`)}${F("Yükseklik (m)",`L.items.${i}.h`)}
    ${F("Etriye çapı",`L.items.${i}.ec`,{sel:CAPS})}${F("Etriye aralığı (m)",`L.items.${i}.ea`)}
    ${F("Düz donatı adedi",`L.items.${i}.dn`)}${F("Düz donatı çapı",`L.items.${i}.dc`,{sel:CAPS})}${F("Harfiyat dahil",`L.items.${i}.harf`,{chk:1})}</div>
    ${svgEl("lsv"+i,lsvg(it))}
    <div class="res" id="lres${i}"></div>
    <details style="margin-top:12px"><summary class="gh" style="cursor:pointer">Birim fiyatlar</summary><div class="grid">
      ${F("Beton (TL/m³)",`L.items.${i}.p.beton`)}${F("Demir (TL/kg)",`L.items.${i}.p.demir`)}${F("Kalıp işç. (TL/m)",`L.items.${i}.p.kalip`)}
      ${F("Demir işç. (TL/m)",`L.items.${i}.p.diss`)}${F("Beton döküm (TL/m)",`L.items.${i}.p.bdok`)}${F("Sulama (TL/m)",`L.items.${i}.p.sul`)}${F("Harfiyat (TL/m)",`L.items.${i}.p.harf`)}</div></details>
    <div id="lcost${i}" style="margin-top:12px"></div>
    <div class="row"><button class="btn d" data-del="${i}">Bu elemanı sil</button></div></div>`).join("")+
  `<div class="row"><button class="btn y" id="ladd">+ Eleman ekle</button><button class="btn" id="lreset">Excel değerlerine dön</button></div>`+foot("l");
  calcL()}
function calcL(){let tot=0,V=0,kg=0,m=0,R=[];
  S.L.items.forEach((it,i)=>{const c=lcalc(it);tot+=c.tot;V+=c.V;kg+=c.kg;m+=c.m;R=R.concat(c.rows);
    setSvg("lsv"+i,lsvg(it));
    const r=$("lres"+i);if(r)r.innerHTML=`<span>Beton</span><b class="num">${nf(c.V,3)} m³</b><span>Etriye Ø${it.ec} <small class="num" style="color:var(--mute)">${nf(c.eN,0)} adet × ${nf(c.eLen)} m</small></span><b class="num">${nf(c.eKg)} kg</b>`+
      `<span>Düz donatı ${nf(it.dn,0)}Ø${it.dc}</span><b class="num">${nf(c.dKg)} kg</b><span class="t">Demir toplam</span><b class="t num">${nf(c.kg)} kg</b>`+
      `<span>12 m çubuk</span><b class="num">Ø${it.ec}: ${nf(Math.ceil(c.eBar),0)} · Ø${it.dc}: ${nf(Math.ceil(c.dBar),0)}</b>`;
    const k=$("lcost"+i);if(k)k.innerHTML=costHTML(c.rows,it.ad+" toplamı");
    const h=document.querySelector(`#m-lento .card[data-i="${i}"] h3`);if(h)h.textContent=it.ad});
  const s=$("l-sum");if(s)s.innerHTML=S.L.items.map(it=>`<span>${esc(it.ad)}</span><b class="num">${tl(lcalc(it).tot)}</b>`).join("")+
    `<span>Malzeme toplamı</span><b class="num">${tl(gsum(R,"m"))}</b><span>İşçilik toplamı</span><b class="num">${tl(gsum(R,"i"))}</b><span class="t">Genel toplam</span><b class="t num">${tl(tot)}</b>`;
  return {tot,V,kg,m}}

/* KARATAŞ / PERDE */
function renderK(){const k="K.kt",d="K.pd";
  $("m-karatas").innerHTML=`<h2>Karataş ve perde duvar</h2><p class="lead">Excel'deki KARATAŞ HESABI-PERDE DUVAR sayfası. Ölçüler metre.</p>
  <div class="card"><h3 class="gh" style="font-size:19px">Karataş duvar</h3>
    <div class="grid">${F("A – başlık yüksekliği",k+".A")}${F("B – başlık genişliği",k+".B")}${F("C – temel yüksekliği",k+".C")}${F("D – temel genişliği",k+".D")}
    ${F("F – duvar üst genişliği",k+".F")}${F("H – duvar yüksekliği",k+".H")}${F("Duvar uzunluğu (m)",k+".L")}</div>
    ${svgEl("ksv",ksvg())}<div class="res" id="kres"></div>
    <details style="margin-top:12px"><summary class="gh" style="cursor:pointer">Birim fiyatlar</summary><div class="grid">
      ${F("Karataş örgü (TL/m³)",k+".p.tas")}${F("Çimento (TL/torba)",k+".p.cim")}${F("Kum 0-5 (TL/br)",k+".p.kum")}${F("Mil kum (TL/br)",k+".p.mil")}
      ${F("Beton (TL/m³)",k+".p.bet")}${F("Kepçe (TL/m³ duvar)",k+".p.kep")}${F("Sair ve yemek (TL/m³)",k+".p.sair")}</div></details>
    <details style="margin-top:6px"><summary class="gh" style="cursor:pointer">1 m³ duvar için miktarlar</summary><div class="grid">
      ${F("Çimento (torba)",k+".k.cim")}${F("Kum 0-5 (br)",k+".k.kum")}${F("Mil kum (br)",k+".k.mil")}${F("Beton (m³)",k+".k.bet")}</div></details>
    <div id="kcost" style="margin-top:12px"></div></div>
  <div class="card"><h3 class="gh" style="font-size:19px">Perde duvar</h3>
    <div class="grid">${F("A – duvar kalınlığı",d+".A")}${F("H – duvar yüksekliği",d+".H")}${F("C – temel yüksekliği",d+".C")}${F("B – temel genişliği",d+".B")}
    ${F("Grobeton kalınlığı",d+".gro")}${F("Duvar uzunluğu (m)",d+".L")}${F("Demir (kg / m² duvar)",d+".dkg")}</div>
    ${svgEl("psv",psvg())}<div class="res" id="pres"></div>
    <details style="margin-top:12px"><summary class="gh" style="cursor:pointer">Birim fiyatlar</summary><div class="grid">
      ${F("Beton (TL/m³)",d+".p.beton")}${F("Demir (TL/kg)",d+".p.demir")}${F("Kalıp işç. (TL/m²)",d+".p.kalip")}${F("Demir işç. (TL/m²)",d+".p.diss")}
      ${F("Kepçe (götürü TL)",d+".p.kepce")}${F("Sulama (TL/sefer)",d+".p.sul")}</div></details>
    <div id="pcost" style="margin-top:12px"></div></div>
  <div class="row"><button class="btn" id="kreset">Excel değerlerine dön</button></div>`+foot("k");
  calcK()}
function calcK(){const a=kcalc(),b=pcalc(),R=a.rows.concat(b.rows);setSvg("ksv",ksvg());setSvg("psv",psvg());
  const r=$("kres");if(r)r.innerHTML=`<span>1 m duvar hacmi</span><b class="num">${nf(a.Vm,3)} m³</b><span class="t">Toplam duvar</span><b class="t num">${nf(a.V)} m³</b>`;
  const q=$("pres");if(q)q.innerHTML=`<span>Beton</span><b class="num">${nf(b.V)} m³</b><span>Kalıp</span><b class="num">${nf(b.kal)} m²</b><span class="t">Demir</span><b class="t num">${nf(b.dkg)} kg</b>`;
  if($("kcost"))$("kcost").innerHTML=costHTML(a.rows,"Karataş duvar toplamı");
  if($("pcost"))$("pcost").innerHTML=costHTML(b.rows,"Perde duvar toplamı");
  const s=$("k-sum");if(s)s.innerHTML=`<span>Karataş duvar</span><b class="num">${tl(a.tot)}</b><span>Perde duvar</span><b class="num">${tl(b.tot)}</b>`+
    `<span>Malzeme toplamı</span><b class="num">${tl(gsum(R,"m"))}</b><span>İşçilik toplamı</span><b class="num">${tl(gsum(R,"i"))}</b><span>Diğer giderler</span><b class="num">${tl(gsum(R,"d"))}</b>`+
    `<span class="t">Genel toplam</span><b class="t num">${tl(a.tot+b.tot)}</b>`;
  return {a,b,tot:a.tot+b.tot}}

/* Olaylar */
function bind(id,calc,render){const el=$(id);
  el.addEventListener("input",e=>{const pa=e.target.dataset.p;if(!pa)return;
    put(pa,e.target.type==="checkbox"?e.target.checked:e.target.dataset.n?num(e.target.value):e.target.value);save();calc();hero()});
  el.addEventListener("change",e=>{if(e.target.tagName==="SELECT"||e.target.type==="checkbox"){calc();hero()}});
  el.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;
    if(b.dataset.del!==undefined){S.L.items.splice(+b.dataset.del,1);save();render();hero()}
    else if(b.id==="ladd"){S.L.items.push({ad:"Yeni kiriş",adet:1,boy:0,g:.25,h:.3,ec:8,ea:.2,dn:4,dc:12,harf:false,p:{...(S.L.items[0]||DEF_L().items[0]).p}});save();render();hero()}
    else if(b.id==="lreset"){S.L=DEF_L();save();render();hero()}
    else if(b.id==="kreset"){S.K=DEF_K();save();render();hero()}
    else if(b.dataset.pdf)makeModPdf(id==="m-lento"?"lento":"karatas",b.dataset.pdf,b)})}
bind("m-lento",calcL,renderL);bind("m-karatas",calcK,renderK);

/* Üst alan */
function hero(){const m=S.mod;if(m==="lento"){const c=calcL(),it=S.L.items.find(x=>x.boy>0)||S.L.items[0];
    $("bigl").textContent="Lento / kiriş · "+S.L.items.length+" eleman";$("bigv").textContent=tl(c.tot);$("bigs").textContent="Toplam boy "+nf(c.m)+" m";
    $("c1").textContent=nf(c.V)+" m³ beton";$("c2").textContent=nf(c.kg,0)+" kg demir";$("c3").textContent=nf(c.m)+" m kiriş";
    if(it){const o=lsvg(it);$("svH").setAttribute("viewBox","0 20 340 210");$("svH").innerHTML=o.g}}
  else if(m==="karatas"){const c=calcK();
    $("bigl").textContent="Karataş + perde duvar";$("bigv").textContent=tl(c.tot);$("bigs").textContent="Karataş "+tl(c.a.tot)+" · Perde "+tl(c.b.tot);
    $("c1").textContent=nf(c.a.V)+" m³ karataş";$("c2").textContent=nf(c.b.V)+" m³ perde beton";$("c3").textContent=nf(c.b.dkg,0)+" kg demir";
    const o=ksvg();$("svH").setAttribute("viewBox",o.vb);$("svH").innerHTML=o.g}
  fitBig()}

/* Güncel fiyat uygulama: yalnızca beton ve demir */
function applyRef(t,on){let n=0;const b=on.find(x=>x.k==="beton"),d=on.find(x=>x.k==="demir");
  if(t==="L")S.L.items.forEach(it=>{if(b){it.p.beton=b.v;n++}if(d){it.p.demir=d.v;n++}});
  else{if(b){S.K.kt.p.bet=b.v;S.K.pd.p.beton=b.v;n+=2}if(d){S.K.pd.p.demir=d.v;n++}}
  save();if(S.mod==="lento")renderL();if(S.mod==="karatas")renderK();return n}

/* PDF */
async function makeModPdf(kind,tur,btn){const msg=$(kind==="lento"?"l-msg":"k-msg");btn.disabled=true;msg.textContent="PDF hazırlanıyor…";
  try{const J=window.jspdf;if(!J||!window.SOKET_FONTS)throw new Error("PDF modülü yüklenemedi");
    const doc=new J.jsPDF({unit:"mm",format:"a4"}),AT=window.jspdf_autotable,at=o=>(AT&&(AT.autoTable||AT.default))?(AT.autoTable||AT.default)(doc,o):doc.autoTable(o);
    doc.addFileToVFS("hg-r.ttf",SOKET_FONTS.r);doc.addFont("hg-r.ttf","HG","normal");doc.addFileToVFS("hg-b.ttf",SOKET_FONTS.b);doc.addFont("hg-b.ttf","HG","bold");
    const T=S.tk,teklif=tur==="teklif",W=210,M=14,Fo=w=>doc.setFont("HG",w||"normal"),tarih=new Date().toLocaleDateString("tr-TR");
    const konu=kind==="lento"?"Lento / kiriş":"Karataş ve perde duvar",title=teklif?"FİYAT TEKLİFİ":"METRAJ ANALİZİ";
    doc.setFillColor(255,230,0);doc.rect(0,0,W,32,"F");doc.setTextColor(18,18,17);
    Fo("bold");doc.setFontSize(17);doc.text(T.firma||"",M,14);Fo();doc.setFontSize(10);if(T.tel)doc.text("Tel: "+T.tel,M,21);
    Fo("bold");doc.setFontSize(18);doc.text(title,W-M,14,{align:"right"});Fo();doc.setFontSize(10);doc.text(`No: ${T.no}    Tarih: ${tarih}`,W-M,21,{align:"right"});
    let y=42;const kv=(k,v)=>{if(!v)return;Fo("bold");doc.setFontSize(10.5);doc.text(k,M,y);Fo();doc.text(String(v),M+32,y);y+=6.5};
    kv("Sayın",T.musteri);kv("İş",T.is||konu);kv("Kapsam",konu);if(teklif&&T.gun)kv("Geçerlilik",T.gun+" gün");y+=3;
    const th={font:"HG",fontStyle:"bold",fillColor:[18,18,17],textColor:[255,230,0]},bs={font:"HG",fontSize:9.5,cellPadding:2,lineColor:[216,216,212],lineWidth:.2};
    const H=(t,need=20)=>{if(y+need>272){doc.addPage();y=20}Fo("bold");doc.setFontSize(12.5);doc.text(t,M,y);y+=3};
    const costT=rows=>{const body=[];["m","i","d"].filter(g=>rows.some(r=>r[4]===g)).forEach(g=>{body.push([{content:GN[g],colSpan:5,styles:{fillColor:[255,230,0],fontStyle:"bold"}}]);
        rows.filter(r=>r[4]===g).forEach(r=>body.push([r[0],nf(r[1]),r[2],tl(r[3]),tl(r[1]*r[3])]));
        body.push([{content:GN[g]+" toplamı",colSpan:4,styles:{fontStyle:"bold"}},{content:tl(gsum(rows,g)),styles:{fontStyle:"bold",halign:"right"}}])});
      at({startY:y,margin:{left:M,right:M},styles:bs,headStyles:th,theme:"grid",head:[["Kalem","Miktar","Birim","Birim fiyat","Tutar"]],body,columnStyles:{1:{halign:"right"},3:{halign:"right"},4:{halign:"right"}}});y=doc.lastAutoTable.finalY+8};
    const img=async(id,info)=>{const e=$(id);if(!e)return;const a=await svgPng(e);if(!a)return;const iw=80,ih=iw*a.r;if(y+ih>270){doc.addPage();y=20}
      doc.addImage(a.d,"PNG",M,y,iw,ih);if(info){Fo();doc.setFontSize(10);let yy=y+6;info.forEach(t=>{doc.text(t,M+iw+8,yy);yy+=6})}y+=ih+5};
    let all=[];
    if(kind==="lento"){for(let i=0;i<S.L.items.length;i++){const it=S.L.items[i],c=lcalc(it);if(!(it.boy>0))continue;all=all.concat(c.rows);
        H(it.ad,80);y+=2;await img("lsv"+i,[`Boy: ${nf(it.boy)} m × ${nf(it.adet,0)} adet`,`Kesit: ${cm(it.g)} × ${cm(it.h)} cm`,`Etriye: Ø${it.ec} / ${cm(it.ea)} cm → ${nf(c.eKg)} kg`,`Düz donatı: ${nf(it.dn,0)}Ø${it.dc} → ${nf(c.dKg)} kg`,`Beton: ${nf(c.V,3)} m³`,`Demir toplam: ${nf(c.kg)} kg`]);costT(c.rows)}}
    else{const a=kcalc(),b=pcalc(),k=S.K.kt,d=S.K.pd;all=a.rows.concat(b.rows);
      H("Karataş duvar",100);y+=2;await img("ksv",[`A ${cm(k.A)} · B ${cm(k.B)} · C ${cm(k.C)} cm`,`D ${cm(k.D)} · F ${cm(k.F)} · H ${cm(k.H)} cm`,`Duvar uzunluğu: ${nf(k.L)} m`,`1 m hacim: ${nf(a.Vm,3)} m³`,`Toplam: ${nf(a.V)} m³`]);costT(a.rows);
      H("Perde duvar",100);y+=2;await img("psv",[`Kalınlık ${cm(d.A)} · yükseklik ${cm(d.H)} cm`,`Temel ${cm(d.B)} × ${cm(d.C)} cm`,`Uzunluk: ${nf(d.L)} m`,`Beton: ${nf(b.V)} m³`,`Kalıp: ${nf(b.kal)} m² · Demir: ${nf(b.dkg)} kg`]);costT(b.rows)}
    const tot=all.reduce((a,r)=>a+r[1]*r[3],0),kd=tot*(T.kdv||0)/100,rows=[["Malzeme toplamı",tl(gsum(all,"m"))],["İşçilik toplamı",tl(gsum(all,"i"))]];
    if(gsum(all,"d"))rows.push(["Diğer giderler",tl(gsum(all,"d"))]);rows.push(["Ara toplam",tl(tot)]);if(T.kdv)rows.push(["KDV %"+nf(T.kdv,0),tl(kd)]);rows.push(["GENEL TOPLAM",tl(tot+kd)]);
    if(y>235){doc.addPage();y=20}
    at({startY:y,margin:{left:W-M-92,right:M},theme:"plain",styles:{font:"HG",fontSize:10.5,cellPadding:2},body:rows,columnStyles:{0:{fontStyle:"bold"},1:{halign:"right"}},
      didParseCell:q=>{if(q.row.index===rows.length-1){q.cell.styles.fillColor=[255,230,0];q.cell.styles.fontStyle="bold";q.cell.styles.fontSize=12.5}}});y=doc.lastAutoTable.finalY+9;
    if(T.not){H("Notlar ve şartlar");y+=3;Fo();doc.setFontSize(10);doc.splitTextToSize(T.not,W-2*M).forEach(l=>{if(y>280){doc.addPage();y=20}doc.text(l,M,y);y+=5});y+=4}
    if(teklif){if(y>255){doc.addPage();y=20}y+=8;Fo("bold");doc.setFontSize(10);doc.text("Teklif veren",M+20,y,{align:"center"});doc.text("Onay (müşteri)",W-M-25,y,{align:"center"});
      doc.setDrawColor(150);doc.line(M,y+16,M+45,y+16);doc.line(W-M-50,y+16,W-M,y+16)}
    const n=doc.getNumberOfPages();for(let i=1;i<=n;i++){doc.setPage(i);Fo();doc.setFontSize(8.5);doc.setTextColor(120);doc.text(`${title} · ${konu} · ${T.no} · Sayfa ${i}/${n}`,W/2,290,{align:"center"})}
    const nm=((teklif?"Teklif ":"Analiz ")+T.no+" "+(kind==="lento"?"Lento":"Karatas perde")).replace(/[^\p{L}\p{N} _-]/gu,"").trim()+".pdf";
    msg.textContent=await deliver(doc.output("arraybuffer"),nm)}catch(e){msg.textContent="PDF oluşturulamadı: "+(e&&e.message||e)}btn.disabled=false}

function show(m){if(m==="lento")renderL();else if(m==="karatas")renderK()}
window.SKMOD={hero,show,applyRef};
if(S.mod&&S.mod!=="soket"){show(S.mod);hero()}
}
