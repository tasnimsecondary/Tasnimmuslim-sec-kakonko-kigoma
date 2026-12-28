/* === MEGA V4: DARK/LIGHT, LOADER 4S, GOV PORTAL, NOTIFICATIONS & PHOTO UPLOAD <=500KB === */
(function injectMegaV4CssAndUi() {
  const st = document.createElement("style");
  st.textContent = `
    body.dark-mode { background: linear-gradient(165deg,#020617 0%,#0f172a 41%,#0b1120 41.2%,#0b1120 100%) !important; color:#e2e8f0 !important; }
    body.dark-mode .portal-card, body.dark-mode .portal-hero-card, body.dark-mode .subview-card,
    body.dark-mode .dash-tile, body.dark-mode .stat-box, body.dark-mode .modal-box, body.dark-mode .dropdown-menu { background:#1e293b !important; color:#f1f5f9 !important; border-color:#334155 !important; }
    body.dark-mode .tod-card, body.dark-mode .list-item-row, body.dark-mode .info-box-item, body.dark-mode .msg-log-item,
    body.dark-mode .parent-notice-card, body.dark-mode .role-btn { background:#0f172a !important; color:#e2e8f0 !important; border-color:#334155 !important; }
    body.dark-mode .form-input, body.dark-mode .form-select, body.dark-mode .form-textarea, body.dark-mode input, body.dark-mode select, body.dark-mode textarea { background:#0f172a !important; color:#f8fafc !important; border-color:#475569 !important; }
    body.dark-mode .data-table th { background:#334155 !important; color:#f8fafc !important; }
    body.dark-mode .data-table td { border-color:#334155 !important; color:#e2e8f0 !important; }
    body.dark-mode .portal-title, body.dark-mode .subview-title, body.dark-mode .welcome-word, body.dark-mode .stat-val, body.dark-mode .role-info h3 { color:#38bdf8 !important; }
    body.dark-mode .menu-item { color:#e2e8f0 !important; }
    body.dark-mode .menu-item:hover { background:#334155 !important; }
    #appLoaderOverlay { position:fixed; inset:0; background:rgba(9,27,44,0.94); z-index:9999; display:none; flex-direction:column; align-items:center; justify-content:center; color:#fff; text-align:center; }
    #appLoaderOverlay.show { display:flex; }
    .mega-spin { width:54px; height:54px; border:5px solid rgba(255,255,255,0.2); border-top-color:#14b8a6; border-radius:50%; animation:mSpin 0.85s linear infinite; margin-bottom:14px; }
    @keyframes mSpin { to { transform:rotate(360deg); } }
  `;
  document.head.appendChild(st);

  document.body.insertAdjacentHTML("beforeend", `
    <div id="appLoaderOverlay">
      <div class="mega-spin"></div>
      <div id="loaderSchoolName" style="font-weight:800;font-size:1.05rem;letter-spacing:.4px;">${esc(schoolSettings.name)}</div>
      <small style="color:#94a3b8;margin-top:4px;">Inapakia Mfumo...</small>
    </div>`);

  const tr = document.querySelector(".top-right");
  if (tr) {
    tr.insertAdjacentHTML("afterbegin", `
      <button id="notifBellBtn" class="lang-pill" style="display:none;cursor:pointer;background:rgba(217,119,6,.85);color:#fff;border:none;" onclick="openNotifModal()">🔔 <span id="notifBadgeCnt">0</span></button>
      <button id="themeToggleBtn" class="lang-pill" style="cursor:pointer;" onclick="toggleAppTheme()">🌙 Dark</button>`);
  }
})();

/* 9. Dark / Light Theme */
function applyAppTheme(mode) {
  const isDark = mode === "dark";
  document.body.classList.toggle("dark-mode", isDark);
  const btn = $("themeToggleBtn");
  if (btn) btn.textContent = isDark ? "☀️ White" : "🌙 Dark";
  try { localStorage.setItem("sms_theme", mode); } catch {}
}
function toggleAppTheme() {
  applyAppTheme(document.body.classList.contains("dark-mode") ? "light" : "dark");
}
applyAppTheme(localStorage.getItem("sms_theme") || "light");

/* 4. Loading Style (4 Sekunde Frontpage & Back/Rudi) */
let _loaderTimer = null;
function showLoader4s(cb) {
  const ov = $("appLoaderOverlay"), nm = $("loaderSchoolName");
  if (nm) nm.textContent = schoolSettings.name;
  if (ov) ov.classList.add("show");
  clearTimeout(_loaderTimer);
  _loaderTimer = setTimeout(() => {
    if (ov) ov.classList.remove("show");
    if (typeof cb === "function") cb();
  }, 4000);
}
window.addEventListener("load", () => showLoader4s());

const _origExitV4 = exitPortal;
exitPortal = function () { showLoader4s(() => _origExitV4()); };
const _origHideRolesV4 = hideRoles;
hideRoles = function () { showLoader4s(() => _origHideRolesV4()); };

/* 3. Government Portal Card (SIS, TCU, NECTA, HESLB) */
const GOV_LINKS = [
  { code: "A", name: "SIS (TAMISEMI)", url: "https://sis.tamisemi.go.tz/sis2-ui/login?redirect=%2F", desc: "School Information System" },
  { code: "B", name: "TCU", url: "https://tcu.go.tz/", desc: "Tanzania Commission for Universities" },
  { code: "C", name: "NECTA", url: "https://www.necta.go.tz/", desc: "Baraza la Mitihani la Taifa" },
  { code: "D", name: "HESLB (OLAMS)", url: "https://olas.heslb.go.tz/olams/pre-applicant", desc: "Bodi ya Mikopo ya Wanafunzi" }
];

const _origMkuuHomeV4 = renderMkuuHome;
renderMkuuHome = function () {
  _origMkuuHomeV4();
  const grid = $("portalDynamicContent")?.querySelector(".dashboard-grid");
  if (grid && !$("govPortalTile")) {
    grid.insertAdjacentHTML("beforeend", `
      <div id="govPortalTile" class="dash-tile" onclick="openMkuuModule('govportal')">
        <span class="tile-badge">4 Links</span>
        <div class="dash-tile-icon" style="background:#0f766e;">🏛️</div>
        <h4>Government Portal</h4>
        <p>SIS, TCU, NECTA &amp; HESLB</p>
      </div>`);
  }
  updateNotifCount();
};

const _origOpenMkuuV4 = openMkuuModule;
openMkuuModule = async function (m) {
  if (m === "govportal") {
    mkuuSub = m; $("portalHeroCard").style.display = "none";
    $("portalDynamicContent").innerHTML = `
      <div class="subview-card">
        <div class="subview-header"><h2 class="subview-title">🏛️ Government Portal</h2><button class="subview-back-btn" onclick="showLoader4s(()=>renderMkuuHome())">← Dashibodi</button></div>
        ${GOV_LINKS.map(g => `
          <a href="${g.url}" target="_blank" rel="noopener noreferrer" class="list-item-row" style="text-decoration:none;color:inherit;border-left:4px solid var(--a);">
            <div><b>${g.code}. ${g.name}</b><div style="font-size:.73rem;color:var(--m);">${g.desc}</div></div>
            <span class="status-chip chip-blue">Fungua ↗</span>
          </a>`).join("")}
      </div>`;
    window.scrollTo({ top: 0, behavior: "smooth" }); return;
  }
  return _origOpenMkuuV4(m);
};

