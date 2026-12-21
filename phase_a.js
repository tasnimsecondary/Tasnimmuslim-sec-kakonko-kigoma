/* === AWMU A: AVATARS ZA KIISLAMU, SCROLL DATE (1900+), PORTALS & IDARA === */
const AVATARS = [
  { id: "m1", label: "Kiume 1 (Kofia)", bg: "#dbeafe", svg: `<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#dbeafe"/><circle cx="50" cy="40" r="17" fill="#c68642"/><path d="M33 34 Q50 18 67 34 L67 28 Q50 14 33 28 Z" fill="#ffffff" stroke="#0f2942" stroke-width="1.5"/><path d="M22 100 Q24 68 50 68 Q76 68 78 100 Z" fill="#0f2942"/><path d="M44 68 L50 82 L56 68 Z" fill="#ffffff"/></svg>` },
  { id: "m2", label: "Kiume 2 (Kanzu)", bg: "#dcfce7", svg: `<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#dcfce7"/><circle cx="50" cy="40" r="17" fill="#8d5524"/><path d="M33 33 Q50 20 67 33 Z" fill="#0d9488"/><path d="M35 45 Q50 58 65 45 Q60 59 50 60 Q40 59 35 45 Z" fill="#1e293b"/><path d="M20 100 Q24 66 50 66 Q76 66 80 100 Z" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5"/><line x1="50" y1="66" x2="50" y2="90" stroke="#0d9488" stroke-width="2"/></svg>` },
  { id: "m3", label: "Kiume 3 (Suti)", bg: "#e2e8f0", svg: `<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#e2e8f0"/><circle cx="50" cy="40" r="17" fill="#a5694f"/><path d="M33 35 Q50 20 67 35 Q64 25 50 24 Q36 25 33 35 Z" fill="#1e293b"/><path d="M20 100 Q25 66 50 66 Q75 66 80 100 Z" fill="#1e293b"/><path d="M44 66 L50 85 L56 66 Z" fill="#ffffff"/><path d="M48 68 L52 68 L51 86 L49 86 Z" fill="#d97706"/></svg>` },
  { id: "f1", label: "Kike 1 (Hijab Bluu)", bg: "#e0f2fe", svg: `<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#e0f2fe"/><path d="M26 78 Q24 20 50 20 Q76 20 74 78 Z" fill="#0f2942"/><circle cx="50" cy="43" r="15" fill="#c68642"/><path d="M22 100 Q25 62 50 62 Q75 62 78 100 Z" fill="#0f2942"/><path d="M34 55 Q50 68 66 55 Q62 76 50 78 Q38 76 34 55 Z" fill="#1e3a8a"/></svg>` },
  { id: "f2", label: "Kike 2 (Hijab Kijani)", bg: "#ccfbf1", svg: `<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#ccfbf1"/><path d="M25 80 Q24 18 50 18 Q76 18 75 80 Z" fill="#0d9488"/><circle cx="50" cy="43" r="15" fill="#8d5524"/><path d="M20 100 Q24 62 50 62 Q76 62 80 100 Z" fill="#0f766e"/><path d="M34 56 Q50 68 66 56 Q60 76 50 78 Q40 76 34 56 Z" fill="#115e59"/></svg>` },
  { id: "f3", label: "Kike 3 (Niqab/Stara)", bg: "#fef3c7", svg: `<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#fef3c7"/><path d="M24 85 Q22 18 50 18 Q78 18 76 85 Z" fill="#1e293b"/><ellipse cx="50" cy="40" rx="13" ry="6" fill="#c68642"/><circle cx="45" cy="40" r="1.6" fill="#1e293b"/><circle cx="55" cy="40" r="1.6" fill="#1e293b"/><path d="M20 100 Q24 62 50 62 Q76 62 80 100 Z" fill="#0f172a"/></svg>` }
];

function getAvatarSvg(avId) {
  const f = AVATARS.find(a => a.id === avId) || AVATARS[0];
  return f.svg;
}

/* Badili mfumo wa picha ya profile utumie Avatars za Kiislamu (0 KB Storage) */
loadAvatar = function (r) {
  const avId = r === "mkuu" ? (schoolSettings.headAvatar || "m1") : (currentStaffObj?.avatar || "m1");
  const circle = $("avatarCircle"), hint = $("avatarHint");
  if (circle) circle.innerHTML = `<div style="width:100%;height:100%;">${getAvatarSvg(avId)}</div>`;
  if (hint) hint.textContent = "Bonyeza duara kuchagua Avatar yako";
};

const _origOpenRoleAv = openRole;
openRole = async function (r) {
  const lc = $("loginCirclePreview");
  if (lc && !$("loginAvatarImg")) {
    lc.innerHTML = `<img id="loginAvatarImg" alt="Avatar" /><span id="loginDefaultAvatar" style="font-size:2rem;">👤</span>`;
  }
  await _origOpenRoleAv(r);
  if (lc && (r === "mkuu" || r === "staff")) {
    const avId = r === "mkuu" ? (schoolSettings.headAvatar || "m1") : (staffList[0]?.avatar || "m1");
    if ($("loginAvatarImg")) $("loginAvatarImg").style.display = "none";
    if ($("loginDefaultAvatar")) $("loginDefaultAvatar").style.display = "none";
    let box = $("loginAvSvg");
    if (!box) { lc.insertAdjacentHTML("beforeend", `<div id="loginAvSvg" style="width:100%;height:100%;"></div>`); box = $("loginAvSvg"); }
    box.innerHTML = getAvatarSvg(avId);
  }
};

triggerPhotoUpload = function () {
  const curId = role === "mkuu" ? (schoolSettings.headAvatar || "m1") : (currentStaffObj?.avatar || "m1");
  $("infoBadge").textContent = "Chagua Avatar";
  $("infoTitle").textContent = "Avatars za Kiislamu (Stara)";
  $("infoBody").innerHTML = `
    <p style="font-size:.82rem;color:var(--m);margin-bottom:10px;">Chagua avatar yako (haitumii nafasi ya Database):</p>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;">
      ${AVATARS.map(a => `
        <button type="button" onclick="pickAvatar('${a.id}')" style="background:${a.id === curId ? '#e0f2fe' : '#f8fafc'};border:2px solid ${a.id === curId ? 'var(--a)' : 'var(--b)'};border-radius:14px;padding:8px;cursor:pointer;text-align:center;">
          <div style="width:62px;height:62px;border-radius:50%;overflow:hidden;margin:0 auto 5px;">${a.svg}</div>
          <div style="font-size:.68rem;font-weight:700;color:var(--t);">${a.label}</div>
        </button>`).join("")}
    </div>`;
  $("infoModal").classList.add("active");
};

async function pickAvatar(avId) {
  if (role === "mkuu") {
    schoolSettings.headAvatar = avId; save(K.set, schoolSettings);
    if (db) { try { await db.from("school_settings").update({ head_avatar: avId }).eq("id", 1); } catch {} }
  } else if (role === "staff" && currentStaffObj) {
    currentStaffObj.avatar = avId;
    const i = staffList.findIndex(s => s.id === currentStaffObj.id);
    if (i > -1) staffList[i].avatar = avId;
    save(K.stf, staffList);
    if (db) { try { await db.from("staff_members").update({ avatar: avId }).eq("staff_id", currentStaffObj.id); } catch {} }
  }
  loadAvatar(role); closeInfo();
}

