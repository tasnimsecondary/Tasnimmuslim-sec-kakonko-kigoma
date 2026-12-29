/* === MEGA V5: TZ ATTENDANCE REGISTER, CLASS PROMOTION, SECOND MASTER REG, HIDE/UNHIDE & PARENT REPORT === */
let classRegisters = [], regCls = "Form I", regYr = new Date().getFullYear(), regMo = new Date().getMonth() + 1;
let regDayPick = new Date().getDate(), regBackMode = "mkuu", expandedPermStaff = null;

async function syncRegistersDb() {
  if (!db) return;
  try {
    const { data, error } = await db.from("class_attendance_registers").select("*").order("id", { ascending: false });
    if (!error && data) classRegisters = data;
  } catch {}
}

function downloadTtById(id) {
  const t = schoolTimetables.find(x => x.id === id);
  if (t && t.file_data) downloadDataUrl(t.file_data, t.file_name);
}

function daysInMonth(yr, mo) { return new Date(yr, mo, 0).getDate(); }
const MONTH_NAMES_SW = ["Januari", "Februari", "Machi", "Aprili", "Mei", "Juni", "Julai", "Agosti", "Septemba", "Oktoba", "Novemba", "Desemba"];

function getOrderedClassStudents(cls) {
  const act = studentList.filter(s => s.form === cls && (s.accountStatus || "Active") === "Active");
  const boys = act.filter(s => sexLetter(s.gender) === "M").sort((a, b) => a.name.localeCompare(b.name));
  const girls = act.filter(s => sexLetter(s.gender) === "F").sort((a, b) => a.name.localeCompare(b.name));
  return { boys, girls, all: [...boys, ...girls] };
}

function computeRegisterStats(allStds, recMap, maxDays) {
  let bJ = 0, gJ = 0, markedDays = 0;
  for (let d = 1; d <= maxDays; d++) {
    const dayObj = recMap[String(d)];
    if (dayObj && Object.keys(dayObj).length > 0) markedDays++;
  }
  allStds.forEach(st => {
    const isBoy = sexLetter(st.gender) === "M";
    for (let d = 1; d <= maxDays; d++) {
      if (recMap[String(d)]?.[st.admissionNo] === "J") { isBoy ? bJ++ : gJ++; }
    }
  });
  const totJ = bJ + gJ;
  const avg = markedDays > 0 ? (totJ / markedDays).toFixed(1) : "0.0";
  const pct = (markedDays > 0 && allStds.length > 0) ? ((totJ / (allStds.length * markedDays)) * 100).toFixed(1) + "%" : "0.0%";
  return { bJ, gJ, totJ, markedDays, avg, pct };
}

