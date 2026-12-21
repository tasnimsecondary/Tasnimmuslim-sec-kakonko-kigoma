let lang = localStorage.getItem(K.lang) || "sw", role = "mkuu", mkuuSub = null, dbErr = "";
let msgTab = "mzazi", examTab = "internal", intForm = "Form One", intType = "mock", natForm = "Form Two", natYear = "2025";
let attForm = "Form I", attStream = "A", attDate = new Date().toISOString().slice(0, 10), regTab = "staff";

async function syncMessages() {
  if (!db) { dbState = "local"; return; }
  try {
    const { data, error } = await db.from("messages").select("*").order("created_at", { ascending: false });
    if (error) { dbState = "error"; dbErr = error.message; return; }
    dbState = "online"; dbErr = "";
    sentMessages = data.map(m => ({
      targetType: m.target_type, to: m.recipient, title: m.title, body: m.body,
      time: new Date(m.created_at).toLocaleString([], { dateStyle: "short", timeStyle: "short" })
    }));
  } catch (e) { dbState = "error"; dbErr = e.message || "Mtandao umegoma"; }
}

function dbBadgeHtml() {
  if (dbState === "online") return `<span class="db-status db-on">🟢 Database Online (Supabase)</span>`;
  if (dbState === "error") return `<span class="db-status db-err">🔴 Tatizo: ${esc(dbErr)}</span>`;
  return `<span class="db-status db-off">🟡 Bado hujaweka URL na Key (Local Mode)</span>`;
}

function toggleDropdown() { $("dropdownMenu").classList.toggle("active"); }
function toggleLangSubmenu() { $("langSubmenu").classList.toggle("open"); $("langArrow").textContent = $("langSubmenu").classList.contains("open") ? "▴" : "▾"; }
function showRoles() { $("initialGate").classList.add("hidden"); $("roleSelector").classList.add("active"); }
function hideRoles() { $("roleSelector").classList.remove("active"); $("initialGate").classList.remove("hidden"); }
function applyBrand() { $("txtSchoolName").textContent = schoolSettings.name; $("txtSchoolSub").textContent = schoolSettings.sub; $("txtFooterCopy").textContent = `© 2026 ${schoolSettings.name} | All Rights Reserved.`; }

function setLanguage(l) {
  lang = l; try { localStorage.setItem(K.lang, l); } catch {}
  const t = T[l]; document.documentElement.lang = l; $("activeLangBadge").textContent = t.code;
  document.querySelectorAll(".lang-option").forEach(b => { const s = b.getAttribute("data-lang") === l; b.classList.toggle("selected", s); b.querySelector("span:last-child").textContent = s ? "✓" : ""; });
  $("txtMenuLang").textContent = t.m1; $("txtMenuAbout").textContent = t.m2; $("txtMenuContact").textContent = t.m3; $("txtMenuPrivacy").textContent = t.m4;
  $("footAbout").textContent = t.fa; $("footContact").textContent = t.fc; $("footPrivacy").textContent = t.fp;
  $("txtWelcomeTitle").textContent = t.wt; $("txtWelcomeSub").textContent = t.ws; $("txtEnterBtn").textContent = t.eb; $("txtBackBtn").textContent = t.bk;
  $("txtPortalTitle").textContent = t.pt; $("txtPortalSub").textContent = t.ps;
  $("txtRole1Title").textContent = t.r1; $("txtRole2Title").textContent = t.r2; $("txtRole3Title").textContent = t.r3;
  $("topLogoutBtn").textContent = t.out; $("avatarHint").textContent = t.hint; $("txtFooterTech").textContent = t.tech;
  const ar = l === "ar"; $("schoolHeader").classList.toggle("rtl-center", ar);
  ["portalCard", "portalContainer", "loginModalBox", "infoModalBox"].forEach(x => $(x).classList.toggle("rtl-text", ar));
  applyBrand();
  if ($("portalView").classList.contains("active")) { if (role === "mkuu") { mkuuSub ? openMkuuModule(mkuuSub) : renderMkuuHome(); } else if (role === "staff") renderStaffPortal(); else renderParentPortal(); }
  $("dropdownMenu").classList.remove("active");
}

