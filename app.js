// ══════════════════════════════════════════════════════════
//  SMART TRANSPORT SECURITY — Firebase App Logic
//  Firebase Web SDK v9 (modular) via CDN
// ══════════════════════════════════════════════════════════

import { initializeApp }            from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getDatabase, ref, onValue } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";

// ── Firebase Config ──────────────────────────────────────
const firebaseConfig = {
  apiKey:            "AIzaSyBrbxtNzYyj2z6n8Rkh5hggMbumlwzz9RM",
  authDomain:        "freshair-ae7ac.firebaseapp.com",
  databaseURL:       "https://freshair-ae7ac-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId:         "freshair-ae7ac",
  storageBucket:     "freshair-ae7ac.firebasestorage.app",
  messagingSenderId: "281645449615",
  appId:             "1:281645449615:web:17e88aba105c97cbb94bfa",
  measurementId:     "G-KX84QJ5ZN1"
};

const fbApp = initializeApp(firebaseConfig);
const db    = getDatabase(fbApp);

// ── Helper: safe getElementById ──────────────────────────
function el(id) { return document.getElementById(id); }

// ── State ─────────────────────────────────────────────────
let soundEnabled = false;
let alarmPlaying = false;
let isTheft      = false;
let lastMapKey   = '';

// ════════════════════════════════════════════════
//  CLOCK
// ════════════════════════════════════════════════
function updateClock() {
  const now = new Date();
  el('liveClock').textContent = now.toLocaleTimeString('en-GB', { hour12: false });
  el('liveDate').textContent  = now.toLocaleDateString('en-GB', {
    weekday: 'short', day: '2-digit', month: 'short', year: 'numeric'
  }).toUpperCase();
}
setInterval(updateClock, 1000);
updateClock();

function stampUpdate() {
  el('lastUpdateTime').textContent = 'Last update: ' + new Date().toLocaleTimeString();
}

// ════════════════════════════════════════════════
//  CONNECTION STATUS
// ════════════════════════════════════════════════
onValue(ref(db, '.info/connected'), (snap) => {
  const connected = snap.val() === true;
  el('connDot').className  = 'conn-dot ' + (connected ? 'connected' : 'disconnected');
  el('connText').textContent = connected ? 'CONNECTED' : 'DISCONNECTED';
  el('connBadge').style.borderColor = connected
    ? 'rgba(0,255,157,0.4)'
    : 'rgba(255,42,74,0.4)';
});

// ════════════════════════════════════════════════
//  TEMPERATURE
// ════════════════════════════════════════════════
onValue(ref(db, '/data/temperature'), (snap) => {
  const raw = snap.val();
  if (raw == null) {
    el('tempNum').textContent    = '--';
    el('tempStatus').textContent = 'No data';
    el('tempBar').style.width    = '0%';
    return;
  }
  const val = parseFloat(raw);
  el('tempNum').textContent = isNaN(val) ? String(raw) : val.toFixed(1);
  el('tempBar').style.width = Math.min(Math.max((val / 60) * 100, 0), 100) + '%';

  const numEl = el('tempNum');
  numEl.className = 'val-num';
  if (val >= 40)      { numEl.classList.add('temp-hot');  el('tempStatus').textContent = '⚠ CRITICAL — OVERHEATING'; }
  else if (val >= 28) { numEl.classList.add('temp-warm'); el('tempStatus').textContent = '⚠ High Temperature'; }
  else                { numEl.classList.add('temp-cool'); el('tempStatus').textContent = '✓ Temperature Normal'; }
  stampUpdate();
});

// ════════════════════════════════════════════════
//  HUMIDITY
// ════════════════════════════════════════════════
onValue(ref(db, '/data/humidity'), (snap) => {
  const raw = snap.val();
  if (raw == null) {
    el('humNum').textContent    = '--';
    el('humStatus').textContent = 'No data';
    el('humBar').style.width    = '0%';
    return;
  }
  const val = parseFloat(raw);
  el('humNum').textContent = isNaN(val) ? String(raw) : val.toFixed(1);
  el('humBar').style.width = Math.min(Math.max(val, 0), 100) + '%';

  const numEl = el('humNum');
  numEl.className = 'val-num';
  if (val > 80)      { numEl.classList.add('val-red');   el('humStatus').textContent = '⚠ CRITICAL — High Humidity'; }
  else if (val > 60) { numEl.classList.add('val-amber'); el('humStatus').textContent = '⚠ Elevated Humidity'; }
  else               { numEl.classList.add('val-blue');  el('humStatus').textContent = '✓ Humidity Normal'; }
  stampUpdate();
});

