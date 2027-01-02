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
function charger(){
  if(D) return dessiner();
  fetch(location.origin + '/pro.json', {cache: 'no-cache'}).then(function(r){ return r.json(); }).then(function(j){ if(j && j.gammes && j.gammes.length){ D = j; dessiner(); } }).catch(function(){});
}
document.addEventListener('lrsk-ouvert', charger);
document.addEventListener('lrsk-ferme', function(){ sec.hidden = true; });
window.addEventListener('hashchange', aller);
if(L.ouvert()) charger();
})();