function renderTzRegisterView(toast) {
  const sup = classSupervisors.find(c => c.class_level === regCls);
  const classmaster = sup?.teacher_name || "Hajateuliwa";
  const isMyClass = role === "staff" && sup?.staff_id === currentStaffObj?.id;
  const isReviewer = role === "mkuu" || (role === "staff" && isSecondMaster());
  const maxD = daysInMonth(regYr, regMo);
  if (regDayPick > maxD) regDayPick = maxD;

  const regRow = classRegisters.find(r => r.class_level === regCls && Number(r.att_year) === Number(regYr) && Number(r.att_month) === Number(regMo)) || {
    records_json: {}, reg_status: "Draft", review_comment: "", reviewed_by: ""
  };
  const recMap = regRow.records_json || {};
  const { boys, girls, all } = getOrderedClassStudents(regCls);
  const st = computeRegisterStats(all, recMap, maxD);
  const canEdit = isMyClass && regRow.reg_status !== "Confirmed";

  const backJs = regBackMode === "mkuu" ? "showLoader4s(()=>renderMkuuHome())"
               : regBackMode === "taaluma" ? "taalumaSub='home';renderTaalumaPortal();"
               : regBackMode === "sec" ? "renderTodProMain()"
               : regBackMode === "tod" ? "renderTodProMain()"
               : "staffSubView=null;renderStaffPortal();";

  const clsOpts = ["Form I", "Form II", "Form III", "Form IV"].map(c => `<option ${regCls === c ? "selected" : ""}>${c}</option>`).join("");
  const moOpts = MONTH_NAMES_SW.map((m, i) => `<option value="${i + 1}" ${regMo === i + 1 ? "selected" : ""}>${m}</option>`).join("");
  const yrOpts = [2027, 2026, 2025, 2024].map(y => `<option value="${y}" ${regYr === y ? "selected" : ""}>${y}</option>`).join("");
  const dayOpts = Array.from({ length: maxD }, (_, i) => `<option value="${i + 1}" ${regDayPick === i + 1 ? "selected" : ""}>Siku ${i + 1}</option>`).join("");

  const dailyRows = all.length ? all.map((s, idx) => {
    const val = recMap[String(regDayPick)]?.[s.admissionNo] || "";
    const sx = sexLetter(s.gender);
    return `
      <div class="list-item-row" style="border-left:4px solid ${sx === 'M' ? '#2563eb' : '#d97706'};padding:8px 10px;">
        <div><b>${idx + 1}. ${esc(s.name)}</b> <small>(${sx})</small></div>
        ${canEdit ? `
          <div style="display:flex;gap:4px;">
            <button type="button" class="pill-btn ${val === 'J' ? 'teal-active' : ''}" style="padding:4px 10px;" onclick="markTzDay('${esc(s.admissionNo)}','J')">J</button>
            <button type="button" class="pill-btn ${val === 'A' ? 'active' : ''}" style="padding:4px 10px;${val === 'A' ? 'background:var(--d);border-color:var(--d);' : ''}" onclick="markTzDay('${esc(s.admissionNo)}','A')">A</button>
          </div>` : `<span class="status-chip ${val === 'J' ? 'chip-green' : val === 'A' ? 'chip-red' : 'chip-yellow'}">${val || "-"}</span>`}
      </div>`;
  }).join("") : `<p style="font-size:.82rem;color:var(--m);text-align:center;">Hakuna wanafunzi Active katika ${regCls}.</p>`;

  const dayHdrs = Array.from({ length: maxD }, (_, i) => `<th colspan="2">${i + 1}</th>`).join("");
  const jaHdrs = Array.from({ length: maxD }, () => `<th>J</th><th>A</th>`).join("");
  const matRows = all.map((s, idx) => {
    const cells = Array.from({ length: maxD }, (_, i) => {
      const v = recMap[String(i + 1)]?.[s.admissionNo] || "";
      return `<td>${v === 'J' ? '✓' : ''}</td><td>${v === 'A' ? '✗' : ''}</td>`;
    }).join("");
    return `<tr><td>${idx + 1}</td><td style="text-align:left;white-space:nowrap;">${esc(s.name)}</td><td>${sexLetter(s.gender)}</td>${cells}</tr>`;
  }).join("");

  const reviewBox = isReviewer && regRow.id ? `
    <div class="tod-card" style="border-left:4px solid var(--p);margin-top:10px;">
      <strong>🛡️ Maoni &amp; Uthibitisho (Head / Second Master)</strong>
      <textarea id="regRevCom" class="form-textarea" rows="2" style="margin:6px 0;" placeholder="Maoni kwa Classmaster...">${esc(regRow.review_comment || "")}</textarea>
      <div class="two-col-row" style="margin:0;">
        <button class="btn-action" style="background:var(--s);" onclick="reviewTzRegister(${regRow.id},'Confirmed')">✓ Confirm</button>
        <button class="btn-action" style="background:var(--d);" onclick="reviewTzRegister(${regRow.id},'Rejected')">✗ Reject</button>
      </div>
    </div>` : "";

  $("portalDynamicContent").innerHTML = `
    <div class="subview-card">
      <div class="subview-header"><h2 class="subview-title">📒 TZ Attendance Register</h2><button class="subview-back-btn" onclick="${backJs}">← Rudi</button></div>
      ${toast ? `<div class="toast-msg">${esc(toast)}</div>` : ""}
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin-bottom:10px;">
        <select class="form-select" style="margin:0;" ${isMyClass && role === "staff" && !isSecondMaster() ? "disabled" : ""} onchange="regCls=this.value;renderTzRegisterView();">${clsOpts}</select>
        <select class="form-select" style="margin:0;" onchange="regMo=Number(this.value);renderTzRegisterView();">${moOpts}</select>
        <select class="form-select" style="margin:0;" onchange="regYr=Number(this.value);renderTzRegisterView();">${yrOpts}</select>
      </div>
      <div class="info-box-item">
        <b>${esc(regCls)} • ${MONTH_NAMES_SW[regMo - 1]} ${regYr}</b> <span class="status-chip ${regRow.reg_status==='Confirmed'?'chip-green':regRow.reg_status==='Rejected'?'chip-red':'chip-yellow'}">${esc(regRow.reg_status)}</span><br>
        Classmaster: <b>${esc(classmaster)}</b> | Jumla: <b>${all.length}</b> (Wavulana: <b>${boys.length}</b> | Wasichana: <b>${girls.length}</b>)
        ${regRow.review_comment ? `<br><b style="color:var(--a);">💬 Maoni (${esc(regRow.reviewed_by)}): ${esc(regRow.review_comment)}</b>` : ""}
      </div>
      ${canEdit ? `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:8px;">
          <select class="form-select" style="margin:0;flex:1;" onchange="regDayPick=Number(this.value);renderTzRegisterView();">${dayOpts}</select>
          <button type="button" class="pill-btn teal-active" onclick="markAllTzDay('J')">✓ Wote J</button>
          <button type="button" class="pill-btn" onclick="saveTzRegister('Draft')">💾 Save</button>
        </div>` : `<div style="margin-bottom:8px;"><select class="form-select" style="margin:0;" onchange="regDayPick=Number(this.value);renderTzRegisterView();">${dayOpts}</select></div>`}
      ${dailyRows}
      ${canEdit ? `<button class="btn-action" style="background:var(--a);margin-top:8px;" onclick="saveTzRegister('Submitted')">📤 Submit Register (Taaluma, QA, TOD, Second &amp; Mkuu)</button>` : ""}
      ${reviewBox}
      <p class="section-heading" style="margin-top:14px;">Muhtasari wa Mwezi (${MONTH_NAMES_SW[regMo - 1]})</p>
      <div class="tod-card">
        <div class="tod-row"><span>JUMLA YA MAHUDHURIO YA WAVULANA:</span><b>${st.bJ}</b></div>
        <div class="tod-row"><span>JUMLA YA MAHUDHURIO YA WASICHANA:</span><b>${st.gJ}</b></div>
        <div class="tod-row"><span>TOTAL:</span><b>${st.totJ}</b></div>
        <div class="tod-row"><span>WASTANI WA MAHUDHURIO:</span><b>${st.avg}</b></div>
        <div class="tod-row"><span>% YA MAHUDHURIO:</span><b>${st.pct}</b></div>
        <div style="font-size:.76rem;color:var(--m);margin-top:6px;">Prepared by: <b>${esc(classmaster)}</b> • ${esc(regCls)} classmaster</div>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;">
        <button class="pill-btn active" onclick="exportTzRegisterPdf(false)">📄 PDF Mwezi Huu (A4 Landscape)</button>
        <button class="pill-btn" style="background:#7c3aed;color:#fff;" onclick="exportTzRegisterPdf(true)">📚 PDF Miezi Yote 12</button>
        <button class="pill-btn teal-active" onclick="exportTzRegisterCsv()">📥 Excel (CSV)</button>
      </div>
      <div class="table-scroll"><table class="data-table" border="1" style="font-size:.66rem;text-align:center;">
        <thead><tr><th rowspan="2">SN</th><th rowspan="2">NAME</th><th rowspan="2">SEX</th>${dayHdrs}</tr><tr>${jaHdrs}</tr></thead>
        <tbody>${matRows}</tbody>
      </table></div>
    </div>`;
}
let _tempRegRecs = {};
function getOrInitTempReg() {
  const key = `${regCls}_${regYr}_${regMo}`;
  if (!_tempRegRecs[key]) {
    const existing = classRegisters.find(r => r.class_level === regCls && Number(r.att_year) === Number(regYr) && Number(r.att_month) === Number(regMo));
    _tempRegRecs[key] = existing ? JSON.parse(JSON.stringify(existing.records_json || {})) : {};
  }
  return _tempRegRecs[key];
}

