/* === AWMU C: REAL-TIME GEO-ATTENDANCE (5M POLYGON), BIOMETRICS & TZ CALENDAR === */
let gateLogs = [], tzHolidays = [], mkuuAttTab = "live", repPeriod = "day", repDateRef = new Date().toISOString().slice(0, 10);

const TZ_FIXED_HOLIDAYS = {
  "01-01": "Mwaka Mpya", "01-12": "Mapinduzi Day (Zanzibar)", "04-07": "Karume Day",
  "04-26": "Siku ya Muungano", "05-01": "Mei Mosi (Wafanyakazi)", "07-07": "Saba Saba",
  "08-08": "Nane Nane", "10-14": "Nyerere Day", "12-09": "Siku ya Uhuru",
  "12-25": "Krismasi", "12-26": "Boxing Day"
};

const _origSyncSetGeo = syncSettings;
syncSettings = async function () {
  await _origSyncSetGeo();
  if (!db) return;
  try {
    const { data, error } = await db.from("school_settings")
      .select("office_geojson,geo_radius_m,geo_buffer_m,att_state_date,att_force_state").eq("id", 1).single();
    if (!error && data) {
      schoolSettings.officeGeojson = data.office_geojson || "";
      schoolSettings.geoRadiusM = Number(data.geo_radius_m ?? 5);
      schoolSettings.geoBufferM = Number(data.geo_buffer_m ?? 10);
      schoolSettings.attStateDate = data.att_state_date || "";
      schoolSettings.attForceState = data.att_force_state || "auto";
      save(K.set, schoolSettings);
    }
  } catch {}
};

const _origSyncStfGeo = syncStaffFromDb;
syncStaffFromDb = async function () {
  await _origSyncStfGeo();
  if (!db) return;
  try {
    const { data, error } = await db.from("staff_members").select("staff_id,bio_cred_id");
    if (!error && data) {
      data.forEach(r => {
        const s = staffList.find(x => x.id === r.staff_id);
        if (s) s.bioCredId = r.bio_cred_id || "";
      });
      if (currentStaffObj) {
        const me = staffList.find(x => x.id === currentStaffObj.id);
        if (me) currentStaffObj.bioCredId = me.bioCredId || "";
      }
      save(K.stf, staffList);
    }
  } catch {}
};

async function syncGateLogs() {
  if (!db) return;
  try {
    const { data, error } = await db.from("teacher_gate_logs").select("*").order("sign_in_at", { ascending: true });
    if (!error && data) gateLogs = data;
  } catch {}
}

async function syncTzHolidays() {
  if (!db) return;
  try {
    const { data, error } = await db.from("tz_holidays").select("*").order("hol_date", { ascending: true });
    if (!error && data) tzHolidays = data;
  } catch {}
}

async function getServerEatNow() {
  if (db) {
    try {
      const { data, error } = await db.rpc("get_eat_now");
      if (!error && data) {
        const [dStr, tStr, isoDay] = String(data).split(" ");
        return { dateStr: dStr, timeStr: tStr.slice(0, 5), hhmm: Number(tStr.slice(0, 2)) * 60 + Number(tStr.slice(3, 5)), dow: Number(isoDay) };
      }
    } catch {}
  }
  const eat = new Date(Date.now() + (3 * 3600000) + (new Date().getTimezoneOffset() * 60000));
  const dStr = eat.toISOString().slice(0, 10), tStr = eat.toTimeString().slice(0, 5);
  const dow = eat.getDay() === 0 ? 7 : eat.getDay();
  return { dateStr: dStr, timeStr: tStr, hhmm: eat.getHours() * 60 + eat.getMinutes(), dow };
}

function getHolidayInfo(dateStr, dow) {
  if (dow === 6 || dow === 7) return { isOff: true, title: dow === 6 ? "Jumamosi (Mapumziko)" : "Jumapili (Mapumziko)" };
  const mmdd = dateStr.slice(5, 10);
  if (TZ_FIXED_HOLIDAYS[mmdd]) return { isOff: true, title: `Sikukuu: ${TZ_FIXED_HOLIDAYS[mmdd]}` };
  const custom = tzHolidays.find(h => h.hol_date === dateStr);
  if (custom) return { isOff: true, title: `${custom.hol_type}: ${custom.title}` };
  return { isOff: false, title: "" };
}

function isSecondMaster() {
  return currentStaffObj && (currentStaffObj.position || "").toLowerCase().includes("makamu mkuu wa shule");
}