// ════════════════════════════════════════════════
//  MOTION SENSOR
// ════════════════════════════════════════════════
onValue(ref(db, '/data/motion'), (snap) => {
  const raw = snap.val();
  if (raw == null) {
    el('motionLabel').textContent = '--';
    el('motionRing').className    = 'motion-ring';
    el('motionStatus').textContent = 'No data';
    return;
  }
  const s        = String(raw).trim().toLowerCase();
  const detected = raw === true || raw === 1 || s === 'true' || s === 'detected' || s === '1';

  el('motionRing').className     = 'motion-ring ' + (detected ? 'detected' : 'clear');
  el('motionLabel').textContent  = detected ? 'DETECTED' : 'CLEAR';
  el('motionLabel').className    = detected ? 'val-red'  : 'val-green';
  el('motionStatus').textContent = detected ? '🚨 Motion Event Active' : '✓ No Motion Detected';
  stampUpdate();
});

// ════════════════════════════════════════════════
//  FAN CONTROL
// ════════════════════════════════════════════════
onValue(ref(db, '/control/fan'), (snap) => {
  const raw = snap.val();
  console.log('[Fan] Firebase raw value:', raw, '| type:', typeof raw);

  if (raw == null) {
    el('fanLabel').textContent  = '--';
    el('fanStatus').textContent = 'No data';
    el('fanIconEl').classList.remove('spinning');
    return;
  }

  const s  = String(raw).trim().toLowerCase();
  const on = (raw === true) || (raw === 1) || (s === 'true') || (s === 'on') || (s === '1');
  console.log('[Fan] Resolved → on:', on);

  if (on) {
    el('fanLabel').textContent  = 'Fan ON';
    el('fanLabel').className    = 'val-green';
    el('fanIconEl').classList.add('spinning');
    el('fanStatus').textContent = '✓ Fan Running';
  } else {
    el('fanLabel').textContent  = 'Fan OFF';
    el('fanLabel').className    = 'val-red';
    el('fanIconEl').classList.remove('spinning');
    el('fanStatus').textContent = '⚪ Fan Stopped';
  }
  stampUpdate();
});

// ════════════════════════════════════════════════
//  SYSTEM MODE
// ════════════════════════════════════════════════
onValue(ref(db, '/control/systemMode'), (snap) => {
  const raw = snap.val();
  el('modeLabel').textContent = raw != null ? String(raw).toUpperCase() : '--';
  stampUpdate();
});

// ════════════════════════════════════════════════
//  ALERT STATUS
// ════════════════════════════════════════════════
onValue(ref(db, '/alerts/status'), (snap) => {
  const raw = snap.val();
  if (raw == null) { el('alertLabel').textContent = 'Loading…'; return; }

  isTheft = String(raw).toUpperCase() === 'THEFT DETECTED';

  if (isTheft) {
    el('alertRing').className   = 'alert-ring threat';
    el('alertLabel').textContent = 'THEFT DETECTED';
    el('alertLabel').className  = 'val-red';
    el('theftBanner').style.display = 'block';
    window.scrollTo({ top: 0, behavior: 'smooth' });
    triggerAlarm();
  } else {
    el('alertRing').className   = 'alert-ring safe';
    el('alertLabel').textContent = 'SYSTEM SECURE';
    el('alertLabel').className  = 'val-green';
    el('theftBanner').style.display = 'none';
    stopAlarm();
  }
  stampUpdate();
});

// ════════════════════════════════════════════════
//  ALERT LOCATION  (show readable coords, not raw URL)
// ════════════════════════════════════════════════
onValue(ref(db, '/alerts/location'), (snap) => {
  const raw = snap.val();
  if (raw == null) { el('alertLocText').textContent = '--'; return; }

  // Strip Google Maps URL prefix → extract "lat,lng" portion
  const clean = String(raw)
    .replace(/^https?:\/\/[^?]+\?q=/i, '')  // remove URL prefix
    .replace(/&.*$/, '')                      // remove URL tail params
    .trim();

  el('alertLocText').textContent = clean || '--';
});

// ════════════════════════════════════════════════
//  SMS ALERT MESSAGE
// ════════════════════════════════════════════════
onValue(ref(db, '/alerts/sms'), (snap) => {
  const raw = snap.val();
  el('smsMsg').textContent = (raw != null && String(raw).trim() !== '') ? String(raw) : 'No messages.';
  stampUpdate();
});