function openRole(r) {
  role = r; if (r === "mzazi") { openPortal("mzazi", schoolSettings.name); return; }
  const t = T[lang], c = t.roles[r];
  $("roleBadge").textContent = c.b; $("roleBadge").style.background = c.c; $("loginCirclePreview").style.borderColor = c.c;
  $("loginPortalSubtitle").textContent = c.s; $("loginPortalSubtitle").style.color = c.c; $("idLabel").textContent = c.l;
  $("passLabel").textContent = t.pl; $("userPass").placeholder = t.pp; $("submitBtn").textContent = t.lb; $("submitBtn").style.background = c.c;
  $("togglePassBtn").textContent = t.sh; $("userPass").type = "password"; $("loginError").style.display = "none"; $("loginForm").reset();
  if (savedPhotos[r]) { $("loginAvatarImg").src = savedPhotos[r]; $("loginAvatarImg").style.display = "block"; $("loginDefaultAvatar").style.display = "none"; }
  else { $("loginAvatarImg").style.display = "none"; $("loginDefaultAvatar").style.display = "block"; }
  $("loginDemoHint").innerHTML = r === "mkuu" ? `<b>Demo:</b> ID: <code>${esc(schoolSettings.headId)}</code> | Pass: <code>${esc(schoolSettings.headPass)}</code>` : `<b>Demo:</b> ID: <code>${esc(staffList[0]?.id || "STF-01")}</code> | Pass: <code>${esc(staffList[0]?.pass || "staff123")}</code>`;
  $("loginModal").classList.add("active");
}
function closeLogin() { $("loginModal").classList.remove("active"); }
function togglePassword() { const p = $("userPass"), b = $("togglePassBtn"), t = T[lang]; p.type = p.type === "password" ? "text" : "password"; b.textContent = p.type === "password" ? t.sh : t.hd; }

