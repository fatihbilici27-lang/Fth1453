/* Ekibim – alan (geofence) hesapları.
   Aynı mantık sunucuda backend/functions/geo.js içinde de var; birini değiştirirsen ötekini de değiştir. */
(function (root) {
  const R = 6371000; // dünya yarıçapı, metre

  // Küçük alanlar için düzlem yaklaşımı: noktaları bir referansa göre metreye çevirir
  function toXY(p, ref) {
    const k = Math.PI / 180;
    return {
      x: (p.lng - ref.lng) * k * R * Math.cos(ref.lat * k),
      y: (p.lat - ref.lat) * k * R
    };
  }

  // Işın yöntemi: nokta çokgenin içinde mi?
  function inside(pt, poly) {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if ((a.lat > pt.lat) !== (b.lat > pt.lat) &&
          pt.lng < (b.lng - a.lng) * (pt.lat - a.lat) / (b.lat - a.lat) + a.lng) c = !c;
    }
    return c;
  }

  // Noktanın çokgen kenarına en kısa uzaklığı (metre)
  function edgeDistance(pt, poly) {
    let best = Infinity;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = toXY(poly[j], pt), b = toXY(poly[i], pt);
      const dx = b.x - a.x, dy = b.y - a.y, L = dx * dx + dy * dy;
      let t = L ? -(a.x * dx + a.y * dy) / L : 0;
      t = Math.max(0, Math.min(1, t));
      const x = a.x + t * dx, y = a.y + t * dy;
      best = Math.min(best, Math.hypot(x, y));
    }
    return best;
  }

  /* Giriş/çıkış izni kontrolü.
     site: { id, name, polygon:[{lat,lng}], maxAccuracy?: metre, tolerance?: metre }
     loc:  { lat, lng, accuracy, mock }
     Dönen: { ok, reason?, distance? } */
  function check(site, loc) {
    if (!site || !Array.isArray(site.polygon) || site.polygon.length < 3)
      return { ok: false, reason: 'no_site' };
    if (loc.mock) return { ok: false, reason: 'mock' };
    const maxAcc = site.maxAccuracy || 100;
    if (!(loc.accuracy > 0) || loc.accuracy > maxAcc) return { ok: false, reason: 'accuracy' };
    if (inside(loc, site.polygon)) return { ok: true, distance: 0 };
    const d = edgeDistance(loc, site.polygon);
    const tol = Math.min(site.tolerance != null ? site.tolerance : 25, loc.accuracy);
    if (d <= tol) return { ok: true, distance: Math.round(d) };
    return { ok: false, reason: 'outside', distance: Math.round(d) };
  }

  // Bir noktanın çevresine kare alan (deneme modu ve ilk kurulum için)
  function squareAround(p, half) {
    const dLat = half / R * 180 / Math.PI;
    const dLng = dLat / Math.cos(p.lat * Math.PI / 180);
    return [
      { lat: p.lat + dLat, lng: p.lng - dLng }, { lat: p.lat + dLat, lng: p.lng + dLng },
      { lat: p.lat - dLat, lng: p.lng + dLng }, { lat: p.lat - dLat, lng: p.lng - dLng }
    ];
  }

  const api = { inside, edgeDistance, check, squareAround };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Geo = api;
})(this);
