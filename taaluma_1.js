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