/* Kichagua Tarehe cha Ku-scroll (Day, Month, Year kuanzia 1900) */
function renderScrollDate(idPrefix, valStr, onChangeJs) {
  const parts = (valStr || new Date().toISOString().slice(0, 10)).split("-");
  const curY = parseInt(parts[0]) || 2000, curM = parseInt(parts[1]) || 1, curD = parseInt(parts[2]) || 1;
  const months = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Ago", "Sep", "Okt", "Nov", "Des"];
  let dOpts = "", mOpts = "", yOpts = "";
  for (let d = 1; d <= 31; d++) dOpts += `<option value="${String(d).padStart(2, "0")}" ${d === curD ? "selected" : ""}>${String(d).padStart(2, "0")}</option>`;
  for (let m = 1; m <= 12; m++) mOpts += `<option value="${String(m).padStart(2, "0")}" ${m === curM ? "selected" : ""}>${months[m - 1]}</option>`;
  const maxY = new Date().getFullYear() + 1;
  for (let y = maxY; y >= 1900; y--) yOpts += `<option value="${y}" ${y === curY ? "selected" : ""}>${y}</option>`;
  const chg = onChangeJs ? `onchange="${onChangeJs}"` : "";
  return `<div style="display:grid;grid-template-columns:1fr 1.15fr 1.25fr;gap:5px;">
    <select id="${idPrefix}_d" class="form-select" style="margin:0;padding:8px 4px;font-size:.8rem;" ${chg}>${dOpts}</select>
    <select id="${idPrefix}_m" class="form-select" style="margin:0;padding:8px 4px;font-size:.8rem;" ${chg}>${mOpts}</select>
    <select id="${idPrefix}_y" class="form-select" style="margin:0;padding:8px 4px;font-size:.8rem;" ${chg}>${yOpts}</select>
  </div>`;
}

function readScrollDate(idPrefix) {
  const y = $(`${idPrefix}_y`)?.value || "2000";
  const m = $(`${idPrefix}_m`)?.value || "01";
  const d = $(`${idPrefix}_d`)?.value || "01";
  return `${y}-${m}-${d}`;
}

/* Sync settings ikichukua pia current_tod_id & head_avatar */
const _origSyncSet3 = syncSettings;
syncSettings = async function () {
  await _origSyncSet3();
  if (!db) return;
  try {
    const { data, error } = await db.from("school_settings").select("current_tod_id,head_avatar").eq("id", 1).single();
    if (!error && data) {
      schoolSettings.currentTodId = data.current_tod_id || "";
      schoolSettings.headAvatar = data.head_avatar || "m1";
      save(K.set, schoolSettings);
    }
  } catch {}
};
// === MWISHO WA KIPANDE CHA 1 ===
/* Sync staff pamoja na avatar */
const _origSyncStaff3 = syncStaffFromDb;
syncStaffFromDb = async function () {
  if (!db) return;
  try {
    const { data, error } = await db.from("staff_members").select("*").order("id", { ascending: false });
    if (!error && data) {
      staffList = data.map(r => ({
        dbId: r.id, id: r.staff_id, name: r.full_name, pass: r.password,
        mustChangePass: Boolean(r.must_change_pass), staffType: r.staff_type || "STF",
        phone: r.phone || "", dob: r.dob || "", subjects: r.subjects || "",
        maritalStatus: r.marital_status || "", educationLevel: r.education_level || "",
        position: r.position || "", role: r.position || "", avatar: r.avatar || "m1"
      }));
      save(K.stf, staffList);
    }
  } catch {}
};

function getPhoneCountryName(full) {
  if (!full) return "Simu";
  const sorted = [...AFRICA_CODES].sort((a, b) => b.split(" ")[0].length - a.split(" ")[0].length);
  const hit = sorted.find(c => full.startsWith(c.split(" ")[0]));
  return hit ? hit.slice(hit.indexOf(" ") + 1) : "Simu";
}

let expandedStaffProfileId = null;
function toggleStaffProfile(id) {
  expandedStaffProfileId = (expandedStaffProfileId === id) ? null : id;
  renderWaalimuModule();
}

renderMkuuHome = function () {
  mkuuSub = null; $("portalHeroCard").style.display = "block";
  const t = T[lang], tot = studentList.length, att = studentList.filter(s => s.status === "Attended").length;
  $("portalDynamicContent").innerHTML = `
    <div class="stats-strip">
      <div class="stat-box"><div class="stat-val">${tot}</div><div class="stat-lbl">${t.s1}</div></div>
      <div class="stat-box"><div class="stat-val" style="color:var(--a);">${staffList.length}</div><div class="stat-lbl">${t.s2}</div></div>
      <div class="stat-box"><div class="stat-val" style="color:var(--s);">${tot ? Math.round(att / tot * 100) : 0}%</div><div class="stat-lbl">${t.s3}</div></div>
    </div>
    <p class="section-heading">${t.hdng}</p>
    <div class="dashboard-grid">
      <div class="dash-tile" onclick="openMkuuModule('ujumbe')"><span class="tile-badge">Edit/Del</span><div class="dash-tile-icon" style="background:#2563eb;">📩</div><h4>${t.u}</h4><p>${t.ud}</p></div>
      <div class="dash-tile" onclick="openMkuuModule('taaluma')"><span class="tile-badge">I-IV</span><div class="dash-tile-icon" style="background:#7c3aed;">🎓</div><h4>${t.ta}</h4><p>${t.tad}</p></div>
      <div class="dash-tile" onclick="openMkuuModule('tod')"><span class="tile-badge">T.O.D</span><div class="dash-tile-icon" style="background:#d97706;">📝</div><h4>T.O.D Report</h4><p>Chagua T.O.D &amp; Idhinisha</p></div>
      <div class="dash-tile" onclick="openMkuuModule('attendance')"><span class="tile-badge">1900+</span><div class="dash-tile-icon" style="background:#0d9488;">✅</div><h4>Class Attendance</h4><p>Wanafunzi (Form I-IV)</p></div>
      <div class="dash-tile" onclick="openMkuuModule('staff_att')"><span class="tile-badge">Staff</span><div class="dash-tile-icon" style="background:#0284c7;">🕒</div><h4>Teachers Attendance &amp; Permission</h4><p>Mahudhurio &amp; Ruhusa</p></div>
      <div class="dash-tile" onclick="openMkuuModule('departments')"><span class="tile-badge">Idara</span><div class="dash-tile-icon" style="background:#6d28d9;">🏢</div><h4>Idara Zote</h4><p>Kazi za kila kitengo</p></div>
      <div class="dash-tile" onclick="openMkuuModule('waalimu')"><span class="tile-badge">Auto ID</span><div class="dash-tile-icon" style="background:#059669;">👩‍🏫</div><h4>Orodha ya Waalimu</h4><p>Sajili &amp; See Profile</p></div>
      <div class="dash-tile" onclick="openMkuuModule('usajili')"><div class="dash-tile-icon" style="background:#475569;">🎒</div><h4>Student Registration</h4><p>Usajili wa Wanafunzi</p></div>
      <div class="dash-tile" onclick="openMkuuModule('account')"><div class="dash-tile-icon" style="background:#b45309;">💰</div><h4>Account &amp; Finance</h4><p>Ada, Malipo &amp; Ripoti</p></div>
      <div class="dash-tile" onclick="openMkuuModule('myprofile')"><div class="dash-tile-icon" style="background:#0f2942;">👤</div><h4>My Profile</h4><p>Mkuu, Shule &amp; Nembo</p></div>
    </div>`;
};

