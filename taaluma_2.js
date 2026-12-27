/* === TAALUMA HATUA 2: EXAMINATIONS (INTERNAL/NATIONAL) & SCORE SHEET === */
let examScopeTab = "Internal", activeExamId = null, activeScoreSub = "";
let activeTeacherSheet = null; // { examId, classLevel, subjectName }

function sexLetter(g) { return /msichana|female|^f$|^g$/i.test((g || "").trim()) ? "F" : "M"; }

function renderTaalumaExams(toast) {
  const isInt = examScopeTab === "Internal";
  const backBtn = `<button class="subview-back-btn" onclick="taalumaSub='home';activeExamId=null;renderTaalumaPortal();">← Dashibodi</button>`;
  const tabs = `<div class="tab-row"><button class="tab-btn ${isInt ? 'active' : ''}" onclick="examScopeTab='Internal';activeExamId=null;renderTaalumaExams();">🏫 Internal Exams</button><button class="tab-btn ${!isInt ? 'active' : ''}" onclick="examScopeTab='National';activeExamId=null;renderTaalumaExams();">🇹🇿 National (FTNA/CSEE)</button></div>`;

  let body = "";
  if (isInt) {
    if (activeExamId) {
      const ex = academicExams.find(x => x.id === activeExamId);
      if (ex) { body = renderExamDetailAdmin(ex); }
    }
    if (!body) {
      const subChecks = ACADEMIC_SUBJECTS.map(s => `<label style="display:flex;align-items:center;gap:5px;font-size:.73rem;background:#fff;padding:5px 7px;border:1px solid var(--b);border-radius:7px;cursor:pointer;"><input type="checkbox" class="ex-sub-chk" value="${esc(s)}" checked /> <span>${esc(s)}</span></label>`).join("");
      const exList = academicExams.filter(e => e.exam_scope === "Internal").map(ex => {
        const subCnt = (ex.subjects_json || []).length;
        const recCnt = examScoresList.filter(s => s.exam_id === ex.id && s.sheet_status === "Confirmed").length;
        return `<div class="tod-card" style="border-left:4px solid ${ex.score_sheet_open ? 'var(--s)' : 'var(--g)'};">
          <div style="display:flex;justify-content:space-between;align-items:center;"><strong>${esc(ex.title)}</strong><span class="status-chip ${ex.score_sheet_open ? 'chip-green' : 'chip-yellow'}">${ex.score_sheet_open ? 'Open' : 'Closed'}</span></div>
          <div style="font-size:.74rem;color:var(--m);margin:4px 0;">${esc(ex.class_level)} • ${esc(ex.exam_type)} • ${ex.exam_year} • Masomo: <b>${recCnt}/${subCnt}</b> Confirmed</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;">
            <button class="pill-btn active" onclick="activeExamId=${ex.id};renderTaalumaExams();">📋 Open Score Sheets</button>
            <button class="pill-btn teal-active" onclick="selectedResultExamId=${ex.id};taalumaSub='results';renderTaalumaPortal();">📊 Results</button>
            <button class="mini-del-btn" onclick="deleteAcademicExam(${ex.id})">Futa</button>
          </div>
        </div>`;
      }).join("") || `<p style="font-size:.82rem;color:var(--m);">Hakuna mtihani uliofunguliwa bado.</p>`;

      body = `
        <form onsubmit="createInternalExam(event)" style="background:#f8fafc;padding:11px;border-radius:12px;border:1px solid var(--b);margin-bottom:14px;">
          <strong style="font-size:.84rem;display:block;margin-bottom:8px;color:var(--p);">➕ Fungua Mtihani Mpya wa Ndani</strong>
          <div class="two-col-row">
            <select id="exType" class="form-select" style="margin:0;" onchange="$('exCustomWrap').style.display=this.value==='Other Examination'?'block':'none';">
              <option>Monthly Test</option><option>Mid-Term One</option><option>Terminal</option>
              <option>Mid-Term Two</option><option>Annual</option><option>Other Examination</option>
            </select>
            <input id="exYear" type="number" class="form-input" style="margin:0;" value="${new Date().getFullYear()}" required />
          </div>
          <div id="exCustomWrap" style="display:none;"><input id="exCustomName" class="form-input" placeholder="Andika jina la mtihani (mf. FORM TWO JOINT MAY 2026)" /></div>
          <select id="exClass" class="form-select">${["Form I", "Form II", "Form III", "Form IV"].map(f => `<option>${f}</option>`).join("")}</select>
          <label style="font-size:.74rem;font-weight:700;display:block;margin-bottom:5px;">Chagua Masomo Yanayohusika:</label>
          <div class="two-col-row" style="margin-bottom:8px;">${subChecks}</div>
          <button class="btn-action" style="background:var(--a);">✅ Tengeneza &amp; Fungua Score Sheet</button>
        </form>
        ${exList}`;
    }
  } else {
    const natList = academicExams.filter(e => e.exam_scope === "National").map(ex => `
      <div class="tod-card" style="border-left:4px solid var(--a);">
        <strong>${esc(ex.title)} (${ex.exam_year})</strong>
        <div style="font-size:.76rem;color:var(--m);margin:4px 0;">${esc(ex.exam_type)} • ${esc(ex.class_level)}</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">
          ${ex.necta_link ? `<a href="${esc(ex.necta_link)}" target="_blank" class="pill-btn active" style="text-decoration:none;">🔗 Fungua Matokeo (Link)</a>` : ""}
          ${ex.necta_file_data ? `<button class="pill-btn teal-active" onclick="downloadDataUrl('${ex.necta_file_data}','${esc(ex.necta_file_name)}')">⬇️ Pakua Sheet</button>` : ""}
          <button class="mini-del-btn" onclick="deleteAcademicExam(${ex.id})">Futa</button>
        </div>
      </div>`).join("") || `<p style="font-size:.82rem;color:var(--m);">Hakuna matokeo ya taifa bado.</p>`;

    body = `
      <form onsubmit="saveNationalExam(event)" style="background:#f8fafc;padding:11px;border-radius:12px;border:1px solid var(--b);margin-bottom:14px;">
        <strong style="font-size:.84rem;display:block;margin-bottom:8px;color:var(--p);">🇹🇿 Weka Matokeo ya Taifa (FTNA / CSEE)</strong>
        <div class="two-col-row">
          <select id="natType" class="form-select" style="margin:0;"><option value="FTNA">FTNA (Form Two)</option><option value="CSEE">CSEE (Form Four)</option></select>
          <input id="natYr" type="number" class="form-input" style="margin:0;" value="${new Date().getFullYear()}" required />
        </div>
        <input id="natLnk" type="url" class="form-input" placeholder="Link ya Matokeo ya NECTA (https://...)" />
        <label style="font-size:.74rem;font-weight:700;display:block;margin-bottom:4px;">Au Pakia Sheet (PDF/Word ≤ 1 MB):</label>
        <input id="natFile" type="file" accept=".pdf,.doc,.docx" class="form-input" />
        <button class="btn-action" style="background:var(--a);">💾 Hifadhi Matokeo ya Taifa</button>
      </form>
      ${natList}`;
  }

  $("portalDynamicContent").innerHTML = `<div class="subview-card"><div class="subview-header"><h2 class="subview-title">📝 Examinations</h2>${backBtn}</div>${toast ? `<div class="toast-msg">${esc(toast)}</div>` : ""}${tabs}${body}</div>`;
}