/* 2. App/Website Notifications (Bell & Panel) */
function computeNotifications() {
  const list = [];
  if (role === "mkuu") {
    const pPerm = staffAttList.filter(x => x.status === "Pending").length;
    const pSub = subjectAssignments.filter(x => x.status === "Pending").length;
    const pTt = schoolTimetables.filter(x => x.head_status === "Pending").length;
    const pFin = finRequests.filter(x => x.status === "Pending").length;
    const pTod = todProList.filter(x => !x.stamped).length;
    if (pPerm) list.push({ txt: `🕒 Maombi ${pPerm} ya Ruhusa za Walimu yanasubiri`, act: "openMkuuModule('staff_att')" });
    if (pSub) list.push({ txt: `📚 Mapendekezo ${pSub} ya Masomo yanasubiri idhini`, act: "openMkuuModule('taaluma')" });
    if (pTt) list.push({ txt: `📅 Ratiba ${pTt} zinasubiri kuthibitishwa`, act: "openMkuuModule('taaluma')" });
    if (pFin) list.push({ txt: `💰 Maombi ${pFin} ya Fedha/Misamaha yanasubiri`, act: "openMkuuModule('account')" });
    if (pTod) list.push({ txt: `📝 Ripoti ${pTod} za T.O.D zinasubiri Office Stamp`, act: "openMkuuModule('tod')" });
  } else if (role === "staff" && currentStaffObj) {
    const myMsgs = sentMessages.filter(m => m.targetType === "staff" && (!m.targetIds || m.targetIds === "ALL" || m.targetIds.split(",").includes(currentStaffObj.id)));
    if (myMsgs.length) list.push({ txt: `📩 Una jumbe ${myMsgs.length} kutoka kwa Mkuu wa Shule`, act: "staffSubView=null;renderStaffPortal()" });
    const mySubs = subjectAssignments.filter(a => a.staff_id === currentStaffObj.id && a.status === "Approved");
    if (mySubs.length) list.push({ txt: `🔔 Masomo ${mySubs.length} yameidhinishwa kwenye Class Teacher`, act: "staffSubView={type:'class_teacher'};renderStaffSubPage()" });
    if (schoolSettings.currentTodId === currentStaffObj.id) list.push({ txt: `📝 Umeteuliwa kuwa T.O.D wa wiki hii (OPEN)`, act: "staffSubView={type:'tod'};renderStaffSubPage()" });
    const ret = examScoresList.filter(s => s.staff_id === currentStaffObj.id && s.sheet_status === "Retrieved").length;
    if (ret) list.push({ txt: `↩️ Score Sheet ${ret} zimerudishwa na Mtaaluma kwa marekebisho`, act: "staffSubView={type:'class_teacher'};renderStaffSubPage()" });
  }
  return list;
}

function updateNotifCount() {
  const bell = $("notifBellBtn"), cnt = $("notifBadgeCnt");
  const isLogged = $("portalView")?.classList.contains("active") && (role === "mkuu" || role === "staff");
  if (!bell) return;
  bell.style.display = isLogged ? "inline-block" : "none";
  if (isLogged && cnt) cnt.textContent = computeNotifications().length;
}

async function openNotifModal() {
  await Promise.all([syncMessages(), syncTaalumaBase(), syncStaffAtt(), syncFinanceDb(), syncTodProDb()]);
  const list = computeNotifications(); updateNotifCount();
  $("infoBadge").textContent = "Notifications"; $("infoTitle").textContent = "🔔 Taarifa Muhimu";
  $("infoBody").innerHTML = `
    <button class="pill-btn teal-active" style="width:100%;margin-bottom:10px;" onclick="openNotifModal()">🔄 Refresh Taarifa</button>
    ${list.length ? list.map(n => `<div class="list-item-row" style="cursor:pointer;" onclick="closeInfo();${n.act}"><span>${n.txt}</span><span>&rsaquo;</span></div>`).join("") : '<p style="font-size:.84rem;color:var(--m);text-align:center;">Hakuna taarifa mpya kwa sasa.</p>'}`;
  $("infoModal").classList.add("active");
}
/* 6. Walimu na Mkuu Ku-Upload Picha (<= 500KB, ya zamani inafutika!) */
loadAvatar = function (r) {
  const avVal = r === "mkuu" ? (schoolSettings.headAvatar || "m1") : (currentStaffObj?.avatar || "m1");
  const circle = $("avatarCircle"), hint = $("avatarHint");
  if (circle) {
    circle.innerHTML = String(avVal).startsWith("data:image")
      ? `<img src="${avVal}" style="display:block;width:100%;height:100%;object-fit:cover;" />`
      : `<div style="width:100%;height:100%;">${getAvatarSvg(avVal)}</div>`;
  }
  if (hint) hint.textContent = "Bonyeza duara kubadilisha picha (≤ 500 KB) au Avatar";
  updateNotifCount();
};

const _origOpenRoleV4 = openRole;
openRole = async function (r) {
  await _origOpenRoleV4(r);
  if (r === "mkuu") {
    const box = $("loginAvSvg");
    const avVal = schoolSettings.headAvatar || "m1";
    if (box) box.innerHTML = String(avVal).startsWith("data:image") ? `<img src="${avVal}" style="display:block;width:100%;height:100%;object-fit:cover;" />` : getAvatarSvg(avVal);
  }
};

const _origTriggerPhotoV4 = triggerPhotoUpload;
triggerPhotoUpload = function () {
  _origTriggerPhotoV4();
  $("infoBody").insertAdjacentHTML("afterbegin", `
    <div style="margin-bottom:10px;padding-bottom:10px;border-bottom:1px dashed var(--b);">
      <input type="file" id="realProfPicInp" accept="image/*" hidden onchange="uploadRealProfPic(event)" />
      <button type="button" class="btn-action" style="background:var(--a);" onclick="$('realProfPicInp').click()">📷 Pakia Picha Kutoka Simu (≤ 500 KB)</button>
      <small style="display:block;color:var(--m);margin-top:4px;">Ukibadilisha picha, ya zamani inafutwa moja kwa moja.</small>
    </div>`);
};

function uploadRealProfPic(e) {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = ev => {
    const img = new Image();
    img.onload = async () => {
      const c = document.createElement("canvas"), m = 320;
      let w = img.width, h = img.height;
      if (w > h && w > m) { h *= m / w; w = m; } else if (h > m) { w *= m / h; h = m; }
      c.width = w; c.height = h; c.getContext("2d").drawImage(img, 0, 0, w, h);
      let dataUrl = c.toDataURL("image/jpeg", 0.78);
      if (dataUrl.length > 500 * 1024) dataUrl = c.toDataURL("image/jpeg", 0.5);
      if (dataUrl.length > 500 * 1024) { alert("Picha bado ni kubwa kuliko 500 KB! Chagua picha ndogo."); return; }
      await pickAvatar(dataUrl);
    };
    img.src = ev.target.result;
  };
  r.readAsDataURL(f);
}