function parseOfficeGeo(raw) {
  if (!raw || !raw.trim()) return null;
  const txt = raw.trim();
  const simple = txt.match(/^(-?\d+\.?\d*)\s*,\s*(-?\d+\.?\d*)$/);
  if (simple) return { type: "Point", lat: parseFloat(simple[1]), lng: parseFloat(simple[2]) };
  try {
    const j = JSON.parse(txt);
    const geom = j.type === "FeatureCollection" ? j.features?.[0]?.geometry : (j.type === "Feature" ? j.geometry : j);
    if (!geom) return null;
    if (geom.type === "Point") return { type: "Point", lat: geom.coordinates[1], lng: geom.coordinates[0] };
    if (geom.type === "Polygon") return { type: "Polygon", ring: geom.coordinates[0].map(c => [c[1], c[0]]) };
  } catch {}
  return null;
}

function haversineM(lat1, lon1, lat2, lon2) {
  const R = 6371000, rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad, dLon = (lon2 - lon1) * rad;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function pointInRing(lat, lng, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], yi = ring[i][1], xj = ring[j][0], yj = ring[j][1];
    if (((yi > lng) !== (yj > lng)) && (lat < (xj - xi) * (lng - yi) / (yj - yi + 1e-12) + xi)) inside = !inside;
  }
  return inside;
}

function distToGeoM(lat, lng, geo) {
  if (!geo) return Infinity;
  if (geo.type === "Point") return haversineM(lat, lng, geo.lat, geo.lng);
  if (geo.type === "Polygon") {
    if (pointInRing(lat, lng, geo.ring)) return 0;
    const mLat = 111320, mLng = 111320 * Math.cos(lat * Math.PI / 180);
    let minD = Infinity;
    for (let i = 0; i < geo.ring.length - 1; i++) {
      const ax = (geo.ring[i][1] - lng) * mLng, ay = (geo.ring[i][0] - lat) * mLat;
      const bx = (geo.ring[i + 1][1] - lng) * mLng, by = (geo.ring[i + 1][0] - lat) * mLat;
      const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy;
      const t = len2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len2)) : 0;
      const d = Math.hypot(ax + t * dx, ay + t * dy);
      if (d < minD) minD = d;
    }
    return minD;
  }
  return Infinity;
}

function bufToB64(buf) { return btoa(String.fromCharCode(...new Uint8Array(buf))); }
function b64ToBuf(b64) { return Uint8Array.from(atob(b64), c => c.charCodeAt(0)); }

async function enrollStaffBiometric() {
  if (!window.PublicKeyCredential || !navigator.credentials) { alert("Kivinjari hiki hakiauni Fingerprint/Face Scan. Tumia Chrome kwenye https://."); return; }
  try {
    const cred = await navigator.credentials.create({
      publicKey: {
        challenge: crypto.getRandomValues(new Uint8Array(32)),
        rp: { name: schoolSettings.name || "Shule Portal" },
        user: { id: new TextEncoder().encode(currentStaffObj.id), name: currentStaffObj.id, displayName: currentStaffObj.name },
        pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }],
        authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required" },
        timeout: 60000
      }
    });
    const cid = bufToB64(cred.rawId);
    if (db) await db.from("staff_members").update({ bio_cred_id: cid }).eq("staff_id", currentStaffObj.id);
    currentStaffObj.bioCredId = cid;
    renderStaffSubPage("✅ Fingerprint / Face Scan imesajiliwa kwenye simu hii!");
  } catch (e) { alert("Imeshindikana kusajili Biometric: " + e.message); }
}

async function verifyStaffBiometric(credId) {
  const assertion = await navigator.credentials.get({
    publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      allowCredentials: [{ type: "public-key", id: b64ToBuf(credId) }],
      userVerification: "required", timeout: 60000
    }
  });
  return Boolean(assertion);
}
// === MWISHO WA GEO 1 ===
function formatEatTime(iso) {
  if (!iso) return "-";
  try { return new Date(iso).toLocaleTimeString("en-GB", { timeZone: "Africa/Dar_es_Salaam", hour: "2-digit", minute: "2-digit" }); }
  catch { return String(iso).slice(11, 16); }
}