function renderExamDetailAdmin(ex) {
  const subs = ex.subjects_json || [];
  const rows = subs.map(sb => {
    const sh = examScoresList.find(s => s.exam_id === ex.id && s.subject_name === sb);
    const st = sh ? sh.sheet_status : "Haijawasilishwa";
    const chip = st === "Confirmed" ? "chip-green" : st === "Submitted" ? "chip-blue" : st === "Retrieved" ? "chip-red" : "chip-yellow";
    return `
      <div class="tod-card" style="padding:10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;"><strong>${esc(sb)}</strong><span class="status-chip ${chip}">${esc(st)}</span></div>
        ${sh ? `<div style="font-size:.74rem;color:var(--m);margin:3px 0;">Mwalimu: ${esc(sh.teacher_name || "-")}</div>` : ""}
        <div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:6px;">
          ${sh && st !== "Confirmed" ? `<button class="pill-btn teal-active" onclick="reviewScoreSheet(${sh.id},'Confirmed')">✓ Confirm</button>` : ""}
          ${sh && st !== "Retrieved" ? `<button class="pill-btn" style="background:#fef3c7;color:#b45309;" onclick="reviewScoreSheet(${sh.id},'Retrieved')">↩️ Retrieve</button>` : ""}
          ${sh ? `<button class="pill-btn active" onclick="exportScoreSheetDoc(${ex.id},'${esc(sb)}','pdf')">📄 PDF</button><button class="pill-btn" onclick="exportScoreSheetDoc(${ex.id},'${esc(sb)}','word')">📝 Word</button>` : ""}
        </div>
      </div>`;
  }).join("");
  return `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:6px;">
      <button class="pill-btn" onclick="activeExamId=null;renderTaalumaExams();">← Orodha</button>
      <button class="pill-btn ${ex.score_sheet_open ? 'teal-active' : ''}" onclick="toggleExamOpen(${ex.id},${!ex.score_sheet_open})">${ex.score_sheet_open ? '🟢 Open for Teachers (Funga)' : '🔒 Closed (Ruhusu Walimu)'}</button>
    </div>
    <div class="info-box-item"><b>${esc(ex.title)}</b> (${esc(ex.class_level)} • ${ex.exam_year})</div>
    ${rows}`;
}

