/* === TAALUMA HATUA 1: CLASSES, CLASS TEACHERS, SUBJECT ASSIGNMENTS & TIMETABLES === */
const ACADEMIC_SUBJECTS = [
  "Civics", "Kiswahili", "Mathematics", "Biology", "Geography",
  "English Language", "Chemistry", "History", "Physics",
  "Elimu ya Dini ya Kiislam (EDK)", "French Language", "Arabic",
  "Historia ya Tanzania na Maadili (HTM)", "Business Studies"
];

let classSupervisors = [], subjectAssignments = [], schoolTimetables = [];
let academicExams = [], examScoresList = [], reportExtrasList = [];
let taalumaSub = "home", tClassFilter = "Form I", tClassSearch = "", mkuuTaalumaTab = "appoint";

function calcGrade(sc) {
  if (sc === "X" || sc === "x" || sc === "" || sc === null || sc === undefined) return "X";
  const n = Number(sc); if (isNaN(n)) return "X";
  if (n >= 75) return "A"; if (n >= 65) return "B"; if (n >= 45) return "C"; if (n >= 30) return "D"; return "F";
}
function gradePt(g) { return { A: 1, B: 2, C: 3, D: 4, F: 5 }[g] || 0; }

async function syncTaalumaBase() {
  if (!db) return;
  try {
    const [cs, sa, tt, ae, es, sre] = await Promise.all([
      db.from("class_supervisors").select("*"),
      db.from("subject_assignments").select("*").order("id", { ascending: false }),
      db.from("school_timetables").select("*").order("id", { ascending: false }),
      db.from("academic_exams").select("*").order("id", { ascending: false }),
      db.from("exam_scores").select("*").order("id", { ascending: false }),
      db.from("student_report_extras").select("*")
    ]);
    if (!cs.error && cs.data) classSupervisors = cs.data;
    if (!sa.error && sa.data) subjectAssignments = sa.data;
    if (!tt.error && tt.data) schoolTimetables = tt.data;
    if (!ae.error && ae.data) academicExams = ae.data;
    if (!es.error && es.data) examScoresList = es.data;
    if (!sre.error && sre.data) reportExtrasList = sre.data;
  } catch {}
}

function downloadDataUrl(url, name) {
  const a = document.createElement("a"); a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
}

/* DASHBOARD YA MWALIMU WA TAALUMA (5 CARDS) */
async function renderTaalumaPortal(toast) {
  await Promise.all([syncTaalumaBase(), syncStudentsDb(), syncStaffFromDb()]);
  if (taalumaSub === "classes") { renderTaalumaClasses(toast); return; }
  if (taalumaSub === "teachers") { renderTaalumaTeachers(toast); return; }
  if (taalumaSub === "timetable") { renderTaalumaTimetable(toast); return; }
  if (taalumaSub === "exams" && typeof renderTaalumaExams === "function") { renderTaalumaExams(toast); return; }
  if (taalumaSub === "results" && typeof renderTaalumaResults === "function") { renderTaalumaResults(toast); return; }

  const backBtn = `<button class="subview-back-btn" onclick="taalumaSub='home';staffSubView=null;renderStaffPortal();">← Rudi</button>`;
  $("portalDynamicContent").innerHTML = `
    <div class="subview-card">
      <div class="subview-header"><h2 class="subview-title">🎓 Taaluma Dashboard</h2>${backBtn}</div>
      ${dbBadgeHtml()}${toast ? `<div class="toast-msg">${esc(toast)}</div>` : ""}
      <div class="dashboard-grid">
        <div class="dash-tile" onclick="taalumaSub='classes';renderTaalumaPortal();"><span class="tile-badge">Form 1-4</span><div class="dash-tile-icon" style="background:#0f2942;">🏫</div><h4>1. Classes &amp; Supervisors</h4><p>Wanafunzi &amp; Class Teachers</p></div>
        <div class="dash-tile" onclick="taalumaSub='teachers';renderTaalumaPortal();"><span class="tile-badge">${staffList.filter(s=>s.staffType==='STF').length}</span><div class="dash-tile-icon" style="background:#0d9488;">👩‍🏫</div><h4>2. Teachers List</h4><p>Pangia masomo &amp; madarasa</p></div>
        <div class="dash-tile" onclick="taalumaSub='timetable';renderTaalumaPortal();"><span class="tile-badge">PDF/Word</span><div class="dash-tile-icon" style="background:#d97706;">📅</div><h4>3. Timetable</h4><p>Pakia &amp; Publish ratiba</p></div>
        <div class="dash-tile" onclick="taalumaSub='exams';renderTaalumaPortal();"><span class="tile-badge">Internal/Nat</span><div class="dash-tile-icon" style="background:#7c3aed;">📝</div><h4>4. Examinations</h4><p>Mitihani &amp; Score Sheets</p></div>
        <div class="dash-tile" onclick="taalumaSub='results';renderTaalumaPortal();"><span class="tile-badge">Broadsheet</span><div class="dash-tile-icon" style="background:#2563eb;">📊</div><h4>5. Results</h4><p>Master Results &amp; Ripoti</p></div>
      </div>
      ${(taalumaSub === "exams" || taalumaSub === "results") ? `<div class="info-box-item" style="margin-top:12px;">📌 Kipengele cha <b>Examinations &amp; Results</b> kinaunganishwa kwenye hatua inayofuata!</div>` : ""}
    </div>`;
}