const _origOpenMkuu3 = openMkuuModule;
openMkuuModule = async function (m) {
  mkuuSub = m; $("portalHeroCard").style.display = "none";
  if (m === "myprofile") { await syncSettings(); renderMyProfileMod(); }
  else if (m === "account") { renderAccountMod(); }
  else if (m === "staff_att") { await syncStaffAtt(); renderMkuuStaffAtt(); }
  else if (m === "departments") { await syncDeptRecords(); renderMkuuDepartments(); }
  else if (m === "tod") { await syncSettings(); await syncStaffFromDb(); await syncTodReports(); renderTod(); }
  else { return _origOpenMkuu3(m); }
  window.scrollTo({ top: 0, behavior: "smooth" });
};

function renderMyProfileMod(toast) {
  const on = Boolean(schoolSettings.showFrontImage), hasImg = Boolean(schoolSettings.frontImage);
  $("portalDynamicContent").innerHTML = `
    <div class="subview-card">
      <div class="subview-header"><h2 class="subview-title">👤 My Profile (Mkuu)</h2><button class="subview-back-btn" onclick="renderMkuuHome()">${T[lang].db}</button></div>
      ${toast ? `<div class="toast-msg">${esc(toast)}</div>` : ""}
      <div style="text-align:center;margin-bottom:14px;">
        <div style="width:86px;height:86px;border-radius:50%;overflow:hidden;margin:0 auto 8px;border:3px solid var(--p);">${getAvatarSvg(schoolSettings.headAvatar || "m1")}</div>
        <button class="pill-btn teal-active" onclick="triggerPhotoUpload()">🕌 Badili Avatar ya Kiislamu</button>
      </div>
      <div class="tod-card" style="border-left:4px solid var(--a);">
        <strong>🖼️ Frontpage Image (Nembo ya Shule)</strong>
        <div style="text-align:center;margin:8px 0;">
          <div class="logo-circle" style="background:#0f2942;border:2px solid var(--a);margin:0 auto 6px;display:flex;align-items:center;justify-content:center;color:#fff;font-size:1.8rem;">
            ${hasImg ? `<img src="${schoolSettings.frontImage}" style="display:block;width:100%;height:100%;object-fit:cover;" />` : "<span>🎓</span>"}
          </div>
          <button class="switch-btn" style="background:${on ? "var(--s)" : "#475569"};margin-bottom:6px;" onclick="toggleFrontFromProf()">${on ? "🟢 Imeruhusiwa Mbele (Zima)" : "🔴 Imezimwa (Ruhusu Mbele)"}</button>
          <input type="file" id="frontFileInp" accept="image/*" hidden onchange="uploadFrontLogo(event)" />
          <button class="btn-action" style="background:var(--a);" onclick="$('frontFileInp').click()">📷 Pakia Nembo ya Shule</button>
        </div>
      </div>
      <form onsubmit="saveMyProfSet(event)">
        <label style="font-size:.76rem;font-weight:700;">Taarifa za Shule &amp; Akaunti ya Mkuu:</label>
        <input id="sN" class="form-input" value="${esc(schoolSettings.name)}" placeholder="Jina la Shule" required />
        <input id="sS" class="form-input" value="${esc(schoolSettings.sub)}" placeholder="Kauli Mbiu" required />
        <div class="two-col-row"><input id="sP" class="form-input" style="margin:0" value="${esc(schoolSettings.phone)}" required /><input id="sE" class="form-input" style="margin:0" value="${esc(schoolSettings.email)}" required /></div>
        <input id="sA" class="form-input" value="${esc(schoolSettings.address)}" required />
        <div class="two-col-row"><input id="sHI" class="form-input" style="margin:0" value="${esc(schoolSettings.headId)}" required /><input id="sHP" class="form-input" style="margin:0" value="${esc(schoolSettings.headPass)}" required /></div>
        <button class="btn-action" style="margin-top:6px;">💾 Hifadhi My Profile</button>
      </form>
    </div>`;
}
async function toggleFrontFromProf() {
  if (!schoolSettings.frontImage && !schoolSettings.showFrontImage) { renderMyProfileMod("Pakia nembo kwanza!"); return; }
  schoolSettings.showFrontImage = !schoolSettings.showFrontImage;
  save(K.set, schoolSettings); applyBrand();
  if (db) { try { await db.from("school_settings").update({ show_front_image: schoolSettings.showFrontImage }).eq("id", 1); } catch {} }
  renderMyProfileMod(schoolSettings.showFrontImage ? "Frontpage Image imeruhusiwa!" : "Frontpage Image imezimwa!");
}
async function saveMyProfSet(e) {
  await saveSet(e);
  renderMyProfileMod("My Profile & Taarifa za Shule zimehifadhiwa!");
}