async function createInternalExam(e) {
  e.preventDefault();
  const type = $("exType").value, yr = parseInt($("exYear").value) || 2026, cls = $("exClass").value;
  const title = type === "Other Examination" ? ($("exCustomName").value.trim() || "OTHER EXAMINATION") : `${cls.toUpperCase()} ${type.toUpperCase()} ${yr}`;
  const subs = Array.from(document.querySelectorAll(".ex-sub-chk:checked")).map(c => c.value);
  if (!subs.length) { alert("Chagua angalau somo moja!"); return; }
  if (db) await db.from("academic_exams").insert([{ exam_scope: "Internal", exam_type: type, exam_year: yr, class_level: cls, title, subjects_json: subs, score_sheet_open: true }]);
  await syncTaalumaBase(); renderTaalumaExams("Mtihani umefunguliwa na walimu wamepata Score Sheet!");
}

async function toggleExamOpen(id, val) {
  if (db) await db.from("academic_exams").update({ score_sheet_open: val }).eq("id", id);
  await syncTaalumaBase(); renderTaalumaExams(val ? "Walimu wameruhusiwa kuingiza alama!" : "Score Sheet zimefungwa!");
}

async function reviewScoreSheet(id, st) {
  if (db) await db.from("exam_scores").update({ sheet_status: st }).eq("id", id);
  await syncTaalumaBase(); renderTaalumaExams(`Score sheet imepewa hali ya: ${st}!`);
}

async function deleteAcademicExam(id) {
  if (db) { await db.from("exam_scores").delete().eq("exam_id", id); await db.from("academic_exams").delete().eq("id", id); }
  await syncTaalumaBase(); renderTaalumaExams("Mtihani umefutwa!");
}
function saveNationalExam(e) {
  e.preventDefault();
  const type = $("natType").value, yr = parseInt($("natYr").value) || 2026, lnk = $("natLnk").value.trim();
  const cls = type === "FTNA" ? "Form II" : "Form IV", f = $("natFile").files[0];
  if (!lnk && !f) { alert("Weka Link au pakia faili!"); return; }
  if (f && f.size > 1048576) { alert("Faili lisizidi 1 MB!"); return; }
  const doIns = async (fn, fd) => {
    if (db) await db.from("academic_exams").insert([{ exam_scope: "National", exam_type: type, exam_year: yr, class_level: cls, title: `${type} NATIONAL RESULTS`, necta_link: lnk, necta_file_name: fn, necta_file_data: fd }]);
    await syncTaalumaBase(); renderTaalumaExams("Matokeo ya Taifa yamehifadhiwa!");
  };
  if (f) { const r = new FileReader(); r.onload = ev => doIns(f.name, ev.target.result); r.readAsDataURL(f); }
  else doIns("", "");
}