function markTzDay(adm, val) {
  const rec = getOrInitTempReg(), dk = String(regDayPick);
  if (!rec[dk]) rec[dk] = {};
  rec[dk][adm] = val;
  const ex = classRegisters.find(r => r.class_level === regCls && Number(r.att_year) === Number(regYr) && Number(r.att_month) === Number(regMo));
  if (ex) ex.records_json = rec;
  else classRegisters.push({ class_level: regCls, att_year: regYr, att_month: regMo, records_json: rec, reg_status: "Draft" });
  renderTzRegisterView();
}

function markAllTzDay(val) {
  const { all } = getOrderedClassStudents(regCls), rec = getOrInitTempReg(), dk = String(regDayPick);
  if (!rec[dk]) rec[dk] = {};
  all.forEach(s => { rec[dk][s.admissionNo] = val; });
  const ex = classRegisters.find(r => r.class_level === regCls && Number(r.att_year) === Number(regYr) && Number(r.att_month) === Number(regMo));
  if (ex) ex.records_json = rec;
  else classRegisters.push({ class_level: regCls, att_year: regYr, att_month: regMo, records_json: rec, reg_status: "Draft" });
  renderTzRegisterView();
}

async function saveTzRegister(status) {
  const sup = classSupervisors.find(c => c.class_level === regCls);
  const rec = getOrInitTempReg();
  const payload = {
    class_level: regCls, att_year: regYr, att_month: regMo,
    teacher_id: sup?.staff_id || currentStaffObj?.id || "",
    teacher_name: sup?.teacher_name || currentStaffObj?.name || "",
    records_json: rec, reg_status: status, updated_at: new Date().toISOString()
  };
  if (db) {
    await db.from("class_attendance_registers").upsert([payload], { onConflict: "class_level,att_year,att_month" });
    await syncRegistersDb();
  }
  renderTzRegisterView(status === "Submitted" ? "📤 Register imewasilishwa (Taaluma, QA, TOD, Second & Mkuu)!" : "💾 Register imehifadhiwa!");
}