/* 1. CLASSES (FORM 1-4) & CLASS TEACHERS (SUPERVISOR) */
function renderTaalumaClasses(toast) {
  const sup = classSupervisors.find(c => c.class_level === tClassFilter);
  let list = studentList.filter(s => s.form === tClassFilter && (s.accountStatus || "Active") === "Active");
  if (tClassSearch.trim()) {
    const q = tClassSearch.toLowerCase();
    list = studentList.filter(s => (s.accountStatus || "Active") === "Active" && (s.name.toLowerCase().includes(q) || (s.admissionNo || "").toLowerCase().includes(q)));
  }

  const rows = list.length ? list.map((s, i) => `
    <div class="list-item-row">
      <div><b>${i + 1}. ${esc(s.name)}</b><div style="font-size:.72rem;color:var(--m);">${esc(s.admissionNo || "")} • ${esc(s.form)} (${esc(s.stream)}) • ${esc(s.gender || "")}</div></div>
      <button class="pill-btn active" style="padding:4px 9px;font-size:.72rem;" onclick="viewStudentAcademicRec('${esc(s.admissionNo || '')}')">📊 Rekodi</button>
    </div>`).join("") : `<p style="font-size:.82rem;color:var(--m);text-align:center;">Hakuna wanafunzi waliosajiliwa katika darasa hili.</p>`;

  $("portalDynamicContent").innerHTML = `
    <div class="subview-card">
      <div class="subview-header"><h2 class="subview-title">🏫 Classes &amp; Supervisors</h2><button class="subview-back-btn" onclick="taalumaSub='home';renderTaalumaPortal();">← Dashibodi</button></div>
      ${toast ? `<div class="toast-msg">${esc(toast)}</div>` : ""}
      <div class="filter-pills">${["Form I", "Form II", "Form III", "Form IV"].map(f => `<button class="pill-btn ${tClassFilter === f ? 'active' : ''}" onclick="tClassFilter='${f}';tClassSearch='';renderTaalumaClasses();">${f}</button>`).join("")}</div>
      <div class="info-box-item" style="background:#e0f2fe;border-color:#7dd3fc;">
        <b>Class Teacher / Supervisor (${esc(tClassFilter)}):</b><br>
        ${sup && sup.teacher_name ? `👩‍🏫 <b>${esc(sup.teacher_name)}</b> (${esc(sup.staff_id)})` : "<i>Mkuu wa Shule bado hajamteua mlezi wa darasa hili.</i>"}
      </div>
      <div style="display:flex;gap:6px;margin-bottom:10px;">
        <input id="tcSrch" class="form-input" style="margin:0;flex:1;" value="${esc(tClassSearch)}" placeholder="🔍 Tafuta mwanafunzi (Jina/Adm)..." />
        <button class="pill-btn active" style="border-radius:10px;padding:0 12px;" onclick="tClassSearch=$('tcSrch').value;renderTaalumaClasses();">Tafuta</button>
        ${tClassSearch ? `<button class="pill-btn" style="border-radius:10px;" onclick="tClassSearch='';renderTaalumaClasses();">✕</button>` : ""}
      </div>
      ${rows}
    </div>`;
}