/* UNGANISHA SCORE SHEETS NDANI YA KADI YA CLASS TEACHER KWA WALIMU */
const _origStaffSubT2 = renderStaffSubPage;
renderStaffSubPage = async function (toast) {
  await _origStaffSubT2(toast);
  if (staffSubView && staffSubView.type === "class_teacher") {
    const slot = $("ctScoreEntrySlot"); if (!slot) return;
    if (activeTeacherSheet) { renderTeacherScoreSheetForm(slot, toast); return; }

    const mySubs = subjectAssignments.filter(a => a.staff_id === currentStaffObj?.id && a.status === "Approved");
    const openCards = [];
    academicExams.filter(ex => ex.exam_scope === "Internal" && ex.score_sheet_open).forEach(ex => {
      mySubs.filter(a => a.class_level === ex.class_level && (ex.subjects_json || []).includes(a.subject_name)).forEach(a => {
        const sh = examScoresList.find(s => s.exam_id === ex.id && s.subject_name === a.subject_name);
        const st = sh ? sh.sheet_status : "Not Started";
        const note = st === "Confirmed" ? `<div class="toast-msg" style="margin:6px 0 0;">✅ Your score sheet (${esc(ex.class_level)}, ${esc(a.subject_name)}) has been received by Academic Master!</div>`
                   : st === "Retrieved" ? `<div class="login-error" style="display:block;margin:6px 0 0;">↩️ Returned by Academic Master — tafadhali rekebisha alama!</div>` : "";
        openCards.push(`
          <div class="tod-card" style="border-left:4px solid var(--p);">
            <div style="display:flex;justify-content:space-between;"><strong>${esc(a.subject_name)} (${esc(ex.class_level)})</strong><span class="status-chip ${st==='Confirmed'?'chip-green':st==='Retrieved'?'chip-red':'chip-blue'}">${esc(st)}</span></div>
            <div style="font-size:.74rem;color:var(--m);">${esc(ex.title)}</div>${note}
            <div style="display:flex;gap:6px;margin-top:8px;">
              <button class="pill-btn active" onclick="activeTeacherSheet={examId:${ex.id},classLevel:'${esc(ex.class_level)}',subjectName:'${esc(a.subject_name)}'};renderStaffSubPage();">📝 Jaza / Hariri Score Sheet</button>
              ${sh ? `<button class="pill-btn" onclick="exportScoreSheetDoc(${ex.id},'${esc(a.subject_name)}','pdf')">📄 PDF</button>` : ""}
            </div>
          </div>`);
      });
    });

    slot.innerHTML = `<p class="section-heading" style="margin-top:12px;">📝 Score Sheets Zako Zilizo Wazi</p>${openCards.join("") || `<p style="font-size:.8rem;color:var(--m);">Hakuna Score Sheet iliyofunguliwa kwa masomo yako sasa.</p>`}`;
  }
};