function renderAccountMod() {
  $("portalDynamicContent").innerHTML = `
    <div class="subview-card">
      <div class="subview-header"><h2 class="subview-title">💰 Account &amp; Finance</h2><button class="subview-back-btn" onclick="renderMkuuHome()">${T[lang].db}</button></div>
      <div class="tod-card" style="border-left:4px solid var(--g);">
        <strong>Muhtasari wa Awali</strong>
        <div class="tod-row"><span>Makusanyo:</span><b style="color:var(--s);">Tsh 84,500,000</b></div>
        <div class="tod-row"><span>Madeni:</span><b style="color:var(--d);">Tsh 12,300,000</b></div>
      </div>
      <div class="info-box-item">📌 <b>Awamu B Inayofuata:</b> Tutaunganisha hapa mfumo kamili wa Mhasibu, Risiti, Madeni, Idhini ya Misamaha, Audit Log, na Ripoti za Excel/PDF pamoja na <b>Student Registration</b>!</div>
    </div>`;
}
// === MWISHO WA KIPANDE CHA 2 ===
renderWaalimuModule = function (toast) {
  const ed = editingStaffId ? staffList.find(s => s.id === editingStaffId) : null;
  const ph = splitAfricaPhone(ed ? ed.phone : "");
  const edSubs = ed && ed.subjects ? ed.subjects.split(",").map(x => x.trim()).filter(Boolean) : [];
  const edPoss = ed && ed.position ? ed.position.split(",").map(x => x.trim()).filter(Boolean) : [];
  const customSubs = edSubs.filter(s => !SUBJECTS_LIST.includes(s) && s !== "Si Mwalimu");
  const hasOther = customSubs.length > 0;

  const phoneOpts = AFRICA_CODES.map(c => {
    const code = c.split(" ")[0];
    return `<option value="${code}" ${ph.code === code ? "selected" : ""}>${esc(c)}</option>`;
  }).join("");
  const posChecks = POSITIONS_LIST.map(p => `<label style="display:flex;align-items:center;gap:6px;font-size:.75rem;background:#f8fafc;padding:6px 8px;border:1px solid var(--b);border-radius:8px;cursor:pointer;"><input type="checkbox" class="pos-chk" value="${esc(p)}" ${edPoss.includes(p) ? "checked" : ""} onchange="onMultiPosChange()" /> <span>${esc(p)}</span></label>`).join("");
  const subChecks = SUBJECTS_LIST.map(s => `<label style="display:flex;align-items:center;gap:6px;font-size:.75rem;background:#f8fafc;padding:6px 8px;border:1px solid var(--b);border-radius:8px;cursor:pointer;"><input type="checkbox" class="sub-chk" value="${esc(s)}" ${edSubs.includes(s) ? "checked" : ""} /> <span>${esc(s)}</span></label>`).join("");
  const eduOpts = ["Certificate", "Diploma", "Bachelor Degree", "Masters", "Doctor of Philosophy (PhD)"].map(lv => `<option value="${esc(lv)}" ${ed && ed.educationLevel === lv ? "selected" : ""}>${esc(lv)}</option>`).join("");
  const marOpts = ["Ameoa", "Ameolewa", "Hajaoa", "Hajaolewa", "Mjane", "Mgane", "Talaka"].map(m => `<option value="${esc(m)}" ${ed && ed.maritalStatus === m ? "selected" : ""}>${esc(m)}</option>`).join("");

  const cards = staffList.length ? staffList.map((s, idx) => {
    const isOpen = expandedStaffProfileId === s.id;
    const country = getPhoneCountryName(s.phone);
    return `
    <div class="tod-card" style="border-left:4px solid ${s.staffType === 'NS' ? 'var(--g)' : 'var(--a)'};padding:11px 12px;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <div><strong style="color:var(--p);font-size:.94rem;">${idx + 1}. ${esc(s.name)}</strong></div>
        <button class="pill-btn ${isOpen ? 'teal-active' : ''}" style="padding:5px 11px;font-size:.74rem;" onclick="toggleStaffProfile('${esc(s.id)}')">${isOpen ? "Hide Profile" : "See Profile"}</button>
      </div>
      ${isOpen ? `
        <div style="margin-top:10px;padding-top:8px;border-top:1px dashed var(--b);">
          <div style="text-align:center;margin-bottom:8px;"><div style="width:58px;height:58px;border-radius:50%;overflow:hidden;margin:0 auto;border:2px solid var(--a);">${getAvatarSvg(s.avatar || "m1")}</div><small style="color:var(--a);font-weight:700;">ID: ${esc(s.id)}</small></div>
          <div class="tod-row"><span>${esc(country)}:</span><b>${esc(s.phone || "-")}</b></div>
          <div class="tod-row"><span>a. Tarehe ya Kuzaliwa:</span><b>${esc(s.dob || "-")}</b></div>
          <div class="tod-row"><span>b. Masomo:</span><b>${esc(s.subjects || "-")}</b></div>
          <div class="tod-row"><span>c. Hali ya Kindoa:</span><b>${esc(s.maritalStatus || "-")}</b></div>
          <div class="tod-row"><span>d. Elimu:</span><b>${esc(s.educationLevel || "-")}</b></div>
          <div class="tod-row"><span>e. Position:</span><b>${esc(s.position || "-")}</b></div>
          <div style="display:flex;gap:8px;margin-top:10px;">
            <button class="pill-btn" style="flex:1;background:#e0f2fe;border-color:#7dd3fc;color:var(--p);" onclick="startEditStaff('${esc(s.id)}')">✏️ Edit</button>
            <button class="mini-del-btn" style="flex:1;padding:7px;" onclick="deleteStaffRec('${esc(s.id)}')">🗑️ Futa</button>
          </div>
        </div>` : ""}
    </div>`;
  }).join("") : `<p style="font-size:.84rem;color:var(--m);text-align:center;padding:12px;">Bado hujasajili mtumishi yeyote.</p>`;

  $("portalDynamicContent").innerHTML = `
    <div class="subview-card">
      <div class="subview-header"><h2 class="subview-title">👩‍🏫 Orodha ya Waalimu (${staffList.length})</h2><button class="subview-back-btn" onclick="renderMkuuHome()">${T[lang].db}</button></div>
      ${dbBadgeHtml()}${toast ? `<div class="toast-msg">${toast}</div>` : ""}
      <form onsubmit="submitStaffForm(event)" style="background:#f8fafc;padding:12px;border-radius:14px;border:1px solid var(--b);margin-bottom:16px;">
        <strong style="display:block;margin-bottom:10px;color:var(--p);">${ed ? `✏️ Hariri (${esc(ed.id)})` : "➕ Sajili Mwalimu / Mtumishi"}</strong>
        <label style="font-size:.76rem;font-weight:700;">Jina Kamili:</label>
        <input id="stfName" class="form-input" value="${ed ? esc(ed.name) : ""}" placeholder="Mfano: Mwl. Asha Juma" required />
        <label style="font-size:.76rem;font-weight:700;">Namba ya Simu:</label>
        <div class="two-col-row" style="grid-template-columns:44% 1fr;"><select id="stfPhoneCode" class="form-select" style="margin-bottom:0;">${phoneOpts}</select><input id="stfPhoneNum" type="tel" class="form-input" style="margin-bottom:0;" value="${esc(ph.num)}" placeholder="712345678" required /></div>
        <label style="font-size:.76rem;font-weight:700;display:block;margin:8px 0 4px;">a. Tarehe ya Kuzaliwa (Scroll hadi 1900):</label>
        ${renderScrollDate("stfDob", ed && ed.dob ? ed.dob : "1990-01-01", "")}
        <div class="two-col-row" style="margin-top:8px;">
          <div><label style="font-size:.76rem;font-weight:700;">c. Hali ya Kindoa:</label><select id="stfMar" class="form-select" style="margin-bottom:0;">${marOpts}</select></div>
          <div><label style="font-size:.76rem;font-weight:700;">d. Level ya Elimu:</label><select id="stfEdu" class="form-select" style="margin-bottom:0;">${eduOpts}</select></div>
        </div>
        <label style="font-size:.76rem;font-weight:700;display:block;margin:8px 0 4px;">Aina (Auto ID):</label>
        <select id="stfType" class="form-select"><option value="STF" ${!ed || ed.staffType === "STF" ? "selected" : ""}>Mwalimu (IDSTF)</option><option value="NS" ${ed && ed.staffType === "NS" ? "selected" : ""}>Si Mwalimu (IDNS)</option></select>
        <label style="font-size:.76rem;font-weight:700;display:block;margin-bottom:5px;">e. Position (Chagua 1 au Zaidi):</label>
        <div class="two-col-row" id="posCheckGrid" style="margin-bottom:8px;">${posChecks}</div>
        <div style="display:flex;gap:6px;margin-bottom:10px;"><input id="newPosInp" class="form-input" style="margin-bottom:0;" placeholder="Ongeza position mpya..." /><button type="button" class="pill-btn teal-active" style="white-space:nowrap;border-radius:10px;padding:0 12px;" onclick="addCustomPosition()">+ Add Position</button></div>
        <label style="font-size:.76rem;font-weight:700;display:block;margin-bottom:5px;">b. Masomo Anayofundisha:</label>
        <div class="two-col-row" style="margin-bottom:8px;">${subChecks}<label style="display:flex;align-items:center;gap:6px;font-size:.75rem;background:#fffbeb;padding:6px 8px;border:1px solid #fcd34d;border-radius:8px;cursor:pointer;"><input type="checkbox" id="chkOtherSub" onchange="toggleOtherSubInput()" ${hasOther ? "checked" : ""} /> <span>OTHERS: MENTION</span></label></div>
        <input id="stfOtherSub" class="form-input" style="display:${hasOther ? "block" : "none"};" value="${esc(customSubs.join(", "))}" placeholder="Andika masomo mengine..." />
        <div style="display:flex;gap:8px;margin-top:6px;"><button type="submit" id="stfSubmitBtn" class="btn-action" style="background:var(--a);">${ed ? "💾 Save Changes" : "✅ Submit (Sajili)"}</button>${ed ? `<button type="button" class="btn-action" style="background:#64748b;width:40%;" onclick="editingStaffId=null;renderWaalimuModule();">Ghairi</button>` : ""}</div>
      </form>
      <p class="section-heading">Waalimu &amp; Watumishi (${staffList.length})</p>${cards}
    </div>`;
};