/* 1. Mkuu & Taaluma Results: Chagua Form I - Form IV waziwazi */
let resFormFilter = "ALL";
const _origResultsV4 = renderTaalumaResults;
renderTaalumaResults = function (toast) {
  const internals = academicExams.filter(e => e.exam_scope === "Internal");
  const filtered = resFormFilter === "ALL" ? internals : internals.filter(e => e.class_level === resFormFilter);
  if (resFormFilter !== "ALL" && filtered.length && !filtered.find(x => x.id === selectedResultExamId)) {
    selectedResultExamId = filtered[0].id;
  }
  _origResultsV4(toast);
  const card = $("portalDynamicContent")?.querySelector(".subview-card");
  const hdr = card?.querySelector(".subview-header");
  if (!hdr) return;
  const pills = `<div class="filter-pills" style="margin-bottom:8px;">${["ALL", "Form I", "Form II", "Form III", "Form IV"].map(f => `<button class="pill-btn ${resFormFilter === f ? 'active' : ''}" onclick="resFormFilter='${f}';renderTaalumaResults();">${f === 'ALL' ? 'Vidato Vyote' : f}</button>`).join("")}</div>`;
  hdr.insertAdjacentHTML("afterend", pills);
  const sel = card.querySelector("select.form-select");
  if (sel && resFormFilter !== "ALL") {
    if (!filtered.length) {
      sel.innerHTML = `<option value="">Hakuna mtihani kwa ${resFormFilter} bado</option>`;
      card.querySelectorAll(".tab-row, .table-scroll, .section-heading, .tod-card, .info-box-item, div[style*='flex-wrap']").forEach(el => {
        if (!el.classList.contains("filter-pills")) el.style.display = "none";
      });
      card.insertAdjacentHTML("beforeend", `<p style="font-size:.84rem;color:var(--m);text-align:center;padding:12px;">Hakuna mtihani ulioundwa kwa <b>${resFormFilter}</b> bado.</p>`);
    } else {
      sel.innerHTML = filtered.map(e => `<option value="${e.id}" ${e.id === selectedResultExamId ? "selected" : ""}>${esc(e.title)} (${esc(e.class_level)})</option>`).join("");
    }
  }
};

/* 7. Mtaaluma: Add Custom Subject + Edit Timetable + Second Master Kuona */
const _origSyncSetV4 = syncSettings;
syncSettings = async function () {
  await _origSyncSetV4();
  if (!db) return;
  try {
    const { data } = await db.from("school_settings").select("custom_subjects").eq("id", 1).single();
    if (data?.custom_subjects) {
      const arr = JSON.parse(data.custom_subjects);
      if (Array.isArray(arr)) arr.forEach(s => { if (!ACADEMIC_SUBJECTS.includes(s)) ACADEMIC_SUBJECTS.push(s); });
    }
  } catch {}
};

async function addCustomSubjectV4() {
  const inp = $("newSubjInp"), val = inp ? inp.value.trim() : "";
  if (!val) return;
  if (!ACADEMIC_SUBJECTS.includes(val)) {
    ACADEMIC_SUBJECTS.push(val);
    if (db) {
      const { data } = await db.from("school_settings").select("custom_subjects").eq("id", 1).single();
      let arr = []; try { arr = JSON.parse(data?.custom_subjects || "[]"); } catch {}
      if (!arr.includes(val)) arr.push(val);
      await db.from("school_settings").update({ custom_subjects: JSON.stringify(arr) }).eq("id", 1);
    }
  }
  if (taalumaSub === "teachers") renderTaalumaTeachers(`Somo "${val}" limeongezwa!`);
  else renderTaalumaExams(`Somo "${val}" limeongezwa!`);
}

const _origTTeachersV4 = renderTaalumaTeachers;
renderTaalumaTeachers = function (toast) {
  _origTTeachersV4(toast);
  const form = $("portalDynamicContent")?.querySelector("form");
  if (form) form.insertAdjacentHTML("afterend", `<div style="display:flex;gap:6px;margin-bottom:12px;"><input id="newSubjInp" class="form-input" style="margin:0;" placeholder="Ongeza somo jipya (mf. Computer)..." /><button type="button" class="pill-btn teal-active" style="white-space:nowrap;border-radius:10px;padding:0 12px;" onclick="addCustomSubjectV4()">➕ Add Subject</button></div>`);
};

let editingTtId = null;
const _origTTV4 = renderTaalumaTimetable;
renderTaalumaTimetable = function (toast) {
  _origTTV4(toast);
  const card = $("portalDynamicContent")?.querySelector(".subview-card");
  if (!card) return;
  schoolTimetables.forEach(t => {
    const delBtn = card.querySelector(`[onclick*="delTimetable(${t.id})"]`);
    if (delBtn && !delBtn.parentElement.querySelector(".ed-tt-btn")) {
      delBtn.insertAdjacentHTML("beforebegin", `<button class="pill-btn ed-tt-btn" style="background:#e0f2fe;color:var(--p);" onclick="startEditTt(${t.id})">✏️ Edit</button>`);
    }
  });
  if (editingTtId) {
    const tt = schoolTimetables.find(x => x.id === editingTtId);
    if (tt) {
      $("ttType").value = tt.tt_type; $("ttTitle").value = tt.title; $("ttNotes").value = tt.notes || "";
      $("ttFile").removeAttribute("required");
      $("ttBtn").textContent = "💾 Save Timetable Changes";
      $("ttBtn").insertAdjacentHTML("afterend", `<button type="button" class="btn-action" style="background:#64748b;margin-top:6px;" onclick="editingTtId=null;renderTaalumaTimetable();">Ghairi Edit</button>`);
    }
  }
};
function startEditTt(id) { editingTtId = id; renderTaalumaTimetable(); window.scrollTo({ top: 0, behavior: "smooth" }); }

uploadTimetable = function (e) {
  e.preventDefault();
  const f = $("ttFile").files[0];
  if (!editingTtId && !f) return;
  if (f && f.size > 1048576) { alert("⛔ Faili lisizidi 1 MB!"); return; }
  const btn = $("ttBtn"); btn.disabled = true; btn.textContent = "Inahifadhi...";
  const saveRow = async (fn, fm, fd) => {
    const payload = { tt_type: $("ttType").value, title: $("ttTitle").value.trim(), notes: $("ttNotes").value.trim() };
    if (fd) { payload.file_name = fn; payload.file_mime = fm; payload.file_data = fd; }
    if (db) {
      if (editingTtId) { await db.from("school_timetables").update(payload).eq("id", editingTtId); editingTtId = null; }
      else await db.from("school_timetables").insert([{ ...payload, uploaded_by: currentStaffObj?.name || "Taaluma", head_status: "Pending", published: false }]);
      await syncTaalumaBase();
    }
    renderTaalumaTimetable("Ratiba imehifadhiwa!");
  };
  if (f) { const r = new FileReader(); r.onload = ev => saveRow(f.name, f.type || "application/octet-stream", ev.target.result); r.readAsDataURL(f); }
  else saveRow();
};
/* 5. T.O.D BOOK: NUMERALS ONLY, BILA BOXES KWENYE MAELEZO, ENGLISH SPEAKING CAMPAIGN & ANOTHER */
const _origBuildTblV4 = buildTodTableHtml;
buildTodTableHtml = function (r, isForm) {
  let html = _origBuildTblV4(r, isForm);
  if (isForm) {
    html = html.replace(/type="number" min="0"/g, `type="text" inputmode="numeric" pattern="[0-9]*"`);
    html = html.replace(/oninput="recalcTodTable\(\)"/g, `oninput="this.value=this.value.replace(/[^0-9]/g,'');recalcTodTable();"`);
  }
  return html;
};

