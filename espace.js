/* LRSK : espace client (connexion, carte, commandes). Inactif tant que ESPACE_URL est vide dans config.js.
   Fichier public : aucun mot de passe, aucun code d'accès, aucune clé ici. */
(function(){
'use strict';
var CFG = self.LRSK_CFG || {}, URL_S = CFG.ESPACE_URL || '', L = window.LRSK;
if(!URL_S || !L) return;
var $ = function(id){ return document.getElementById(id); };
var esc = function(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
var S = null; try { S = JSON.parse(localStorage.getItem('lrsk-session') || 'null'); } catch(e) {}
function garder(){ try { S ? localStorage.setItem('lrsk-session', JSON.stringify(S)) : localStorage.removeItem('lrsk-session'); } catch(e) {} }
function appel(o){
  return fetch(URL_S, {method: 'POST', body: JSON.stringify(o), redirect: 'follow'}).then(function(r){ if(!r.ok) throw new Error('http'); return r.json(); });
}
var ERR = {identifiants: 'Identifiant ou mot de passe incorrect.', attente: 'Trop d\'essais. Réessayez dans 15 minutes.', session: 'Session terminée. Reconnectez-vous.'};
var dire = function(e){ return ERR[e] || 'Service indisponible pour le moment. Réessayez.'; };

/* ---------- porte : onglets Connexion / Code d'accès ---------- */
var tabs = $('tabs'), fCx = $('gateCx'), fCode = $('gate');
function onglet(cx){
  $('tabCx').classList.toggle('on', cx); $('tabCode').classList.toggle('on', !cx);
  $('tabCx').setAttribute('aria-selected', cx); $('tabCode').setAttribute('aria-selected', !cx);
  fCx.hidden = !cx; if(!L.ouvert()) fCode.hidden = cx;
}
$('tabCx').addEventListener('click', function(){ onglet(true); $('cxId').focus(); });
$('tabCode').addEventListener('click', function(){ onglet(false); $('code').focus(); });
function porte(){
  var ouvert = L.ouvert();
  tabs.hidden = ouvert || !!S;
  if(ouvert || S){ if(fCx.parentNode !== $('espLog')) fCx.hidden = true; }
  else if(fCx.parentNode === $('espLog')){ tabs.after(fCx); onglet(true); }
  $('espBtn').hidden = false; $('espBtn').textContent = S ? 'Mon espace' : 'Connexion';
}
fCx.addEventListener('submit', function(e){
  e.preventDefault(); var b = $('cxGo'); $('cxErr').textContent = ''; b.disabled = true; b.textContent = 'Connexion…';
  appel({a: 'connexion', id: $('cxId').value, mdp: $('cxMdp').value}).then(function(j){
    if(!j.ok) throw new Error(j.erreur || 'service');
    S = {jeton: j.jeton, id: j.id, nom: j.nom, acces: j.acces, commandes: j.commandes || []}; garder(); $('cxMdp').value = '';
    return (L.ouvert() ? Promise.resolve() : L.ouvrir(j.acces)).then(function(){ fCx.hidden = true; porte(); espace(true); });
  }).catch(function(x){ $('cxErr').textContent = dire(x.message); }).then(function(){ b.disabled = false; b.textContent = 'Se connecter'; });
});

/* ---------- mon espace : carte + commandes ---------- */
function qr(txt){
  if(typeof qrcode !== 'function') return '';
  var q = qrcode(0, 'M'); q.addData(txt); q.make(); var n = q.getModuleCount(), p = '';
  for(var y = 0; y < n; y++) for(var x = 0; x < n; x++) if(q.isDark(y, x)) p += 'M' + x + ' ' + y + 'h1v1h-1z';
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-3 -3 ' + (n + 6) + ' ' + (n + 6) + '" shape-rendering="crispEdges" role="img" aria-label="Code QR de la carte"><rect x="-3" y="-3" width="' + (n + 6) + '" height="' + (n + 6) + '" fill="#fff"/><path fill="#000" d="' + p + '"/></svg>';
}
var CLS = {'Prix proposé': 'p', 'Validée': 'v', 'Acceptée par le client': 'v', 'Refusée': 'r', 'Refusée par le client': 'r', 'Annulée': 'r'};
function liste(){
  var c = (S && S.commandes) || [];
  if(!c.length) return '<p class="es-vide">Aucune commande pour l\'instant.</p>';
  return c.map(function(o){
    var prop = o.statut === 'Prix proposé';
    return '<article class="es-cmd"><header><b>' + esc(o.ref) + '</b><span class="es-st ' + (CLS[o.statut] || 'a') + '">' + esc(o.statut) + '</span></header>' +
      '<p class="es-m">' + esc(o.date) + (o.total ? ' · ' + esc(o.total) : '') + '</p>' +
      (o.prix ? '<p class="es-px">Prix confirmé : <b>' + esc(o.prix) + '</b></p>' : '') +
      '<details><summary>Voir le détail</summary><pre>' + esc(o.texte) + '</pre></details>' +
      (prop ? '<div class="es-rep"><button type="button" class="ok" data-ref="' + esc(o.ref) + '" data-rep="accepte">Accepter ce prix</button><button type="button" data-ref="' + esc(o.ref) + '" data-rep="refuse">Refuser</button></div>' : '') + '</article>';
  }).join('');
}
function dessiner(){
  $('espLog').hidden = !!S; $('espIn').hidden = !S; if(!S) return;
  $('espCarte').innerHTML = '<div class="es-ct"><span>Carte client</span><b>LRSK</b></div><div class="es-cb"><div class="es-qr">' + qr('LRSK:' + S.id) + '</div><div><div class="es-nom">' + esc(S.nom) + '</div><div class="es-id">' + esc(S.id) + '</div><p>Présentez ce code à votre interlocuteur LRSK.</p></div></div>';
  $('espCmd').innerHTML = liste();
}
function rafraichir(){
  if(!S) return Promise.resolve();
  return appel({a: 'mes', jeton: S.jeton}).then(function(j){
    if(!j.ok){ if(j.erreur === 'session'){ S = null; garder(); porte(); } return; }
    S.commandes = j.commandes || []; S.nom = j.nom; garder();
  }).catch(function(){}).then(dessiner);
}
function espace(ouvrir){
  if(!S && fCx.parentNode !== $('espLog')){ $('espLog').appendChild(fCx); fCx.hidden = false; }
  dessiner(); if(ouvrir){ $('esp').classList.add('on'); rafraichir(); }
}
$('espBtn').addEventListener('click', function(){
  if(!S && !L.ouvert()){ onglet(true); fCx.scrollIntoView({block: 'center'}); $('cxId').focus(); return; }
  espace(true);
});
document.addEventListener('keydown', function(k){ if(k.key === 'Escape') $('esp').classList.remove('on'); });
$('espX').addEventListener('click', function(){ $('esp').classList.remove('on'); });
$('esp').addEventListener('click', function(e){ if(e.target.id === 'esp') $('esp').classList.remove('on'); });
$('espMaj').addEventListener('click', function(){ var b = this; b.disabled = true; rafraichir().then(function(){ b.disabled = false; }); });
$('espOut').addEventListener('click', function(){ S = null; garder(); L.fermer(); $('esp').classList.remove('on'); porte(); onglet(true); });
$('espCmd').addEventListener('click', function(e){
  var b = e.target.closest('button[data-rep]'); if(!b || !S) return;
  if(b.dataset.rep === 'refuse' && !b.dataset.sur){ b.dataset.sur = '1'; b.textContent = 'Confirmer le refus'; return; }
  b.disabled = true;
  appel({a: 'reponse', jeton: S.jeton, ref: b.dataset.ref, rep: b.dataset.rep}).then(function(j){ if(j.ok){ S.commandes = j.commandes; garder(); } }).catch(function(){}).then(rafraichir);
});

/* ---------- commande directe ---------- */
var bCmd = $('sendCmd');
$('cmdZone').hidden = false; $('sendWa').textContent = 'Ou envoyer sur WhatsApp'; $('sendWa').classList.add('alt');
function pret(){ if(S && !$('who').value.trim()){ $('who').value = S.nom; L.maj(); } }
$('cartGo').addEventListener('click', function(){ $('cmdOk').hidden = true; $('cmdForm').hidden = false; $('cmdErr').textContent = ''; pret(); });
bCmd.addEventListener('click', function(){
  pret(); if(!$('who').value.trim()){ $('who').focus(); $('who').placeholder = 'Indiquez votre prénom ou pseudo'; return; }
  var c = L.commande(); if(!c.lignes.length) return;
  var o = {a: 'commande', ref: c.ref, texte: c.texte, total: c.total, stock: c.stock, qui: $('who').value.trim(), lignes: c.lignes};
  if(S) o.jeton = S.jeton; else o.t = L.jeton();
  bCmd.disabled = true; bCmd.textContent = 'Envoi…'; $('cmdErr').textContent = '';
  appel(o).then(function(j){
    if(!j.ok){ if(j.erreur === 'session'){ S = null; garder(); porte(); } throw new Error(j.erreur || 'service'); }
    $('cmdRef').textContent = j.ref; $('cmdForm').hidden = true; $('cmdOk').hidden = false; L.vider();
    if(S) rafraichir();
  }).catch(function(){ $('cmdErr').textContent = 'Envoi impossible pour le moment. Réessayez, ou envoyez votre commande sur WhatsApp.'; })
    .then(function(){ bCmd.disabled = false; bCmd.textContent = 'Envoyer ma commande'; });
});
$('cmdFin').addEventListener('click', function(){ $('sheet').classList.remove('on'); $('cmdOk').hidden = true; $('cmdForm').hidden = false; });

/* ---------- stock : retirer les commandes validées ---------- */
function reserve(){
  var d = L.date(); if(!d || !L.ouvert()) return;
  fetch(URL_S + (URL_S.indexOf('?') < 0 ? '?' : '&') + 'a=reserve&d=' + encodeURIComponent(d), {cache: 'no-store'}).then(function(r){ return r.json(); })
    .then(function(j){ if(j && j.ok && j.r) L.reserve(j.r); }).catch(function(){});
}
document.addEventListener('lrsk-ouvert', function(){ porte(); reserve(); });
document.addEventListener('lrsk-ferme', function(){ porte(); if(!S) onglet(false); });
document.addEventListener('visibilitychange', function(){ if(!document.hidden) reserve(); });

/* ---------- démarrage ---------- */
porte(); if(!L.ouvert() && !S) onglet(true);
if(S && !L.ouvert()) L.pret().then(function(){ if(!L.ouvert()) return L.ouvrir(S.acces); }).catch(function(){ S = null; garder(); porte(); onglet(true); });
if(S) rafraichir();
})();