submitStaffForm = async function (e) {
  e.preventDefault();
  const code = $("stfPhoneCode").value, rawNum = $("stfPhoneNum").value.replace(/\D/g, "").replace(/^0+/, "");
  if (rawNum.length < 7) { alert("Weka namba sahihi ya simu!"); return; }
  const fullPhone = code + rawNum;
  const checkedPos = Array.from(document.querySelectorAll(".pos-chk:checked")).map(c => c.value);
  if (!checkedPos.length) { alert("Chagua angalau Position moja!"); return; }
  const posStr = checkedPos.join(", "), dob = readScrollDate("stfDob");
  const btn = $("stfSubmitBtn"); btn.disabled = true; btn.textContent = "Inahifadhi...";
  const name = $("stfName").value.trim(), sType = $("stfType").value, mar = $("stfMar").value, edu = $("stfEdu").value;
  const subs = Array.from(document.querySelectorAll(".sub-chk:checked")).map(c => c.value);
  if ($("chkOtherSub")?.checked) { const ext = $("stfOtherSub").value.trim(); if (ext) subs.push(ext); }
  const subjectsStr = subs.length ? subs.join(", ") : (sType === "NS" ? "Si Mwalimu" : "-");

  if (editingStaffId) {
    if (db) {
      const { error } = await db.from("staff_members").update({ full_name: name, staff_type: sType, phone: fullPhone, dob, subjects: subjectsStr, marital_status: mar, education_level: edu, position: posStr }).eq("staff_id", editingStaffId);
      if (error) { renderWaalimuModule("Tatizo: " + error.message); return; }
    }
    const idx = staffList.findIndex(s => s.id === editingStaffId);
    if (idx > -1) staffList[idx] = { ...staffList[idx], name, staffType: sType, phone: fullPhone, dob, subjects: subjectsStr, maritalStatus: mar, educationLevel: edu, position: posStr, role: posStr };
    save(K.stf, staffList); const doneId = editingStaffId; editingStaffId = null;
    renderWaalimuModule(`Taarifa za <b>${esc(name)}</b> (${esc(doneId)}) zimehaririwa!`); return;
  }

  const newId = generateAutoStaffId(sType);
  if (db) {
    const { error } = await db.from("staff_members").insert([{ staff_id: newId, full_name: name, password: "1234", must_change_pass: true, staff_type: sType, phone: fullPhone, dob, subjects: subjectsStr, marital_status: mar, education_level: edu, position: posStr, avatar: "m1" }]);
    if (error) { renderWaalimuModule("Tatizo: " + error.message); return; }
    await syncStaffFromDb();
  } else {
    staffList.unshift({ id: newId, name, pass: "1234", mustChangePass: true, staffType: sType, phone: fullPhone, dob, subjects: subjectsStr, maritalStatus: mar, educationLevel: edu, position: posStr, role: posStr, avatar: "m1" });
    save(K.stf, staffList);
  }
  renderWaalimuModule(`Amesajiliwa! <b>ID: ${esc(newId)}</b> • Pass: <b>1234</b>`);
};

renderAttendance = function () {
  const t = T[lang], teacher = classTeachers[`${attForm}-${attStream}`] || "Mwalimu wa Darasa";
  const list = studentList.filter(s => s.form === attForm && s.stream === attStream);
  const att = list.filter(s => s.status === "Attended").length, abs = list.filter(s => s.status === "Absent").length, ruh = list.filter(s => s.status === "Ruhusa").length;
  $("portalDynamicContent").innerHTML = `<div class="subview-card"><div class="subview-header"><h2 class="subview-title">✅ Class Attendance</h2><button class="subview-back-btn" onclick="renderMkuuHome()">${t.db}</button></div>
    <div class="filter-pills">${["Form I", "Form II", "Form III", "Form IV"].map(f => `<button class="pill-btn ${attForm === f ? 'active' : ''}" onclick="attForm='${f}';renderAttendance();">${f}</button>`).join("")}</div>
    <div class="filter-pills"><button class="pill-btn ${attStream === 'A' ? 'teal-active' : ''}" onclick="attStream='A';renderAttendance();">Stream A</button><button class="pill-btn ${attStream === 'B' ? 'teal-active' : ''}" onclick="attStream='B';renderAttendance();">Stream B</button></div>
    <label style="font-size:.75rem;font-weight:700;display:block;margin-bottom:4px;">Chagua Tarehe (Scroll hadi 1900):</label>
    <div style="margin-bottom:10px;">${renderScrollDate("attCal", attDate, "attDate=readScrollDate('attCal');renderAttendance();")}</div>
    <div class="attendance-meta-card"><div class="att-meta-top"><div><small style="color:#cbd5e1;">Mwalimu wa Darasa (${attForm} - ${attStream})</small><div style="font-weight:700;font-size:1rem;">👩‍🏫 ${esc(teacher)}</div></div><div style="background:rgba(255,255,255,.16);padding:5px 9px;border-radius:9px;font-size:.75rem;font-weight:700;">📅 ${esc(attDate)}</div></div>
    <div class="att-counts"><div><b>${att}/${list.length}</b><div style="font-size:.68rem;color:#cbd5e1;">Attended</div></div><div><b style="color:#fca5a5;">${abs}</b><div style="font-size:.68rem;color:#cbd5e1;">Absent</div></div><div><b style="color:#fde68a;">${ruh}</b><div style="font-size:.68rem;color:#cbd5e1;">Ruhusa</div></div></div></div>
    ${list.map((s, i) => `<div class="list-item-row"><span><b>${i + 1}. ${esc(s.name)}</b></span><span class="status-chip ${s.status === 'Attended' ? 'chip-green' : s.status === 'Absent' ? 'chip-red' : 'chip-yellow'}">${s.status}</span></div>`).join("") || '<p style="font-size:.82rem;color:var(--m);">Hakuna wanafunzi.</p>'}</div>`;
};
// === MWISHO WA KIPANDE CHA 3 ===
let staffAttList = [], deptRecords = [], staffSubView = null, mkuuDeptFilter = "Taaluma";