async function reviewTzRegister(id, st) {
  const com = $("regRevCom")?.value.trim() || "";
  const by = role === "mkuu" ? "Headmaster" : `Second Master (${currentStaffObj?.name || ""})`;
  if (db) {
    await db.from("class_attendance_registers").update({ reg_status: st, review_comment: com, reviewed_by: by }).eq("id", id);
    await syncRegistersDb();
  }
  renderTzRegisterView(`Register imepewa hali ya: ${st}!`);
}

function drawRegisterPageOnPdf(doc, cls, yr, mo) {
  const maxD = daysInMonth(yr, mo), sup = classSupervisors.find(c => c.class_level === cls);
  const cm = sup?.teacher_name || "Hajateuliwa";
  const regRow = classRegisters.find(r => r.class_level === cls && Number(r.att_year) === Number(yr) && Number(r.att_month) === Number(mo));
  const recMap = regRow?.records_json || {};
  const { boys, girls, all } = getOrderedClassStudents(cls);
  const st = computeRegisterStats(all, recMap, maxD);

  const L = 10, W = 277; let y = 11;
  doc.setFontSize(12); doc.setFont(undefined, "bold");
  doc.text(`${String(schoolSettings.name).toUpperCase()} — ${cls.toUpperCase()}-${yr} ATTENDANCE REGISTER`, 148.5, y, { align: "center" }); y += 5;
  doc.setFontSize(8.5); doc.setFont(undefined, "normal");
  doc.text(`MWEZI: ${MONTH_NAMES_SW[mo - 1].toUpperCase()} ${yr}  |  CLASSMASTER: ${cm}  |  WANAFUNZI: ${all.length} (WAVULANA: ${boys.length}, WASICHANA: ${girls.length})`, 148.5, y, { align: "center" }); y += 4;

  const fixedW = 55, dayW = (W - fixedW) / maxD, jaW = dayW / 2;
  doc.setFontSize(6); doc.setFont(undefined, "bold");
  doc.setFillColor(226, 232, 240); doc.rect(L, y, W, 8, "F");
  doc.rect(L, y, 7, 8); doc.text("SN", L + 3.5, y + 5, { align: "center" });
  doc.rect(L + 7, y, 41, 8); doc.text("NAME", L + 9, y + 5);
  doc.rect(L + 48, y, 7, 8); doc.text("SEX", L + 51.5, y + 5, { align: "center" });
  for (let d = 1; d <= maxD; d++) {
    const dx = L + fixedW + (d - 1) * dayW;
    doc.rect(dx, y, dayW, 4); doc.text(String(d), dx + dayW / 2, y + 3, { align: "center" });
    doc.rect(dx, y + 4, jaW, 4); doc.text("J", dx + jaW / 2, y + 7, { align: "center" });
    doc.rect(dx + jaW, y + 4, jaW, 4); doc.text("A", dx + jaW + jaW / 2, y + 7, { align: "center" });
  }
  y += 8;

  doc.setFont(undefined, "normal"); doc.setFontSize(5.8);
  all.forEach((s, i) => {
    if (y > 184) { doc.addPage(); y = 12; }
    doc.rect(L, y, 7, 4.4); doc.text(String(i + 1), L + 3.5, y + 3.2, { align: "center" });
    doc.rect(L + 7, y, 41, 4.4); doc.text(s.name.slice(0, 26).toUpperCase(), L + 8, y + 3.2);
    doc.rect(L + 48, y, 7, 4.4); doc.text(sexLetter(s.gender), L + 51.5, y + 3.2, { align: "center" });
    for (let d = 1; d <= maxD; d++) {
      const dx = L + fixedW + (d - 1) * dayW, v = recMap[String(d)]?.[s.admissionNo] || "";
      doc.rect(dx, y, jaW, 4.4); if (v === "J") doc.text("J", dx + jaW / 2, y + 3.2, { align: "center" });
      doc.rect(dx + jaW, y, jaW, 4.4); if (v === "A") doc.text("A", dx + jaW + jaW / 2, y + 3.2, { align: "center" });
    }
    y += 4.4;
  });

  if (y > 182) { doc.addPage(); y = 14; }
  y += 3; doc.setFontSize(7.5); doc.setFont(undefined, "bold");
  doc.text(`JUMLA WAVULANA (J): ${st.bJ}   |   JUMLA WASICHANA (J): ${st.gJ}   |   TOTAL: ${st.totJ}   |   WASTANI: ${st.avg}   |   % MAHUDHURIO: ${st.pct}`, L, y); y += 5;
  doc.text(`Prepared by: ${cm}   (${cls} classmaster)   |   Status: ${regRow?.reg_status || "Draft"} ${regRow?.review_comment ? "| Comment: " + regRow.review_comment : ""}`, L, y);
}