function getAttMeta(eat) {
  const hol = getHolidayInfo(eat.dateStr, eat.dow);
  const cutoffMin = (eat.dow === 1 || eat.dow === 4) ? (7 * 60 + 12) : (7 * 60 + 25);
  const cutoffStr = (eat.dow === 1 || eat.dow === 4) ? "07:12" : "07:25";
  const outMin = (eat.dow === 5) ? (12 * 60 + 20) : (15 * 60 + 45);
  const outStr = (eat.dow === 5) ? "12:20" : "15:45";
  const fState = (schoolSettings.attStateDate === eat.dateStr) ? (schoolSettings.attForceState || "auto") : "auto";
  const isClosed = fState === "closed" ? true : (fState === "open" ? false : eat.hhmm > cutoffMin);
  return { hol, cutoffMin, cutoffStr, outMin, outStr, fState, isClosed };
}

function getCurrentGps() {
  return new Promise((res, rej) => {
    if (!navigator.geolocation) { rej(new Error("Simu haina GPS.")); return; }
    navigator.geolocation.getCurrentPosition(res, e => rej(new Error(e.code === 1 ? "Ruhusu Location (GPS) kwenye browser!" : "Imeshindwa kupata GPS.")), { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
  });
}

async function doGeoSignIn(useBio) {
  const geo = parseOfficeGeo(schoolSettings.officeGeojson);
  if (!geo) { alert("Eneo la Administration Block halijawekwa bado na Mkuu!"); return; }
  const eat = await getServerEatNow();
  const meta = getAttMeta(eat);
  if (meta.hol.isOff) { alert(`Leo ni mapumziko (${meta.hol.title}).`); return; }
  if (eat.hhmm < 300) { alert("Sign-In inafunguliwa saa 5:00 asubuhi (05:00 EAT)."); return; }

  const btn = $("geoInBtn"); if (btn) { btn.disabled = true; btn.textContent = "📡 Inapima GPS..."; }
  try {
    const pos = await getCurrentGps();
    const dist = distToGeoM(pos.coords.latitude, pos.coords.longitude, geo);
    const limit = Number(schoolSettings.geoRadiusM ?? 5) + Number(schoolSettings.geoBufferM ?? 0);
    if (dist > limit) {
      alert(`⛔ Uko nje ya eneo! Umbali: mita ${dist.toFixed(1)}m (Mpaka: ${limit}m, GPS ±${Math.round(pos.coords.accuracy)}m). Sogea ndani ya Administration Block!`);
      renderActiveAttScreen(); return;
    }

    let method = "GPS";
    if (useBio) {
      if (!currentStaffObj.bioCredId) { alert("Sajili Fingerprint/Face Scan kwanza chini!"); renderActiveAttScreen(); return; }
      if (btn) btn.textContent = "🔐 Thibitisha Fingerprint/Face...";
      const ok = await verifyStaffBiometric(currentStaffObj.bioCredId);
      if (!ok) { alert("Uthibitisho wa Fingerprint/Face umeshindikana!"); renderActiveAttScreen(); return; }
      method = "GPS + Biometric";
    }

    const eat2 = await getServerEatNow();
    const meta2 = getAttMeta(eat2);
    const row = {
      log_date: eat2.dateStr, staff_id: currentStaffObj.id, teacher_name: currentStaffObj.name,
      position: currentStaffObj.position || "Normal Teacher", distance_m: Number(dist.toFixed(1)),
      gps_accuracy: Math.round(pos.coords.accuracy), verified_method: method, is_redline: meta2.isClosed
    };
    if (db) {
      const { error } = await db.from("teacher_gate_logs").insert([row]);
      if (error) { alert("Tayari umeshasaini leo au tatizo: " + error.message); renderActiveAttScreen(); return; }
      await syncGateLogs();
    }
    renderActiveAttScreen(meta2.isClosed ? "🔴 Umesaini baada ya muda/kufungwa (Chini ya Redline)!" : "✅ Umesaini kikamilifu kwa wakati!");
  } catch (err) {
    alert(err.message); renderActiveAttScreen();
  }
}

async function doGeoSignOut() {
  const geo = parseOfficeGeo(schoolSettings.officeGeojson);
  if (!geo) { alert("Eneo la ofisi halijawekwa!"); return; }
  const eat = await getServerEatNow(), meta = getAttMeta(eat);
  if (eat.hhmm < meta.outMin) { alert(`⏳ Muda wa Sign-Out leo ni kuanzia saa ${meta.outStr} (EAT). Sasa ni ${eat.timeStr}.`); return; }

  try {
    const pos = await getCurrentGps();
    const dist = distToGeoM(pos.coords.latitude, pos.coords.longitude, geo);
    const limit = Number(schoolSettings.geoRadiusM ?? 5) + Number(schoolSettings.geoBufferM ?? 0);
    if (dist > limit) { alert(`⛔ Sogea karibu na ofisi kusaini kutoka! Umbali: ${dist.toFixed(1)}m.`); return; }
    if (db) { await db.rpc("stamp_sign_out", { p_staff_id: currentStaffObj.id }); await syncGateLogs(); }
    renderActiveAttScreen("👋 Umesaini kutoka (Sign-Out) kikamilifu!");
  } catch (err) { alert(err.message); }
}

async function setAttForceState(state) {
  const eat = await getServerEatNow();
  schoolSettings.attStateDate = eat.dateStr; schoolSettings.attForceState = state; save(K.set, schoolSettings);
  if (db) await db.from("school_settings").update({ att_state_date: eat.dateStr, att_force_state: state }).eq("id", 1);
  renderActiveAttScreen(state === "closed" ? "🔒 Attendance imefungwa (Wajao sasa watakaa chini ya Redline)!" : "🔓 Attendance imefunguliwa!");
}

function renderLiveGateBoardHtml(eat, dateOverride) {
  const d = dateOverride || eat.dateStr;
  const meta = getAttMeta(eat);
  const dayLogs = gateLogs.filter(l => l.log_date === d);
  const onTime = dayLogs.filter(l => !l.is_redline);
  const late = dayLogs.filter(l => l.is_redline);

  const rowHtml = (r, idx, red) => `
    <div class="list-item-row" style="border-left:4px solid ${red ? 'var(--d)' : 'var(--s)'};">
      <div>
        <b>${idx}. ${esc(r.teacher_name)}</b>
        <div style="font-size:.71rem;color:var(--m);">In: <b>${formatEatTime(r.sign_in_at)}</b> • Out: <b>${formatEatTime(r.sign_out_at)}</b> • ${r.distance_m}m</div>
      </div>
      <span class="status-chip ${red ? 'chip-red' : 'chip-green'}">${r.verified_method === 'GPS + Biometric' ? '📍🔐' : '📍'} ${red ? 'Redline' : 'Wahi'}</span>
    </div>`;

  return `
    <div class="info-box-item" style="background:${meta.hol.isOff ? '#fef3c7' : '#e0f2fe'};border-color:${meta.hol.isOff ? '#fcd34d' : '#7dd3fc'};">
      <b>📅 ${esc(d)}</b> • EAT: <b>${esc(eat.timeStr)}</b> • Waliosaini: <b>${dayLogs.length} / ${staffList.length}</b><br>
      <small>${meta.hol.isOff ? `🇹🇿 <b>${esc(meta.hol.title)}</b>` : `Muda: <b>05:00–${meta.cutoffStr}</b> | Out: <b>${meta.outStr}+</b> | Hali: <b>${meta.isClosed ? '🔴 CLOSED' : '🟢 OPEN'}</b>`}</small>
    </div>
    ${onTime.map((r, i) => rowHtml(r, i + 1, false)).join("") || '<p style="font-size:.78rem;color:var(--m);margin:6px 0;">Hakuna waliosaini kabla ya kufungwa.</p>'}
    ${late.length ? `<div style="text-align:center;color:var(--d);font-weight:800;font-size:.74rem;border-top:2px solid var(--d);margin:10px 0 8px;padding-top:6px;">🔴 MSTARI MWEKUNDU (BAADA YA MUDA / KUFUNGWA)</div>${late.map((r, i) => rowHtml(r, onTime.length + i + 1, true)).join("")}` : ""}`;
}

function getFilteredReportLogs() {
  const ref = repDateRef || new Date().toISOString().slice(0, 10);
  if (repPeriod === "day") return gateLogs.filter(l => l.log_date === ref);
  if (repPeriod === "week") {
    const dt = new Date(ref), day = dt.getDay() || 7;
    const mon = new Date(dt); mon.setDate(dt.getDate() - day + 1);
    const sun = new Date(mon); sun.setDate(mon.getDate() + 6);
    const s1 = mon.toISOString().slice(0, 10), s2 = sun.toISOString().slice(0, 10);
    return gateLogs.filter(l => l.log_date >= s1 && l.log_date <= s2);
  }
  if (repPeriod === "month") return gateLogs.filter(l => l.log_date.startsWith(ref.slice(0, 7)));
  if (repPeriod === "year") return gateLogs.filter(l => l.log_date.startsWith(ref.slice(0, 4)));
  return gateLogs;
}

function downloadGateReport(fmt) {
  const rows = getFilteredReportLogs();
  const label = { day: `Siku_${repDateRef}`, week: `Wiki_${repDateRef}`, month: `Mwezi_${repDateRef.slice(0, 7)}`, year: `Mwaka_${repDateRef.slice(0, 4)}`, multi: "Miaka_Yote" }[repPeriod];
  if (fmt === "csv") {
    const csvRows = [["Tarehe", "Staff ID", "Jina", "Sign In (EAT)", "Sign Out (EAT)", "Umbali (m)", "Njia", "Hali"]];
    rows.forEach(r => csvRows.push([r.log_date, r.staff_id, r.teacher_name, formatEatTime(r.sign_in_at), formatEatTime(r.sign_out_at), r.distance_m, r.verified_method, r.is_redline ? "Redline" : "Wahi"]));
    downloadCsv(`Attendance_${label}.csv`, csvRows);
  } else {
    const lines = [
      `Kipindi: ${label} | Jumla ya Rekodi: ${rows.length}`,
      `----------------------------------------------------------------`,
      ...(rows.length ? rows.map((r, i) => `${i + 1}. ${r.log_date} | ${r.teacher_name} | In: ${formatEatTime(r.sign_in_at)} | Out: ${formatEatTime(r.sign_out_at)} | ${r.distance_m}m | ${r.is_redline ? 'REDLINE' : 'WAHI'}`) : ["Hakuna rekodi kwa kipindi hiki."])
    ];
    makePdfDoc(`RIPOTI YA MAHUDHURIO YA WALIMU (${label})`, lines, `Attendance_${label}.pdf`);
  }
}
// === MWISHO WA GEO 2 ===
async function renderActiveAttScreen(toast) {
  await syncGateLogs(); await syncSettings();
  if (role === "mkuu") await renderMkuuStaffAtt(toast);
  else await renderStaffSubPage(toast);
}

renderMkuuStaffAtt = async function (toast) {
  await syncGateLogs(); await syncTzHolidays();
  const eat = await getServerEatNow(), meta = getAttMeta(eat);
  const geoParsed = parseOfficeGeo(schoolSettings.officeGeojson);

  const tabs = `
    <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:12px;">
      <button class="pill-btn ${mkuuAttTab === 'live' ? 'active' : ''}" onclick="mkuuAttTab='live';renderMkuuStaffAtt();">📍 Live &amp; Ripoti</button>
      <button class="pill-btn ${mkuuAttTab === 'geo' ? 'active' : ''}" onclick="mkuuAttTab='geo';renderMkuuStaffAtt();">🗺️ Eneo (GeoJSON)</button>
      <button class="pill-btn ${mkuuAttTab === 'cal' ? 'active' : ''}" onclick="mkuuAttTab='cal';renderMkuuStaffAtt();">📅 Kalenda TZ</button>
      <button class="pill-btn ${mkuuAttTab === 'perm' ? 'active' : ''}" onclick="mkuuAttTab='perm';renderMkuuStaffAtt();">🕒 Ruhusa (${staffAttList.filter(x => x.status === 'Pending').length})</button>
    </div>`;

  let body = "";
  if (mkuuAttTab === "live") {
    const perBtns = [["day","Siku"],["week","Wiki"],["month","Mwezi"],["year","Mwaka"],["multi","Miaka"]].map(([k, lbl]) =>
      `<button class="pill-btn ${repPeriod === k ? 'teal-active' : ''}" onclick="repPeriod='${k}';renderMkuuStaffAtt();">${lbl}</button>`).join("");
    body = `
      <div class="two-col-row" style="grid-template-columns:1fr 1fr 1fr;">
        <button class="pill-btn" style="background:${meta.fState === 'closed' ? 'var(--d)' : '#fee2e2'};color:${meta.fState === 'closed' ? '#fff' : '#b91c1c'};" onclick="setAttForceState('closed')">🔒 Funga Leo</button>
        <button class="pill-btn" style="background:${meta.fState === 'open' ? 'var(--s)' : '#dcfce7'};color:${meta.fState === 'open' ? '#fff' : '#15803d'};" onclick="setAttForceState('open')">🔓 Fungua Leo</button>
        <button class="pill-btn ${meta.fState === 'auto' ? 'active' : ''}" onclick="setAttForceState('auto')">⏱️ Auto</button>
      </div>
      ${renderLiveGateBoardHtml(eat)}
      <div class="tod-card" style="margin-top:12px;border-left:4px solid var(--p);">
        <strong style="display:block;margin-bottom:6px;">📥 Pakua Ripoti ya Mahudhurio</strong>
        <div class="filter-pills">${perBtns}</div>
        ${repPeriod !== "multi" ? `<div style="margin-bottom:8px;">${renderScrollDate("repDt", repDateRef, "repDateRef=readScrollDate('repDt');")}</div>` : ""}
        <div class="two-col-row" style="margin-bottom:0;">
          <button class="btn-action" style="background:var(--s);" onclick="downloadGateReport('csv')">📥 Excel (CSV)</button>
          <button class="btn-action" style="background:var(--p);" onclick="downloadGateReport('pdf')">📄 PDF</button>
        </div>
      </div>`;
  } else if (mkuuAttTab === "geo") {
    body = `
      <div class="info-box-item">${geoParsed ? `🟢 Eneo limewekwa: <b>${geoParsed.type}</b> (Mpaka: ${schoolSettings.geoRadiusM}m + Buffer: ${schoolSettings.geoBufferM}m)` : "🔴 Bado hujaweka eneo la Administration Block!"}</div>
      <form onsubmit="saveOfficeGeo(event)">
        <label style="font-size:.76rem;font-weight:700;">Paste GeoJSON kutoka geojson.io (Polygon / Point):</label>
        <textarea id="geoInp" class="form-textarea" rows="4" placeholder='{"type":"FeatureCollection",...} au -6.7924, 39.2083'>${esc(schoolSettings.officeGeojson || "")}</textarea>
        <button type="button" class="pill-btn teal-active" style="margin-bottom:10px;width:100%;" onclick="useMyCurrentPointForOffice()">📍 Weka Nukta ya Hapa Nilipo Sasa (Single Point)</button>
        <div class="two-col-row">
          <div><label style="font-size:.74rem;font-weight:700;">Mpaka (Mita):</label><input id="geoRad" type="number" class="form-input" style="margin:0;" value="${schoolSettings.geoRadiusM ?? 5}" required /></div>
          <div><label style="font-size:.74rem;font-weight:700;">Indoor GPS Buffer (m):</label><input id="geoBuf" type="number" class="form-input" style="margin:0;" value="${schoolSettings.geoBufferM ?? 10}" required /></div>
        </div>
        <button class="btn-action" style="background:var(--a);">💾 Hifadhi Eneo la Ofisi</button>
      </form>`;
  } else if (mkuuAttTab === "cal") {
    const fixedHtml = Object.entries(TZ_FIXED_HOLIDAYS).map(([k, v]) => `<div class="tod-row"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join("");
    const custHtml = tzHolidays.map(h => `<div class="list-item-row"><div><b>${esc(h.title)}</b> (${esc(h.hol_type)})<div style="font-size:.72rem;color:var(--m);">${esc(h.hol_date)}</div></div><button class="mini-del-btn" onclick="delTzHoliday(${h.id})">Futa</button></div>`).join("") || '<p style="font-size:.8rem;color:var(--m);">Hakuna sikukuu za ziada zilizoongezwa.</p>';
    body = `
      <form onsubmit="addTzHoliday(event)" style="background:#f8fafc;padding:10px;border-radius:12px;border:1px solid var(--b);margin-bottom:12px;">
        <strong style="font-size:.82rem;display:block;margin-bottom:6px;">➕ Ongeza Sikukuu (Kidini / Shule)</strong>
        <div style="margin-bottom:8px;">${renderScrollDate("holDt", eat.dateStr, "")}</div>
        <div class="two-col-row"><input id="holTtl" class="form-input" style="margin:0;" placeholder="Jina (mf. Eid el-Fitr)" required /><select id="holTyp" class="form-select" style="margin:0;"><option value="Kidini">Kidini</option><option value="Serikali">Serikali</option><option value="Shule">Mapumziko ya Shule</option></select></div>
        <button class="btn-action" style="background:var(--a);">Ongeza Kwenye Kalenda</button>
      </form>
      <p class="section-heading">Sikukuu za Kidini / Ziada</p>${custHtml}
      <div class="tod-card" style="margin-top:10px;"><strong>🇹🇿 Sikukuu Kuu za Tanzania (Kila Mwaka)</strong>${fixedHtml}</div>`;
  } else {
    body = staffAttList.length ? staffAttList.map(r => `
      <div class="tod-card">
        <div style="display:flex;justify-content:space-between;margin-bottom:4px;"><strong>${esc(r.teacher_name)}</strong><span class="status-chip ${r.status === 'Approved' ? 'chip-green' : r.status === 'Rejected' ? 'chip-red' : 'chip-yellow'}">${esc(r.status)}</span></div>
        <div class="tod-row"><span>Aina / Tarehe:</span><b>${esc(r.record_type)} • ${esc(r.record_date)}</b></div>
        ${r.reason ? `<div class="tod-row"><span>Sababu:</span><span>${esc(r.reason)}</span></div>` : ""}
        ${r.status === "Pending" ? `<div style="display:flex;gap:6px;margin-top:8px;"><button class="pill-btn teal-active" style="flex:1;" onclick="setStaffAttStatus(${r.id},'Approved')">✓ Idhinisha</button><button class="mini-del-btn" style="flex:1;" onclick="setStaffAttStatus(${r.id},'Rejected')">✗ Kataa</button></div>` : ""}
      </div>`).join("") : '<p style="font-size:.82rem;color:var(--m);">Hakuna maombi ya ruhusa.</p>';
  }

  $("portalDynamicContent").innerHTML = `<div class="subview-card"><div class="subview-header"><h2 class="subview-title">🕒 Teachers Attendance</h2><button class="subview-back-btn" onclick="renderMkuuHome()">${T[lang].db}</button></div>${toast ? `<div class="toast-msg">${esc(toast)}</div>` : ""}${tabs}${body}</div>`;
};

async function useMyCurrentPointForOffice() {
  try {
    const pos = await getCurrentGps();
    $("geoInp").value = `${pos.coords.latitude.toFixed(6)}, ${pos.coords.longitude.toFixed(6)}`;
    alert(`Point imepatikana (±${Math.round(pos.coords.accuracy)}m). Bonyeza Hifadhi!`);
  } catch (e) { alert(e.message); }
}

async function saveOfficeGeo(e) {
  e.preventDefault();
  const raw = $("geoInp").value.trim(), rad = parseInt($("geoRad").value) || 5, buf = parseInt($("geoBuf").value) || 0;
  if (!parseOfficeGeo(raw)) { alert("GeoJSON au Coordinates si sahihi! Angalia mfano."); return; }
  schoolSettings.officeGeojson = raw; schoolSettings.geoRadiusM = rad; schoolSettings.geoBufferM = buf; save(K.set, schoolSettings);
  if (db) await db.from("school_settings").update({ office_geojson: raw, geo_radius_m: rad, geo_buffer_m: buf }).eq("id", 1);
  renderMkuuStaffAtt("Eneo la Administration Block limehifadhiwa!");
}

async function addTzHoliday(e) {
  e.preventDefault();
  const dt = readScrollDate("holDt"), ttl = $("holTtl").value.trim(), typ = $("holTyp").value;
  if (db) await db.from("tz_holidays").insert([{ hol_date: dt, title: ttl, hol_type: typ }]);
  await syncTzHolidays(); renderMkuuStaffAtt(`"${ttl}" imeongezwa kwenye Kalenda!`);
}

async function delTzHoliday(id) {
  if (db) await db.from("tz_holidays").delete().eq("id", id);
  await syncTzHolidays(); renderMkuuStaffAtt("Imeondolewa!");
}

const _origStaffSubGeo = renderStaffSubPage;
renderStaffSubPage = async function (toast) {
  if (staffSubView && staffSubView.type === "att_perm") {
    await syncGateLogs(); await syncTzHolidays(); await syncSettings();
    const eat = await getServerEatNow(), meta = getAttMeta(eat);
    const myToday = gateLogs.find(l => l.log_date === eat.dateStr && l.staff_id === currentStaffObj?.id);
    const secMaster = isSecondMaster();
    const backBtn = `<button class="subview-back-btn" onclick="staffSubView=null;renderStaffPortal();">← Rudi</button>`;

    let actionHtml = "";
    if (!myToday) {
      actionHtml = `
        <button id="geoInBtn" class="btn-action" style="background:var(--s);margin-bottom:8px;" onclick="doGeoSignIn(false)">📍 Sign In (GPS — Ndani ya Eneo)</button>
        ${currentStaffObj?.bioCredId
          ? `<button class="btn-action" style="background:var(--a);margin-bottom:8px;" onclick="doGeoSignIn(true)">📍🔐 Sign In (GPS + Fingerprint / Face)</button>`
          : `<button class="pill-btn" style="width:100%;margin-bottom:8px;" onclick="enrollStaffBiometric()">🔐 Sajili Fingerprint / Face Scan (Hiari)</button>`}`;
    } else if (!myToday.sign_out_at) {
      actionHtml = `
        <div class="toast-msg">✅ Umeshasaini Kuingia saa <b>${formatEatTime(myToday.sign_in_at)}</b> (${myToday.is_redline ? 'Chini ya Redline' : 'Kwa Wakati'}).</div>
        <button class="btn-action" style="background:var(--g);margin-bottom:8px;" onclick="doGeoSignOut()">👋 Sign Out (Kuanzia ${meta.outStr} EAT)</button>`;
    } else {
      actionHtml = `<div class="toast-msg">✅ Umekamilisha leo: In <b>${formatEatTime(myToday.sign_in_at)}</b> • Out <b>${formatEatTime(myToday.sign_out_at)}</b></div>`;
    }

    const secMasterBox = secMaster ? `
      <div class="tod-card" style="border:2px solid var(--p);margin-top:10px;">
        <strong style="color:var(--p);display:block;margin-bottom:6px;">🛡️ Udhibiti wa Makamu Mkuu (Second Master)</strong>
        <div class="two-col-row">
          <button class="pill-btn" style="background:#fee2e2;color:#b91c1c;" onclick="setAttForceState('closed')">🔒 Funga Attendance</button>
          <button class="pill-btn" style="background:#dcfce7;color:#15803d;" onclick="setAttForceState('open')">🔓 Fungua Attendance</button>
        </div>
        <div class="filter-pills">${[["day","Siku"],["week","Wiki"],["month","Mwezi"],["year","Mwaka"],["multi","Miaka"]].map(([k,l])=>`<button class="pill-btn ${repPeriod===k?'teal-active':''}" onclick="repPeriod='${k}';renderStaffSubPage();">${l}</button>`).join("")}</div>
        <div class="two-col-row" style="margin:0;"><button class="btn-action" style="background:var(--s);" onclick="downloadGateReport('csv')">📥 Excel</button><button class="btn-action" style="background:var(--p);" onclick="downloadGateReport('pdf')">📄 PDF</button></div>
      </div>` : "";

    const minePerm = staffAttList.filter(r => r.staff_id === currentStaffObj?.id);
    $("portalDynamicContent").innerHTML = `
      <div class="subview-card">
        <div class="subview-header"><h2 class="subview-title">📍 Attendance &amp; Permissions</h2>${backBtn}</div>
        ${toast ? `<div class="toast-msg">${esc(toast)}</div>` : ""}
        ${actionHtml}${secMasterBox}
        <p class="section-heading" style="margin-top:12px;">Bodi ya Mahudhurio ya Leo</p>
        ${renderLiveGateBoardHtml(eat)}
        <form onsubmit="submitStaffAtt(event)" style="background:#f8fafc;padding:10px;border-radius:12px;border:1px solid var(--b);margin-top:14px;">
          <strong style="font-size:.82rem;display:block;margin-bottom:6px;">🕒 Omba Ruhusa (Permission)</strong>
          <input type="hidden" id="saType" value="Permission" />
          <div style="margin-bottom:8px;">${renderScrollDate("saDate", eat.dateStr, "")}</div>
          <textarea id="saReason" class="form-textarea" rows="2" placeholder="Sababu ya kuomba ruhusa..." required></textarea>
          <button class="btn-action" style="background:var(--a);">Tuma Ombi la Ruhusa</button>
        </form>
        ${minePerm.map(r => `<div class="list-item-row" style="margin-top:6px;"><span><b>${esc(r.record_date)}</b>: ${esc(r.reason)}</span><span class="status-chip ${r.status === 'Approved' ? 'chip-green' : r.status === 'Rejected' ? 'chip-red' : 'chip-yellow'}">${esc(r.status)}</span></div>`).join("")}
      </div>`;
    return;
  }
  return _origStaffSubGeo(toast);
};

syncGateLogs(); syncTzHolidays();