async function syncTodReports() {
  if (!db) return;
  try {
    const { data, error } = await db.from("tod_reports").select("*").order("id", { ascending: false });
    if (!error && data) {
      todReports = data.map(r => ({ id: r.id, date: r.report_date, staffId: r.staff_id, teacher: r.teacher_name, cleanliness: r.cleanliness, discipline: r.discipline, incidents: r.incidents, notes: r.notes, approved: r.approved }));
      save(K.tod, todReports);
    }
  } catch {}
}
async function syncStaffAtt() {
  if (!db) return;
  try {
    const { data, error } = await db.from("staff_attendance").select("*").order("id", { ascending: false });
    if (!error && data) staffAttList = data;
  } catch {}
}
async function syncDeptRecords() {
  if (!db) return;
  try {
    const { data, error } = await db.from("department_records").select("*").order("id", { ascending: false });
    if (!error && data) deptRecords = data;
  } catch {}
}

/* T.O.D REPORT KWA MKUU (Chagua Mwalimu wa T.O.D + Idhinisha) */
renderTod = function (toast) {
  const teachers = staffList.filter(s => s.staffType === "STF");
  const curTod = teachers.find(s => s.id === schoolSettings.currentTodId);
  const tOpts = `<option value="">-- Hakuna aliyechaguliwa --</option>` + teachers.map(s => `<option value="${esc(s.id)}" ${s.id === schoolSettings.currentTodId ? "selected" : ""}>${esc(s.name)} (${esc(s.id)})</option>`).join("");
  $("portalDynamicContent").innerHTML = `
    <div class="subview-card">
      <div class="subview-header"><h2 class="subview-title">📝 T.O.D Report</h2><button class="subview-back-btn" onclick="renderMkuuHome()">${T[lang].db}</button></div>
      ${toast ? `<div class="toast-msg">${esc(toast)}</div>` : ""}
      <div class="tod-card" style="border-left:4px solid var(--a);">
        <strong>👤 Chagua T.O.D wa Wiki Hii:</strong>
        <div style="font-size:.76rem;color:var(--m);margin:4px 0 8px;">Aliyechaguliwa: <b style="color:var(--p);">${curTod ? esc(curTod.name) : "Hajachaguliwa"}</b></div>
        <select id="todSelId" class="form-select" style="margin-bottom:8px;">${tOpts}</select>
        <button class="btn-action" style="background:var(--a);" onclick="assignTodTeacher()">✅ Mteue Kuwa T.O.D (Open)</button>
      </div>
      ${todReports.map(r => `<div class="tod-card"><div style="display:flex;justify-content:space-between;margin-bottom:6px;"><strong>📅 ${esc(r.date)}</strong><span class="status-chip ${r.approved ? 'chip-green' : 'chip-yellow'}">${r.approved ? 'Imeidhinishwa ✓' : 'Inasubiri'}</span></div><div class="tod-row"><span>T.O.D:</span><b>${esc(r.teacher)}</b></div><div class="tod-row"><span>Usafi:</span><b>${esc(r.cleanliness)}</b></div><div class="tod-row"><span>Nidhamu:</span><b>${esc(r.discipline || '-')}</b></div><div class="tod-row"><span>Matukio:</span><span>${esc(r.incidents)}</span></div><div class="tod-row"><span>Maoni:</span><span>${esc(r.notes)}</span></div>${!r.approved ? `<button class="btn-action" style="background:var(--g);margin-top:8px;" onclick="approveTod(${r.id})">Idhinisha Ripoti (Mkuu)</button>` : ''}</div>`).join("") || '<p style="font-size:.82rem;color:var(--m);">Hakuna ripoti bado.</p>'}
    </div>`;
};
async function assignTodTeacher() {
  const tid = $("todSelId").value; schoolSettings.currentTodId = tid; save(K.set, schoolSettings);
  if (db) await db.from("school_settings").update({ current_tod_id: tid }).eq("id", 1);
  renderTod(tid ? "T.O.D ameteuliwa (File lake liko OPEN)!" : "Uteuzi wa T.O.D umeondolewa.");
}
approveTod = async function (id) {
  if (db) await db.from("tod_reports").update({ approved: true }).eq("id", id);
  const x = todReports.find(i => i.id === id); if (x) { x.approved = true; save(K.tod, todReports); }
  renderTod("Ripoti imeidhinishwa!");
};

/* TEACHERS ATTENDANCE & PERMISSION KWA MKUU */
function renderMkuuStaffAtt(toast) {
  const rows = staffAttList.length ? staffAttList.map(r => `
    <div class="tod-card">
      <div style="display:flex;justify-content:space-between;margin-bottom:5px;"><strong>${esc(r.teacher_name)}</strong><span class="status-chip ${r.status === 'Approved' || r.status === 'Present' ? 'chip-green' : r.status === 'Rejected' ? 'chip-red' : 'chip-yellow'}">${esc(r.status)}</span></div>
      <div class="tod-row"><span>Aina:</span><b>${esc(r.record_type)}</b></div>
      <div class="tod-row"><span>Tarehe:</span><b>${esc(r.record_date)}</b></div>
      ${r.reason ? `<div class="tod-row"><span>Sababu:</span><span>${esc(r.reason)}</span></div>` : ""}
      ${r.status === "Pending" ? `<div style="display:flex;gap:6px;margin-top:8px;"><button class="pill-btn teal-active" style="flex:1;" onclick="setStaffAttStatus(${r.id},'Approved')">✓ Idhinisha</button><button class="mini-del-btn" style="flex:1;" onclick="setStaffAttStatus(${r.id},'Rejected')">✗ Kataa</button></div>` : ""}
    </div>`).join("") : `<p style="font-size:.82rem;color:var(--m);">Hakuna rekodi ya walimu bado.</p>`;
  $("portalDynamicContent").innerHTML = `<div class="subview-card"><div class="subview-header"><h2 class="subview-title">🕒 Teachers Attendance &amp; Permission</h2><button class="subview-back-btn" onclick="renderMkuuHome()">${T[lang].db}</button></div>${toast ? `<div class="toast-msg">${esc(toast)}</div>` : ""}${rows}</div>`;
}
async function setStaffAttStatus(id, st) {
  if (db) await db.from("staff_attendance").update({ status: st }).eq("id", id);
  await syncStaffAtt(); renderMkuuStaffAtt(`Hali imebadilishwa: ${st}`);
}