let tempAnotherItems = [];
function addAnotherTodRow() {
  const lbl = $("anLbl")?.value.trim(), val = $("anVal")?.value.trim();
  if (!lbl || !val) { alert("Jaza kichwa na maelezo!"); return; }
  tempAnotherItems.push({ lbl, val });
  $("anLbl").value = ""; $("anVal").value = "";
  renderAnotherPreviewList();
}
function renderAnotherPreviewList() {
  const el = $("anotherListBox"); if (!el) return;
  el.innerHTML = tempAnotherItems.map((it, i) => `
    <div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0;border-bottom:1px dashed var(--b);font-size:.78rem;">
      <span><b>${esc(it.lbl.toUpperCase())}:</b> ${esc(it.val)}</span>
      <button type="button" class="mini-del-btn" onclick="tempAnotherItems.splice(${i},1);renderAnotherPreviewList();">✕</button>
    </div>`).join("");
}

const _origTodMainV4 = renderTodProMain;
renderTodProMain = function (toast) {
  _origTodMainV4(toast);
  const box = $("portalDynamicContent"); if (!box) return;
  /* Kwenye Form ya T.O.D: Sahihisha ENGLISH SPEAKING CAMPAIGN & weka ANOTHER */
  const engInp = $("ev_eng"), addInp = $("ev_add");
  if (engInp && addInp) {
    engInp.placeholder = "ENGLISH SPEAKING CAMPAIGN:";
    const ed = editingTodProId ? todProList.find(x => x.id === editingTodProId) : null;
    if (ed && !tempAnotherItems.length && Array.isArray(ed.events?.anotherList)) tempAnotherItems = [...ed.events.anotherList];
    addInp.outerHTML = `
      <input type="hidden" id="ev_add" value="" />
      <div style="margin:6px 0 10px;padding:8px 0;border-top:1px dashed var(--b);border-bottom:1px dashed var(--b);">
        <label style="font-size:.74rem;font-weight:700;display:block;margin-bottom:4px;">ANOTHER (News, Additional Activities, n.k.):</label>
        <div id="anotherListBox"></div>
        <div style="display:flex;gap:5px;margin-top:5px;">
          <input id="anLbl" class="form-input" style="margin:0;width:38%;" placeholder="Kichwa (mf. NEWS)" />
          <input id="anVal" class="form-input" style="margin:0;flex:1;" placeholder="Maelezo..." />
          <button type="button" class="pill-btn teal-active" style="border-radius:10px;white-space:nowrap;" onclick="addAnotherTodRow()">+ Another</button>
        </div>
      </div>`;
    renderAnotherPreviewList();
  }
  /* Kwenye Second Master View: Ongeza vitufe vya kuona Ratiba & Matokeo */
  if (role === "staff" && isSecondMaster()) {
    const hdr = box.querySelector(".subview-header");
    if (hdr && !$("secMExtras")) {
      hdr.insertAdjacentHTML("afterend", `
        <div id="secMExtras" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">
          <button class="pill-btn active" onclick="renderSecondMasterTT()">📅 Tazama Ratiba</button>
          <button class="pill-btn teal-active" onclick="renderTaalumaResults()">📊 Tazama Matokeo</button>
        </div>`);
    }
  }
  updateNotifCount();
};

function renderSecondMasterTT() {
  $("portalDynamicContent").innerHTML = `
    <div class="subview-card">
      <div class="subview-header"><h2 class="subview-title">📅 Ratiba Zote (Second Master)</h2><button class="subview-back-btn" onclick="showLoader4s(()=>renderTodProMain())">← Rudi</button></div>
      ${schoolTimetables.map(t => `<div class="list-item-row"><div><b>${esc(t.title)}</b><div style="font-size:.72rem;color:var(--m);">${esc(t.tt_type)} • ${esc(t.head_status)}</div></div><button class="pill-btn active" onclick="downloadDataUrl('${t.file_data}','${esc(t.file_name)}')">⬇️ Pakua</button></div>`).join("") || '<p style="font-size:.82rem;color:var(--m);">Hakuna ratiba bado.</p>'}
    </div>`;
}

const _origSubTodProV4 = submitTodProForm;
submitTodProForm = async function (e) {
  e.preventDefault();
  const forms = ["Form I", "Form II", "Form III", "Form IV"], cats = ["pres", "abs", "perm", "sick"], stats = {};
  forms.forEach((fm, fi) => { stats[fm] = {}; cats.forEach(c => { stats[fm][c] = { g: Math.max(0, parseInt($(`td_${fi}_${c}_g`).value || 0)), b: Math.max(0, parseInt($(`td_${fi}_${c}_b`).value || 0)) }; }); });
  const anotherTxt = tempAnotherItems.map(x => `${x.lbl}: ${x.val}`).join(" | ");
  const row = {
    report_date: $("tpDate").value.trim(), school_name: $("tpSchool").value.trim(), teacher_name: $("tpTeacher").value.trim(),
    staff_id: currentStaffObj?.id || "", morning_activities: $("tpMorn").value.trim(), reg_json: getRegCounts(), stats_json: stats,
    events_json: { event: $("ev_event").value.trim(), sec: $("ev_sec").value.trim(), vis: $("ev_vis").value.trim(), food: $("ev_food").value.trim(), night: $("ev_night").value.trim(), eng: $("ev_eng").value.trim(), add: anotherTxt, anotherList: tempAnotherItems },
    tod_comments: $("tpTodCom").value.trim()
  };
  if (db) {
    if (editingTodProId) {
      const old = todProList.find(x => x.id === editingTodProId);
      await db.from("tod_pro_reports").update({ ...row, edit_count: (old?.editCount || 0) + 1 }).eq("id", editingTodProId);
      editingTodProId = null;
    } else {
      await db.from("tod_pro_reports").insert([{ ...row, edit_count: 0, head_comments: "", stamped: false, stamped_by: "" }]);
    }
    await syncTodProDb();
  }
  tempAnotherItems = []; todViewMode = "list"; renderTodProMain("T.O.D Report saved!");
};