// ════════════════════════════════════════════════
//  SOS ACTIVE
// ════════════════════════════════════════════════
onValue(ref(db, '/alerts/sosActive'), (snap) => {
  const raw    = snap.val();
  const active = raw === true || raw === 1 || String(raw).toLowerCase() === 'true';

  el('sosText').textContent = active ? 'ACTIVE' : 'INACTIVE';
  el('sosText').className   = active ? 'sos-active' : '';
  el('sosBadge').style.display = active ? 'flex' : 'none';
  stampUpdate();
});

// ════════════════════════════════════════════════
//  LIVE GPS — Browser Geolocation (NOT Firebase)
// ════════════════════════════════════════════════
function updateMapCoords(lat, lng, acc) {
  const key = lat.toFixed(5) + ',' + lng.toFixed(5);
  if (key === lastMapKey) return;
  lastMapKey = key;

  const accBadge = acc != null
    ? `<span style="color:var(--text-dim);font-size:10px;margin-left:6px">±${acc}m</span>`
    : '';

  el('mapLocText').innerHTML =
    `<i class="fas fa-location-dot" style="color:var(--green)"></i>
     <span style="color:var(--green);text-shadow:0 0 8px var(--green-glow)">
       ${lat.toFixed(6)}, ${lng.toFixed(6)}
     </span>${accBadge}
     <a href="https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=15/${lat}/${lng}"
        target="_blank"
        style="color:var(--blue);font-size:10px;margin-left:10px;">Open ↗</a>`;

  const d   = 0.008;
  const src = `https://www.openstreetmap.org/export/embed.html`
            + `?bbox=${lng-d},${lat-d},${lng+d},${lat+d}`
            + `&layer=mapnik&marker=${lat},${lng}`;

  el('mapFrame').src           = src;
  el('mapFrame').style.display = 'block';
  el('mapLoading').style.display = 'none';
}

function startBrowserGPS() {
  if (!navigator.geolocation) {
    el('mapLocText').textContent = '⚠ Geolocation not supported by this browser.';
    return;
  }
  navigator.geolocation.watchPosition(
    (pos) => {
      updateMapCoords(
        pos.coords.latitude,
        pos.coords.longitude,
        Math.round(pos.coords.accuracy)
      );
    },
    (err) => {
      console.warn('[GPS]', err.message);
      el('mapLocText').innerHTML =
        `<i class="fas fa-triangle-exclamation" style="color:var(--amber)"></i>
         <span style="color:var(--amber)"> ${err.message}</span>`;
    },
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 4000 }
  );
}
startBrowserGPS();

// ════════════════════════════════════════════════
//  ALARM — Web Audio API Siren (no OGG file needed)
// ════════════════════════════════════════════════
let audioCtx   = null;
let sirenTimer = null;

function getAudioCtx() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

// One siren sweep: 400 Hz → 900 Hz → 400 Hz over 1 second
function playSirenPulse() {
  const ctx  = getAudioCtx();
  const now  = ctx.currentTime;
  const osc  = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(400, now);
  osc.frequency.linearRampToValueAtTime(900, now + 0.5);
  osc.frequency.linearRampToValueAtTime(400, now + 1.0);

  gain.gain.setValueAtTime(0,    now);
  gain.gain.linearRampToValueAtTime(0.35, now + 0.06);
  gain.gain.linearRampToValueAtTime(0.35, now + 0.94);
  gain.gain.linearRampToValueAtTime(0,    now + 1.0);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 1.0);
}

function triggerAlarm() {
  if (!soundEnabled || alarmPlaying) return;
  alarmPlaying = true;
  playSirenPulse();
  sirenTimer = setInterval(playSirenPulse, 1050);
}

function stopAlarm() {
  if (!alarmPlaying) return;
  clearInterval(sirenTimer);
  sirenTimer   = null;
  alarmPlaying = false;
}

// ════════════════════════════════════════════════
//  SOUND TOGGLE BUTTON
// ════════════════════════════════════════════════
window.toggleSound = function () {
  soundEnabled = !soundEnabled;

  if (soundEnabled) {
    el('soundToggleBtn').classList.add('active');
    el('soundIcon').className  = 'fas fa-volume-high';
    el('soundLabel').textContent = 'Sound ON';
    if (isTheft) triggerAlarm();
  } else {
    el('soundToggleBtn').classList.remove('active');
    el('soundIcon').className  = 'fas fa-volume-xmark';
    el('soundLabel').textContent = 'Enable Sound';
    stopAlarm();
  }
};