/* IDARA ZOTE KWA MKUU (Kila Position inaonekana & taarifa zake hazipotei) */
function renderMkuuDepartments(toast) {
  const opts = POSITIONS_LIST.map(p => `<option value="${esc(p)}" ${mkuuDeptFilter === p ? "selected" : ""}>${esc(p)}</option>`).join("");
  const holders = staffList.filter(s => (s.position || "").split(",").map(x => x.trim()).includes(mkuuDeptFilter)).map(s => s.name);
  const recs = deptRecords.filter(r => r.department_name === mkuuDeptFilter);
  $("portalDynamicContent").innerHTML = `
    <div class="subview-card">
      <div class="subview-header"><h2 class="subview-title">🏢 Idara Zote</h2><button class="subview-back-btn" onclick="renderMkuuHome()">${T[lang].db}</button></div>
      ${toast ? `<div class="toast-msg">${esc(toast)}</div>` : ""}
      <select class="form-select" onchange="mkuuDeptFilter=this.value;renderMkuuDepartments();">${opts}</select>
      <div class="info-box-item"><b>Waliopangiwa (${esc(mkuuDeptFilter)}):</b> ${holders.length ? esc(holders.join(", ")) : "<i>Hajapangiwa mwalimu bado</i>"}</div>
      ${recs.map(r => `<div class="tod-card"><div style="display:flex;justify-content:space-between;margin-bottom:5px;"><strong>${esc(r.title)}</strong><span class="status-chip ${r.status === 'Approved' ? 'chip-green' : 'chip-yellow'}">${esc(r.status)}</span></div><div class="tod-row"><span>Aliyewasilisha:</span><b>${esc(r.submitted_by_name)}</b></div><div style="font-size:.8rem;color:var(--m);margin:5px 0;">${esc(r.details)}</div>${r.status !== "Approved" ? `<button class="btn-action" style="background:var(--a);" onclick="approveDeptRec(${r.id})">✓ Idhinisha Kazi Hii</button>` : ""}</div>`).join("") || `<p style="font-size:.82rem;color:var(--m);">Hakuna kazi zilizotumwa kwenye idara hii bado.</p>`}
    </div>`;
}
async function approveDeptRec(id) {
  if (db) await db.from("department_records").update({ status: "Approved" }).eq("id", id);
  await syncDeptRecords(); renderMkuuDepartments("Kazi ya idara imeidhinishwa!");
}

/* PORTAL YA WALIMU / STAFF (Your Positions, Constant Class Teacher, Attendance & Permissions, T.O.D Open/Closed & Idara) */
const _origOpenPortal4 = openPortal;
openPortal = async function (r, uid) {
  staffSubView = null;
  if (r === "staff") { await syncSettings(); await syncStaffFromDb(); await syncTodReports(); await syncStaffAtt(); await syncDeptRecords(); }
  await _origOpenPortal4(r, uid);
  if (r === "mkuu" || r === "staff") loadAvatar(r);
};

const _origStaffPortal4 = renderStaffPortal;
renderStaffPortal = function () {
  if (currentStaffObj && (currentStaffObj.mustChangePass || currentStaffObj.pass === "1234")) { _origStaffPortal4(); return; }
  if (staffSubView) { renderStaffSubPage(); return; }

  const myPosStr = currentStaffObj?.position || "";
  const myPoss = myPosStr.split(",").map(x => x.trim()).filter(Boolean);
  const isTod = currentStaffObj && schoolSettings.currentTodId && currentStaffObj.id === schoolSettings.currentTodId;

  const posCards = myPoss.map(p => `
    <div class="dash-tile" onclick="staffSubView={type:'dept',name:'${esc(p)}'};renderStaffSubPage();">
      <span class="tile-badge">Kitengo</span>
      <div class="dash-tile-icon" style="background:#7c3aed;">🏢</div>
      <h4>${esc(p)}</h4>
      <p>Fungua majukumu ya idara</p>
    </div>`).join("");

  const msgs = sentMessages.filter(m => m.targetType === "staff").map(m => `<div class="msg-log-item"><strong>${esc(m.title)}</strong> <small>(${esc(m.time)})</small><div>${esc(m.body)}</div></div>`).join("") || `<p style="font-size:.82rem;color:var(--m);">Hakuna ujumbe.</p>`;

  $("portalDynamicContent").innerHTML = `
    <div class="info-box-item" style="background:#e0f2fe;border-color:#7dd3fc;color:var(--p);">
      <b>Your positions:</b> ${myPoss.length ? esc(myPoss.join(", ")) : "Normal Teacher"}
    </div>
    <p class="section-heading">Sehemu za Kawaida (Normal Teacher)</p>
    <div class="dashboard-grid" style="margin-bottom:14px;">
      <div class="dash-tile" onclick="staffSubView={type:'class_teacher'};renderStaffSubPage();">
        <span class="tile-badge">Constant</span>
        <div class="dash-tile-icon" style="background:var(--p);">📋</div>
        <h4>Class Teacher</h4>
        <p>Mahudhurio ya darasa</p>
      </div>
      <div class="dash-tile" onclick="staffSubView={type:'att_perm'};renderStaffSubPage();">
        <div class="dash-tile-icon" style="background:#0284c7;">🕒</div>
        <h4>Attendance &amp; Permissions</h4>
        <p>Mahudhurio yako &amp; Ruhusa</p>
      </div>
      <div class="dash-tile" onclick="staffSubView={type:'tod'};renderStaffSubPage();">
        <span class="tile-badge" style="background:${isTod ? '#dcfce7;color:#15803d;' : '#fee2e2;color:#b91c1c;'}">${isTod ? 'OPEN' : 'CLOSED'}</span>
        <div class="dash-tile-icon" style="background:var(--g);">📝</div>
        <h4>T.O.D Report</h4>
        <p>${isTod ? "Wasilisha ripoti ya wiki" : "Closed kwa wiki hii"}</p>
      </div>
    </div>
    ${myPoss.length ? `<p class="section-heading">Vitengo Ulivyopangiwa (Positions)</p><div class="dashboard-grid" style="margin-bottom:14px;">${posCards}</div>` : ""}
    <div class="subview-card"><h3 style="font-size:.94rem;color:var(--p);margin-bottom:6px;">📩 ${T[lang].som}</h3>${msgs}</div>`;
};