function viewStudentAcademicRec(admNo) {
  const st = studentList.find(s => s.admissionNo === admNo); if (!st) return;
  const exLines = academicExams.filter(e => e.class_level === st.form).map(ex => {
    const subs = (ex.subjects_json || []).map(sb => {
      const row = examScoresList.find(r => r.exam_id === ex.id && r.subject_name === sb);
      const sc = row?.scores_json?.[admNo];
      return sc !== undefined && sc !== "" ? `${sb}: <b>${sc} (${calcGrade(sc)})</b>` : null;
    }).filter(Boolean);
    return `<div class="tod-card"><b>${esc(ex.title)} (${ex.exam_year})</b><div style="font-size:.78rem;margin-top:4px;">${subs.length ? subs.join(" | ") : "Alama hazijaingizwa bado."}</div></div>`;
  }).join("");
  $("infoBadge").textContent = "Taarifa za Kitaaluma"; $("infoTitle").textContent = `${st.name} (${st.form})`;
  $("infoBody").innerHTML = `<div class="info-box-item">Admission: <b>${esc(st.admissionNo)}</b> • PReM: <b>${esc(st.premNo || "-")}</b><br>Jinsia: <b>${esc(st.gender)}</b></div>${exLines || '<p style="font-size:.82rem;color:var(--m);">Hakuna rekodi ya mitihani bado.</p>'}`;
  $("infoModal").classList.add("active");
}
/* 2. TEACHERS LIST & KUPANGIA MASOMO (IDHINI YA MKUU -> NOTIFICATION) */
function renderTaalumaTeachers(toast) {
  const teachers = staffList.filter(s => s.staffType === "STF" && (s.accountStatus || "Active") === "Active");
  const stfOpts = teachers.map(s => `<option value="${esc(s.id)}">${esc(s.name)} (${esc(s.id)})</option>`).join("");
  const subOpts = ACADEMIC_SUBJECTS.map(sb => `<option value="${esc(sb)}">${esc(sb)}</option>`).join("");

  const assignList = subjectAssignments.map(a => `
    <div class="list-item-row">
      <div><b>${esc(a.teacher_name)}</b><div style="font-size:.74rem;color:var(--m);">${esc(a.subject_name)} • <b>${esc(a.class_level)}</b></div></div>
      <div style="display:flex;align-items:center;gap:5px;">
        <span class="status-chip ${a.status === 'Approved' ? 'chip-green' : a.status === 'Rejected' ? 'chip-red' : 'chip-yellow'}">${esc(a.status)}</span>
        <button class="mini-del-btn" onclick="delSubjAssign(${a.id})">Futa</button>
      </div>
    </div>`).join("") || `<p style="font-size:.8rem;color:var(--m);">Hakuna masomo yaliyopangiwa bado.</p>`;

  const tCards = teachers.map((s, i) => `
    <div class="tod-card" style="padding:10px 12px;">
      <strong>${i + 1}. ${esc(s.name)}</strong> <small style="color:var(--a);">(${esc(s.id)})</small>
      <div class="tod-row"><span>Masomo Aliyosajiliwa:</span><b>${esc(s.subjects || "-")}</b></div>
      <div class="tod-row"><span>Simu:</span><b><a href="tel:${esc(s.phone)}" style="color:var(--p);text-decoration:none;">📞 ${esc(s.phone || "-")}</a></b></div>
    </div>`).join("");

  $("portalDynamicContent").innerHTML = `
    <div class="subview-card">
      <div class="subview-header"><h2 class="subview-title">👩‍🏫 Teachers List &amp; Masomo</h2><button class="subview-back-btn" onclick="taalumaSub='home';renderTaalumaPortal();">← Dashibodi</button></div>
      ${toast ? `<div class="toast-msg">${esc(toast)}</div>` : ""}
      <form onsubmit="submitSubjAssign(event)" style="background:#f8fafc;padding:10px;border-radius:12px;border:1px solid var(--b);margin-bottom:14px;">
        <strong style="font-size:.82rem;display:block;margin-bottom:6px;color:var(--p);">➕ Pangia / Badilisha Somo la Mwalimu (Kwa Idhini ya Mkuu)</strong>
        <select id="asStf" class="form-select" required>${stfOpts || '<option value="">Hakuna walimu</option>'}</select>
        <div class="two-col-row">
          <select id="asCls" class="form-select" style="margin:0;">${["Form I", "Form II", "Form III", "Form IV"].map(f => `<option>${f}</option>`).join("")}</select>
          <select id="asSub" class="form-select" style="margin:0;">${subOpts}</select>
        </div>
        <button class="btn-action" style="background:var(--a);">Tuma Pendekezo Kwa Mkuu</button>
      </form>
      <p class="section-heading">Masomo Yaliyopangiwa (${subjectAssignments.length})</p>${assignList}
      <p class="section-heading" style="margin-top:14px;">Waalimu Wote (${teachers.length})</p>${tCards}
    </div>`;
}