function handleLogin(e) {
  e.preventDefault(); const id = $("userId").value.trim(), pw = $("userPass").value;
  if (role === "mkuu" && (id.toLowerCase() === schoolSettings.headId.toLowerCase() || id.toUpperCase() === "MKUU-01") && pw === schoolSettings.headPass) { closeLogin(); openPortal("mkuu", id); return; }
  if (role === "staff") { const f = staffList.find(s => s.id.toLowerCase() === id.toLowerCase() && s.pass === pw); if (f) { closeLogin(); openPortal("staff", `${f.name} (${f.id})`); return; } }
  $("loginError").textContent = T[lang].err; $("loginError").style.display = "block";
}
// === MWISHO WA KIPANDE CHA 1 ===
async function openPortal(r, uid) {
  role = r; mkuuSub = null; $("landingView").classList.add("hidden"); $("portalView").classList.add("active");
  $("topLogoutBtn").style.display = "inline-block"; $("portalRolePill").style.display = "inline-block"; $("portalHeroCard").style.display = "block";
  if (r === "mkuu" || r === "staff") {
    const c = T[lang].roles[r]; $("portalRolePill").textContent = c.b; $("portalRolePill").style.background = c.c;
    $("avatarCenterWrap").style.display = "block"; $("avatarHint").style.display = "block"; $("avatarCircle").style.borderColor = c.c;
    $("portalSubTitleText").textContent = c.s; $("portalSubTitleText").style.color = c.c; $("portalUserInfo").textContent = uid;
    loadAvatar(r); r === "mkuu" ? renderMkuuHome() : renderStaffPortal();
  } else {
    $("portalRolePill").textContent = "Wazazi"; $("portalRolePill").style.background = "#d97706";
    $("avatarCenterWrap").style.display = "none"; $("avatarHint").style.display = "none";
    $("portalSubTitleText").textContent = "Parents Portal"; $("portalSubTitleText").style.color = "#d97706"; $("portalUserInfo").textContent = schoolSettings.name;
    renderParentPortal();
  }
  await syncMessages();
  if (role === "staff") renderStaffPortal(); else if (role === "mzazi") renderParentPortal();
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function exitPortal() { $("portalView").classList.remove("active"); $("landingView").classList.remove("hidden"); $("topLogoutBtn").style.display = "none"; $("portalRolePill").style.display = "none"; mkuuSub = null; }

function renderStaffPortal() {
  const msgs = sentMessages.filter(m => m.targetType === "staff").map(m => `<div class="msg-log-item"><strong>${esc(m.title)}</strong> <small>(${esc(m.time)})</small><div>${esc(m.body)}</div></div>`).join("") || `<p style="font-size:.82rem;color:var(--m);">Hakuna ujumbe.</p>`;
  $("portalDynamicContent").innerHTML = `<div class="dashboard-grid" style="margin-bottom:12px;"><div class="dash-tile"><div class="dash-tile-icon" style="background:var(--a);">📋</div><h4>Class Attendance</h4><p>Jaza mahudhurio</p></div><div class="dash-tile"><div class="dash-tile-icon" style="background:var(--p);">📝</div><h4>Alama (Taaluma)</h4><p>Ingiza matokeo</p></div></div><div class="subview-card">${dbBadgeHtml()}<h3 style="font-size:.94rem;color:var(--p);margin-bottom:6px;">📩 ${T[lang].som}</h3>${msgs}</div>`;
}
function renderParentPortal() {
  const msgs = sentMessages.filter(m => m.targetType === "mzazi").map(m => `<div class="parent-notice-card"><h4>📢 ${esc(m.title)} <small style="color:var(--m);">• ${esc(m.time)}</small></h4><p>${esc(m.body)}</p></div>`).join("") || `<div class="parent-notice-card"><p>Hakuna tangazo jipya.</p></div>`;
  $("portalDynamicContent").innerHTML = `${dbBadgeHtml()}<p class="section-heading">${T[lang].pnt}</p>${msgs}<div class="parent-notice-card"><h4>💳 Mawasiliano ya Ofisi</h4><p>Simu: <b>${esc(schoolSettings.phone)}</b><br>Email: <b>${esc(schoolSettings.email)}</b></p></div>`;
}

function renderMkuuHome() {
  mkuuSub = null; $("portalHeroCard").style.display = "block";
  const t = T[lang], tot = studentList.length, att = studentList.filter(s => s.status === "Attended").length;
  $("portalDynamicContent").innerHTML = `
    <div class="stats-strip"><div class="stat-box"><div class="stat-val">${tot}</div><div class="stat-lbl">${t.s1}</div></div><div class="stat-box"><div class="stat-val" style="color:var(--a);">${staffList.length}</div><div class="stat-lbl">${t.s2}</div></div><div class="stat-box"><div class="stat-val" style="color:var(--s);">${tot ? Math.round(att / tot * 100) : 0}%</div><div class="stat-lbl">${t.s3}</div></div></div>
    <p class="section-heading">${t.hdng}</p>
    <div class="dashboard-grid">
      <div class="dash-tile" onclick="openMkuuModule('ujumbe')"><span class="tile-badge">Cloud</span><div class="dash-tile-icon" style="background:#2563eb;">📩</div><h4>${t.u}</h4><p>${t.ud}</p></div>
      <div class="dash-tile" onclick="openMkuuModule('taaluma')"><span class="tile-badge">I-IV</span><div class="dash-tile-icon" style="background:#7c3aed;">🎓</div><h4>${t.ta}</h4><p>${t.tad}</p></div>
      <div class="dash-tile" onclick="openMkuuModule('tod')"><span class="tile-badge">T.O.D</span><div class="dash-tile-icon" style="background:#d97706;">📝</div><h4>${t.td}</h4><p>${t.tdd}</p></div>
      <div class="dash-tile" onclick="openMkuuModule('attendance')"><span class="tile-badge">Kalenda</span><div class="dash-tile-icon" style="background:#0d9488;">✅</div><h4>${t.at}</h4><p>${t.atd}</p></div>
      <div class="dash-tile" onclick="openMkuuModule('usajili')"><div class="dash-tile-icon" style="background:#059669;">🗂️</div><h4>${t.rg}</h4><p>${t.rgd}</p></div>
      <div class="dash-tile" onclick="openMkuuModule('mipangilio')"><div class="dash-tile-icon" style="background:#0f2942;">⚙️</div><h4>${t.st}</h4><p>${t.std}</p></div>
    </div>`;
}

async function openMkuuModule(m) {
  mkuuSub = m; $("portalHeroCard").style.display = "none";
  if (m === "ujumbe") { renderUjumbe(); await syncMessages(); renderUjumbe(); }
  else if (m === "taaluma") renderTaaluma(); else if (m === "tod") renderTod();
  else if (m === "attendance") renderAttendance(); else if (m === "usajili") renderUsajili(); else if (m === "mipangilio") renderMipangilio();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderUjumbe(toast) {
  const t = T[lang], mz = msgTab === "mzazi";
  const opts = mz ? `<option>Wazazi Wote (Form I-IV)</option><option>Wazazi Form One</option><option>Wazazi Form Two</option><option>Wazazi Form Three</option><option>Wazazi Form IV</option>` : `<option>Walimu &amp; Staff Wote</option><option>Class Teachers</option><option>Idara ya Taaluma</option>`;
  const logs = sentMessages.filter(m => m.targetType === msgTab).map(m => `<div class="msg-log-item"><strong>${esc(m.to)}</strong> <small>(${esc(m.time)})</small><div><b>${esc(m.title)}</b></div><div style="color:var(--m);">${esc(m.body)}</div></div>`).join("") || `<p style="font-size:.8rem;color:var(--m);margin-top:8px;">Hakuna ujumbe bado.</p>`;
  $("portalDynamicContent").innerHTML = `<div class="subview-card"><div class="subview-header"><h2 class="subview-title">📩 ${t.u}</h2><button class="subview-back-btn" onclick="renderMkuuHome()">${t.db}</button></div>${dbBadgeHtml()}${toast ? `<div class="toast-msg">${esc(toast)}</div>` : ''}<div class="tab-row"><button class="tab-btn ${mz ? 'active' : ''}" onclick="msgTab='mzazi';renderUjumbe();">👪 Kwa Mzazi</button><button class="tab-btn ${!mz ? 'active' : ''}" onclick="msgTab='staff';renderUjumbe();">👩‍🏫 Kwa Teacher (Staff)</button></div><form onsubmit="sendMsg(event)"><select id="msgRec" class="form-select">${opts}</select><input id="msgT" class="form-input" placeholder="Kichwa cha ujumbe..." required /><textarea id="msgB" class="form-textarea" rows="3" placeholder="Andika ujumbe..." required></textarea><button id="sendBtn" class="btn-action" style="background:var(--a);">Tuma Ujumbe</button></form>${logs}</div>`;
}

async function sendMsg(e) {
  e.preventDefault();
  const rec = $("msgRec").value, title = $("msgT").value.trim(), body = $("msgB").value.trim(), btn = $("sendBtn");
  btn.disabled = true; btn.textContent = "Inatuma...";
  if (db) {
    const { error } = await db.from("messages").insert([{ target_type: msgTab, recipient: rec, title, body }]);
    if (!error) { await syncMessages(); renderUjumbe("Ujumbe umehifadhiwa kwenye Database mtandaoni!"); return; }
  }
  sentMessages.unshift({ targetType: msgTab, to: rec, title, body, time: "Sasa hivi" });
  save(K.msg, sentMessages);
  renderUjumbe(db ? "Imeshindwa kufikia mtandao, imehifadhiwa kwenye simu." : "Imehifadhiwa kwenye simu (Local).");
}
// === MWISHO WA KIPANDE CHA 2 ===
function renderTaaluma() {
  const t = T[lang], isInt = examTab === "internal"; let body = "";
  if (isInt) {
    const fMap = { "Form One": "Form I", "Form Two": "Form II", "Form Three": "Form III", "Form IV": "Form IV" };
    const stds = studentList.filter(s => s.form === fMap[intForm]);
    body = `<div class="filter-pills">${["Form One", "Form Two", "Form Three", "Form IV"].map(f => `<button class="pill-btn ${intForm === f ? 'active' : ''}" onclick="intForm='${f}';renderTaaluma();">${f}</button>`).join("")}</div>
      <select class="form-select" onchange="intType=this.value;renderTaaluma();"><option value="mock" ${intType === 'mock' ? 'selected' : ''}>Mock Examination</option><option value="joints" ${intType === 'joints' ? 'selected' : ''}>Joints Examination</option><option value="terminal" ${intType === 'terminal' ? 'selected' : ''}>Terminal Examination</option></select>
      <div class="tod-card" style="border-left:4px solid #7c3aed;"><strong>📊 Masomo (${intForm} - ${intType.toUpperCase()})</strong><div class="table-scroll"><table class="data-table"><thead><tr><th>Somo</th><th>Wastani</th><th>Grade</th></tr></thead><tbody>${subjectsData[intType].map(x => `<tr><td><b>${x.s}</b></td><td>${x.a}</td><td><span class="status-chip chip-blue">${x.g}</span></td></tr>`).join("")}</tbody></table></div></div>
      <div class="tod-card"><strong>🏅 Wanafunzi (${intForm})</strong><div class="table-scroll"><table class="data-table"><thead><tr><th>#</th><th>Jina</th><th>Wastani</th><th>Grade</th></tr></thead><tbody>${stds.map((st, i) => { const sc = 88 - i * 5; return `<tr><td>${i + 1}</td><td>${esc(st.name)} (${st.stream})</td><td>${sc}%</td><td><span class="status-chip chip-green">${sc >= 75 ? 'A' : sc >= 65 ? 'B' : 'C'}</span></td></tr>`; }).join("") || '<tr><td colspan="4">Hakuna wanafunzi</td></tr>'}</tbody></table></div></div>`;
  } else {
    const nat = nectaData[natForm][natYear];
    body = `<div class="info-box-item"><b>National Exam (NECTA):</b> Form Two &amp; Form Four pekee.</div><div class="two-col-row"><select class="form-select" style="margin:0" onchange="natForm=this.value;renderTaaluma();"><option value="Form Two" ${natForm === 'Form Two' ? 'selected' : ''}>Form Two (FTNA)</option><option value="Form Four" ${natForm === 'Form Four' ? 'selected' : ''}>Form Four (CSEE)</option></select><select class="form-select" style="margin:0" onchange="natYear=this.value;renderTaaluma();"><option value="2025" ${natYear === '2025' ? 'selected' : ''}>2025</option><option value="2024" ${natYear === '2024' ? 'selected' : ''}>2024</option><option value="2023" ${natYear === '2023' ? 'selected' : ''}>2023</option></select></div>
      <div class="tod-card" style="border-left:4px solid var(--a);"><strong>${nat.name} (${natYear}) • Ufaulu: ${nat.pass}</strong><table class="data-table"><thead><tr><th>Division</th><th>Idadi</th></tr></thead><tbody><tr><td>Division I</td><td><b>${nat.d[0]}</b></td></tr><tr><td>Division II</td><td><b>${nat.d[1]}</b></td></tr><tr><td>Division III</td><td><b>${nat.d[2]}</b></td></tr><tr><td>Division IV</td><td><b>${nat.d[3]}</b></td></tr><tr><td>Division 0</td><td><b>${nat.d[4]}</b></td></tr></tbody></table></div>`;
  }
  $("portalDynamicContent").innerHTML = `<div class="subview-card"><div class="subview-header"><h2 class="subview-title">🎓 ${t.ta}</h2><button class="subview-back-btn" onclick="renderMkuuHome()">${t.db}</button></div><div class="tab-row"><button class="tab-btn ${isInt ? 'active' : ''}" onclick="examTab='internal';renderTaaluma();">Mitihani ya Ndani (I-IV)</button><button class="tab-btn ${!isInt ? 'active' : ''}" onclick="examTab='national';renderTaaluma();">National (II &amp; IV)</button></div>${body}</div>`;
}

function renderTod() {
  const t = T[lang];
  $("portalDynamicContent").innerHTML = `<div class="subview-card"><div class="subview-header"><h2 class="subview-title">📝 ${t.td}</h2><button class="subview-back-btn" onclick="renderMkuuHome()">${t.db}</button></div>${todReports.map(r => `<div class="tod-card"><div style="display:flex;justify-content:space-between;margin-bottom:8px;"><strong>📅 ${esc(r.date)}</strong><span class="status-chip ${r.approved ? 'chip-green' : 'chip-yellow'}">${r.approved ? 'Imeidhinishwa ✓' : 'Inasubiri'}</span></div><div class="tod-row"><span>T.O.D:</span><b>${esc(r.teacher)}</b></div><div class="tod-row"><span>Usafi:</span><b>${esc(r.cleanliness)}</b></div><div class="tod-row"><span>Matukio:</span><span>${esc(r.incidents)}</span></div><div class="tod-row"><span>Maoni:</span><span>${esc(r.notes)}</span></div>${!r.approved ? `<button class="btn-action" style="background:var(--g);margin-top:8px;" onclick="approveTod(${r.id})">Idhinisha Ripoti (Mkuu)</button>` : ''}</div>`).join("")}</div>`;
}
function approveTod(id) { const x = todReports.find(i => i.id === id); if (x) { x.approved = true; save(K.tod, todReports); } renderTod(); }

function renderAttendance() {
  const t = T[lang], teacher = classTeachers[`${attForm}-${attStream}`] || "Mwalimu wa Darasa";
  const list = studentList.filter(s => s.form === attForm && s.stream === attStream);
  const att = list.filter(s => s.status === "Attended").length, abs = list.filter(s => s.status === "Absent").length, ruh = list.filter(s => s.status === "Ruhusa").length;
  $("portalDynamicContent").innerHTML = `<div class="subview-card"><div class="subview-header"><h2 class="subview-title">✅ ${t.at}</h2><button class="subview-back-btn" onclick="renderMkuuHome()">${t.db}</button></div>
    <div class="filter-pills">${["Form I", "Form II", "Form III", "Form IV"].map(f => `<button class="pill-btn ${attForm === f ? 'active' : ''}" onclick="attForm='${f}';renderAttendance();">${f}</button>`).join("")}</div>
    <div class="two-col-row"><div class="filter-pills" style="margin:0;"><button class="pill-btn ${attStream === 'A' ? 'teal-active' : ''}" onclick="attStream='A';renderAttendance();">Stream A</button><button class="pill-btn ${attStream === 'B' ? 'teal-active' : ''}" onclick="attStream='B';renderAttendance();">Stream B</button></div><input type="date" class="form-input" style="margin:0;padding:6px 10px;" value="${attDate}" onchange="attDate=this.value;renderAttendance();" /></div>
    <div class="attendance-meta-card"><div class="att-meta-top"><div><small style="color:#cbd5e1;">Mwalimu wa Darasa (${attForm} - ${attStream})</small><div style="font-weight:700;font-size:1rem;">👩‍🏫 ${esc(teacher)}</div></div><div style="background:rgba(255,255,255,.16);padding:5px 9px;border-radius:9px;font-size:.75rem;font-weight:700;">📅 ${esc(attDate)}</div></div>
    <div class="att-counts"><div><b>${att}/${list.length}</b><div style="font-size:.68rem;color:#cbd5e1;">Attended</div></div><div><b style="color:#fca5a5;">${abs}</b><div style="font-size:.68rem;color:#cbd5e1;">Absent</div></div><div><b style="color:#fde68a;">${ruh}</b><div style="font-size:.68rem;color:#cbd5e1;">Ruhusa</div></div></div></div>
    ${list.map((s, i) => `<div class="list-item-row"><span><b>${i + 1}. ${esc(s.name)}</b></span><span class="status-chip ${s.status === 'Attended' ? 'chip-green' : s.status === 'Absent' ? 'chip-red' : 'chip-yellow'}">${s.status}</span></div>`).join("") || '<p style="font-size:.82rem;color:var(--m);">Hakuna wanafunzi.</p>'}</div>`;
}

function renderUsajili(msg) {
  const t = T[lang], isStf = regTab === "staff";
  const body = isStf ? `<form onsubmit="addStaff(event)"><input id="nSN" class="form-input" placeholder="Jina la Mwalimu" required /><div class="two-col-row"><input id="nSI" class="form-input" style="margin:0" placeholder="Staff ID (STF-05)" required /><input id="nSP" class="form-input" style="margin:0" placeholder="Password" required /></div><input id="nSR" class="form-input" placeholder="Cheo / Somo" required /><button class="btn-action" style="background:var(--a);">Sajili Staff</button></form>${staffList.map(s => `<div class="list-item-row"><div><b>${esc(s.name)}</b> (${esc(s.id)})<div style="font-size:.72rem;color:var(--m);">${esc(s.role)} • Pass: ${esc(s.pass)}</div></div><button class="mini-del-btn" onclick="delStaff('${esc(s.id)}')">Futa</button></div>`).join("")}`
    : `<form onsubmit="addStd(event)"><input id="nDN" class="form-input" placeholder="Jina la Mwanafunzi" required /><div class="two-col-row"><select id="nDF" class="form-select" style="margin:0"><option>Form I</option><option>Form II</option><option>Form III</option><option>Form IV</option></select><select id="nDS" class="form-select" style="margin:0"><option value="A">Stream A</option><option value="B">Stream B</option></select></div><input id="nDP" class="form-input" placeholder="Simu ya Mzazi" required /><button class="btn-action">Sajili Mwanafunzi</button></form>${studentList.map(s => `<div class="list-item-row"><div><b>${esc(s.name)}</b><div style="font-size:.72rem;color:var(--m);">${esc(s.form)} (${esc(s.stream)})</div></div><button class="mini-del-btn" onclick="delStd(${s.id})">Futa</button></div>`).join("")}`;
  $("portalDynamicContent").innerHTML = `<div class="subview-card"><div class="subview-header"><h2 class="subview-title">🗂️ ${t.rg}</h2><button class="subview-back-btn" onclick="renderMkuuHome()">${t.db}</button></div>${msg ? `<div class="toast-msg">${esc(msg)}</div>` : ''}<div class="tab-row"><button class="tab-btn ${isStf ? 'active' : ''}" onclick="regTab='staff';renderUsajili();">👩‍🏫 Staff</button><button class="tab-btn ${!isStf ? 'active' : ''}" onclick="regTab='std';renderUsajili();">🎒 Wanafunzi</button></div>${body}</div>`;
}
function addStaff(e) { e.preventDefault(); const id = $("nSI").value.trim().toUpperCase(); staffList.unshift({ id, name: $("nSN").value.trim(), pass: $("nSP").value.trim(), role: $("nSR").value.trim() }); save(K.stf, staffList); renderUsajili(`Staff ${id} amesajiliwa!`); }
function delStaff(id) { staffList = staffList.filter(x => x.id !== id); save(K.stf, staffList); renderUsajili("Amefutwa."); }
function addStd(e) { e.preventDefault(); studentList.unshift({ id: Date.now(), name: $("nDN").value.trim(), form: $("nDF").value, stream: $("nDS").value, parentPhone: $("nDP").value.trim(), status: "Attended" }); save(K.std, studentList); renderUsajili("Mwanafunzi amesajiliwa!"); }
function delStd(id) { studentList = studentList.filter(x => x.id !== id); save(K.std, studentList); renderUsajili("Ameondolewa."); }

function renderMipangilio(msg) {
  const t = T[lang];
  $("portalDynamicContent").innerHTML = `<div class="subview-card"><div class="subview-header"><h2 class="subview-title">⚙️ ${t.st}</h2><button class="subview-back-btn" onclick="renderMkuuHome()">${t.db}</button></div>${msg ? `<div class="toast-msg">${esc(msg)}</div>` : ''}<div class="tod-card" style="border-left:4px solid var(--a);"><b>💰 Fedha &amp; Ada</b><div class="tod-row"><span>Makusanyo:</span><b style="color:var(--s);">Tsh 84,500,000</b></div><div class="tod-row"><span>Madeni:</span><b style="color:var(--d);">Tsh 12,300,000</b></div></div><form onsubmit="saveSet(event)"><input id="sN" class="form-input" value="${esc(schoolSettings.name)}" required /><input id="sS" class="form-input" value="${esc(schoolSettings.sub)}" required /><div class="two-col-row"><input id="sP" class="form-input" style="margin:0" value="${esc(schoolSettings.phone)}" required /><input id="sE" class="form-input" style="margin:0" value="${esc(schoolSettings.email)}" required /></div><input id="sA" class="form-input" value="${esc(schoolSettings.address)}" required /><div class="two-col-row"><input id="sHI" class="form-input" style="margin:0" value="${esc(schoolSettings.headId)}" required /><input id="sHP" class="form-input" style="margin:0" value="${esc(schoolSettings.headPass)}" required /></div><button class="btn-action" style="margin-top:8px;">Hifadhi Mipangilio</button></form></div>`;
}
function saveSet(e) { e.preventDefault(); schoolSettings = { name: $("sN").value.trim(), sub: $("sS").value.trim(), phone: $("sP").value.trim(), email: $("sE").value.trim(), address: $("sA").value.trim(), headId: $("sHI").value.trim(), headPass: $("sHP").value.trim() }; save(K.set, schoolSettings); applyBrand(); renderMipangilio("Mipangilio imehifadhiwa!"); }

function triggerPhotoUpload() { $("photoFileInput").click(); }
function handlePhotoUpload(e) {
  const f = e.target.files[0]; if (!f) return; const r = new FileReader();
  r.onload = ev => { const img = new Image(); img.onload = () => { const c = document.createElement("canvas"), m = 240; let w = img.width, h = img.height; if (w > h && w > m) { h *= m / w; w = m; } else if (h > m) { w *= m / h; h = m; } c.width = w; c.height = h; c.getContext("2d").drawImage(img, 0, 0, w, h); savedPhotos[role] = c.toDataURL("image/jpeg", 0.8); save(K.pho, savedPhotos); loadAvatar(role); }; img.src = ev.target.result; }; r.readAsDataURL(f);
}
function loadAvatar(r) { if (savedPhotos[r]) { $("portalAvatarImg").src = savedPhotos[r]; $("portalAvatarImg").style.display = "block"; $("portalDefaultAvatar").style.display = "none"; } else { $("portalAvatarImg").style.display = "none"; $("portalDefaultAvatar").style.display = "block"; } }

function openInfo(type) {
  $("dropdownMenu").classList.remove("active");
  const titles = { sw: { about: "Kuhusiana Nasi", contact: "Mawasiliano", privacy: "Privacy Policy" }, en: { about: "About Us", contact: "Contact Us", privacy: "Privacy Policy" }, fr: { about: "À propos", contact: "Contact", privacy: "Confidentialité" }, ar: { about: "من نحن", contact: "اتصل بنا", privacy: "الخصوصية" } }[lang];
  $("infoBadge").textContent = titles[type]; $("infoTitle").textContent = titles[type];
  $("infoBody").innerHTML = type === "about" ? `<div class="info-box-item"><b>${esc(schoolSettings.name)}</b><br>${esc(schoolSettings.sub)}</div>` : type === "contact" ? `<div class="info-box-item">Simu: ${esc(schoolSettings.phone)}<br>Email: ${esc(schoolSettings.email)}<br>${esc(schoolSettings.address)}</div>` : `<div class="info-box-item">Taarifa zote za wanafunzi, walimu, na wazazi zinalindwa kwa usiri mkubwa.</div>`;
  $("infoModal").classList.add("active");
}
function closeInfo() { $("infoModal").classList.remove("active"); }

document.addEventListener("click", e => { if (!$("menuWrapper").contains(e.target)) $("dropdownMenu").classList.remove("active"); if (e.target === $("loginModal")) closeLogin(); if (e.target === $("infoModal")) closeInfo(); });
setLanguage(lang); syncMessages();
// === NYONGEZA: FRONTPAGE IMAGE & SCHOOL SETTINGS (SUPABASE) ===
const _origApplyBrand = applyBrand;
applyBrand = function () {
  _origApplyBrand();
  const img = $("frontLogoImg"), ico = $("frontLogoIcon");
  if (img && ico) {
    if (schoolSettings.showFrontImage && schoolSettings.frontImage) {
      img.src = schoolSettings.frontImage; img.style.display = "block"; ico.style.display = "none";
    } else {
      img.style.display = "none"; ico.style.display = "block";
    }
  }
};

const _origRenderMkuuHome = renderMkuuHome;
renderMkuuHome = function () {
  _origRenderMkuuHome();
  const wrap = $("portalDynamicContent");
  if (wrap) {
    const on = Boolean(schoolSettings.showFrontImage);
    wrap.insertAdjacentHTML("beforeend", `<button class="btn-action" style="margin-top:12px;background:linear-gradient(135deg,#0f2942,#0d9488);" onclick="openMkuuModule('frontlogo')">🖼️ Frontpage Image (Nembo) • ${on ? '🟢 Imeruhusiwa' : '🔴 Imezimwa'}</button>`);
  }
};

const _origOpenMkuuModule = openMkuuModule;
openMkuuModule = async function (m) {
  if (m === "frontlogo") {
    mkuuSub = m; $("portalHeroCard").style.display = "none";
    await syncSettings(); renderFrontLogoMod();
    window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }
  return _origOpenMkuuModule(m);
};

async function syncSettings() {
  if (!db) return;
  try {
    const { data, error } = await db.from("school_settings").select("*").eq("id", 1).single();
    if (!error && data) {
      schoolSettings = { ...schoolSettings, name: data.name, sub: data.sub, phone: data.phone, email: data.email, address: data.address, frontImage: data.front_image || null, showFrontImage: Boolean(data.show_front_image) };
      save(K.set, schoolSettings);
      applyBrand();
    }
  } catch {}
}

async function saveFrontToDb(toastMsg) {
  save(K.set, schoolSettings); applyBrand();
  if (db) {
    const { error } = await db.from("school_settings").update({ front_image: schoolSettings.frontImage || null, show_front_image: Boolean(schoolSettings.showFrontImage) }).eq("id", 1);
    if (error) { renderFrontLogoMod("Tatizo la Supabase: " + error.message); return; }
  }
  renderFrontLogoMod(toastMsg);
}

function renderFrontLogoMod(toast) {
  const on = Boolean(schoolSettings.showFrontImage), hasImg = Boolean(schoolSettings.frontImage);
  $("portalDynamicContent").innerHTML = `
    <div class="subview-card">
      <div class="subview-header"><h2 class="subview-title">🖼️ Frontpage Image (Nembo)</h2><button class="subview-back-btn" onclick="renderMkuuHome()">${T[lang].db}</button></div>
      ${toast ? `<div class="toast-msg">${esc(toast)}</div>` : ''}
      <div style="text-align:center;margin:12px 0 16px;">
        <div class="logo-circle" style="background:#0f2942;border:3px solid #0d9488;margin:0 auto 8px;display:flex;align-items:center;justify-content:center;color:#fff;font-size:2rem;">
          ${hasImg ? `<img src="${schoolSettings.frontImage}" style="display:block;width:100%;height:100%;object-fit:cover;" />` : '<span>🎓</span>'}
        </div>
        <small style="color:var(--m);">Muonekano wa duara la mbele</small>
      </div>
      <button class="switch-btn" style="background:${on ? 'var(--s)' : '#475569'};" onclick="toggleFrontLogo()">
        ${on ? '🟢 Imeruhusiwa Kwenye Frontpage (Bonyeza Kuzima)' : '🔴 Haijaruhusiwa (Bonyeza Kuruhusu Frontpage Image)'}
      </button>
      <input type="file" id="frontFileInp" accept="image/*" hidden onchange="uploadFrontLogo(event)" />
      <button class="btn-action" style="background:var(--a);margin-bottom:8px;" onclick="$('frontFileInp').click()">📷 Chagua / Pakia Picha ya Taasisi</button>
      ${hasImg ? `<button class="btn-action" style="background:var(--d);" onclick="removeFrontLogo()">🗑️ Ondoa Picha</button>` : ''}
    </div>`;
}

function toggleFrontLogo() {
  if (!schoolSettings.frontImage && !schoolSettings.showFrontImage) { renderFrontLogoMod("Pakia picha ya nembo kwanza!"); return; }
  schoolSettings.showFrontImage = !schoolSettings.showFrontImage;
  saveFrontToDb(schoolSettings.showFrontImage ? "Frontpage Image imeruhusiwa!" : "Frontpage Image imezimwa!");
}

function uploadFrontLogo(e) {
  const f = e.target.files[0]; if (!f) return; const r = new FileReader();
  r.onload = ev => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas"), m = 300; let w = img.width, h = img.height;
      if (w > h && w > m) { h *= m / w; w = m; } else if (h > m) { w *= m / h; h = m; }
      c.width = w; c.height = h; c.getContext("2d").drawImage(img, 0, 0, w, h);
      schoolSettings.frontImage = c.toDataURL("image/jpeg", 0.82);
      schoolSettings.showFrontImage = true;
      saveFrontToDb("Picha ya taasisi imehifadhiwa na kuruhusiwa mbele!");
    };
    img.src = ev.target.result;
  };
  r.readAsDataURL(f);
}

function removeFrontLogo() {
  schoolSettings.frontImage = null; schoolSettings.showFrontImage = false;
  saveFrontToDb("Picha imeondolewa!");
}

const _origSaveSet = saveSet;
saveSet = async function (e) {
  _origSaveSet(e);
  if (db) { try { await db.from("school_settings").update({ name: schoolSettings.name, sub: schoolSettings.sub, phone: schoolSettings.phone, email: schoolSettings.email, address: schoolSettings.address }).eq("id", 1); } catch {} }
};

applyBrand(); syncSettings();