function renderTeacherScoreSheetForm(slot, toast) {
  const { examId, classLevel, subjectName } = activeTeacherSheet;
  const ex = academicExams.find(x => x.id === examId);
  const sh = examScoresList.find(s => s.exam_id === examId && s.subject_name === subjectName);
  const savedMap = sh?.scores_json || {};
  const stds = studentList.filter(s => s.form === classLevel && (s.accountStatus || "Active") === "Active").sort((a, b) => a.name.localeCompare(b.name));
  const locked = sh && sh.sheet_status === "Confirmed";

  const rows = stds.map((st, i) => {
    const val = savedMap[st.admissionNo] !== undefined ? savedMap[st.admissionNo] : "";
    return `<tr>
      <td>${esc(st.admissionNo || String(i + 1).padStart(4, "0"))}</td>
      <td style="text-align:left;font-weight:700;">${esc(st.name.toUpperCase())}</td>
      <td>${sexLetter(st.gender)}</td>
      <td><input data-adm="${esc(st.admissionNo)}" class="sc-inp" value="${esc(val)}" ${locked ? "disabled" : ""} placeholder="0-100 / X" style="width:68px;padding:4px;text-align:center;" /></td>
    </tr>`;
  }).join("");

  slot.innerHTML = `
    <div style="background:#f8fafc;border:1px solid var(--b);border-radius:14px;padding:12px;margin-top:10px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <button class="pill-btn" onclick="activeTeacherSheet=null;renderStaffSubPage();">← Rudi</button>
        <div style="display:flex;gap:5px;">
          <button class="pill-btn active" onclick="exportScoreSheetDoc(${examId},'${esc(subjectName)}','pdf')">📄 PDF</button>
          <button class="pill-btn teal-active" onclick="exportScoreSheetDoc(${examId},'${esc(subjectName)}','word')">📝 Word</button>
        </div>
      </div>
      ${toast ? `<div class="toast-msg">${esc(toast)}</div>` : ""}
      <div style="text-align:center;font-size:.76rem;line-height:1.45;margin-bottom:8px;border-bottom:2px solid var(--p);padding-bottom:6px;">
        <b>PRIME MINISTER'S OFFICE</b><br><b>REGIONAL ADMINISTRATION AND LOCAL GOVERNMENT</b><br>
        <b style="color:var(--p);">${esc(schoolSettings.name.toUpperCase())}</b><br>
        <b>${esc(classLevel.toUpperCase())} • INDIVIDUAL SUBJECT ATTENDANCE LIST</b><br>
        SUBJECT NAME: <b style="color:var(--a);">${esc(subjectName.toUpperCase())}</b> (${esc(ex?.title || "")})
      </div>
      <div class="table-scroll"><table class="data-table" border="1" style="text-align:center;"><thead><tr><th>C/NO</th><th style="text-align:left;">STUDENT NAME</th><th>SEX</th><th>SCORE (0-100 / X)</th></tr></thead><tbody>${rows}</tbody></table></div>
      ${!locked ? `<div class="two-col-row" style="margin-top:10px;margin-bottom:0;">
        <button class="btn-action" style="background:var(--p);" onclick="saveTeacherScores('Draft')">💾 Save Draft</button>
        <button class="btn-action" style="background:var(--a);" onclick="saveTeacherScores('Submitted')">📤 Submit Kwa Mtaaluma</button>
      </div>` : `<div class="toast-msg" style="margin-top:10px;">✅ Imeshapokelewa na Mtaaluma (Confirmed).</div>`}
    </div>`;
}

async function saveTeacherScores(status) {
  const { examId, classLevel, subjectName } = activeTeacherSheet;
  const map = {}; let errMsg = "";
  document.querySelectorAll(".sc-inp").forEach(inp => {
    const raw = inp.value.trim().toUpperCase();
    if (raw !== "") {
      if (raw !== "X" && (isNaN(Number(raw)) || Number(raw) < 0 || Number(raw) > 100)) errMsg = "Alama lazima ziwe kati ya 0–100 au 'X'!";
      map[inp.getAttribute("data-adm")] = raw;
    }
  });
  if (errMsg) { alert(errMsg); return; }
  if (db) {
    await db.from("exam_scores").upsert([{
      exam_id: examId, class_level: classLevel, subject_name: subjectName,
      staff_id: currentStaffObj.id, teacher_name: currentStaffObj.name, scores_json: map, sheet_status: status
    }], { onConflict: "exam_id,subject_name" });
    await syncTaalumaBase();
  }
  renderStaffSubPage(status === "Draft" ? "💾 Alama zimehifadhiwa (Draft)!" : "📤 Score Sheet imetumwa kwa Mtaaluma!");
}