async function submitSubjAssign(e) {
  e.preventDefault();
  const sid = $("asStf").value, cls = $("asCls").value, sub = $("asSub").value;
  const stf = staffList.find(s => s.id === sid); if (!stf) return;
  if (db) await db.from("subject_assignments").upsert([{ staff_id: sid, teacher_name: stf.name, class_level: cls, subject_name: sub, status: "Pending" }], { onConflict: "staff_id,class_level,subject_name" });
  await syncTaalumaBase(); renderTaalumaTeachers(`Pendekezo limetumwa kwa Mkuu: ${stf.name} -> ${sub} (${cls})`);
}
async function delSubjAssign(id) {
  if (db) await db.from("subject_assignments").delete().eq("id", id);
  await syncTaalumaBase(); renderTaalumaTeachers("Imeondolewa!");
}

/* 3. TIMETABLE (WORD/PDF <= 1MB -> MKUU CONFIRM -> PUBLISH TO TEACHERS) */
function renderTaalumaTimetable(toast) {
  const rows = schoolTimetables.map(t => `
    <div class="tod-card">
      <div style="display:flex;justify-content:space-between;margin-bottom:4px;"><strong>${esc(t.title)}</strong><span class="status-chip ${t.published ? 'chip-green' : t.head_status === 'Approved' ? 'chip-blue' : 'chip-yellow'}">${t.published ? 'Published ✓' : t.head_status}</span></div>
      <div style="font-size:.75rem;color:var(--m);">${esc(t.tt_type)} • ${esc(t.file_name)}</div>
      ${t.notes ? `<div style="font-size:.78rem;margin:4px 0;">${esc(t.notes)}</div>` : ""}
      <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap;">
        <button class="pill-btn active" onclick="downloadDataUrl('${t.file_data}','${esc(t.file_name)}')">⬇️ Pakua</button>
        ${t.head_status === "Approved" && !t.published ? `<button class="pill-btn teal-active" onclick="publishTimetable(${t.id})">📢 Publish to Teachers</button>` : ""}
        <button class="mini-del-btn" onclick="delTimetable(${t.id})">Futa</button>
      </div>
    </div>`).join("") || `<p style="font-size:.82rem;color:var(--m);">Hakuna ratiba bado.</p>`;

  $("portalDynamicContent").innerHTML = `
    <div class="subview-card">
      <div class="subview-header"><h2 class="subview-title">📅 Timetable Upload (≤ 1MB)</h2><button class="subview-back-btn" onclick="taalumaSub='home';renderTaalumaPortal();">← Dashibodi</button></div>
      ${toast ? `<div class="toast-msg">${esc(toast)}</div>` : ""}
      <form onsubmit="uploadTimetable(event)" style="background:#f8fafc;padding:10px;border-radius:12px;border:1px solid var(--b);margin-bottom:14px;">
        <select id="ttType" class="form-select"><option>Class Timetable</option><option>Examination Timetable</option><option>Supervision Timetable</option></select>
        <input id="ttTitle" class="form-input" placeholder="Anuani ya Ratiba (mf. Ratiba ya Muhula I 2026)" required />
        <textarea id="ttNotes" class="form-textarea" rows="2" placeholder="Maelezo / Notes (hiari)..."></textarea>
        <label style="font-size:.74rem;font-weight:700;display:block;margin-bottom:4px;">Chagua Faili (PDF au Word .doc/.docx, Max 1 MB):</label>
        <input id="ttFile" type="file" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" class="form-input" required />
        <button id="ttBtn" class="btn-action" style="background:var(--a);">⬆️ Tuma Kwa Idhini ya Mkuu</button>
      </form>
      ${rows}
    </div>`;
}

