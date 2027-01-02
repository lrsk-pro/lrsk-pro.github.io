/* LRSK : rubrique « Catalogue pro » (3 gammes). Aucun prix ici. Affichée seulement une fois le catalogue ouvert. */
(function(){
'use strict';
var L = window.LRSK, sec = document.getElementById('pro'), box = document.getElementById('proL');
if(!L || !sec || !box) return;
var esc = function(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
var D = null;
function aller(){ if(location.hash === '#pro' && !sec.hidden) setTimeout(function(){ sec.scrollIntoView(); }, 350); }
function dessiner(){
  if(!D || !L.ouvert()){ sec.hidden = true; return; }
  box.innerHTML = D.gammes.map(function(g){
    var n = g.saveurs.length, wa = 'https://wa.me/' + L.wa() + '?text=' + encodeURIComponent('Bonjour, je souhaite le prix pro pour ' + g.nom + ' (export).');
    return '<article class="pro-c" id="pro-' + esc(g.id) + '"><div class="pro-p"><img src="' + location.origin + '/' + esc(g.photo) + '" alt="' + esc(g.nom) + ' : la boîte et le modèle" loading="lazy" decoding="async"></div>' +
      '<div class="pro-b"><div class="mk">' + esc(g.marque) + '</div><h3>' + esc(g.nom) + '</h3><span class="pro-x">Export uniquement</span>' +
      '<ul class="pro-f"><li><b>Format</b>' + esc(g.format) + '</li><li><b>Conditionnement</b>' + esc(g.cond || 'sur demande') + '</li>' +
      (g.min ? '<li><b>Minimum</b>' + esc(g.min) + '</li>' : '<li><b>Minimum</b>sur demande</li>') + '<li><b>Prix pro</b>sur demande</li></ul>' +
      '<p class="pro-g">' + n + ' goût' + (n > 1 ? 's' : '') + ' disponible' + (n > 1 ? 's' : '') + '</p><ul class="pro-s">' + g.saveurs.map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
      '<a class="pro-w" href="' + esc(wa) + '" rel="noopener">Demander le prix pro sur WhatsApp</a></div></article>';
  }).join('') + '<p class="pro-n">Goûts relevés le ' + esc(D.maj) + ', sous réserve de disponibilité. Vente réservée à l\'export.</p>';
  sec.hidden = false; aller();
}
// Goûts du moment : la liste de pro.json sert de secours, le stock publié fait foi. Seuls les noms de goûts sont lus.
var STOCK = {'lion-king-42k': 'jnr-lion-king-42k-legal', 'alfakher-50k': 'alfakher-50k-hypermax-prime', 'shishasip-35k': 'jnr-shishasip-35k'}, vu = 0, BASE_G = null;
async function goutsDuJour(){
  if(!D || !L.ouvert() || Date.now() - vu < 45000) return;
  vu = Date.now();
  try {
    var c = JSON.parse(localStorage.getItem('lrsk-code') || 'null'); if(!c || !c.code) return;
    var b = function(x){ return Uint8Array.from(atob(x), function(y){ return y.charCodeAt(0); }); };
    var E = await fetch('https://lesaffs.github.io/stock.enc.json', {cache: 'no-cache'}).then(function(r){ return r.json(); });
    var base = await crypto.subtle.importKey('raw', new TextEncoder().encode(c.code), 'PBKDF2', false, ['deriveKey']);
    var cle = await crypto.subtle.deriveKey({name: 'PBKDF2', salt: b(E.salt), iterations: E.it, hash: 'SHA-256'}, base, {name: 'AES-GCM', length: 256}, false, ['decrypt']), o = null;
    for(var k of (E.keys || [{iv: E.iv, ct: E.ct}])) try { o = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name: 'AES-GCM', iv: b(k.iv)}, cle, b(k.ct)))); break; } catch(e) {}
    if(!o || !o.stock || !Array.isArray(o.stock.gammes)) return;
    var R = o.reserve || {};
    if(!BASE_G) BASE_G = D.gammes;
    D = {maj: E.date || D.maj, gammes: BASE_G.map(function(g){
      if(!STOCK[g.id]) return g;
      var x = o.stock.gammes.filter(function(y){ return y.id === STOCK[g.id]; })[0];
      return Object.assign({}, g, {saveurs: x ? (x.saveurs || []).filter(function(s){ return s.q - (Number(R[x.id + '|' + s.n]) || 0) > 0; }).map(function(s){ return s.n; }) : []});
    }).filter(function(g){ return g.saveurs.length; })};
    dessiner();
  } catch(e) {}
}
setInterval(function(){ if(!document.hidden) goutsDuJour(); }, 60000);
document.addEventListener('visibilitychange', function(){ if(!document.hidden) goutsDuJour(); });
function charger(){
  if(D){ dessiner(); return goutsDuJour(); }
  fetch(location.origin + '/pro.json', {cache: 'no-cache'}).then(function(r){ return r.json(); }).then(function(j){ if(j && j.gammes && j.gammes.length){ D = j; dessiner(); goutsDuJour(); } }).catch(function(){});
}
document.addEventListener('lrsk-ouvert', charger);
document.addEventListener('lrsk-ferme', function(){ sec.hidden = true; });
window.addEventListener('hashchange', aller);
if(L.ouvert()) charger();
})();