function renderStaffSubPage(toast) {
  const backBtn = `<button class="subview-back-btn" onclick="staffSubView=null;renderStaffPortal();">← Rudi</button>`;
  const today = new Date().toISOString().slice(0, 10);

  if (staffSubView.type === "class_teacher") {
    $("portalDynamicContent").innerHTML = `<div class="subview-card"><div class="subview-header"><h2 class="subview-title">📋 Class Teacher</h2>${backBtn}</div><div class="info-box-item">Sehemu hii ya Class Teacher ni ya kudumu kwa walimu wote. Majukumu ya kujaza mahudhurio na matokeo ya darasa tutayaunganisha hatua inayofuata!</div></div>`;
  } else if (staffSubView.type === "att_perm") {
    const mine = staffAttList.filter(r => r.staff_id === currentStaffObj?.id);
    $("portalDynamicContent").innerHTML = `
      <div class="subview-card">
        <div class="subview-header"><h2 class="subview-title">🕒 Attendance &amp; Permissions</h2>${backBtn}</div>
        ${toast ? `<div class="toast-msg">${esc(toast)}</div>` : ""}
        <form onsubmit="submitStaffAtt(event)">
          <label style="font-size:.76rem;font-weight:700;">Aina:</label>
          <select id="saType" class="form-select"><option value="Attendance">Daily Attendance (Nipo Kazini)</option><option value="Permission">Request Permission (Omba Ruhusa)</option></select>
          <label style="font-size:.76rem;font-weight:700;display:block;margin-bottom:4px;">Tarehe (Scroll hadi 1900):</label>
          <div style="margin-bottom:10px;">${renderScrollDate("saDate", today, "")}</div>
          <textarea id="saReason" class="form-textarea" rows="2" placeholder="Maelezo / Sababu (kama ni ruhusa)..."></textarea>
          <button class="btn-action" style="background:var(--a);">Tuma Kwa Mkuu wa Shule</button>
        </form>
        <p class="section-heading" style="margin-top:14px;">Historia Yako</p>
        ${mine.map(r => `<div class="list-item-row"><div><b>${esc(r.record_type)}</b> (${esc(r.record_date)})<div style="font-size:.72rem;color:var(--m);">${esc(r.reason)}</div></div><span class="status-chip ${r.status === 'Approved' || r.status === 'Present' ? 'chip-green' : r.status === 'Rejected' ? 'chip-red' : 'chip-yellow'}">${esc(r.status)}</span></div>`).join("") || '<p style="font-size:.8rem;color:var(--m);">Hakuna rekodi bado.</p>'}
      </div>`;
  } else if (staffSubView.type === "tod") {
    const isTod = currentStaffObj && schoolSettings.currentTodId && currentStaffObj.id === schoolSettings.currentTodId;
    if (!isTod) {
      $("portalDynamicContent").innerHTML = `<div class="subview-card"><div class="subview-header"><h2 class="subview-title">📝 T.O.D Report</h2>${backBtn}</div><div class="login-error" style="display:block;text-align:center;padding:18px;"><b>🔒 CLOSED</b><br><br>You are not T.O.D in this week.<br><small>Mkuu wa Shule akikuweka kuwa T.O.D, ukurasa huu utafunguka moja kwa moja.</small></div></div>`;
      return;
    }
    $("portalDynamicContent").innerHTML = `
      <div class="subview-card">
        <div class="subview-header"><h2 class="subview-title">📝 T.O.D Report (OPEN 🟢)</h2>${backBtn}</div>
        ${toast ? `<div class="toast-msg">${esc(toast)}</div>` : ""}
        <form onsubmit="submitTodByStaff(event)">
          <label style="font-size:.76rem;font-weight:700;display:block;margin-bottom:4px;">Tarehe:</label>
          <div style="margin-bottom:10px;">${renderScrollDate("todDt", today, "")}</div>
          <input id="todCln" class="form-input" placeholder="Usafi wa Mazingira (mf. Safi 95%)" required />
          <input id="todDis" class="form-input" placeholder="Hali ya Nidhamu (mf. Tulivu)" required />
          <input id="todInc" class="form-input" placeholder="Matukio Maalum" required />
          <textarea id="todNot" class="form-textarea" rows="2" placeholder="Maoni / Mapendekezo kwa Mkuu..." required></textarea>
          <button class="btn-action" style="background:var(--g);">Wasilisha Ripoti Kwa Mkuu</button>
        </form>
      </div>`;
  } else if (staffSubView.type === "dept") {
    const dName = staffSubView.name;
    const recs = deptRecords.filter(r => r.department_name === dName);
    $("portalDynamicContent").innerHTML = `
      <div class="subview-card">
        <div class="subview-header"><h2 class="subview-title">🏢 ${esc(dName)}</h2>${backBtn}</div>
        ${toast ? `<div class="toast-msg">${esc(toast)}</div>` : ""}
        ${dName === "Accountant" ? `<div class="info-box-item">💰 Mfumo kamili wa Mhasibu (Ada &amp; Risiti) utaunganishwa hapa kwenye <b>Awamu B</b>!</div>` : ""}
        <form onsubmit="submitDeptTask(event)">
          <input id="dpTitle" class="form-input" placeholder="Kichwa cha Kazi / Taarifa..." required />
          <textarea id="dpDesc" class="form-textarea" rows="3" placeholder="Maelezo ya majukumu / ripoti kwa Mkuu..." required></textarea>
          <button class="btn-action" style="background:var(--a);">Wasilisha Kwa Mkuu</button>
        </form>
        <p class="section-heading" style="margin-top:14px;">Kumbukumbu za Idara (${esc(dName)})</p>
        ${recs.map(r => `<div class="tod-card"><div style="display:flex;justify-content:space-between;margin-bottom:4px;"><strong>${esc(r.title)}</strong><span class="status-chip ${r.status === 'Approved' ? 'chip-green' : 'chip-yellow'}">${esc(r.status)}</span></div><div style="font-size:.76rem;color:var(--m);margin-bottom:4px;">Na: ${esc(r.submitted_by_name)}</div><div style="font-size:.82rem;">${esc(r.details)}</div></div>`).join("") || '<p style="font-size:.8rem;color:var(--m);">Hakuna rekodi bado.</p>'}
      </div>`;
  }
}

async function submitStaffAtt(e) {
  e.preventDefault();
  const type = $("saType").value, dt = readScrollDate("saDate"), reason = $("saReason").value.trim();
  const st = type === "Attendance" ? "Present" : "Pending";
  if (db) await db.from("staff_attendance").insert([{ staff_id: currentStaffObj.id, teacher_name: currentStaffObj.name, record_date: dt, record_type: type, reason, status: st }]);
  await syncStaffAtt(); renderStaffSubPage("Imetumwa kwa Mkuu wa Shule!");
}

async function submitTodByStaff(e) {
  e.preventDefault();
  const dt = readScrollDate("todDt");
  if (db) await db.from("tod_reports").insert([{ report_date: dt, staff_id: currentStaffObj.id, teacher_name: currentStaffObj.name, cleanliness: $("todCln").value.trim(), discipline: $("todDis").value.trim(), incidents: $("todInc").value.trim(), notes: $("todNot").value.trim(), approved: false }]);
  await syncTodReports(); renderStaffSubPage("Ripoti ya T.O.D imewasilishwa kwa Mkuu!");
}

async function submitDeptTask(e) {
  e.preventDefault();
  const dName = staffSubView.name;
  if (db) await db.from("department_records").insert([{ department_name: dName, submitted_by_id: currentStaffObj.id, submitted_by_name: currentStaffObj.name, title: $("dpTitle").value.trim(), details: $("dpDesc").value.trim(), status: "Pending" }]);
  await syncDeptRecords(); renderStaffSubPage("Kazi imewasilishwa kwa Mkuu wa Shule!");
}

syncSettings(); syncStaffFromDb(); syncMessages(); syncTodReports(); syncStaffAtt(); syncDeptRecords();