function uploadTimetable(e) {
  e.preventDefault();
  const f = $("ttFile").files[0]; if (!f) return;
  if (f.size > 1048576) { alert("⛔ Faili limezidi 1 MB! Punguza ukubwa kwanza."); return; }
  const btn = $("ttBtn"); btn.disabled = true; btn.textContent = "Inapakia...";
  const r = new FileReader();
  r.onload = async ev => {
    if (db) {
      const { error } = await db.from("school_timetables").insert([{ tt_type: $("ttType").value, title: $("ttTitle").value.trim(), notes: $("ttNotes").value.trim(), file_name: f.name, file_mime: f.type || "application/octet-stream", file_data: ev.target.result, uploaded_by: currentStaffObj?.name || "Taaluma", head_status: "Pending", published: false }]);
      if (error) { renderTaalumaTimetable("Tatizo: " + error.message); return; }
      await syncTaalumaBase();
    }
    renderTaalumaTimetable("Ratiba imetumwa kwa Mkuu kuidhinishwa!");
  };
  r.readAsDataURL(f);
}
async function publishTimetable(id) { if (db) await db.from("school_timetables").update({ published: true }).eq("id", id); await syncTaalumaBase(); renderTaalumaTimetable("Ratiba imechapishwa kwa walimu wote!"); }
async function delTimetable(id) { if (db) await db.from("school_timetables").delete().eq("id", id); await syncTaalumaBase(); renderTaalumaTimetable("Imefutwa!"); }

/* UNGANISHA MKUU (TEUA CLASS TEACHERS, IDHINISHA MASOMO & RATIBA) + TEACHER CLASS TEACHER CARD */
const _origOpenMkuuT1 = openMkuuModule;
openMkuuModule = async function (m) {
  if (m === "taaluma") { mkuuSub = m; $("portalHeroCard").style.display = "none"; await Promise.all([syncTaalumaBase(), syncStaffFromDb(), syncStudentsDb()]); renderMkuuTaalumaAdmin(); return; }
  return _origOpenMkuuT1(m);
};

