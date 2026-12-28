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