/* T.O.D PDF: Maelezo Bila Visanduku + ENGLISH SPEAKING CAMPAIGN + ANOTHER */
const _origExportTodV4 = exportTodProDoc;
exportTodProDoc = function (id, fmt) {
  if (fmt !== "pdf") return _origExportTodV4(id, fmt);
  const r = todProList.find(x => x.id === id); if (!r) return;
  if (!(window.jspdf && window.jspdf.jsPDF)) { alert("Fungua kwenye Chrome kupakua PDF!"); return; }
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const L = 12, W = 186; let y = 14;
  const chkY = n => { if (y + n > 280) { doc.addPage(); y = 15; } };
  const putLine = (lbl, val) => {
    const lines = doc.splitTextToSize(`${lbl} ${val || "-"}`, W);
    chkY(lines.length * 4.8 + 4);
    doc.setFont(undefined, "bold"); doc.setFontSize(9); doc.text(lbl, L, y);
    const lw = doc.getTextWidth(lbl + " ");
    doc.setFont(undefined, "normal");
    const bodyLines = doc.splitTextToSize(String(val || "-"), W - Math.min(lw, 60));
    doc.text(bodyLines, L + Math.min(lw, 60), y);
    y += Math.max(5.5, bodyLines.length * 4.6 + 1.5);
    doc.setDrawColor(220); doc.line(L, y - 1, L + W, y - 1); y += 2;
  };
  const drawTbl = (title, cW, groups, rowsData, totArr) => {
    chkY(32); doc.setFontSize(9); doc.setFont(undefined, "bold"); doc.text(title, L, y); y += 3;
    const gW = (W - cW) / groups.length, sW = gW / 3;
    doc.setFontSize(8); doc.setFillColor(226, 232, 240); doc.rect(L, y, W, 12, "F");
    doc.setDrawColor(60); doc.rect(L, y, cW, 12); doc.text("CLASS", L + cW / 2, y + 7.5, { align: "center" });
    groups.forEach((gp, gi) => {
      const gx = L + cW + gi * gW; doc.rect(gx, y, gW, 6); doc.text(gp, gx + gW / 2, y + 4.2, { align: "center" });
      ["G", "B", "T"].forEach((lb, si) => { const sx = gx + si * sW; doc.rect(sx, y + 6, sW, 6); doc.text(lb, sx + sW / 2, y + 10.2, { align: "center" }); });
    });
    y += 12;
    const putR = (lbl, vals, bld) => {
      doc.setFont(undefined, bld ? "bold" : "normal");
      if (bld) { doc.setFillColor(241, 245, 249); doc.rect(L, y, W, 6.5, "F"); }
      doc.rect(L, y, cW, 6.5); doc.text(lbl, L + 2.5, y + 4.5);
      vals.forEach((v, vi) => { const sx = L + cW + vi * sW; doc.rect(sx, y, sW, 6.5); doc.text(String(v), sx + sW / 2, y + 4.5, { align: "center" }); });
      y += 6.5;
    };
    rowsData.forEach(rw => putR(rw.lbl, rw.vals, false)); putR("TOTAL", totArr, true); y += 6;
  };

  doc.setFontSize(9.5); doc.setFont(undefined, "bold"); doc.text(`DATE: ${r.date || "-"}`, L + W, y, { align: "right" }); y += 6;
  doc.setFontSize(15); doc.text(String(r.school || schoolSettings.name).toUpperCase(), 105, y, { align: "center" }); y += 6;
  doc.setFontSize(11); doc.text("TEACHER ON DUTY (T.O.D) DAILY REPORT", 105, y, { align: "center" }); y += 3;
  doc.line(L, y, L + W, y); y += 6;
  putLine("TEACHER'S NAME:", `${r.teacher} (${r.editCount > 0 ? 'Edited ' + r.editCount : 'Original'})`);
  putLine("MORNING ACTIVITIES:", r.morning);

  const forms = ["Form I", "Form II", "Form III", "Form IV"], fLbl = ["FORM 1", "FORM 2", "FORM 3", "FORM 4"], reg = r.reg || getRegCounts();
  let tR = [0,0,0], tP = [0,0,0], tA = [0,0,0], tPm = [0,0,0], tS = [0,0,0]; const r1 = [], r2 = [];
  forms.forEach((fm, i) => {
    const rg = reg[fm] || { g:0, b:0, t:0 }, pr = r.stats?.[fm]?.pres || {g:0,b:0}, ab = r.stats?.[fm]?.abs || {g:0,b:0}, pm = r.stats?.[fm]?.perm || {g:0,b:0}, sk = r.stats?.[fm]?.sick || {g:0,b:0};
    const pv = [+pr.g||0,+pr.b||0,(+pr.g||0)+(+pr.b||0)], av = [+ab.g||0,+ab.b||0,(+ab.g||0)+(+ab.b||0)], pmv = [+pm.g||0,+pm.b||0,(+pm.g||0)+(+pm.b||0)], sv = [+sk.g||0,+sk.b||0,(+sk.g||0)+(+sk.b||0)];
    [0,1,2].forEach(k => { tR[k] += [rg.g,rg.b,rg.t][k]; tP[k] += pv[k]; tA[k] += av[k]; tPm[k] += pmv[k]; tS[k] += sv[k]; });
    r1.push({ lbl: fLbl[i], vals: [rg.g, rg.b, rg.t, ...pv, ...av] }); r2.push({ lbl: fLbl[i], vals: [...pmv, ...sv] });
  });
  drawTbl("PART A: REGISTERED, PRESENT & ABSENTEES", 30, ["REGISTERED", "PRESENT", "ABSENTEES"], r1, [...tR, ...tP, ...tA]);
  drawTbl("PART B: PERMITTED & SICK", 46, ["PERMITTED", "SICK"], r2, [...tPm, ...tS]);

  chkY(16); doc.setFontSize(9.5); doc.setFont(undefined, "bold"); doc.text("EVENT ANALYSIS & COMMENTS", L, y); y += 6;
  putLine("SCHOOL EVENT:", r.events?.event);
  putLine("SCHOOL SECURITY:", r.events?.sec);
  putLine("SCHOOL VISITORS:", r.events?.vis);
  putLine("FOOD:", r.events?.food);
  putLine("NIGHT PREPARATION:", r.events?.night);
  putLine("ENGLISH SPEAKING CAMPAIGN:", r.events?.eng);
  if (Array.isArray(r.events?.anotherList) && r.events.anotherList.length) r.events.anotherList.forEach(it => putLine(`${it.lbl.toUpperCase()}:`, it.val));
  else if (r.events?.add) putLine("ANOTHER:", r.events.add);
  putLine("T.O.D'S COMMENTS:", r.todComments);
  putLine("HEAD / SECOND MASTER COMMENTS:", r.headComments || "Pending");
  chkY(14); y += 3; doc.setFont(undefined, "bold"); doc.text(`OFFICE STAMP: ${r.stamped ? r.stampedBy : "PENDING"}`, L, y);
  saveJsPdfMobile(doc, `TOD_Report_${r.date}.pdf`);
};

/* 8. JUMBE KWA WALIMU: WAALIMU WOTE vs CHAGUA MWALIMU (MARK MAHUSUSI) */
const _origSyncMsgV4 = syncMessages;
syncMessages = async function () {
  await _origSyncMsgV4();
  if (!db) return;
  try {
    const { data } = await db.from("messages").select("id,target_staff_ids");
    if (data) data.forEach(d => { const m = sentMessages.find(x => x.id === d.id); if (m) m.targetIds = d.target_staff_ids || "ALL"; });
  } catch {}
};