function exportScoreSheetDoc(examId, subjectName, fmt) {
  const ex = academicExams.find(x => x.id === examId); if (!ex) return;
  const sh = examScoresList.find(s => s.exam_id === examId && s.subject_name === subjectName);
  const map = sh?.scores_json || {};
  const stds = studentList.filter(s => s.form === ex.class_level && (s.accountStatus || "Active") === "Active").sort((a, b) => a.name.localeCompare(b.name));

  if (fmt === "word") {
    const rows = stds.map((st, i) => `<tr><td>${esc(st.admissionNo || String(i + 1))}</td><td style="text-align:left;">${esc(st.name.toUpperCase())}</td><td>${sexLetter(st.gender)}</td><td>${esc(map[st.admissionNo] ?? "")}</td></tr>`).join("");
    downloadWordDoc(`ScoreSheet_${ex.class_level}_${subjectName}.doc`, `<div style="text-align:center;"><b>PRIME MINISTER'S OFFICE</b><br><b>REGIONAL ADMINISTRATION AND LOCAL GOVERNMENT</b><br><b>${esc(schoolSettings.name.toUpperCase())}</b><br><b>${esc(ex.class_level.toUpperCase())} - INDIVIDUAL SUBJECT ATTENDANCE LIST</b><br><b>SUBJECT NAME: ${esc(subjectName.toUpperCase())}</b></div><table><thead><tr><th>C/NO</th><th>STUDENT NAME</th><th>SEX</th><th>SCORE</th></tr></thead><tbody>${rows}</tbody></table>`);
    return;
  }
  if (!(window.jspdf && window.jspdf.jsPDF)) { alert("Fungua kwenye Chrome (https://) kupakua PDF!"); return; }
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const L = 14, W = 182; let y = 14;
  const hdr = () => {
    doc.setFontSize(10); doc.setFont(undefined, "bold");
    doc.text("PRIME MINISTER'S OFFICE", 105, y, { align: "center" }); y += 5;
    doc.text("REGIONAL ADMINISTRATION AND LOCAL GOVERNMENT", 105, y, { align: "center" }); y += 5;
    doc.setFontSize(12); doc.text(String(schoolSettings.name).toUpperCase(), 105, y, { align: "center" }); y += 5;
    doc.setFontSize(10); doc.text(`${ex.class_level.toUpperCase()} — INDIVIDUAL SUBJECT ATTENDANCE LIST`, 105, y, { align: "center" }); y += 6;
    doc.text(`SUBJECT NAME: ${subjectName.toUpperCase()}`, L, y); y += 4;
    doc.setFillColor(226, 232, 240); doc.rect(L, y, W, 7, "F");
    const cols = [34, 98, 20, 30];
    ["C/NO", "STUDENT NAME", "SEX", "SCORE"].forEach((h, i) => {
      const cx = L + cols.slice(0, i).reduce((a, b) => a + b, 0);
      doc.rect(cx, y, cols[i], 7); doc.text(h, cx + cols[i] / 2, y + 4.8, { align: "center" });
    });
    y += 7;
  };
  hdr();
  const cols = [34, 98, 20, 30]; doc.setFont(undefined, "normal"); doc.setFontSize(9);
  stds.forEach((st, i) => {
    if (y > 276) { doc.addPage(); y = 14; hdr(); doc.setFont(undefined, "normal"); doc.setFontSize(9); }
    const vals = [st.admissionNo || String(i + 1), st.name.toUpperCase(), sexLetter(st.gender), String(map[st.admissionNo] ?? "")];
    vals.forEach((v, ci) => {
      const cx = L + cols.slice(0, ci).reduce((a, b) => a + b, 0);
      doc.rect(cx, y, cols[ci], 6.5);
      doc.text(v, ci === 1 ? cx + 2 : cx + cols[ci] / 2, y + 4.5, ci === 1 ? {} : { align: "center" });
    });
    y += 6.5;
  });
  saveJsPdfMobile(doc, `ScoreSheet_${ex.class_level}_${subjectName}.pdf`);
}
