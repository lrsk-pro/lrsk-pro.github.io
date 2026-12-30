/* LRSK : installation de l'application, service worker, notifications (préparées, inactives). */
(function(){
'use strict';
var C0 = self.LRSK_CFG || {};
var CFG = {API_URL: C0.API_URL || '', VAPID_PUBLIC: C0.VAPID_PUBLIC || ''};
var D = document, W = window, ORI = location.origin, ua = navigator.userAgent || '';
var AP = (/[?&]apercu=([a-z0-9]+)/.exec(location.search) || [])[1] || '';   // aperçu privé des écrans, sans rien activer
function ls(k, v){ try { if(v === undefined) return localStorage.getItem(k); if(v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch(e){} return null; }
function el(html){ var t = D.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; }
var IOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
var IPHONE_SAFARI = /iPhone|iPod/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
var ANDROID = /Android/i.test(ua);
var INAPP = /Snapchat|Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|Bytedance/i.test(ua);   // navigateur interne d'une appli : installation impossible
var NAV = IOS ? 'Safari' : 'Chrome';
function standalone(){ return (W.matchMedia && W.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; }

/* service worker */
if('serviceWorker' in navigator && /^https:|^http:\/\/localhost/.test(ORI)){
  W.addEventListener('load', function(){ navigator.serviceWorker.register(ORI + '/sw.js', {scope: ORI + '/'}).catch(function(){}); });
}
/* manifeste ajouté ici quand la page n'en a pas (carte client, hors iPhone) */
if(!D.querySelector('link[rel="manifest"]') && !IOS){ var m = D.createElement('link'); m.rel = 'manifest'; m.href = ORI + '/manifest.webmanifest'; D.head.appendChild(m); }

var css = '' +
'@font-face{font-family:Poppins;font-style:normal;font-weight:400;font-display:swap;src:url('+ORI+'/fonts/poppins-400.woff2) format("woff2")}' +
'@font-face{font-family:Poppins;font-style:normal;font-weight:500;font-display:swap;src:url('+ORI+'/fonts/poppins-500.woff2) format("woff2")}' +
'@font-face{font-family:Poppins;font-style:normal;font-weight:600;font-display:swap;src:url('+ORI+'/fonts/poppins-600.woff2) format("woff2")}' +
'@font-face{font-family:Poppins;font-style:normal;font-weight:700;font-display:swap;src:url('+ORI+'/fonts/poppins-700.woff2) format("woff2")}' +
'.lrsk-au{position:fixed;inset:0;z-index:50;background:radial-gradient(120% 60% at 50% 0%,#07386f 0%,#011D3C 62%);color:#fff;display:flex;align-items:center;justify-content:center;padding:calc(24px + env(safe-area-inset-top)) 24px calc(24px + env(safe-area-inset-bottom));font:400 16px/1.5 Poppins,system-ui,sans-serif;text-align:center}' +
'.lrsk-au .in{max-width:360px;width:100%}.lrsk-au img{width:112px;height:112px;border-radius:26px;box-shadow:0 18px 44px rgba(0,0,0,.5),0 0 0 1px rgba(255,255,255,.14)}' +
'.lrsk-au h2:before,.lrsk-sh h3:before,.lrsk-nt h3:before{display:none}' +
'.lrsk-au h2{display:block;margin:26px 0 8px;font:700 26px/1.15 Poppins,system-ui,sans-serif;color:#fff}.lrsk-au p{margin:0 0 28px;color:rgba(255,255,255,.86);font-size:16px}' +
'.lrsk-au .ok{width:100%;min-height:58px;border:0;border-radius:18px;background:#FE8501;color:#011D3C;font:700 19px Poppins,system-ui,sans-serif;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:10px;box-shadow:0 12px 30px rgba(254,133,1,.4)}' +
'.lrsk-au .ok svg{width:22px;height:22px}.lrsk-au .ok:focus-visible,.lrsk-au .pt:focus-visible{outline:3px solid #fff;outline-offset:3px}' +
'.lrsk-au .pt{margin-top:16px;background:none;border:0;color:rgba(255,255,255,.82);font:500 15px Poppins,system-ui,sans-serif;text-decoration:underline;text-underline-offset:4px;cursor:pointer;min-height:44px;padding:0 16px}' +
'.lrsk-au .ms{margin:10px 0 0;min-height:22px;font-size:14px;color:#FFB15C}' +
'.lrsk-to{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(92px + env(safe-area-inset-bottom));z-index:60;max-width:min(92vw,440px);width:max-content;background:#011D3C;color:#fff;border-left:6px solid #FE8501;border-radius:14px;padding:14px 16px;font:600 14.5px/1.4 Poppins,system-ui,sans-serif;box-shadow:0 18px 44px rgba(0,0,0,.45)}' +
'#lrsk-ins{display:flex;align-items:center;gap:14px;background:#FE8501;color:#011D3C;padding:10px max(5vw,16px);font:500 15px/1.3 Poppins,system-ui,sans-serif;position:relative;z-index:14}' +
'#lrsk-ins[hidden]{display:none}' +
'#lrsk-ins img{width:44px;height:44px;border-radius:11px;flex:none;box-shadow:0 2px 8px rgba(1,29,60,.35)}' +
'#lrsk-ins .li-t{flex:1;min-width:0}#lrsk-ins .li-t b{display:block;font-weight:700;font-size:16px}#lrsk-ins .li-t span{display:block;font-size:13px;opacity:.9}' +
'#lrsk-ins .li-go{flex:none;font:700 15px Poppins,system-ui,sans-serif;background:#011D3C;color:#fff;border:0;border-radius:999px;min-height:46px;padding:0 22px;cursor:pointer;display:inline-flex;align-items:center;gap:8px;box-shadow:0 4px 14px rgba(1,29,60,.35)}' +
'#lrsk-ins .li-go svg{width:18px;height:18px;flex:none}' +
'#lrsk-ins .li-go:hover{background:#04305f}#lrsk-ins .li-go:focus-visible,#lrsk-ins .li-x:focus-visible{outline:3px solid #fff;outline-offset:2px}' +
'#lrsk-ins .li-x{flex:none;width:40px;height:40px;border:0;border-radius:50%;background:rgba(1,29,60,.14);color:#011D3C;font:700 20px/1 system-ui,sans-serif;cursor:pointer}' +
'@media (max-width:760px){' +
'#lrsk-ins{position:fixed;left:0;right:0;bottom:0;z-index:14;padding:10px 12px calc(10px + env(safe-area-inset-bottom));gap:10px;box-shadow:0 -8px 28px rgba(1,29,60,.4);border-top:3px solid #011D3C}' +
'#lrsk-ins img{width:44px;height:44px}#lrsk-ins .li-t{display:none}' +
'#lrsk-ins .li-go{flex:1;justify-content:center;padding:0 14px;min-height:50px;font-size:16px}#lrsk-ins .li-x{width:38px;height:38px}' +
'body.lrsk-ins-on{padding-bottom:calc(76px + env(safe-area-inset-bottom))}' +
'body.hascart #lrsk-ins{display:none}}' +
'.lrsk-sh{position:fixed;inset:0;z-index:40;background:rgba(1,29,60,.86);display:flex;align-items:center;justify-content:center;padding:18px 18px 120px;font:400 15px/1.45 Poppins,system-ui,sans-serif}' +
'.lrsk-sh.haut{padding:120px 18px 18px}' +
'.lrsk-sh .bx{background:#fff;color:#0F1B2D;border-radius:22px;max-width:380px;width:100%;padding:22px 20px 18px;box-shadow:0 30px 70px rgba(0,0,0,.5);border-top:6px solid #FE8501}' +
'.lrsk-sh h3{margin:0 0 4px;font:700 20px/1.2 Poppins,system-ui,sans-serif;color:#011D3C}.lrsk-sh .su{margin:0 0 14px;color:#3d4d63;font-size:14px}' +
'.lrsk-sh .st{display:flex;gap:14px;align-items:center;background:#F3F6FA;border-radius:16px;padding:12px 14px;margin-top:10px}' +
'.lrsk-sh .st .n{flex:none;width:30px;height:30px;border-radius:50%;background:#011D3C;color:#fff;font-weight:700;display:flex;align-items:center;justify-content:center}' +
'.lrsk-sh .st .ic{flex:none;width:52px;height:52px;border-radius:13px;background:#fff;border:1px solid #E2E8F0;display:flex;align-items:center;justify-content:center;color:#0A66D8}' +
'.lrsk-sh .st .ic svg{width:30px;height:30px}.lrsk-sh .st p{margin:0;font-size:15px}.lrsk-sh .st b{color:#011D3C}.lrsk-sh .st small{display:block;color:#3d4d63;font-size:12.5px;margin-top:2px}' +
'.lrsk-sh .hp{margin:14px 0 0;font-size:13px;color:#3d4d63}' +
'.lrsk-sh .cp{margin-top:14px;width:100%;min-height:48px;border:0;border-radius:14px;background:#FE8501;color:#011D3C;font:700 16px Poppins,system-ui,sans-serif;cursor:pointer}' +
'.lrsk-sh .ok{margin-top:14px;width:100%;min-height:48px;border:0;border-radius:14px;background:#011D3C;color:#fff;font:700 16px Poppins,system-ui,sans-serif;cursor:pointer}' +
'.lrsk-ar{position:fixed;z-index:41;left:50%;bottom:calc(10px + env(safe-area-inset-bottom));margin-left:-30px;width:60px;height:88px;color:#FE8501;animation:lrskb 1.1s ease-in-out infinite;pointer-events:none;filter:drop-shadow(0 4px 10px rgba(0,0,0,.5))}' +
'.lrsk-ar.haut{left:auto;right:18px;bottom:auto;top:calc(10px + env(safe-area-inset-top));margin:0;transform:rotate(180deg);animation-name:lrskh}' +
'@keyframes lrskb{0%,100%{transform:translateY(-10px)}50%{transform:translateY(6px)}}@keyframes lrskh{0%,100%{transform:rotate(180deg) translateY(-10px)}50%{transform:rotate(180deg) translateY(6px)}}' +
'@media (prefers-reduced-motion:reduce){.lrsk-ar{animation:none}}' +
'.lrsk-nt{max-width:560px;margin:26px auto 8px;background:#fff;border:1px solid #E2E8F0;border-top:5px solid #FE8501;border-radius:18px;padding:20px 18px;font:400 15px/1.45 Poppins,system-ui,sans-serif;color:#0F1B2D;box-shadow:0 10px 30px rgba(1,29,60,.08);text-align:left}' +
'.lrsk-nt h3{margin:0 0 4px;font:700 18px/1.25 Poppins,system-ui,sans-serif;color:#011D3C}.lrsk-nt .su{margin:0 0 14px;font-size:14px;color:#3d4d63}' +
'.lrsk-nt .pu{width:100%;min-height:50px;border:0;border-radius:14px;background:#011D3C;color:#fff;font:700 16px Poppins,system-ui,sans-serif;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:10px}' +
'.lrsk-nt .pu svg{width:20px;height:20px;color:#FFB15C}.lrsk-nt .pu[disabled]{opacity:.6;cursor:default}' +
'.lrsk-nt label.f{display:block;font-weight:600;font-size:14px;margin-bottom:6px;color:#011D3C}' +
'.lrsk-nt input[type=email]{width:100%;font:500 16px Poppins,system-ui,sans-serif;padding:12px 14px;border:2px solid #E2E8F0;border-radius:12px;background:#F3F6FA;color:#0F1B2D}' +
'.lrsk-nt input[type=email]:focus{outline:none;border-color:#FE8501}' +
'.lrsk-nt .ck{display:flex;gap:10px;align-items:flex-start;margin:12px 0;font-size:14px;cursor:pointer}.lrsk-nt .ck input{flex:none;-webkit-appearance:none;appearance:none;width:24px;height:24px;margin:0;border:2px solid #011D3C;border-radius:7px;background:#fff;cursor:pointer}.lrsk-nt .ck input:checked{background:#FE8501 url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%23011D3C%27 stroke-width=%273.4%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27M5 12.5l4.5 4.5L19 7.5%27/%3E%3C/svg%3E") center/18px no-repeat}.lrsk-nt .ck input:focus-visible{outline:3px solid #FE8501;outline-offset:2px}' +
'.lrsk-nt .em{width:100%;min-height:48px;border:0;border-radius:14px;background:#FE8501;color:#011D3C;font:700 16px Poppins,system-ui,sans-serif;cursor:pointer}' +
'.lrsk-nt .ms{min-height:20px;margin:10px 0 0;font-size:14px;font-weight:600}.lrsk-nt .ms.ok{color:#0B6B3A}.lrsk-nt .ms.ko{color:#B42318}' +
'.lrsk-nt .lg{margin:8px 0 0;font-size:12.5px;color:#3d4d63}.lrsk-nt .hp{position:absolute;left:-9999px}';
D.head.appendChild(el('<style id="lrsk-app-css">' + css + '</style>'));

/* ---------- bouton Installer ---------- */
var bip = null, bar = null, mode = '';
var ICO_DL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M4 20h16"/></svg>';
function build(){
  if(bar) return bar;
  bar = el('<div id="lrsk-ins" hidden role="region" aria-label="Installer l\'application LRSK"><img src="' + ORI + '/icons/icon-192.png" alt="" width="44" height="44"><div class="li-t"><b></b><span></span></div><button type="button" class="li-go"></button><button type="button" class="li-x" aria-label="Fermer">×</button></div>');
  D.body.insertBefore(bar, D.body.firstChild);
  bar.querySelector('.li-go').addEventListener('click', go);
  bar.querySelector('.li-x').addEventListener('click', function(){ ls('lrsk-ins-x', String(Date.now())); hide(); });
  return bar;
}
function closed(){ var t = Number(ls('lrsk-ins-x')) || 0; return t && Date.now() - t < 7 * 864e5; }
var ICO_EXT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/></svg>';
function show(md){
  if(standalone() || closed()) return; mode = md; build();
  var ext = md === 'ext';
  bar.querySelector('.li-t b').textContent = ext ? 'Ouvrez LRSK dans ' + NAV : 'Application LRSK';
  bar.querySelector('.li-t span').textContent = ext ? 'L\'installation n\'est pas possible depuis cette application.' : 'Le stock du jour en un geste, depuis votre écran d\'accueil.';
  bar.querySelector('.li-go').innerHTML = ext ? ICO_EXT + 'Ouvrir dans ' + NAV : ICO_DL + 'Installer l\'application';
  bar.setAttribute('aria-label', ext ? 'Ouvrir dans ' + NAV : 'Installer l\'application LRSK');
  bar.hidden = false; D.body.classList.add('lrsk-ins-on');
}
function hide(){ if(bar) bar.hidden = true; D.body.classList.remove('lrsk-ins-on'); }
function go(){
  if(mode === 'bip' && bip){ var p = bip; bip = null; try { p.prompt(); } catch(e){} if(p.userChoice && p.userChoice.then) p.userChoice.then(function(c){ if(c && c.outcome === 'accepted') hide(); else mode = ANDROID ? 'menu' : 'fin'; }, function(){}); return; }
  if(mode === 'ext') return dehors();
  if(mode === 'ios') return sheet('ios');
  if(mode === 'fin') return hide();
  sheet('menu');
}
W.addEventListener('beforeinstallprompt', function(e){ e.preventDefault(); if(INAPP) return; bip = e; show('bip'); });
W.addEventListener('appinstalled', function(){ bip = null; ls('lrsk-app', '1'); hide(); shut(); });
if(W.matchMedia){ var mq = W.matchMedia('(display-mode: standalone)'); var on = function(){ if(standalone()){ hide(); shut(); } }; if(mq.addEventListener) mq.addEventListener('change', on); else if(mq.addListener) mq.addListener(on); }

var SHARE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3"/><path d="M8 6.5L12 3l4 3.5"/><path d="M8 10H6.5A1.5 1.5 0 0 0 5 11.5v8A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-8A1.5 1.5 0 0 0 17.5 10H16"/></svg>';
var PLUS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/></svg>';
var DOTS = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>';
var ARROW = '<svg viewBox="0 0 60 88" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M30 6v70"/><path d="M8 54l22 24 22-24"/></svg>';
var sh = null, ar = null;
function shut(){ if(sh){ sh.remove(); sh = null; } if(ar){ ar.remove(); ar = null; } }
/* ouverte depuis Snapchat, Instagram… : on renvoie vers le vrai navigateur */
function copier(t){
  if(navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t);
  return new Promise(function(ok, ko){ var a = D.createElement('textarea'); a.value = t; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;left:-9999px'; D.body.appendChild(a); a.select(); try { D.execCommand('copy') ? ok() : ko(); } catch(e){ ko(e); } a.remove(); });
}
function dehors(){
  var u = location.href;
  try {
    if(IOS) location.href = 'x-safari-' + u;
    else if(!location.hash) location.href = 'intent://' + location.host + location.pathname + location.search + '#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=' + encodeURIComponent(u) + ';end';
  } catch(e){}
  setTimeout(function(){ if(!D.hidden) sheet('ext'); }, IOS || !location.hash ? 1200 : 0);
}
function sheet(kind){
  shut();
  var haut = kind === 'ios' ? !IPHONE_SAFARI : true;
  var body = kind === 'ext'
    ? '<h3>Ouvrir dans ' + NAV + '</h3><p class="su">Cette page est ouverte dans une application. Pour installer LRSK, passez par ' + NAV + '.</p>' +
      '<div class="st"><span class="n">1</span><span class="ic">' + DOTS.replace('<svg', '<svg style="transform:rotate(90deg)"') + '</span><p>Touchez <b>···</b><small>en haut de l\'écran</small></p></div>' +
      '<div class="st"><span class="n">2</span><span class="ic">' + ICO_EXT + '</span><p>Choisissez <b>Ouvrir dans le navigateur</b><small>ou Ouvrir dans ' + NAV + '</small></p></div>' +
      '<button type="button" class="cp">Copier le lien</button><p class="hp" data-cp role="status">Vous pouvez aussi coller le lien dans ' + NAV + '.</p>'
    : kind === 'ios'
    ? '<h3>Installer LRSK sur votre ' + (/iPad|Macintosh/.test(ua) ? 'iPad' : 'iPhone') + '</h3><p class="su">Deux gestes, moins de dix secondes.</p>' +
      '<div class="st"><span class="n">1</span><span class="ic">' + SHARE + '</span><p>Touchez <b>Partager</b><small>ou ··· puis Partager</small></p></div>' +
      '<div class="st"><span class="n">2</span><span class="ic">' + PLUS + '</span><p>Choisissez <b>Sur l\'écran d\'accueil</b><small>puis touchez Ajouter</small></p></div>' +
      '<p class="hp">Si vous ne voyez pas Partager, ouvrez d\'abord la page dans Safari.</p>'
    : '<h3>Installer l\'application LRSK</h3><p class="su">Depuis le menu de votre navigateur.</p>' +
      '<div class="st"><span class="n">1</span><span class="ic">' + DOTS + '</span><p>Ouvrez le <b>menu ⋮</b><small>en haut à droite</small></p></div>' +
      '<div class="st"><span class="n">2</span><span class="ic">' + PLUS + '</span><p>Touchez <b>Installer</b><small>ou Ajouter à l\'écran d\'accueil</small></p></div>';
  sh = el('<div class="lrsk-sh' + (haut ? ' haut' : '') + '" role="dialog" aria-modal="true" aria-label="Installer l\'application"><div class="bx">' + body + '<button type="button" class="ok">J\'ai compris</button></div></div>');
  ar = el('<div class="lrsk-ar' + (haut ? ' haut' : '') + '">' + ARROW + '</div>');
  D.body.appendChild(sh); D.body.appendChild(ar);
  sh.addEventListener('click', function(e){ if(e.target === sh || e.target.classList.contains('ok')) shut(); });
  var cp = sh.querySelector('.cp'); if(cp) cp.addEventListener('click', function(){ var m = sh.querySelector('[data-cp]'); copier(location.href).then(function(){ m.textContent = 'Lien copié. Collez-le dans ' + NAV + '.'; }, function(){ m.textContent = 'Copie impossible : touchez ··· puis Ouvrir dans le navigateur.'; }); });
  sh.querySelector('.ok').focus();
}
D.addEventListener('keydown', function(e){ if(e.key === 'Escape') shut(); });

function start(){
  if(standalone()) return;
  if(INAPP) return show('ext');
  if(IOS) return show('ios');
  if(ANDROID) setTimeout(function(){ if(!bip && !standalone() && (!bar || bar.hidden)) show('menu'); }, 3000);
}
/* ---------- notifications : push d'abord, e-mail en secours (inactif tant que config.js est vide) ---------- */
var BELL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7 2.5 7h-17S6 15 6 9z"/><path d="M10 20a2.2 2.2 0 0 0 4 0"/></svg>';
function b64u(s){ var p = s.replace(/-/g, '+').replace(/_/g, '/'); while(p.length % 4) p += '='; var r = atob(p), a = new Uint8Array(r.length); for(var i = 0; i < r.length; i++) a[i] = r.charCodeAt(i); return a; }
function post(data){
  var b = new URLSearchParams(); Object.keys(data).forEach(function(k){ b.append(k, data[k]); });
  return fetch(CFG.API_URL, {method: 'POST', mode: 'no-cors', body: b});
}
/* identifiant anonyme de l'appareil : relie un abonnement à ses commandes, sans nom ni e-mail */
function aboId(){
  var id = ls('lrsk-abo');
  if(!id){ var a = new Uint8Array(16); crypto.getRandomValues(a); id = Array.prototype.map.call(a, function(x){ return ('0' + x.toString(16)).slice(-2); }).join(''); ls('lrsk-abo', id); }
  if(W.caches) caches.open('lrsk-etat').then(function(c){ return c.put(ORI + '/__abo', new Response(id)); }).catch(function(){});
  return id;
}
var pushCap = 'serviceWorker' in navigator && 'PushManager' in W && 'Notification' in W;
function pushReady(){ return !!(CFG.API_URL && CFG.VAPID_PUBLIC); }
function perm(){ return pushCap ? Notification.permission : 'absent'; }
function page(){ return /carte/.test(location.pathname) ? 'carte' : 'catalogue'; }
function abonner(){
  if(!pushReady()) return Promise.reject(new Error('apercu'));
  return Notification.requestPermission().then(function(r){
    if(r !== 'granted') throw new Error('refus');
    return navigator.serviceWorker.ready;
  }).then(function(reg){ return reg.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: b64u(CFG.VAPID_PUBLIC)}); })
  .then(function(sub){ ls('lrsk-push', '1'); return post({action: 'abonnement', id: aboId(), abonnement: JSON.stringify(sub), source: page()}); });
}
function notif(){
  var host = D.getElementById('lrsk-notif'); if(!host) return;
  host.textContent = '';
  var ap = AP === '1' || AP === 'push', apMail = AP === 'mail';
  if(!CFG.API_URL && !ap && !apMail) return;
  var p = perm(), h = '', mail = false;
  if(apMail){ mail = true; }
  else if(ap || (pushReady() && pushCap && p === 'default')) h += '<button type="button" class="pu">' + BELL + '<span>M\'avertir des nouveautés</span></button><p class="ms" data-m="p" role="status"></p>';
  else if(pushReady() && pushCap && p === 'granted') h += '<p class="ms ok" style="margin:0">Notifications activées sur cet appareil.</p>';
  else if(pushReady() && !pushCap && IOS && !standalone()) h += '<p class="lg" style="margin:0;font-size:14px">Installez d\'abord l\'application pour activer les notifications.</p>';
  else mail = true;
  if(mail) h += (apMail || p === 'denied' ? '<p class="lg" style="margin:0 0 12px;font-size:14px">Les notifications sont désactivées sur cet appareil. Vous pouvez recevoir les nouveautés par e-mail.</p>' : '') +
    '<form novalidate><label class="f" for="lrsk-em">Votre e-mail (facultatif)</label><input id="lrsk-em" type="email" name="email" autocomplete="email" inputmode="email" placeholder="nom@exemple.com"><input class="hp" type="text" name="site" tabindex="-1" autocomplete="off" aria-hidden="true">' +
    '<label class="ck"><input type="checkbox" name="ok"><span>J\'accepte de recevoir les nouveautés LRSK par e-mail. Désinscription en un clic.</span></label>' +
    '<button type="submit" class="em">Recevoir les nouveautés</button><p class="ms" data-m="e" role="status"></p><p class="lg">Votre adresse sert uniquement à ces messages. Export uniquement.</p></form>';
  host.appendChild(el('<section class="lrsk-nt" aria-label="Être informé des nouveautés"><h3>Restez informé</h3><p class="su">Nouvelle gamme au catalogue, offre professionnelle, commande prête.</p>' + h + '</section>'));
  var say = function(w, t, ok){ var q = host.querySelector('[data-m="' + w + '"]'); if(q){ q.textContent = t; q.className = 'ms ' + (ok ? 'ok' : 'ko'); } };
  var f = host.querySelector('form');
  if(f) f.addEventListener('submit', function(e){
    e.preventDefault();
    var em = f.email.value.trim();
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) return say('e', 'Indiquez une adresse e-mail valide.', false);
    if(!f.ok.checked) return say('e', 'Cochez la case pour accepter de recevoir les nouveautés.', false);
    if(f.site.value) return;
    if(!CFG.API_URL) return say('e', 'Aperçu : l\'inscription n\'est pas encore activée.', true);
    post({action: 'email', id: aboId(), email: em, consentement: 'oui', source: page()}).then(function(){ f.reset(); say('e', 'Merci, votre inscription est enregistrée.', true); }, function(){ say('e', 'Envoi impossible pour le moment. Réessayez plus tard.', false); });
  });
  var pb = host.querySelector('.pu');
  if(pb) pb.addEventListener('click', function(){
    pb.disabled = true;
    abonner().then(function(){ notif(); }, function(e){
      pb.disabled = false;
      if(e && e.message === 'apercu') return say('p', 'Aperçu : les notifications ne sont pas encore activées.', true);
      if(e && e.message === 'refus') return notif();
      say('p', 'Activation impossible sur cet appareil pour le moment.', false);
    });
  });
}
/* première ouverture de l'application installée : un seul bouton « Autoriser » */
function autoriser(){
  var force = AP === 'autoriser';
  if(!force && !(standalone() && pushReady() && pushCap && perm() === 'default' && !ls('lrsk-au'))) return;
  var o = el('<div class="lrsk-au" role="dialog" aria-modal="true" aria-label="Activer les notifications"><div class="in"><img src="' + ORI + '/icons/icon-512.png" alt="LRSK" width="112" height="112"><h2>Activez les notifications</h2><p>Nouvelle gamme au catalogue, offre professionnelle, commande prête : vous êtes averti tout de suite.</p><button type="button" class="ok">' + BELL + 'Autoriser</button><button type="button" class="pt">Plus tard</button><p class="ms" role="status"></p></div></div>');
  D.body.appendChild(o);
  var fin = function(){ ls('lrsk-au', String(Date.now())); o.remove(); notif(); };
  o.querySelector('.pt').addEventListener('click', fin);
  o.querySelector('.ok').addEventListener('click', function(){
    var b = this; b.disabled = true;
    abonner().then(fin, function(e){ if(e && e.message === 'apercu'){ b.disabled = false; o.querySelector('.ms').textContent = 'Aperçu : les notifications ne sont pas encore activées.'; return; } fin(); });
  });
}
/* commande : en plus de WhatsApp (inchangé), la demande est notée dans la feuille du boss */
function toast(t){ var x = el('<div class="lrsk-to" role="status"></div>'); x.textContent = t; D.body.appendChild(x); setTimeout(function(){ x.remove(); }, 9000); }
function commandes(){
  var b = D.getElementById('sendWa'); if(!b) return;
  b.addEventListener('click', function(){
    try {
      var who = (D.getElementById('who') || {}).value || ''; if(!who.trim()) return;
      var ref = (D.getElementById('ref') || {}).textContent || '', lignes = (D.getElementById('recap') || {}).textContent || '';
      var m = /#LR-[0-9A-Z-]+/.exec(ref + ' ' + lignes); ref = m ? m[0] : ref.trim();
      if(CFG.API_URL){
        var d = new URLSearchParams(); d.append('action', 'commande'); d.append('reference', ref); d.append('pseudo', who.trim().slice(0, 40)); d.append('lignes', lignes.slice(0, 6000)); d.append('vendeur', D.documentElement.dataset.vend || ''); d.append('id', aboId());
        if(!(navigator.sendBeacon && navigator.sendBeacon(CFG.API_URL, d))) fetch(CFG.API_URL, {method: 'POST', mode: 'no-cors', body: d, keepalive: true}).catch(function(){});
      }
      if(CFG.API_URL || AP) toast('Demande reçue, référence ' + ref + '. Votre interlocuteur LRSK vous confirme la suite.');
    } catch(e){}
  }, true);
}
function init(){ start(); notif(); autoriser(); commandes(); }
if(D.readyState === 'loading') D.addEventListener('DOMContentLoaded', init); else init();
W.LRSK_APP = {cfg: CFG, standalone: standalone, notif: notif, autoriser: autoriser};
})();