function exportTzRegisterPdf(all12) {
  if (!(window.jspdf && window.jspdf.jsPDF)) { alert("Fungua kwenye Chrome (https://) kupakua PDF!"); return; }
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  if (all12) {
    for (let m = 1; m <= 12; m++) { if (m > 1) doc.addPage(); drawRegisterPageOnPdf(doc, regCls, regYr, m); }
    saveJsPdfMobile(doc, `Register_${regCls}_${regYr}_All12Months.pdf`);
  } else {
    drawRegisterPageOnPdf(doc, regCls, regYr, regMo);
    saveJsPdfMobile(doc, `Register_${regCls}_${MONTH_NAMES_SW[regMo - 1]}_${regYr}.pdf`);
  }
}

function exportTzRegisterCsv() {
  const maxD = daysInMonth(regYr, regMo), { all } = getOrderedClassStudents(regCls);
  const regRow = classRegisters.find(r => r.class_level === regCls && Number(r.att_year) === Number(regYr) && Number(r.att_month) === Number(regMo));
  const recMap = regRow?.records_json || {};
  const hdr = ["SN", "NAME", "SEX"];
  for (let d = 1; d <= maxD; d++) { hdr.push(`D${d}_J`, `D${d}_A`); }
  const rows = [hdr];
  all.forEach((s, i) => {
    const rw = [i + 1, s.name.toUpperCase(), sexLetter(s.gender)];
    for (let d = 1; d <= maxD; d++) { const v = recMap[String(d)]?.[s.admissionNo] || ""; rw.push(v === "J" ? "J" : "", v === "A" ? "A" : ""); }
    rows.push(rw);
  });
  downloadCsv(`Register_${regCls}_${MONTH_NAMES_SW[regMo - 1]}_${regYr}.csv`, rows);
}