function renderMkuuTaalumaAdmin(toast) {
  const teachers = staffList.filter(s => s.staffType === "STF" && (s.accountStatus || "Active") === "Active");
  const tabs = `
    <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:12px;">
      <button class="pill-btn ${mkuuTaalumaTab === 'appoint' ? 'active' : ''}" onclick="mkuuTaalumaTab='appoint';renderMkuuTaalumaAdmin();">👩‍🏫 Walezi (Class Teachers)</button>
      <button class="pill-btn ${mkuuTaalumaTab === 'assign' ? 'active' : ''}" onclick="mkuuTaalumaTab='assign';renderMkuuTaalumaAdmin();">📚 Masomo (${subjectAssignments.filter(a=>a.status==='Pending').length})</button>
      <button class="pill-btn ${mkuuTaalumaTab === 'tt' ? 'active' : ''}" onclick="mkuuTaalumaTab='tt';renderMkuuTaalumaAdmin();">📅 Ratiba (${schoolTimetables.filter(t=>t.head_status==='Pending').length})</button>
    </div>`;

  let body = "";
  if (mkuuTaalumaTab === "appoint") {
    body = ["Form I", "Form II", "Form III", "Form IV"].map(fm => {
      const cur = classSupervisors.find(c => c.class_level === fm);
      const opts = `<option value="">-- Chagua Mlezi --</option>` + teachers.map(t => `<option value="${esc(t.id)}" ${cur?.staff_id === t.id ? "selected" : ""}>${esc(t.name)} (${esc(t.id)})</option>`).join("");
      return `<div class="tod-card"><b>${fm} Supervisor (Class Teacher):</b><div style="display:flex;gap:6px;margin-top:6px;"><select id="sup_${fm.replace(' ','_')}" class="form-select" style="margin:0;flex:1;">${opts}</select><button class="pill-btn teal-active" onclick="appointClassSupervisor('${fm}')">Teua</button></div></div>`;
    }).join("");
  } else if (mkuuTaalumaTab === "assign") {
    body = subjectAssignments.map(a => `
      <div class="tod-card">
        <div style="display:flex;justify-content:space-between;"><b>${esc(a.teacher_name)}</b><span class="status-chip ${a.status==='Approved'?'chip-green':a.status==='Rejected'?'chip-red':'chip-yellow'}">${esc(a.status)}</span></div>
        <div style="font-size:.82rem;margin:4px 0;">Somo: <b>${esc(a.subject_name)}</b> • Darasa: <b>${esc(a.class_level)}</b></div>
        ${a.status === "Pending" ? `<div style="display:flex;gap:6px;margin-top:6px;"><button class="pill-btn teal-active" style="flex:1;" onclick="reviewSubjAssign(${a.id},'Approved')">✓ Confirm</button><button class="mini-del-btn" style="flex:1;" onclick="reviewSubjAssign(${a.id},'Rejected')">✗ Reject</button></div>` : ""}
      </div>`).join("") || `<p style="font-size:.82rem;color:var(--m);">Hakuna mapendekezo ya masomo bado.</p>`;
  } else {
    body = schoolTimetables.map(t => `
      <div class="tod-card">
        <div style="display:flex;justify-content:space-between;"><b>${esc(t.title)}</b><span class="status-chip ${t.head_status==='Approved'?'chip-green':'chip-yellow'}">${esc(t.head_status)}</span></div>
        <div style="font-size:.76rem;color:var(--m);margin:4px 0;">${esc(t.tt_type)} • ${esc(t.file_name)}</div>
        <div style="display:flex;gap:6px;margin-top:6px;">
          <button class="pill-btn active" onclick="downloadDataUrl('${t.file_data}','${esc(t.file_name)}')">⬇️ Fungua</button>
          ${t.head_status === "Pending" ? `<button class="pill-btn teal-active" onclick="confirmTimetableHead(${t.id})">✓ Confirm (Idhinisha)</button>` : ""}
        </div>
      </div>`).join("") || `<p style="font-size:.82rem;color:var(--m);">Hakuna ratiba zilizotumwa bado.</p>`;
  }
  $("portalDynamicContent").innerHTML = `<div class="subview-card"><div class="subview-header"><h2 class="subview-title">🎓 Usimamizi wa Taaluma</h2><button class="subview-back-btn" onclick="renderMkuuHome()">${T[lang].db}</button></div>${toast ? `<div class="toast-msg">${esc(toast)}</div>` : ""}${tabs}${body}</div>`;
}