const _origUjumbeV4 = renderUjumbe;
renderUjumbe = function (toast) {
  _origUjumbeV4(toast);
  if (msgTab === "staff") {
    const recSel = $("msgRec"); if (!recSel) return;
    const ed = editingMsgId ? sentMessages.find(m => String(m.id) === String(editingMsgId)) : null;
    const isPick = ed && ed.targetIds && ed.targetIds !== "ALL";
    const pickedSet = new Set(isPick ? ed.targetIds.split(",") : []);
    const stfChks = staffList.filter(s => (s.accountStatus || "Active") === "Active").map(s => `
      <label style="display:flex;align-items:center;gap:6px;font-size:.76rem;padding:4px 6px;border-bottom:1px solid var(--b);cursor:pointer;">
        <input type="checkbox" class="msg-stf-chk" value="${esc(s.id)}" ${pickedSet.has(s.id) ? "checked" : ""} /> <span><b>${esc(s.name)}</b> (${esc(s.id)})</span>
      </label>`).join("");
    recSel.outerHTML = `
      <select id="msgRec" class="form-select" onchange="$('msgPickWrap').style.display=this.value==='CHAGUA'?'block':'none';">
        <option value="Walimu Wote" ${!isPick ? "selected" : ""}>👥 Waalimu Wote</option>
        <option value="CHAGUA" ${isPick ? "selected" : ""}>✅ Chagua Mwalimu (Mark Mahususi)</option>
      </select>
      <div id="msgPickWrap" style="display:${isPick ? 'block' : 'none'};max-height:140px;overflow-y:auto;background:#f8fafc;border:1px solid var(--b);border-radius:10px;padding:6px;margin-bottom:10px;">
        ${stfChks || '<small>Hakuna walimu waliosajiliwa.</small>'}
      </div>`;
  }
};

sendMsg = async function (e) {
  e.preventDefault();
  let rec = $("msgRec").value, targetIds = "ALL";
  if (msgTab === "staff" && rec === "CHAGUA") {
    const picked = Array.from(document.querySelectorAll(".msg-stf-chk:checked")).map(c => c.value);
    if (!picked.length) { alert("Mark angalau mwalimu mmoja!"); return; }
    targetIds = picked.join(",");
    rec = `Walimu Maalum (${picked.length})`;
  }
  const title = $("msgT").value.trim(), body = $("msgB").value.trim(), btn = $("sendBtn");
  btn.disabled = true; btn.textContent = "Inahifadhi...";
  if (db) {
    if (editingMsgId !== null) {
      await db.from("messages").update({ target_type: msgTab, recipient: rec, title, body, target_staff_ids: targetIds }).eq("id", editingMsgId);
      editingMsgId = null; await syncMessages(); renderUjumbe("Ujumbe umehaririwa!"); return;
    }
    await db.from("messages").insert([{ target_type: msgTab, recipient: rec, title, body, target_staff_ids: targetIds }]);
    await syncMessages(); renderUjumbe("Ujumbe umetumwa!"); return;
  }
};

const _origStfPortalV4 = renderStaffPortal;
renderStaffPortal = function () {
  _origStfPortalV4();
  updateNotifCount();
  if (currentStaffObj && !currentStaffObj.mustChangePass && currentStaffObj.pass !== "1234") {
    const myMsgs = sentMessages.filter(m => m.targetType === "staff" && (!m.targetIds || m.targetIds === "ALL" || m.targetIds.split(",").includes(currentStaffObj.id)));
    const cards = $("portalDynamicContent")?.querySelectorAll(".subview-card");
    const msgBox = cards?.[cards.length - 1];
    if (msgBox) {
      msgBox.innerHTML = `${dbBadgeHtml()}<h3 style="font-size:.94rem;color:var(--p);margin-bottom:6px;">📩 ${T[lang].som}</h3>` +
        (myMsgs.map(m => `<div class="msg-log-item"><strong>${esc(m.title)}</strong> <small>(${esc(m.to)} • ${esc(m.time)})</small><div>${esc(m.body)}</div></div>`).join("") || `<p style="font-size:.82rem;color:var(--m);">Hakuna ujumbe.</p>`);
    }
  }
};

syncSettings(); syncMessages(); syncTaalumaBase();
/* === HORIZONTAL PERFORMANCE SUMMARY & SUBJECT SUMMARY (SCREEN, PDF, WORD & EXCEL) === */
function buildHorizSummaryHtml(bs, forWord) {
  const sat = bs.satCountTotal, reg = bs.rows.length;
  const passPct = sat > 0 ? ((bs.passed.T / sat) * 100).toFixed(1) + "%" : "0.0%";
  const failPct = sat > 0 ? ((bs.failed.T / sat) * 100).toFixed(1) + "%" : "0.0%";
  const rotStyle = forWord ? "mso-rotate:90;font-weight:700;" : "writing-mode:vertical-rl;transform:rotate(180deg);white-space:nowrap;font-weight:700;padding:6px 3px;height:105px;";

  const pHdrs = ["CATEGORY", "DIVISION I", "DIVISION II", "DIVISION III", "DIVISION IV", "DIVISION 0", "INCOMPLETE (INC)", "ABSENTEES", "TOTAL SAT / REGISTERED", "PASSED (Div I-IV)", "FAILED (Div 0)"];
  const pColsHtml = pHdrs.map((h, i) => {
    const bg = i === 9 ? "background:#dcfce7;" : i === 10 ? "background:#fee2e2;" : "";
    return `<th style="${bg}vertical-align:bottom;"><div style="${i === 0 ? '' : rotStyle}">${h}</div></th>`;
  }).join("");

  const pRow = (sexKey, isTot) => {
    const divKeys = ["I", "II", "III", "IV", "0", "INC", "ABS"];
    const dCells = divKeys.map(k => `<td>${isTot ? `<b>${bs.perf[k].T}</b>` : bs.perf[k][sexKey]}</td>`).join("");
    const satCell = sexKey === "F" ? `<td rowspan="3" style="vertical-align:middle;font-weight:800;background:#f8fafc;">${sat} / ${reg}</td>` : "";
    const passVal = isTot ? `<b>${bs.passed.T} (${passPct})</b>` : bs.passed[sexKey];
    const failVal = isTot ? `<b>${bs.failed.T} (${failPct})</b>` : bs.failed[sexKey];
    return `<tr style="${isTot ? 'background:#f1f5f9;font-weight:700;' : ''}"><td><b>${isTot ? 'TOTAL' : sexKey}</b></td>${dCells}${satCell}<td style="background:#dcfce7;">${passVal}</td><td style="background:#fee2e2;">${failVal}</td></tr>`;
  };

  const sHdrs = `<th style="text-align:left;">SUBJECT</th>` + bs.subs.map(sb => `<th style="vertical-align:bottom;"><div style="${bs.subs.length > 6 ? rotStyle : ''}">${esc(sb)}</div></th>`).join("");
  const gRows = ["A", "B", "C", "D", "F", "SUM"].map(g => {
    const bld = g === "SUM";
    return `<tr style="${bld ? 'background:#e2e8f0;font-weight:800;' : ''}"><td><b>${g}</b></td>${bs.subs.map(sb => `<td>${bld ? `<b>${bs.subStats[sb].dist.SUM}</b>` : bs.subStats[sb].dist[g]}</td>`).join("")}</tr>`;
  }).join("");

  return `
    <p class="section-heading" style="margin-top:16px;">1. PERFORMANCE SUMMARY</p>
    <div class="table-scroll"><table class="data-table" border="1" style="text-align:center;border-collapse:collapse;">
      <thead><tr>${pColsHtml}</tr></thead>
      <tbody>${pRow("F", false)}${pRow("M", false)}${pRow("T", true)}</tbody>
    </table></div>
    <p class="section-heading" style="margin-top:16px;">2. DIVISION SUMMARY PER SUBJECT (A - F)</p>
    <div class="table-scroll"><table class="data-table" border="1" style="text-align:center;border-collapse:collapse;">
      <thead><tr>${sHdrs}</tr></thead>
      <tbody>${gRows}</tbody>
    </table></div>`;
}