async function appointClassSupervisor(fm) {
  const sid = $(`sup_${fm.replace(" ", "_")}`).value;
  const stf = staffList.find(s => s.id === sid);
  if (db) await db.from("class_supervisors").upsert([{ class_level: fm, staff_id: sid, teacher_name: stf ? stf.name : "" }], { onConflict: "class_level" });
  await syncTaalumaBase(); renderMkuuTaalumaAdmin(`${fm} Supervisor ameteuliwa!`);
}
async function reviewSubjAssign(id, st) {
  if (db) await db.from("subject_assignments").update({ status: st }).eq("id", id);
  await syncTaalumaBase(); renderMkuuTaalumaAdmin(`Somo limepewa hali ya: ${st}!`);
}
async function confirmTimetableHead(id) {
  if (db) await db.from("school_timetables").update({ head_status: "Approved" }).eq("id", id);
  await syncTaalumaBase(); renderMkuuTaalumaAdmin("Ratiba imeidhinishwa (Mtaaluma anaweza ku-Publish sasa)!");
}

/* UNGANISHA TAALUMA PORTAL + CLASS TEACHER NOTIFICATIONS & TIMETABLES */
const _origStaffSubT1 = renderStaffSubPage;
renderStaffSubPage = async function (toast) {
  if (staffSubView && staffSubView.type === "dept" && staffSubView.name.toLowerCase() === "taaluma") {
    taalumaSub = "home"; await renderTaalumaPortal(toast); return;
  }
  if (staffSubView && staffSubView.type === "class_teacher") {
    await syncTaalumaBase();
    const mySup = classSupervisors.filter(c => c.staff_id === currentStaffObj?.id).map(c => c.class_level);
    const mySubs = subjectAssignments.filter(a => a.staff_id === currentStaffObj?.id && a.status === "Approved");
    const pubTT = schoolTimetables.filter(t => t.published);
    $("portalDynamicContent").innerHTML = `
      <div class="subview-card">
        <div class="subview-header"><h2 class="subview-title">📋 Class Teacher</h2><button class="subview-back-btn" onclick="staffSubView=null;renderStaffPortal();">← Rudi</button></div>
        ${mySup.length ? `<div class="toast-msg">🛡️ Umeteuliwa kuwa <b>Class Teacher (Mlezi)</b> wa: <b>${esc(mySup.join(", "))}</b></div>` : ""}
        <div class="info-box-item" style="background:#e0f2fe;border-color:#7dd3fc;">
          <b>🔔 Taarifa ya Masomo Yako (Yaliyoidhinishwa na Mkuu):</b><br>
          ${mySubs.length ? mySubs.map(a => `• <b>${esc(a.subject_name)}</b> (${esc(a.class_level)})`).join("<br>") : "<i>Bado hujapangiwa somo na darasa.</i>"}
        </div>
        <div id="ctScoreEntrySlot"></div>
        <p class="section-heading" style="margin-top:12px;">📅 Ratiba Zilizochapishwa (Timetables)</p>
        ${pubTT.map(t => `<div class="list-item-row"><div><b>${esc(t.title)}</b><div style="font-size:.72rem;color:var(--m);">${esc(t.tt_type)} • ${esc(t.notes || t.file_name)}</div></div><button class="pill-btn active" onclick="downloadDataUrl('${t.file_data}','${esc(t.file_name)}')">⬇️ Pakua</button></div>`).join("") || `<p style="font-size:.8rem;color:var(--m);">Hakuna ratiba iliyochapishwa bado.</p>`}
      </div>`;
    return;
  }
  return _origStaffSubT1(toast);
};

syncTaalumaBase();