const _origResHoriz = renderTaalumaResults;
renderTaalumaResults = function (toast) {
  _origResHoriz(toast);
  if (resSubTab !== "broadsheet") return;
  const card = $("portalDynamicContent")?.querySelector(".subview-card");
  if (!card || card.textContent.includes("Hakuna mtihani")) return;
  const bs = computeBroadsheet(selectedResultExamId); if (!bs) return;
  const headings = card.querySelectorAll("p.section-heading");
  headings.forEach(h => {
    if (h.textContent.includes("PERFORMANCE SUMMARY") || h.textContent.includes("DIVISION SUMMARY")) {
      const tblWrap = h.nextElementSibling;
      if (tblWrap) tblWrap.remove();
      h.remove();
    }
  });
  card.insertAdjacentHTML("beforeend", buildHorizSummaryHtml(bs, false));
};

exportBroadsheetDoc = function (fmt) {
  const bs = computeBroadsheet(selectedResultExamId); if (!bs) return;
  const exTitle = `${bs.ex.title} (${bs.ex.class_level} - ${bs.ex.exam_year})`;
  const sat = bs.satCountTotal, reg = bs.rows.length;
  const passPct = sat > 0 ? ((bs.passed.T / sat) * 100).toFixed(1) + "%" : "0.0%";
  const failPct = sat > 0 ? ((bs.failed.T / sat) * 100).toFixed(1) + "%" : "0.0%";

  if (fmt === "csv") {
    const hdr = ["S/N", "STUDENTS NAME", "SEX", ...bs.subs, "TOTAL", "AVERAGE", "POINTS", "DIVISION", "POSITION"];
    const rows = [hdr, ...bs.rows.map((r, i) => [i + 1, r.st.name.toUpperCase(), r.sex, ...bs.subs.map(sb => r.scores[sb].disp), r.satCount ? r.total : "-", r.satCount ? r.avg.toFixed(1) : "-", r.satCount ? r.pts : "-", r.div, r.pos])];
    rows.push(["", "SUBJECT AVERAGE", "", ...bs.subs.map(sb => bs.subStats[sb].dist.SUM ? bs.subStats[sb].avg.toFixed(1) : "-")]);
    rows.push(["", "SUBJECT GRADE", "", ...bs.subs.map(sb => bs.subStats[sb].grade)]);
    rows.push(["", "SUBJECT POSITION", "", ...bs.subs.map(sb => bs.subStats[sb].pos)]);
    rows.push(["", "CLASS AVERAGE", "", bs.classAvg.toFixed(2)]);
    rows.push([]);
    rows.push(["PERFORMANCE SUMMARY"]);
    rows.push(["CATEGORY", "DIV I", "DIV II", "DIV III", "DIV IV", "DIV 0", "INC", "ABSENTEES", "TOTAL SAT / REG", "PASSED (I-IV)", "FAILED (0)"]);
    rows.push(["F", bs.perf.I.F, bs.perf.II.F, bs.perf.III.F, bs.perf.IV.F, bs.perf["0"].F, bs.perf.INC.F, bs.perf.ABS.F, `${sat} / ${reg}`, bs.passed.F, bs.failed.F]);
    rows.push(["M", bs.perf.I.M, bs.perf.II.M, bs.perf.III.M, bs.perf.IV.M, bs.perf["0"].M, bs.perf.INC.M, bs.perf.ABS.M, "", bs.passed.M, bs.failed.M]);
    rows.push(["TOTAL", bs.perf.I.T, bs.perf.II.T, bs.perf.III.T, bs.perf.IV.T, bs.perf["0"].T, bs.perf.INC.T, bs.perf.ABS.T, `${sat} / ${reg}`, `${bs.passed.T} (${passPct})`, `${bs.failed.T} (${failPct})`]);
    rows.push([]);
    rows.push(["DIVISION SUMMARY PER SUBJECT (A - F)"]);
    rows.push(["SUBJECT", ...bs.subs]);
    ["A", "B", "C", "D", "F", "SUM"].forEach(g => rows.push([g, ...bs.subs.map(sb => g === "SUM" ? bs.subStats[sb].dist.SUM : bs.subStats[sb].dist[g])]));
    downloadCsv(`MASTER_RESULTS_${bs.ex.class_level}_${bs.ex.exam_year}.csv`, rows); return;
  }

  if (fmt === "word") {
    const sh = bs.subs.map(s => `<th>${esc(s.slice(0, 7))}</th>`).join("");
    const sr = bs.rows.map((r, i) => `<tr><td>${i + 1}</td><td style="text-align:left;">${esc(r.st.name.toUpperCase())}</td><td>${r.sex}</td>${bs.subs.map(sb => `<td>${esc(r.scores[sb].disp)}</td>`).join("")}<td>${r.satCount ? r.total : '-'}</td><td>${r.satCount ? r.avg.toFixed(1) : '-'}</td><td>${r.satCount ? r.pts : '-'}</td><td><b>${r.div}</b></td><td><b>${r.pos}</b></td></tr>`).join("");
    const sumR = (l, fn) => `<tr style="background:#f1f5f9;font-weight:700;"><td colspan="3">${l}</td>${bs.subs.map(sb => `<td>${fn(sb)}</td>`).join("")}<td colspan="5"></td></tr>`;
    downloadWordDoc(`MASTER_RESULTS_${bs.ex.class_level}.doc`, `<h3 style="text-align:center;">${esc(schoolSettings.name.toUpperCase())}<br>${esc(exTitle)}</h3><table><thead><tr><th>S/N</th><th>STUDENT NAME</th><th>SEX</th>${sh}<th>TOT</th><th>AVG</th><th>PTS</th><th>DIV</th><th>POS</th></tr></thead><tbody>${sr}${sumR("SUBJECT AVERAGE", sb => bs.subStats[sb].dist.SUM ? bs.subStats[sb].avg.toFixed(1) : "-")}${sumR("SUBJECT GRADE", sb => bs.subStats[sb].grade)}${sumR("SUBJECT POSITION", sb => bs.subStats[sb].pos)}<tr><td colspan="3"><b>CLASS AVERAGE</b></td><td colspan="${bs.subs.length + 5}"><b>${bs.classAvg.toFixed(2)}</b></td></tr></tbody></table>${buildHorizSummaryHtml(bs, true)}`);
    return;
  }

  if (!(window.jspdf && window.jspdf.jsPDF)) { alert("Fungua kwenye Chrome kupakua PDF!"); return; }
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const L = 10, W = 277; let y = 12;
  doc.setFontSize(13); doc.setFont(undefined, "bold"); doc.text(String(schoolSettings.name).toUpperCase(), 148.5, y, { align: "center" }); y += 5;
  doc.setFontSize(10); doc.text(exTitle, 148.5, y, { align: "center" }); y += 5;

  const sW = Math.min(16, (W - 117) / Math.max(1, bs.subs.length));
  const cols = [8, 48, 9, ...bs.subs.map(() => sW), 11, 11, 10, 10, 10];
  const hdrs = ["S/N", "STUDENTS NAME", "SEX", ...bs.subs.map(s => s.slice(0, 5).toUpperCase()), "TOT", "AVG", "PTS", "DIV", "POS"];
  const drawRow = (vals, bld, fill) => {
    if (y > 192) { doc.addPage(); y = 12; }
    doc.setFont(undefined, bld ? "bold" : "normal"); doc.setFontSize(6.5);
    if (fill) { doc.setFillColor(226, 232, 240); doc.rect(L, y, cols.reduce((a, b) => a + b, 0), 5.5, "F"); }
    let x = L;
    vals.forEach((v, i) => { doc.rect(x, y, cols[i], 5.5); doc.text(String(v).slice(0, i === 1 ? 26 : 8), i === 1 ? x + 1 : x + cols[i] / 2, y + 3.8, i === 1 ? {} : { align: "center" }); x += cols[i]; });
    y += 5.5;
  };
  drawRow(hdrs, true, true);
  bs.rows.forEach((r, i) => drawRow([i + 1, r.st.name.toUpperCase(), r.sex, ...bs.subs.map(sb => r.scores[sb].disp), r.satCount ? r.total : "-", r.satCount ? r.avg.toFixed(1) : "-", r.satCount ? r.pts : "-", r.div, r.pos], false, false));
  drawRow(["", "SUBJECT AVG", "", ...bs.subs.map(sb => bs.subStats[sb].dist.SUM ? bs.subStats[sb].avg.toFixed(1) : "-"), "", "", "", "", ""], true, true);
  drawRow(["", "SUBJECT GRADE", "", ...bs.subs.map(sb => bs.subStats[sb].grade), "", "", "", "", ""], true, false);
  drawRow(["", "SUBJECT POS", "", ...bs.subs.map(sb => bs.subStats[sb].pos), "", "", "", "", ""], true, false);
  y += 5; doc.setFontSize(8.5); doc.setFont(undefined, "bold"); doc.text(`CLASS AVERAGE: ${bs.classAvg.toFixed(2)}`, L, y); y += 8;

  /* 1. HORIZONTAL PERFORMANCE SUMMARY ON PDF */
  if (y > 142) { doc.addPage(); y = 14; }
  doc.setFontSize(9); doc.setFont(undefined, "bold"); doc.text("1. PERFORMANCE SUMMARY", L, y); y += 3;
  const pCols = [24, 21, 21, 21, 21, 21, 23, 22, 31, 36, 36];
  const pHdr = ["CATEGORY", "DIV I", "DIV II", "DIV III", "DIV IV", "DIV 0", "INC", "ABSENTEES", "SAT / REG", "PASSED (I-IV)", "FAILED (0)"];
  const hH = 24;
  let px = L; doc.setFontSize(7);
  pHdr.forEach((h, i) => {
    if (i === 9) { doc.setFillColor(220, 252, 231); doc.rect(px, y, pCols[i], hH, "F"); }
    else if (i === 10) { doc.setFillColor(254, 226, 226); doc.rect(px, y, pCols[i], hH, "F"); }
    else { doc.setFillColor(226, 232, 240); doc.rect(px, y, pCols[i], hH, "F"); }
    doc.rect(px, y, pCols[i], hH);
    if (i === 0) doc.text(h, px + 2, y + hH / 2 + 1);
    else doc.text(h, px + pCols[i] / 2 + 1.5, y + hH - 2, { angle: 90 });
    px += pCols[i];
  });
  y += hH;
  const putPR = (lbl, arr, isTot, rIdx) => {
    px = L; doc.setFont(undefined, isTot ? "bold" : "normal"); doc.setFontSize(7.5);
    arr.forEach((v, i) => {
      if (i === 9) { doc.setFillColor(220, 252, 231); doc.rect(px, y, pCols[i], 6, "F"); }
      if (i === 10) { doc.setFillColor(254, 226, 226); doc.rect(px, y, pCols[i], 6, "F"); }
      if (i !== 8) { doc.rect(px, y, pCols[i], 6); doc.text(String(v), px + pCols[i] / 2, y + 4.2, { align: "center" }); }
      else if (rIdx === 0) { doc.rect(px, y, pCols[i], 18); doc.text(`${sat} / ${reg}`, px + pCols[i] / 2, y + 10.5, { align: "center" }); }
      px += pCols[i];
    });
    y += 6;
  };
  putPR("F", ["F", bs.perf.I.F, bs.perf.II.F, bs.perf.III.F, bs.perf.IV.F, bs.perf["0"].F, bs.perf.INC.F, bs.perf.ABS.F, "", bs.passed.F, bs.failed.F], false, 0);
  putPR("M", ["M", bs.perf.I.M, bs.perf.II.M, bs.perf.III.M, bs.perf.IV.M, bs.perf["0"].M, bs.perf.INC.M, bs.perf.ABS.M, "", bs.passed.M, bs.failed.M], false, 1);
  putPR("TOTAL", ["TOTAL", bs.perf.I.T, bs.perf.II.T, bs.perf.III.T, bs.perf.IV.T, bs.perf["0"].T, bs.perf.INC.T, bs.perf.ABS.T, "", `${bs.passed.T} (${passPct})`, `${bs.failed.T} (${failPct})`], true, 2);
  y += 8;

  /* 2. HORIZONTAL DIVISION SUMMARY PER SUBJECT */
  if (y > 140) { doc.addPage(); y = 14; }
  doc.setFontSize(9); doc.setFont(undefined, "bold"); doc.text("2. DIVISION SUMMARY PER SUBJECT (A - F)", L, y); y += 3;
  const subColW = (W - 24) / Math.max(1, bs.subs.length);
  const shH = 26; let sx = L; doc.setFontSize(7);
  doc.setFillColor(226, 232, 240); doc.rect(sx, y, 24, shH, "F"); doc.rect(sx, y, 24, shH); doc.text("SUBJECT", sx + 2, y + shH / 2 + 1); sx += 24;
  bs.subs.forEach(sb => {
    doc.setFillColor(226, 232, 240); doc.rect(sx, y, subColW, shH, "F"); doc.rect(sx, y, subColW, shH);
    doc.text(sb.slice(0, 18), sx + subColW / 2 + 1.5, y + shH - 2, { angle: 90 }); sx += subColW;
  });
  y += shH;
  ["A", "B", "C", "D", "F", "SUM"].forEach(g => {
    sx = L; doc.setFont(undefined, g === "SUM" ? "bold" : "normal"); doc.setFontSize(7.5);
    if (g === "SUM") { doc.setFillColor(226, 232, 240); doc.rect(L, y, W, 5.5, "F"); }
    doc.rect(sx, y, 24, 5.5); doc.text(g, sx + 12, y + 4, { align: "center" }); sx += 24;
    bs.subs.forEach(sb => { doc.rect(sx, y, subColW, 5.5); doc.text(String(g === "SUM" ? bs.subStats[sb].dist.SUM : bs.subStats[sb].dist[g]), sx + subColW / 2, y + 4, { align: "center" }); sx += subColW; });
    y += 5.5;
  });

  saveJsPdfMobile(doc, `MASTER_RESULTS_${bs.ex.class_level}_${bs.ex.exam_year}.pdf`);
};
