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
/* === UNGANISHA REGISTER, SECOND MASTER STUDENT REG, PROMOTION, RUHUSA KWA MAJINA, HIDE/SHOW & MZAZI === */

/* 1. Unganisha TZ Register kwa Mkuu (Class Attendance) & Kujenga Hide/Show Helper */
const _origOpenMkuuV5 = openMkuuModule;
openMkuuModule = async function (m) {
  if (m === "attendance") {
    mkuuSub = m; $("portalHeroCard").style.display = "none";
    await Promise.all([syncTaalumaBase(), syncStudentsDb(), syncRegistersDb()]);
    regBackMode = "mkuu"; renderTzRegisterView();
    window.scrollTo({ top: 0, behavior: "smooth" }); return;
  }
  return _origOpenMkuuV5(m);
};

/* 2. Second Master apate Student Registration & TZ Register + T.O.D apate TZ Register */
const _origTodV5 = renderTodProMain;
renderTodProMain = function (toast) {
  _origTodV5(toast);
  const box = $("portalDynamicContent"); if (!box) return;
  const isTod = role === "staff" && currentStaffObj && schoolSettings.currentTodId === currentStaffObj.id;
  if (role === "staff" && isSecondMaster()) {
    const ext = $("secMExtras");
    if (ext && !$("secRegBtn")) {
      ext.insertAdjacentHTML("beforeend", `
        <button id="secRegBtn" class="pill-btn" style="background:#059669;color:#fff;" onclick="openSecMasterStdReg()">🎒 Student Registration</button>
        <button class="pill-btn" style="background:#0f2942;color:#fff;" onclick="regBackMode='sec';syncRegistersDb().then(()=>renderTzRegisterView())">📒 Class Registers</button>`);
    }
  } else if (isTod) {
    const hdr = box.querySelector(".subview-header");
    if (hdr && !$("todRegBtn")) {
      hdr.insertAdjacentHTML("afterend", `<div style="margin-bottom:8px;"><button id="todRegBtn" class="pill-btn active" onclick="regBackMode='tod';syncRegistersDb().then(()=>renderTzRegisterView())">📒 Tazama Class Registers</button></div>`);
    }
  }
};

async function openSecMasterStdReg() {
  await Promise.all([syncStudentsDb(), syncFinanceDb()]);
  renderUsajili();
  const bk = $("portalDynamicContent")?.querySelector(".subview-back-btn");
  if (bk) bk.setAttribute("onclick", "renderTodProMain()");
}

/* 3. Taaluma, Class Teacher & Quality Assurer Registers + Fix Timetable Download */
const _origTaalumaV5 = renderTaalumaPortal;
renderTaalumaPortal = async function (toast) {
  await _origTaalumaV5(toast);
  if (taalumaSub === "home") {
    const grid = $("portalDynamicContent")?.querySelector(".dashboard-grid");
    if (grid && !$("tRegTile")) {
      grid.insertAdjacentHTML("beforeend", `<div id="tRegTile" class="dash-tile" onclick="regBackMode='taaluma';syncRegistersDb().then(()=>renderTzRegisterView())"><span class="tile-badge">TZ Reg</span><div class="dash-tile-icon" style="background:#059669;">📒</div><h4>Class Registers</h4><p>Daftari la Mahudhurio</p></div>`);
    }
  }
};

const _origStaffSubV5 = renderStaffSubPage;
renderStaffSubPage = async function (toast) {
  await _origStaffSubV5(toast);
  if (staffSubView && staffSubView.type === "class_teacher") {
    await syncRegistersDb();
    const mySup = classSupervisors.filter(c => c.staff_id === currentStaffObj?.id).map(c => c.class_level);
    const slot = $("ctScoreEntrySlot");
    if (mySup.length && slot && !$("ctTzRegBtn")) {
      slot.insertAdjacentHTML("beforebegin", `<button id="ctTzRegBtn" class="btn-action" style="background:#059669;margin-top:10px;" onclick="regCls='${esc(mySup[0])}';regBackMode='ct';renderTzRegisterView();">📒 Jaza TZ Attendance Register (${esc(mySup.join(", "))})</button>`);
    }
    /* Fix Timetable Download via ID */
    $("portalDynamicContent")?.querySelectorAll("button[onclick*='downloadDataUrl']").forEach(btn => {
      const m = btn.getAttribute("onclick").match(/,'([^']+)'\)/);
      if (m) {
        const tt = schoolTimetables.find(t => t.file_name === m[1]);
        if (tt) btn.setAttribute("onclick", `downloadTtById(${tt.id})`);
      }
    });
  }
  if (staffSubView && staffSubView.type === "dept" && staffSubView.name.toLowerCase().includes("quality assure")) {
    const card = $("portalDynamicContent")?.querySelector(".subview-card");
    if (card && !$("qaRegBtn")) {
      card.querySelector(".subview-header")?.insertAdjacentHTML("afterend", `<button id="qaRegBtn" class="btn-action" style="background:#059669;margin-bottom:10px;" onclick="regBackMode='staff';syncRegistersDb().then(()=>renderTzRegisterView())">📒 Kagua Class Attendance Registers</button>`);
    }
  }
};

/* 4. Ruhusa za Waalimu Zikiwa Zimepangwa Kwa Majina Yao + Historia Zake */
const _origMkuuAttV5 = renderMkuuStaffAtt;
renderMkuuStaffAtt = async function (toast) {
  await _origMkuuAttV5(toast);
  if (mkuuAttTab === "perm") {
    const box = $("portalDynamicContent")?.querySelector(".subview-card"); if (!box) return;
    box.querySelectorAll(".tod-card, p").forEach(el => el.remove());
    const byTeacher = {};
    staffAttList.forEach(r => {
      if (!byTeacher[r.staff_id]) byTeacher[r.staff_id] = { name: r.teacher_name, items: [] };
      byTeacher[r.staff_id].items.push(r);
    });
    const keys = Object.keys(byTeacher);
    if (!keys.length) { box.insertAdjacentHTML("beforeend", `<p style="font-size:.82rem;color:var(--m);">Hakuna maombi ya ruhusa bado.</p>`); return; }
    const html = keys.map(sid => {
      const grp = byTeacher[sid], pend = grp.items.filter(x => x.status === "Pending").length, open = expandedPermStaff === sid;
      const hist = grp.items.map(r => `
        <div style="border-top:1px dashed var(--b);padding-top:8px;margin-top:8px;">
          <div style="display:flex;justify-content:space-between;"><b>${esc(r.record_date)}</b><span class="status-chip ${r.status==='Approved'?'chip-green':r.status==='Rejected'?'chip-red':'chip-yellow'}">${esc(r.status)}</span></div>
          <div style="font-size:.78rem;margin:3px 0;">${esc(r.reason)}</div>
          ${r.head_comment ? `<div style="font-size:.75rem;color:var(--a);">💬 Maoni: ${esc(r.head_comment)}</div>` : ""}
          ${r.status === "Pending" ? `<textarea id="hc_${r.id}" class="form-textarea" rows="2" style="margin:6px 0;" placeholder="Maoni kwa mwalimu..."></textarea><div style="display:flex;gap:6px;"><button class="pill-btn teal-active" style="flex:1;" onclick="reviewPermWithComment(${r.id},'Approved')">✓ Idhinisha</button><button class="mini-del-btn" style="flex:1;" onclick="reviewPermWithComment(${r.id},'Rejected')">✗ Kataa</button></div>` : ""}
        </div>`).join("");
      return `
        <div class="tod-card" style="border-left:4px solid ${pend ? 'var(--g)' : 'var(--s)'};">
          <div style="display:flex;justify-content:space-between;align-items:center;cursor:pointer;" onclick="expandedPermStaff=expandedPermStaff==='${esc(sid)}'?'':'${esc(sid)}';renderMkuuStaffAtt();">
            <div><strong>👩‍🏫 ${esc(grp.name)}</strong><div style="font-size:.72rem;color:var(--m);">Jumla: ${grp.items.length} ${pend ? `• <b style="color:var(--d);">Pending: ${pend}</b>` : ''}</div></div>
            <span class="pill-btn">${open ? '▲ Funga' : '▼ Fungua Historia'}</span>
          </div>
          ${open ? hist : ""}
        </div>`;
    }).join("");
    box.insertAdjacentHTML("beforeend", html);
  }
};

/* 5. Class Promotion (Form I->II->III->IV->Graduated) + Hide/Unhide Lists */
function openClassPromotionModal() {
  $("infoBadge").textContent = "Class Promotion"; $("infoTitle").textContent = "📈 Pandisha Madarasa (Mwaka Mpya)";
  $("infoBody").innerHTML = `
    <div class="info-box-item">Wanafunzi wa <b>Form IV</b> watawekwa hali ya <b>Graduated (Alumni)</b> bila kufutwa ili waendelee kupata Statement zao, kisha wengine watapanda darasa!</div>
    <button class="btn-action" style="background:var(--a);margin-bottom:8px;" onclick="runClassPromotion('ALL')">🚀 Pandisha Madarasa Yote Kwa Pamoja</button>
    <div class="two-col-row">
      <button class="pill-btn" onclick="runClassPromotion('Form IV')">Form IV &rarr; Graduated</button>
      <button class="pill-btn" onclick="runClassPromotion('Form III')">Form III &rarr; Form IV</button>
      <button class="pill-btn" onclick="runClassPromotion('Form II')">Form II &rarr; Form III</button>
      <button class="pill-btn" onclick="runClassPromotion('Form I')">Form I &rarr; Form II</button>
    </div>`;
  $("infoModal").classList.add("active");
}

async function runClassPromotion(which) {
  if (!confirm(`Thibitisha kupandisha darasa (${which})?`)) return;
  closeInfo();
  const steps = which === "ALL" ? ["Form IV", "Form III", "Form II", "Form I"] : [which];
  const nextMap = { "Form III": "Form IV", "Form II": "Form III", "Form I": "Form II" };
  for (const fm of steps) {
    if (db) {
      if (fm === "Form IV") await db.from("students").update({ account_status: "Graduated" }).eq("form_level", "Form IV").eq("account_status", "Active");
      else await db.from("students").update({ form_level: nextMap[fm] }).eq("form_level", fm).eq("account_status", "Active");
    }
  }
  await addAuditLog("Class Promotion", `Madarasa yamepandishwa (${which})`, "Mwanzo wa mwaka mpya wa masomo");
  await syncStudentsDb();
  if (mkuuSub === "usajili") renderUsajili("🎉 Wanafunzi wamepandishwa darasa kikamilifu!");
  else if (taalumaSub === "classes") renderTaalumaClasses("🎉 Wanafunzi wamepandishwa darasa!");
}

function addHideListToggle(listSelector, btnLabel) {
  const card = $("portalDynamicContent")?.querySelector(".subview-card"); if (!card) return;
  const items = card.querySelectorAll(listSelector);
  if (items.length < 2 || card.querySelector(".hide-lst-btn")) return;
  const wrap = document.createElement("div"); wrap.id = "collapsibleListWrap";
  items[0].parentNode.insertBefore(wrap, items[0]);
  items.forEach(el => wrap.appendChild(el));
  wrap.insertAdjacentHTML("beforebegin", `<button type="button" class="pill-btn hide-lst-btn" style="width:100%;margin-bottom:8px;" onclick="const w=$('collapsibleListWrap');const h=w.style.display==='none';w.style.display=h?'block':'none';this.textContent=h?'👁️ Ficha ${btnLabel} (${items.length})':'👁️ Onyesha ${btnLabel} (${items.length})';">👁️ Ficha ${btnLabel} (${items.length})</button>`);
}

const _origUsajiliV5 = renderUsajili;
renderUsajili = function (toast) {
  _origUsajiliV5(toast);
  const card = $("portalDynamicContent")?.querySelector(".subview-card");
  if (card && !$("promoBtn")) {
    card.querySelector(".filter-pills")?.insertAdjacentHTML("beforebegin", `<button id="promoBtn" type="button" class="pill-btn teal-active" style="width:100%;margin-bottom:8px;" onclick="openClassPromotionModal()">📈 Pandisha Madarasa (Promote Class)</button>`);
  }
  addHideListToggle(".tod-card", "Orodha ya Wanafunzi");
};
const _origWaalimuV5 = renderWaalimuModule;
renderWaalimuModule = function (toast) { _origWaalimuV5(toast); addHideListToggle(".tod-card", "Orodha ya Waalimu"); };
const _origUjumbeV5 = renderUjumbe;
renderUjumbe = function (toast) { _origUjumbeV5(toast); addHideListToggle(".msg-log-item", "Jumbe Zilizotumwa"); };

/* 6. Mzazi: Ripoti ya Kitaaluma ya Mtoto + NECTA Links (FTNA/CSEE) */
const _origParentV5 = renderParentPortal;
renderParentPortal = function () {
  _origParentV5();
  const nectas = academicExams.filter(e => e.exam_scope === "National");
  if (nectas.length) {
    $("portalDynamicContent").insertAdjacentHTML("beforeend", `
      <div class="parent-notice-card" style="margin-top:10px;">
        <h4>🇹🇿 Matokeo ya Taifa (NECTA - FTNA/CSEE)</h4>
        ${nectas.map(n => `<div style="margin-top:6px;"><b>${esc(n.title)} (${n.exam_year}):</b> ${n.necta_link ? `<a href="${esc(n.necta_link)}" target="_blank">🔗 Fungua</a>` : ""} ${n.necta_file_data ? `<button class="pill-btn" onclick="downloadDataUrl('${n.necta_file_data}','${esc(n.necta_file_name)}')">⬇️ Pakua</button>` : ""}</div>`).join("")}
      </div>`);
  }
};

lookupParentStudent = async function (e) {
  e.preventDefault();
  await Promise.all([syncStudentsDb(), syncFinanceDb(), syncTaalumaBase()]);
  const adm = $("parAdmInp").value.trim().toUpperCase(), ph9 = $("parPhInp").value.replace(/\D/g, "").slice(-9);
  const st = studentList.find(s => (s.admissionNo || "").toUpperCase() === adm && (s.parentPhone || "").replace(/\D/g, "").slice(-9) === ph9);
  if (!st) { $("parLookupErr").textContent = "Taarifa hazilingani!"; $("parLookupErr").style.display = "block"; return; }

  const myExams = academicExams.filter(ex => ex.exam_scope === "Internal" && ex.class_level === st.form);
  const repHtml = myExams.map(ex => `<div class="list-item-row"><b>${esc(ex.title)}</b><div style="display:flex;gap:4px;"><button class="pill-btn active" onclick="selectedResultExamId=${ex.id};exportSingleReportDoc('${esc(st.admissionNo)}','pdf')">📄 PDF</button><button class="pill-btn teal-active" onclick="selectedResultExamId=${ex.id};exportSingleReportDoc('${esc(st.admissionNo)}','word')">📝 Word</button></div></div>`).join("") || `<p style="font-size:.8rem;color:var(--m);">Hakuna ripoti ya mtihani iliyochapishwa bado.</p>`;

  $("portalDynamicContent").innerHTML = `
    <div class="subview-card">
      <div class="subview-header"><h2 class="subview-title">👪 Taarifa za ${esc(st.name)}</h2><button class="subview-back-btn" onclick="renderParentPortal()">← Rudi</button></div>
      <button class="btn-action" style="background:var(--g);margin-bottom:12px;" onclick="openStudentPaymentSheet('${esc(st.admissionNo)}','parent')">💳 Angalia Salio &amp; Payment Statement</button>
      <p class="section-heading">📊 Ripoti za Kitaaluma za Mtoto (${esc(st.form)})</p>
      ${repHtml}
    </div>`;
};

syncRegistersDb();
/* === PARENTS CONTROL (OPEN/CLOSE PAYMENT & ACADEMIC) + PUBLISH RESULTS === */
const _origSyncSetPC = syncSettings;
syncSettings = async function () {
  await _origSyncSetPC();
  if (!db) return;
  try {
    const { data } = await db.from("school_settings").select("parent_pay_open,parent_acad_open").eq("id", 1).single();
    if (data) {
      schoolSettings.parentPayOpen = data.parent_pay_open !== false;
      schoolSettings.parentAcadOpen = data.parent_acad_open !== false;
      save(K.set, schoolSettings);
    }
  } catch {}
};

const _origMkuuHomePC = renderMkuuHome;
renderMkuuHome = function () {
  _origMkuuHomePC();
  const grid = $("portalDynamicContent")?.querySelector(".dashboard-grid");
  if (grid && !$("parentsCtrlTile")) {
    grid.insertAdjacentHTML("beforeend", `
      <div id="parentsCtrlTile" class="dash-tile" onclick="openMkuuModule('parentsctrl')">
        <span class="tile-badge">Control</span>
        <div class="dash-tile-icon" style="background:#d97706;">👪</div>
        <h4>Parents Control</h4>
        <p>Open/Close Malipo &amp; Matokeo</p>
      </div>`);
  }
};

const _origOpenMkuuPC = openMkuuModule;
openMkuuModule = async function (m) {
  if (m === "parentsctrl") {
    mkuuSub = m; $("portalHeroCard").style.display = "none";
    await syncSettings(); renderParentsControlMod();
    window.scrollTo({ top: 0, behavior: "smooth" }); return;
  }
  return _origOpenMkuuPC(m);
};

function renderParentsControlMod(toast) {
  const payOn = schoolSettings.parentPayOpen !== false;
  const acadOn = schoolSettings.parentAcadOpen !== false;
  $("portalDynamicContent").innerHTML = `
    <div class="subview-card">
      <div class="subview-header"><h2 class="subview-title">👪 Parents Control</h2><button class="subview-back-btn" onclick="showLoader4s(()=>renderMkuuHome())">← Dashibodi</button></div>
      ${toast ? `<div class="toast-msg">${esc(toast)}</div>` : ""}
      <div class="tod-card" style="border-left:4px solid ${payOn ? 'var(--s)' : 'var(--d)'};">
        <strong>💳 Payment Status (Malipo ya Wazazi)</strong>
        <p style="font-size:.78rem;color:var(--m);margin:4px 0 8px;">Hali ya sasa: <b>${payOn ? '🟢 OPEN (Wazazi wanaona)' : '🔴 CLOSED (Imezimwa)'}</b></p>
        <button class="btn-action" style="background:${payOn ? 'var(--d)' : 'var(--s)'};" onclick="toggleParentCtrl('pay',${!payOn})">${payOn ? '🔒 Close Payment Status' : '🔓 Open Payment Status'}</button>
      </div>
      <div class="tod-card" style="border-left:4px solid ${acadOn ? 'var(--s)' : 'var(--d)'};">
        <strong>📊 Academic Status (Matokeo kwa Wazazi)</strong>
        <p style="font-size:.78rem;color:var(--m);margin:4px 0 8px;">Hali ya sasa: <b>${acadOn ? '🟢 OPEN (Wazazi wanaona)' : '🔴 CLOSED (Imezimwa)'}</b></p>
        <button class="btn-action" style="background:${acadOn ? 'var(--d)' : 'var(--s)'};" onclick="toggleParentCtrl('acad',${!acadOn})">${acadOn ? '🔒 Close Academic Status' : '🔓 Open Academic Status'}</button>
      </div>
    </div>`;
}

async function toggleParentCtrl(which, val) {
  const col = which === "pay" ? "parent_pay_open" : "parent_acad_open";
  if (which === "pay") schoolSettings.parentPayOpen = val; else schoolSettings.parentAcadOpen = val;
  save(K.set, schoolSettings);
  if (db) await db.from("school_settings").update({ [col]: val }).eq("id", 1);
  renderParentsControlMod(`Imebadilishwa kuwa ${val ? 'OPEN' : 'CLOSED'}!`);
}

/* Mkuu: Publish Results (Not Published / Parents Only / Teachers Only / Both) ndani ya Taaluma -> Matokeo */
const _origResPC = renderTaalumaResults;
renderTaalumaResults = function (toast) {
  _origResPC(toast);
  if (role !== "mkuu") return;
  const ex = academicExams.find(e => e.id === selectedResultExamId);
  const card = $("portalDynamicContent")?.querySelector(".subview-card");
  if (!ex || !card || card.textContent.includes("Hakuna mtihani")) return;
  const cur = ex.publish_target || "none";
  const pubBox = `
    <div class="tod-card" style="border-left:4px solid var(--a);margin-bottom:10px;">
      <strong style="font-size:.82rem;">📢 Publish Matokeo Haya (${esc(ex.title)}):</strong>
      <div style="display:flex;gap:6px;margin-top:6px;">
        <select id="pubTargetSel" class="form-select" style="margin:0;flex:1;">
          <option value="none" ${cur==='none'?'selected':''}>🔒 Not Published (Mkuu &amp; Taaluma Tu)</option>
          <option value="parents" ${cur==='parents'?'selected':''}>👪 Publish to Parents Only</option>
          <option value="teachers" ${cur==='teachers'?'selected':''}>👩‍🏫 Publish to Teachers Only</option>
          <option value="both" ${cur==='both'?'selected':''}>🌍 Publish to Both (Teachers &amp; Parents)</option>
        </select>
        <button class="pill-btn teal-active" onclick="saveExamPublishTarget(${ex.id})">Publish</button>
      </div>
    </div>`;
  card.querySelector(".tab-row")?.insertAdjacentHTML("beforebegin", pubBox);
};

async function saveExamPublishTarget(examId) {
  const val = $("pubTargetSel").value;
  if (db) await db.from("academic_exams").update({ publish_target: val }).eq("id", examId);
  await syncTaalumaBase();
  renderTaalumaResults(`Matokeo yamewekwa: ${val.toUpperCase()}!`);
}

/* Mzazi: Onyesha Matokeo & Salio kulingana na Parents Control + Publish Status */
const _origParentPC = renderParentPortal;
renderParentPortal = function () {
  _origParentPC();
  const h3 = $("portalDynamicContent")?.querySelector("h3");
  if (h3 && h3.textContent.includes("Angalia Salio")) h3.innerHTML = "📊💰 Angalia Matokeo &amp; Salio la Mtoto";
  if (schoolSettings.parentAcadOpen === false) {
    $("portalDynamicContent")?.querySelectorAll(".parent-notice-card").forEach(c => {
      if (c.textContent.includes("NECTA")) c.innerHTML = `<h4>🇹🇿 Matokeo ya Taifa (NECTA)</h4><p>🔒 Huduma ya matokeo imefungwa kwa muda na uongozi wa shule.</p>`;
    });
  }
};

lookupParentStudent = async function (e) {
  e.preventDefault();
  await Promise.all([syncSettings(), syncStudentsDb(), syncFinanceDb(), syncTaalumaBase()]);
  const adm = $("parAdmInp").value.trim().toUpperCase(), ph9 = $("parPhInp").value.replace(/\D/g, "").slice(-9);
  const st = studentList.find(s => (s.admissionNo || "").toUpperCase() === adm && (s.parentPhone || "").replace(/\D/g, "").slice(-9) === ph9);
  if (!st) { $("parLookupErr").textContent = "Taarifa hazilingani!"; $("parLookupErr").style.display = "block"; return; }

  const payOpen = schoolSettings.parentPayOpen !== false;
  const acadOpen = schoolSettings.parentAcadOpen !== false;
  const payHtml = payOpen
    ? `<button class="btn-action" style="background:var(--g);margin-bottom:12px;" onclick="openStudentPaymentSheet('${esc(st.admissionNo)}','parent')">💳 Angalia Salio &amp; Payment Statement</button>`
    : `<div class="login-error" style="display:block;margin-bottom:12px;">🔒 Huduma ya kuona Payment Statement imefungwa kwa muda na shule.</div>`;

  let acadHtml = "";
  if (!acadOpen) {
    acadHtml = `<div class="login-error" style="display:block;">🔒 Huduma ya kuona Matokeo ya Kitaaluma imefungwa kwa muda na shule.</div>`;
  } else {
    const pubExams = academicExams.filter(ex => ex.exam_scope === "Internal" && ex.class_level === st.form && (ex.publish_target === "parents" || ex.publish_target === "both"));
    acadHtml = pubExams.map(ex => `
      <div class="list-item-row" style="flex-wrap:wrap;">
        <b>${esc(ex.title)}</b>
        <div style="display:flex;gap:4px;margin-top:4px;">
          <button class="pill-btn" style="background:#e0f2fe;color:var(--p);" onclick="viewParentReportInline(${ex.id},'${esc(st.admissionNo)}')">👁️ Tazama</button>
          <button class="pill-btn active" onclick="selectedResultExamId=${ex.id};exportSingleReportDoc('${esc(st.admissionNo)}','pdf')">📄 PDF</button>
          <button class="pill-btn teal-active" onclick="selectedResultExamId=${ex.id};exportSingleReportDoc('${esc(st.admissionNo)}','word')">📝 Word</button>
        </div>
      </div>`).join("") || `<p style="font-size:.8rem;color:var(--m);">Hakuna matokeo yaliyochapishwa kwa wazazi bado.</p>`;
  }

  $("portalDynamicContent").innerHTML = `
    <div class="subview-card">
      <div class="subview-header"><h2 class="subview-title">👪 ${esc(st.name)}</h2><button class="subview-back-btn" onclick="renderParentPortal()">← Rudi</button></div>
      ${payHtml}
      <p class="section-heading">📊 Ripoti za Kitaaluma (${esc(st.form)})</p>
      ${acadHtml}
    </div>`;
};

function viewParentReportInline(examId, admNo) {
  selectedResultExamId = examId;
  const bs = computeBroadsheet(examId); if (!bs) return;
  const row = bs.rows.find(r => r.st.admissionNo === admNo); if (!row) return;
  $("portalDynamicContent").innerHTML = `
    <div class="subview-card">
      <div class="subview-header"><h2 class="subview-title">📊 Ripoti ya Mtoto</h2><button class="subview-back-btn" onclick="renderParentPortal()">← Rudi</button></div>
      <div style="display:flex;gap:6px;margin-bottom:10px;">
        <button class="pill-btn active" onclick="exportSingleReportDoc('${esc(admNo)}','pdf')">📄 Pakua PDF</button>
        <button class="pill-btn teal-active" onclick="exportSingleReportDoc('${esc(admNo)}','word')">📝 Pakua Word</button>
      </div>
      <div class="tod-card" style="background:#fff;overflow-x:auto;">${buildSingleReportHtml(bs, row)}</div>
    </div>`;
}

/* Walimu: Waone Matokeo Yaliyochapishwa Kwao (Teachers Only / Both) Kwenye Class Teacher */
const _origStaffSubPC = renderStaffSubPage;
renderStaffSubPage = async function (toast) {
  await _origStaffSubPC(toast);
  if (staffSubView && staffSubView.type === "class_teacher") {
    const pubEx = academicExams.filter(ex => ex.exam_scope === "Internal" && (ex.publish_target === "teachers" || ex.publish_target === "both"));
    const card = $("portalDynamicContent")?.querySelector(".subview-card");
    if (card && pubEx.length && !$("trPubResBox")) {
      card.insertAdjacentHTML("beforeend", `
        <div id="trPubResBox" style="margin-top:12px;">
          <p class="section-heading">📊 Matokeo Yaliyochapishwa na Mkuu</p>
          ${pubEx.map(ex => `<div class="list-item-row"><b>${esc(ex.title)} (${esc(ex.class_level)})</b><button class="pill-btn active" onclick="selectedResultExamId=${ex.id};renderTaalumaResults()">Tazama</button></div>`).join("")}
        </div>`);
    }
  }
};

syncSettings();
/* === ROUND 6 (NDANI YA MEGA_V5): IKAMA, UONGOZI WA SHULE, HOD, TOD PROGRESS, REGISTER SUBJECT & PARENTS === */
let deptLeaders = [], ikamaFilter = "Both", deptAssignBack = "mkuu";

const OFFICIAL_17_POS = [
  "Makamu mkuu wa shule", "Taaluma", "Afisa mitihani", "Nidhamu", "Mhasibu",
  "Afya", "Mazingira na vifaa", "Chakula", "Malezi, ushauri na unasihi",
  "Michezo na burudani", "Usimamizi wa lugha (English)", "Usimamizi wa lugha (French)",
  "Usimamizi wa lugha (Arabic)", "Patrons", "Matrons", "Ulinzi na usalama",
  "Mwalimu wa Kawaida / Darasa"
];
OFFICIAL_17_POS.forEach(p => { if (!POSITIONS_LIST.includes(p)) POSITIONS_LIST.unshift(p); });
if (!NS_POSITIONS.includes("Ulinzi na usalama")) NS_POSITIONS.push("Ulinzi na usalama", "Mhasibu", "Chakula");

/* Utambuzi wa vyeo vya zamani na vipya (Accountant = Mhasibu, n.k.) */
isSecondMaster = function () {
  const p = (currentStaffObj?.position || "").toLowerCase();
  return p.includes("makamu mkuu wa shule") || p.includes("second master");
};
const _origSubB_v6 = renderStaffSubPage;
renderStaffSubPage = async function (toast) {
  if (staffSubView && staffSubView.type === "dept") {
    const dn = staffSubView.name.toLowerCase();
    if (dn === "mhasibu") { renderAccountMod(toast); return; }
    if (dn === "taaluma") { taalumaSub = "home"; await renderTaalumaPortal(toast); return; }
    if (dn.includes("makamu mkuu")) { await syncStudentsDb(); await syncTodProDb(); renderTodProMain(toast); return; }
  }
  return _origSubB_v6(toast);
};

async function syncDeptLeaders() {
  if (!db) return;
  try { const { data, error } = await db.from("department_leaders").select("*").order("id", { ascending: true }); if (!error && data) deptLeaders = data; } catch {}
}

const _origSyncSetV6 = syncSettings;
syncSettings = async function () {
  await _origSyncSetV6();
  if (!db) return;
  try {
    const { data } = await db.from("school_settings").select("head_full_name,head_education,head_phone,tod_repeat_until").eq("id", 1).single();
    if (data) {
      schoolSettings.headFullName = data.head_full_name || "";
      schoolSettings.headEducation = data.head_education || "Bachelor Degree";
      schoolSettings.headPhone = data.head_phone || "";
      schoolSettings.todRepeatUntil = data.tod_repeat_until || "";
      save(K.set, schoolSettings);
    }
  } catch {}
};

const _origSyncStdV6 = syncStudentsDb;
syncStudentsDb = async function () {
  await _origSyncStdV6();
  if (!db) return;
  try {
    const { data } = await db.from("students").select("admission_no,registered_subjects");
    if (data) data.forEach(r => { const s = studentList.find(x => x.admissionNo === r.admission_no); if (s) s.regSubjects = Array.isArray(r.registered_subjects) ? r.registered_subjects : []; });
    save(K.std, studentList);
  } catch {}
};

const _origSyncTalV6 = syncTaalumaBase;
syncTaalumaBase = async function () {
  await _origSyncTalV6();
  if (!db) return;
  try {
    const { data } = await db.from("academic_exams").select("id,submitted_to_head");
    if (data) data.forEach(d => { const e = academicExams.find(x => x.id === d.id); if (e) e.submitted_to_head = Boolean(d.submitted_to_head); });
  } catch {}
};

/* My Profile (Mkuu): Taarifa za Mkuu wa Shule kwa ajili ya Ikama & Uongozi */
const _origMyProfV6 = renderMyProfileMod;
renderMyProfileMod = function (toast) {
  _origMyProfV6(toast);
  const card = $("portalDynamicContent")?.querySelector(".subview-card");
  if (!card) return;
  const edus = ["Certificate", "Diploma", "Bachelor Degree", "Masters", "Doctor of Philosophy (PhD)"];
  const eduOpts = edus.map(e => `<option value="${e}" ${schoolSettings.headEducation === e ? 'selected' : ''}>${e}</option>`).join("");
  const posLbl = lang === "en" ? "HEAD MASTER" : "MKUU WA SHULE";
  card.insertAdjacentHTML("beforeend", `
    <form onsubmit="saveHeadIkamaProf(event)" style="background:#f8fafc;padding:12px;border-radius:14px;border:1px solid var(--b);margin-top:12px;">
      <strong style="color:var(--p);display:block;margin-bottom:8px;">🛡️ Taarifa Binafsi za Mkuu (Kwa Ikama &amp; Uongozi)</strong>
      <input id="hmFullName" class="form-input" value="${esc(schoolSettings.headFullName || '')}" placeholder="Jina Kamili la Mkuu wa Shule" required />
      <div class="two-col-row">
        <select id="hmEdu" class="form-select" style="margin:0;">${eduOpts}</select>
        <input id="hmPh" class="form-input" style="margin:0;" value="${esc(schoolSettings.headPhone || schoolSettings.phone || '')}" placeholder="Simu (07...)" required />
      </div>
      <div class="info-box-item" style="margin-top:8px;">Cheo / Position: <b>${posLbl}</b></div>
      <button class="btn-action" style="background:var(--a);">💾 Hifadhi Taarifa za Mkuu</button>
    </form>`);
};

async function saveHeadIkamaProf(e) {
  e.preventDefault();
  schoolSettings.headFullName = $("hmFullName").value.trim();
  schoolSettings.headEducation = $("hmEdu").value;
  schoolSettings.headPhone = $("hmPh").value.trim();
  save(K.set, schoolSettings);
  if (db) await db.from("school_settings").update({ head_full_name: schoolSettings.headFullName, head_education: schoolSettings.headEducation, head_phone: schoolSettings.headPhone }).eq("id", 1);
  renderMyProfileMod("Taarifa binafsi za Mkuu zimehifadhiwa!");
}

/* Ongeza chaguo la "D la Saba" kwenye Usajili wa Staff + Vitufe vya Ikama & Uongozi */
const _origWaalimuV6 = renderWaalimuModule;
renderWaalimuModule = function (toast) {
  _origWaalimuV6(toast);
  const eduSel = $("stfEdu");
  if (eduSel && !Array.from(eduSel.options).some(o => o.value === "D la Saba")) {
    const ed = editingStaffId ? staffList.find(s => s.id === editingStaffId) : null;
    eduSel.insertAdjacentHTML("afterbegin", `<option value="D la Saba" ${ed && ed.educationLevel === 'D la Saba' ? 'selected' : ''}>D la Saba</option>`);
  }
  const hdr = $("portalDynamicContent")?.querySelector(".subview-header");
  if (hdr && !$("ikamaOpenBtn")) {
    hdr.insertAdjacentHTML("afterend", `
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">
        <button id="ikamaOpenBtn" class="pill-btn active" onclick="renderIkamaView()">📄 Generate Ikama ya Waalimu</button>
        <button class="pill-btn teal-active" onclick="syncDeptLeaders().then(()=>renderUongoziView())">🏛️ Uongozi wa Shule</button>
      </div>`);
  }
};

function fmtTzPhoneDisp(raw) {
  const d = String(raw || "").replace(/\D/g, "");
  const loc = d.startsWith("255") ? "0" + d.slice(3) : (d.length === 9 ? "0" + d : d);
  return loc.length === 10 ? `${loc.slice(0, 4)} ${loc.slice(4, 7)} ${loc.slice(7)}` : (raw || "-");
}

function mapEduOfficialSw(lv) {
  return { "Doctor of Philosophy (PhD)": "SHAHADA YA UZAMIVU (PhD)", "Masters": "SHAHADA YA UZAMILI (MASTERS)", "Bachelor Degree": "SHAHADA", "Diploma": "STASHAHADA", "Certificate": "CHETI", "D la Saba": "D LA SABA" }[lv] || (lv ? lv.toUpperCase() : "-");
}

function renderIkamaView() {
  const yr = new Date().getFullYear();
  const incHead = ikamaFilter !== "NS";
  const filteredStf = staffList.filter(s => (s.accountStatus || "Active") === "Active" && (ikamaFilter === "Both" || s.staffType === ikamaFilter));
  const list = [];
  if (incHead) list.push({ name: schoolSettings.headFullName || "MKUU WA SHULE", edu: mapEduOfficialSw(schoolSettings.headEducation), phone: fmtTzPhoneDisp(schoolSettings.headPhone || schoolSettings.phone), isHead: true });
  filteredStf.forEach(s => list.push({ name: s.name, edu: mapEduOfficialSw(s.educationLevel), phone: fmtTzPhoneDisp(s.phone) }));

  const eduSum = {};
  list.forEach(x => { eduSum[x.edu] = (eduSum[x.edu] || 0) + 1; });
  const rowsHtml = list.map((x, i) => `<tr><td>${i + 1}</td><td style="text-align:left;"><b>${esc(x.name.toUpperCase())}</b>${x.isHead ? ' <small>(Mkuu)</small>' : ''}</td><td>${esc(x.edu)}</td><td>${esc(x.phone)}</td></tr>`).join("") +
    `<tr><td>${list.length + 1}</td><td></td><td></td><td></td></tr><tr><td>${list.length + 2}</td><td></td><td></td><td></td></tr>`;

  const bkJs = role === "mkuu" ? "renderWaalimuModule()" : "renderTodProMain()";
  $("portalDynamicContent").innerHTML = `
    <div class="subview-card">
      <div class="subview-header"><h2 class="subview-title">📄 Ikama ya Mwaka ${yr}</h2><button class="subview-back-btn" onclick="${bkJs}">← Rudi</button></div>
      <div class="filter-pills">
        <button class="pill-btn ${ikamaFilter==='Both'?'active':''}" onclick="ikamaFilter='Both';renderIkamaView();">Wote (Teachers &amp; NS)</button>
        <button class="pill-btn ${ikamaFilter==='STF'?'active':''}" onclick="ikamaFilter='STF';renderIkamaView();">Teachers Only</button>
        <button class="pill-btn ${ikamaFilter==='NS'?'active':''}" onclick="ikamaFilter='NS';renderIkamaView();">Non-Teachers Only</button>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">
        <button class="pill-btn active" onclick="exportIkamaDoc('pdf')">📄 Download PDF (A4)</button>
        <button class="pill-btn teal-active" onclick="exportIkamaDoc('word')">📝 Download Word</button>
      </div>
      <div style="text-align:center;font-size:.78rem;line-height:1.45;margin-bottom:8px;">
        <b>JAMHURI YA MUUNGANO WA TANZANIA</b><br><b>OFISI YA WAZIRI MKUU TAWALA ZA MIKOA NA SERIKALI ZA MITAA</b><br>
        ${schoolSettings.frontImage ? `<img src="${schoolSettings.frontImage}" style="width:48px;height:48px;border-radius:50%;object-fit:cover;margin:4px auto;display:block;" />` : ''}
        <b>${esc(schoolSettings.name.toUpperCase())}</b><br><b>IKAMA YA MWAKA ${yr}</b>
      </div>
      <div class="table-scroll"><table class="data-table" border="1" style="text-align:center;"><thead><tr><th>S/N</th><th style="text-align:left;">JINA</th><th>ELIMU</th><th>SIMU</th></tr></thead><tbody>${rowsHtml}</tbody></table></div>
      <div class="tod-card" style="margin-top:10px;"><strong>Muhtasari wa Ngazi za Elimu</strong>${Object.entries(eduSum).map(([k,v])=>`<div class="tod-row"><span>${esc(k)}</span><b>${v}</b></div>`).join("")}</div>
    </div>`;
}

function exportIkamaDoc(fmt) {
  const yr = new Date().getFullYear(), incHead = ikamaFilter !== "NS";
  const filteredStf = staffList.filter(s => (s.accountStatus || "Active") === "Active" && (ikamaFilter === "Both" || s.staffType === ikamaFilter));
  const list = [];
  if (incHead) list.push({ name: schoolSettings.headFullName || "MKUU WA SHULE", edu: mapEduOfficialSw(schoolSettings.headEducation), phone: fmtTzPhoneDisp(schoolSettings.headPhone || schoolSettings.phone) });
  filteredStf.forEach(s => list.push({ name: s.name, edu: mapEduOfficialSw(s.educationLevel), phone: fmtTzPhoneDisp(s.phone) }));
  const eduSum = {}; list.forEach(x => { eduSum[x.edu] = (eduSum[x.edu] || 0) + 1; });

  if (fmt === "word") {
    const rws = list.map((x, i) => `<tr><td>${i + 1}</td><td style="text-align:left;">${esc(x.name.toUpperCase())}</td><td>${esc(x.edu)}</td><td>${esc(x.phone)}</td></tr>`).join("") + `<tr><td>${list.length+1}</td><td></td><td></td><td></td></tr><tr><td>${list.length+2}</td><td></td><td></td><td></td></tr>`;
    downloadWordDoc(`Ikama_${yr}.doc`, `<div style="text-align:center;"><b>JAMHURI YA MUUNGANO WA TANZANIA</b><br><b>OFISI YA WAZIRI MKUU TAWALA ZA MIKOA NA SERIKALI ZA MITAA</b><br><b>${esc(schoolSettings.name.toUpperCase())}</b><br><b>IKAMA YA MWAKA ${yr}</b></div><table><thead><tr><th>S/N</th><th>JINA</th><th>ELIMU</th><th>SIMU</th></tr></thead><tbody>${rws}</tbody></table><p><b>MUHTASARI:</b> ${Object.entries(eduSum).map(([k,v])=>`${k}: ${v}`).join(" | ")}<br><br><b>Saini ya Mkuu wa Shule:</b> _______________________</p>`);
    return;
  }
  if (!(window.jspdf && window.jspdf.jsPDF)) { alert("Fungua kwenye Chrome kupakua PDF!"); return; }
  const { jsPDF } = window.jspdf, doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const L = 14, W = 182; let y = 14;
  doc.setFontSize(10); doc.setFont(undefined, "bold");
  doc.text("JAMHURI YA MUUNGANO WA TANZANIA", 105, y, { align: "center" }); y += 5;
  doc.text("OFISI YA WAZIRI MKUU TAWALA ZA MIKOA NA SERIKALI ZA MITAA", 105, y, { align: "center" }); y += 5;
  if (schoolSettings.frontImage && String(schoolSettings.frontImage).startsWith("data:image")) { try { doc.addImage(schoolSettings.frontImage, "JPEG", 97, y, 16, 16); y += 19; } catch {} }
  doc.setFontSize(12); doc.text(String(schoolSettings.name).toUpperCase(), 105, y, { align: "center" }); y += 5;
  doc.setFontSize(11); doc.text(`IKAMA YA MWAKA ${yr}`, 105, y, { align: "center" }); y += 6;

  const cols = [14, 76, 52, 40];
  doc.setFontSize(8.5); doc.setFillColor(226, 232, 240); doc.rect(L, y, W, 7, "F");
  ["S/N", "JINA", "ELIMU", "SIMU"].forEach((h, i) => { const cx = L + cols.slice(0, i).reduce((a, b) => a + b, 0); doc.rect(cx, y, cols[i], 7); doc.text(h, cx + cols[i] / 2, y + 4.8, { align: "center" }); });
  y += 7; doc.setFont(undefined, "normal");
  const allRows = [...list, { name: "", edu: "", phone: "" }, { name: "", edu: "", phone: "" }, { name: "", edu: "", phone: "" }];
  allRows.forEach((x, i) => {
    if (y > 268) { doc.addPage(); y = 14; }
    [String(i + 1), x.name.toUpperCase(), x.edu, x.phone].forEach((v, ci) => {
      const cx = L + cols.slice(0, ci).reduce((a, b) => a + b, 0);
      doc.rect(cx, y, cols[ci], 7); doc.text(v.slice(0, ci === 1 ? 36 : 24), ci === 1 ? cx + 2 : cx + cols[ci] / 2, y + 4.8, ci === 1 ? {} : { align: "center" });
    });
    y += 7;
  });
  y += 6; doc.setFont(undefined, "bold"); doc.setFontSize(8.5);
  doc.text(`MUHTASARI: ${Object.entries(eduSum).map(([k, v]) => `${k}: ${v}`).join("  |  ")}`, L, y); y += 10;
  doc.text("Saini ya Mkuu wa Shule: _____________________________   Tarehe: _______________", L, y);
  saveJsPdfMobile(doc, `Ikama_${yr}.pdf`);
}
/* === UONGOZI WA SHULE (MGAWANYO WA IDARA NA WASAIDIZI) & HEAD OF DEPARTMENT === */
const MG_IDARA_DEFAULT = [
  { idara: "OFISI YA MKUU WA SHULE", hadhi: "MKUU WA SHULE", duty: "Kusimamia shughuli zote za shule, sera, nidhamu na mali za shule." },
  { idara: "OFISI YA MAKAMU MKUU WA SHULE", hadhi: "MAKAMU MKUU WA SHULE", duty: "Kusaidia Mkuu wa Shule, kusimamia T.O.D, zamu na uendeshaji wa kila siku." },
  { idara: "OFISI YA TAALUMA", hadhi: "MKUU WA IDARA, MSAIDIZI", duty: "Ratiba za masomo, mitihani, matokeo, na maendeleo ya kitaaluma." },
  { idara: "MDHIBITI UBORA WA SHULE", hadhi: "MKUU WA IDARA", duty: "Kukagua ubora wa ufundishaji, maandalio ya masomo na madaftari." },
  { idara: "AFISA MITIHANI", hadhi: "MKUU WA IDARA", duty: "Kuratibu mitihani ya ndani na ya taifa (FTNA/CSEE) na uchapishaji." },
  { idara: "NIDHAMU", hadhi: "MKUU WA IDARA, MSAIDIZI", duty: "Kusimamia maadili, sheria za shule, na utulivu wa wanafunzi." },
  { idara: "MHASIBU", hadhi: "MKUU WA IDARA", duty: "Kukusanya ada, kutoa risiti, kufuatilia madeni na ripoti za fedha." },
  { idara: "AFYA", hadhi: "MKUU WA IDARA, MSAIDIZI", duty: "Huduma ya kwanza, usafi wa afya, na matibabu ya wanafunzi." },
  { idara: "MAZINGIRA NA VIFAA", hadhi: "MKUU WA IDARA", duty: "Usafi wa mazingira ya shule, stoo, na utunzaji wa vifaa vya shule." }
];

function matchDeptLeadersFor(idaraName) {
  const mapKey = {
    "OFISI YA MAKAMU MKUU WA SHULE": ["makamu mkuu"],
    "OFISI YA TAALUMA": ["taaluma"],
    "MDHIBITI UBORA WA SHULE": ["quality assure", "mdhibiti ubora"],
    "AFISA MITIHANI": ["examination", "afisa mitihani"],
    "NIDHAMU": ["nidhamu"],
    "MHASIBU": ["mhasibu", "accountant"],
    "AFYA": ["afya"],
    "MAZINGIRA NA VIFAA": ["mazingira", "stoo"]
  }[idaraName] || [idaraName.toLowerCase()];

  const explicit = deptLeaders.filter(d => mapKey.some(k => d.department_name.toLowerCase().includes(k)));
  if (explicit.length) return explicit.sort((a, b) => (a.role_title.includes("Mkuu") || a.role_title.includes("Head") ? -1 : 1));
  return staffList.filter(s => (s.accountStatus || "Active") === "Active" && mapKey.some(k => (s.position || "").toLowerCase().includes(k)))
    .map((s, idx) => ({ teacher_name: s.name, role_title: idx === 0 ? "Mkuu wa Idara" : "Msaidizi" }));
}

function renderUongoziView() {
  const yr = new Date().getFullYear();
  const rows = MG_IDARA_DEFAULT.map((d, i) => {
    let namesHtml = "";
    if (i === 0) namesHtml = `1. ${esc((schoolSettings.headFullName || "MKUU WA SHULE").toUpperCase())}`;
    else {
      const lds = matchDeptLeadersFor(d.idara);
      namesHtml = lds.length ? lds.map((l, li) => `${li + 1}. ${esc(l.teacher_name.toUpperCase())} <small>(${esc(l.role_title)})</small>`).join("<br>") : "<i>- Hajapangiwa -</i>";
    }
    return `<tr><td>${i + 1}</td><td style="text-align:left;"><b>${esc(d.idara)}</b></td><td style="text-align:left;">${namesHtml}</td><td>${esc(d.hadhi)}</td></tr>`;
  }).join("");

  const bkJs = role === "mkuu" ? "renderWaalimuModule()" : "renderTodProMain()";
  $("portalDynamicContent").innerHTML = `
    <div class="subview-card">
      <div class="subview-header"><h2 class="subview-title">🏛️ Uongozi wa Shule (${yr})</h2><button class="subview-back-btn" onclick="${bkJs}">← Rudi</button></div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">
        <button class="pill-btn active" onclick="exportUongoziDoc('pdf')">📄 Download PDF (A4)</button>
        <button class="pill-btn teal-active" onclick="exportUongoziDoc('word')">📝 Download Word</button>
        <button class="pill-btn" onclick="openMkuuModule('departments')">⚙️ Pangia Wakuu wa Idara</button>
      </div>
      <div style="text-align:center;font-size:.8rem;margin-bottom:8px;">
        <b>${esc(schoolSettings.name.toUpperCase())}</b><br>
        ${schoolSettings.frontImage ? `<img src="${schoolSettings.frontImage}" style="width:46px;height:46px;border-radius:50%;object-fit:cover;margin:4px auto;display:block;" />` : ''}
        <b>MGAWANYO WA IDARA NA WASAIDIZI WAKE ${yr}</b>
      </div>
      <div class="table-scroll"><table class="data-table" border="1"><thead><tr><th>S/N</th><th>IDARA</th><th>MSIMAMIZI WA IDARA</th><th>HADHI</th></tr></thead><tbody>${rows}</tbody></table></div>
    </div>`;
}

function exportUongoziDoc(fmt) {
  const yr = new Date().getFullYear();
  const buildRow = (d, i) => {
    const lds = i === 0 ? [{ teacher_name: schoolSettings.headFullName || "MKUU WA SHULE", role_title: "MKUU WA SHULE" }] : matchDeptLeadersFor(d.idara);
    const nm = lds.length ? lds.map((l, li) => `${li + 1}. ${l.teacher_name.toUpperCase()}`).join("\n") : "-";
    const hd = lds.length ? lds.map(l => l.role_title.toUpperCase()).join(" / ") : d.hadhi;
    return { sn: i + 1, idara: d.idara, nm, hd, duty: d.duty };
  };
  const dataRows = MG_IDARA_DEFAULT.map(buildRow);

  if (fmt === "word") {
    const r1 = dataRows.map(r => `<tr><td>${r.sn}</td><td style="text-align:left;"><b>${esc(r.idara)}</b></td><td style="text-align:left;">${esc(r.nm).replace(/\n/g,"<br>")}</td><td>${esc(r.hd)}</td></tr>`).join("");
    const r2 = dataRows.map(r => `<tr><td>${r.sn}</td><td style="text-align:left;"><b>${esc(r.idara)}</b></td><td style="text-align:left;">${esc(r.duty)}</td></tr>`).join("");
    downloadWordDoc(`Mgawanyo_Idara_${yr}.doc`, `<div style="text-align:center;"><h3>${esc(schoolSettings.name.toUpperCase())}<br>MGAWANYO WA IDARA NA WASAIDIZI WAKE ${yr}</h3></div><table><thead><tr><th>S/N</th><th>IDARA</th><th>MSIMAMIZI WA IDARA</th><th>HADHI</th></tr></thead><tbody>${r1}</tbody></table><br clear="all" style="page-break-before:always;" /><h4>MUHTASARI WA MAJUKUMU MAKUU YA KILA IDARA</h4><table><thead><tr><th>S/N</th><th>IDARA</th><th>MAJUKUMU MAKUU</th></tr></thead><tbody>${r2}</tbody></table><p><br><b>Saini ya Mkuu wa Shule:</b> _______________________ &nbsp; <b>Tarehe:</b> _____________</p>`);
    return;
  }
  if (!(window.jspdf && window.jspdf.jsPDF)) { alert("Fungua kwenye Chrome kupakua PDF!"); return; }
  const { jsPDF } = window.jspdf, doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const L = 12, W = 186; let y = 14;
  doc.setFontSize(13); doc.setFont(undefined, "bold"); doc.text(String(schoolSettings.name).toUpperCase(), 105, y, { align: "center" }); y += 5;
  if (schoolSettings.frontImage && String(schoolSettings.frontImage).startsWith("data:image")) { try { doc.addImage(schoolSettings.frontImage, "JPEG", 97, y, 16, 16); y += 19; } catch {} }
  doc.setFontSize(11); doc.text(`MGAWANYO WA IDARA NA WASAIDIZI WAKE ${yr}`, 105, y, { align: "center" }); y += 6;
  const cols = [10, 56, 72, 48];
  doc.setFontSize(8); doc.setFillColor(226, 232, 240); doc.rect(L, y, W, 7, "F");
  ["S/N", "IDARA", "MSIMAMIZI WA IDARA", "HADHI"].forEach((h, i) => { const cx = L + cols.slice(0, i).reduce((a, b) => a + b, 0); doc.rect(cx, y, cols[i], 7); doc.text(h, cx + cols[i] / 2, y + 4.8, { align: "center" }); });
  y += 7; doc.setFont(undefined, "normal"); doc.setFontSize(7.5);
  dataRows.forEach(r => {
    const nmLns = doc.splitTextToSize(r.nm, cols[2] - 3), hdLns = doc.splitTextToSize(r.hd, cols[3] - 3), idLns = doc.splitTextToSize(r.idara, cols[1] - 3);
    const rh = Math.max(8, Math.max(nmLns.length, hdLns.length, idLns.length) * 4.5 + 3);
    if (y + rh > 276) { doc.addPage(); y = 14; }
    [String(r.sn), idLns, nmLns, hdLns].forEach((v, ci) => {
      const cx = L + cols.slice(0, ci).reduce((a, b) => a + b, 0);
      doc.rect(cx, y, cols[ci], rh); doc.text(v, ci === 0 ? cx + 5 : cx + 2, y + 4.5, ci === 0 ? { align: "center" } : {});
    });
    y += rh;
  });
  doc.addPage(); y = 16;
  doc.setFontSize(11); doc.setFont(undefined, "bold"); doc.text("MUHTASARI WA MAJUKUMU MAKUU YA KILA IDARA", 105, y, { align: "center" }); y += 8;
  doc.setFontSize(8); doc.setFont(undefined, "normal");
  dataRows.forEach(r => {
    const dl = doc.splitTextToSize(`${r.sn}. ${r.idara}: ${r.duty}`, W);
    doc.text(dl, L, y); y += dl.length * 4.5 + 3;
  });
  y += 8; doc.setFont(undefined, "bold");
  doc.text("Saini ya Mkuu wa Shule: _____________________________   Tarehe ya Idhini: _______________", L, y);
  saveJsPdfMobile(doc, `Mgawanyo_Idara_${yr}.pdf`);
}

/* Idara Zote: Teua Head of Department (Mkuu wa Idara) / Msaidizi & Ondoa */
const _origDeptsV6 = renderMkuuDepartments;
renderMkuuDepartments = function (toast) {
  _origDeptsV6(toast);
  const card = $("portalDynamicContent")?.querySelector(".subview-card"); if (!card) return;
  const teachers = staffList.filter(s => (s.accountStatus || "Active") === "Active");
  const curLeaders = deptLeaders.filter(d => d.department_name === mkuuDeptFilter);
  const roleLbl1 = lang === "en" ? "Head of Department" : "Mkuu wa Idara";
  const roleLbl2 = lang === "en" ? "Assistant" : "Msaidizi";
  const opts = teachers.map(t => `<option value="${esc(t.id)}">${esc(t.name)} (${esc(t.id)})</option>`).join("");

  const boxHtml = `
    <div class="tod-card" style="border-left:4px solid var(--p);margin-top:8px;">
      <strong style="color:var(--p);display:block;margin-bottom:6px;">👑 Teua ${roleLbl1} / ${roleLbl2} (${esc(mkuuDeptFilter)})</strong>
      <form onsubmit="appointDeptLeader(event)">
        <div class="two-col-row">
          <select id="dlStf" class="form-select" style="margin:0;">${opts}</select>
          <select id="dlRole" class="form-select" style="margin:0;"><option value="${roleLbl1}">${roleLbl1}</option><option value="${roleLbl2}">${roleLbl2}</option></select>
        </div>
        <button class="btn-action" style="background:var(--a);">✅ Teua Kwenye Idara</button>
      </form>
      <div style="margin-top:8px;">
        ${curLeaders.map(l => `<div class="list-item-row"><span><b>${esc(l.teacher_name)}</b> — <small style="color:var(--a);">${esc(l.role_title)}</small></span><button class="mini-del-btn" onclick="removeDeptLeader(${l.id})">Ondoa</button></div>`).join("") || `<small style="color:var(--m);">Hakuna kiongozi aliyechaguliwa moja kwa moja hapa bado.</small>`}
      </div>
    </div>`;
  card.querySelector(".info-box-item")?.insertAdjacentHTML("afterend", boxHtml);
};

async function appointDeptLeader(e) {
  e.preventDefault();
  const sid = $("dlStf").value, rt = $("dlRole").value, stf = staffList.find(s => s.id === sid); if (!stf) return;
  if (db) await db.from("department_leaders").upsert([{ department_name: mkuuDeptFilter, staff_id: sid, teacher_name: stf.name, role_title: rt }], { onConflict: "department_name,staff_id" });
  await syncDeptLeaders(); renderMkuuDepartments(`${stf.name} ameteuliwa kuwa ${rt}!`);
}
async function removeDeptLeader(id) {
  if (db) await db.from("department_leaders").delete().eq("id", id);
  await syncDeptLeaders(); renderMkuuDepartments("Ameondolewa kwenye idara!");
}
/* === STAFF HOD DISPLAY, TOD PROGRESS (GOOD/WARNING/BAD + REPEAT), NA PARENTS 3-STEP === */
const _origStfPortalV6 = renderStaffPortal;
renderStaffPortal = function () {
  _origStfPortalV6();
  if (!currentStaffObj || currentStaffObj.mustChangePass || currentStaffObj.pass === "1234" || staffSubView) return;
  const myLds = deptLeaders.filter(d => d.staff_id === currentStaffObj.id);
  const info = $("portalDynamicContent")?.querySelector(".info-box-item");
  if (info && myLds.length) {
    info.innerHTML += `<br><b>Uongozi wa Idara:</b> ${myLds.map(l => `${esc(l.department_name)} (<b>${esc(l.role_title)}</b>)`).join(", ")}`;
  }
  const grids = $("portalDynamicContent")?.querySelectorAll(".dashboard-grid");
  const posGrid = grids && grids.length > 1 ? grids[1] : null;
  if (posGrid && myLds.length) {
    myLds.forEach(l => {
      if (!Array.from(posGrid.querySelectorAll("h4")).some(h => h.textContent.toLowerCase() === l.department_name.toLowerCase())) {
        posGrid.insertAdjacentHTML("beforeend", `<div class="dash-tile" onclick="staffSubView={type:'dept',name:'${esc(l.department_name)}'};renderStaffSubPage();"><span class="tile-badge">${esc(l.role_title)}</span><div class="dash-tile-icon" style="background:#7c3aed;">🏢</div><h4>${esc(l.department_name)}</h4><p>Fungua majukumu ya idara</p></div>`);
      }
    });
  }
};

/* Second Master: Ongeza Ikama & Uongozi kwenye kadi yake */
const _origTodV6 = renderTodProMain;
renderTodProMain = function (toast) {
  _origTodV6(toast);
  if (role === "staff" && isSecondMaster()) {
    const ext = $("secMExtras");
    if (ext && !$("secIkamaBtn")) {
      ext.insertAdjacentHTML("beforeend", `
        <button id="secIkamaBtn" class="pill-btn active" onclick="renderIkamaView()">📄 Ikama</button>
        <button class="pill-btn teal-active" onclick="syncDeptLeaders().then(()=>renderUongoziView())">🏛️ Uongozi</button>`);
    }
  }
  /* Kwenye T.O.D Report: Progress (Good/Warning/Bad) + Repeat Select Days */
  const isViewer = role === "mkuu" || (role === "staff" && isSecondMaster());
  if (todProTab === "report" && todViewMode === "list") {
    todProList.forEach(r => {
      const btn = document.querySelector(`[onclick*="stampTodPro(${r.id})"]`);
      if (btn && isViewer && !$(`prog_${r.id}`)) {
        const pLbl = lang === "en" ? "Check the Progress:" : "Angalia Maendeleo:";
        btn.insertAdjacentHTML("beforebegin", `
          <div style="background:#f8fafc;padding:8px;border-radius:10px;border:1px solid var(--b);margin:6px 0;">
            <label style="font-size:.74rem;font-weight:700;display:block;margin-bottom:4px;">${pLbl}</label>
            <div class="two-col-row" style="margin-bottom:0;">
              <select id="prog_${r.id}" class="form-select" style="margin:0;">
                <option value="Good" ${r.progressStatus==='Good'?'selected':''}>😊 Good (Inaridhisha)</option>
                <option value="Warning" ${r.progressStatus==='Warning'?'selected':''}>⚠️ Warning (Onyo)</option>
                <option value="Bad" ${r.progressStatus==='Bad'?'selected':''}>😟 Bad (Mbaya)</option>
              </select>
              <select id="rep_${r.id}" class="form-select" style="margin:0;">
                <option value="0">Repeat: Hakuna</option>
                ${[1,2,3,4,5,7].map(d=>`<option value="${d}" ${Number(r.repeatDays)===d?'selected':''}>Repeat: Siku ${d}</option>`).join("")}
              </select>
            </div>
          </div>`);
      }
      const card = document.querySelector(`[onclick*="exportTodProDoc(${r.id}"]`)?.closest(".tod-card");
      if (card && r.stamped && !card.querySelector(".prog-tag")) {
        const pIco = r.progressStatus === "Bad" ? "😟 Bad" : r.progressStatus === "Warning" ? "⚠️ Warning" : "😊 Good";
        const pCls = r.progressStatus === "Bad" ? "chip-red" : r.progressStatus === "Warning" ? "chip-yellow" : "chip-green";
        card.querySelector("strong")?.insertAdjacentHTML("afterend", ` <span class="status-chip prog-tag ${pCls}">${pIco}${r.repeatDays > 0 ? ` • Repeat ${r.repeatDays}d` : ''}</span>`);
      }
    });
  }
};

const _origSyncTodV6 = syncTodProDb;
syncTodProDb = async function () {
  await _origSyncTodV6();
  if (!db) return;
  try {
    const { data } = await db.from("tod_pro_reports").select("id,progress_status,repeat_days,staff_id");
    if (data) data.forEach(d => {
      const r = todProList.find(x => x.id === d.id);
      if (r) { r.progressStatus = d.progress_status || "Good"; r.repeatDays = Number(d.repeat_days || 0); r.staffId = d.staff_id || ""; }
    });
  } catch {}
};

const _origStampV6 = stampTodPro;
stampTodPro = async function (id) {
  const prog = $(`prog_${id}`)?.value || "Good", rep = parseInt($(`rep_${id}`)?.value || 0);
  const rObj = todProList.find(x => x.id === id);
  if (db) {
    await db.from("tod_pro_reports").update({ progress_status: prog, repeat_days: rep }).eq("id", id);
    if (rep > 0 && rObj?.staffId) {
      const until = new Date(Date.now() + rep * 86400000).toISOString().slice(0, 10);
      schoolSettings.currentTodId = rObj.staffId; schoolSettings.todRepeatUntil = until;
      await db.from("school_settings").update({ current_tod_id: rObj.staffId, tod_repeat_until: until }).eq("id", 1);
    }
  }
  await _origStampV6(id);
};

/* 3. Parents Portal: Link Kwanza -> Chagua Darasa -> ADM & Simu */
let parentNavStep = "home", parentSelClass = "Form I";
const _origParentV6 = renderParentPortal;
renderParentPortal = function () {
  _origParentV6();
  const box = $("portalDynamicContent"); if (!box) return;
  const subCard = box.querySelector(".subview-card");
  if (!subCard) return;

  if (parentNavStep === "home") {
    subCard.innerHTML = `
      <h3 style="font-size:.96rem;color:var(--p);margin-bottom:6px;">📊💰 Maendeleo ya Mtoto</h3>
      <button class="btn-action" style="background:var(--a);" onclick="parentNavStep='class';renderParentPortal();">👉 Tazama maendeleo ya kitaaluma na malipo</button>`;
  } else if (parentNavStep === "class") {
    subCard.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;"><b>Chagua Darasa la Mtoto:</b><button class="pill-btn" onclick="parentNavStep='home';renderParentPortal();">← Rudi</button></div>
      <div class="two-col-row">
        ${["Form I","Form II","Form III","Form IV"].map(f=>`<button class="btn-action" style="background:var(--p);" onclick="parentSelClass='${f}';parentNavStep='auth';renderParentPortal();">${f}</button>`).join("")}
      </div>
      <button class="btn-action" style="background:#64748b;" onclick="parentSelClass='Graduated';parentNavStep='auth';renderParentPortal();">🎓 Graduated (Alumni)</button>`;
  } else {
    subCard.insertAdjacentHTML("afterbegin", `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;"><span class="status-chip chip-blue">Darasa: ${esc(parentSelClass)}</span><button class="pill-btn" onclick="parentNavStep='class';renderParentPortal();">← Badili Darasa</button></div>`);
  }
};

const _origLookupParV6 = lookupParentStudent;
lookupParentStudent = async function (e) {
  e.preventDefault();
  await Promise.all([syncSettings(), syncStudentsDb(), syncFinanceDb(), syncTaalumaBase()]);
  const adm = $("parAdmInp").value.trim().toUpperCase(), ph9 = $("parPhInp").value.replace(/\D/g, "").slice(-9);
  const st = studentList.find(s => {
    const matchCls = parentSelClass === "Graduated" ? (s.accountStatus === "Graduated") : (s.form === parentSelClass && s.accountStatus !== "Graduated");
    return matchCls && (s.admissionNo || "").toUpperCase() === adm && (s.parentPhone || "").replace(/\D/g, "").slice(-9) === ph9;
  });
  if (!st) { $("parLookupErr").textContent = `Mwanafunzi hajapatikana katika ${parentSelClass}! Hakikisha Darasa, Admission No na Simu.`; $("parLookupErr").style.display = "block"; return; }
  return _origLookupParV6(e);
};
/* === FILTER KWA MWALIMU/DARASA, REGISTER SUBJECT, DASH (-)=ABS & SUBMIT MATOKEO KWA MKUU === */
let assignViewMode = "teacher", assignPickStf = "", assignPickCls = "Form I";

function renderCompactAssignHtml(canReview) {
  const teachers = staffList.filter(s => s.staffType === "STF" && (s.accountStatus || "Active") === "Active");
  if (!assignPickStf && teachers.length) assignPickStf = teachers[0].id;
  const list = assignViewMode === "teacher"
    ? subjectAssignments.filter(a => a.staff_id === assignPickStf)
    : subjectAssignments.filter(a => a.class_level === assignPickCls);

  const selHtml = assignViewMode === "teacher"
    ? `<select class="form-select" onchange="assignPickStf=this.value;${canReview?'renderMkuuTaalumaAdmin':'renderTaalumaTeachers'}();">${teachers.map(t=>`<option value="${esc(t.id)}" ${t.id===assignPickStf?'selected':''}>${esc(t.name)} (${esc(t.id)})</option>`).join("")}</select>`
    : `<div class="filter-pills">${["Form I","Form II","Form III","Form IV"].map(c=>`<button class="pill-btn ${assignPickCls===c?'active':''}" onclick="assignPickCls='${c}';${canReview?'renderMkuuTaalumaAdmin':'renderTaalumaTeachers'}();">${c}</button>`).join("")}</div>`;

  const rows = list.map(a => `
    <div class="list-item-row">
      <div><b>${assignViewMode==='teacher' ? esc(a.subject_name) : esc(a.teacher_name)}</b><div style="font-size:.73rem;color:var(--m);">${assignViewMode==='teacher' ? esc(a.class_level) : esc(a.subject_name)}</div></div>
      <div style="display:flex;gap:4px;align-items:center;">
        <span class="status-chip ${a.status==='Approved'?'chip-green':a.status==='Rejected'?'chip-red':'chip-yellow'}">${esc(a.status)}</span>
        ${canReview && a.status==='Pending' ? `<button class="pill-btn teal-active" onclick="reviewSubjAssign(${a.id},'Approved')">✓</button><button class="mini-del-btn" onclick="reviewSubjAssign(${a.id},'Rejected')">✗</button>` : (!canReview ? `<button class="mini-del-btn" onclick="delSubjAssign(${a.id})">✕</button>` : '')}
      </div>
    </div>`).join("") || `<p style="font-size:.8rem;color:var(--m);">Hakuna somo lililopangiwa hapa.</p>`;

  return `
    <div class="tab-row"><button class="tab-btn ${assignViewMode==='teacher'?'active':''}" onclick="assignViewMode='teacher';${canReview?'renderMkuuTaalumaAdmin':'renderTaalumaTeachers'}();">👩‍🏫 Kwa Jina la Mwalimu</button><button class="tab-btn ${assignViewMode==='class'?'active':''}" onclick="assignViewMode='class';${canReview?'renderMkuuTaalumaAdmin':'renderTaalumaTeachers'}();">🏫 Kwa Darasa</button></div>
    ${selHtml}${rows}`;
}

const _origTTeachV6 = renderTaalumaTeachers;
renderTaalumaTeachers = function (toast) {
  _origTTeachV6(toast);
  const box = $("portalDynamicContent")?.querySelector(".subview-card"); if (!box) return;
  box.querySelectorAll(".list-item-row").forEach(el => { if (el.querySelector(".status-chip")) el.remove(); });
  const hd = Array.from(box.querySelectorAll("p.section-heading")).find(p => p.textContent.includes("Yaliyopangiwa"));
  if (hd) hd.insertAdjacentHTML("afterend", renderCompactAssignHtml(false));
};

const _origMkuuTalV6 = renderMkuuTaalumaAdmin;
renderMkuuTaalumaAdmin = function (toast) {
  _origMkuuTalV6(toast);
  if (mkuuTaalumaTab === "assign") {
    const box = $("portalDynamicContent")?.querySelector(".subview-card"); if (!box) return;
    box.querySelectorAll(".tod-card, p").forEach(el => el.remove());
    box.insertAdjacentHTML("beforeend", renderCompactAssignHtml(true));
  }
};

/* Register Subject kwa Kila Mwanafunzi + Core 7 Bulk */
const CORE_7 = ["Civics", "Kiswahili", "Mathematics", "Biology", "Geography", "English Language", "History"];
const _origTClsV6 = renderTaalumaClasses;
renderTaalumaClasses = function (toast) {
  _origTClsV6(toast);
  const card = $("portalDynamicContent")?.querySelector(".subview-card"); if (!card) return;
  card.querySelector(".info-box-item")?.insertAdjacentHTML("afterend", `<button class="pill-btn teal-active" style="width:100%;margin-bottom:8px;" onclick="bulkRegisterCore7()">✅ Weka Masomo 7 ya Msingi (Core) Kwa ${esc(tClassFilter)} Wote</button>`);
  card.querySelectorAll(".list-item-row").forEach(rw => {
    const btn = rw.querySelector("button[onclick*='viewStudentAcademicRec']");
    if (btn) {
      const m = btn.getAttribute("onclick").match(/'([^']+)'/);
      if (m) btn.insertAdjacentHTML("beforebegin", `<button class="pill-btn teal-active" style="padding:4px 8px;font-size:.7rem;margin-right:4px;" onclick="openRegSubjModal('${esc(m[1])}')">📚 Register Subject</button>`);
    }
  });
};

function openRegSubjModal(adm) {
  const st = studentList.find(s => s.admissionNo === adm); if (!st) return;
  const cur = Array.isArray(st.regSubjects) ? st.regSubjects : [];
  $("infoBadge").textContent = "Register Subject"; $("infoTitle").textContent = `${st.name} (${st.form})`;
  $("infoBody").innerHTML = `
    <p style="font-size:.78rem;color:var(--m);margin-bottom:8px;">Tiki masomo atakayosoma mwanafunzi huyu:</p>
    <div class="two-col-row">${ACADEMIC_SUBJECTS.map(sb => `<label style="display:flex;align-items:center;gap:5px;font-size:.72rem;background:#f8fafc;padding:5px;border:1px solid var(--b);border-radius:6px;"><input type="checkbox" class="rs-chk" value="${esc(sb)}" ${cur.includes(sb) ? "checked" : ""} /> <span>${esc(sb)}</span></label>`).join("")}</div>
    <button class="btn-action" style="background:var(--a);" onclick="saveStudentRegSubjects('${esc(adm)}')">💾 Hifadhi Masomo</button>`;
  $("infoModal").classList.add("active");
}

async function saveStudentRegSubjects(adm) {
  const subs = Array.from(document.querySelectorAll(".rs-chk:checked")).map(c => c.value);
  if (db) await db.from("students").update({ registered_subjects: subs }).eq("admission_no", adm);
  await syncStudentsDb(); closeInfo(); renderTaalumaClasses(`Masomo (${subs.length}) yamesajiliwa kwa ${adm}!`);
}

async function bulkRegisterCore7() {
  if (!confirm(`Weka masomo 7 ya msingi kwa wanafunzi wote wa ${tClassFilter}?`)) return;
  if (db) await db.from("students").update({ registered_subjects: CORE_7 }).eq("form_level", tClassFilter).eq("account_status", "Active");
  await syncStudentsDb(); renderTaalumaClasses(`Masomo 7 ya msingi yamewekwa kwa ${tClassFilter}!`);
}

/* Score Sheet: Chuja Waliosajiliwa Tu + Ruhusu '-' (Dash = ABS) */
function getStdsForSubject(cls, subName) {
  const act = studentList.filter(s => s.form === cls && (s.accountStatus || "Active") === "Active").sort((a, b) => a.name.localeCompare(b.name));
  const anyRegistered = act.some(s => Array.isArray(s.regSubjects) && s.regSubjects.length > 0);
  return anyRegistered ? act.filter(s => Array.isArray(s.regSubjects) && s.regSubjects.includes(subName)) : act;
}

renderTeacherScoreSheetForm = function (slot, toast) {
  const { examId, classLevel, subjectName } = activeTeacherSheet;
  const ex = academicExams.find(x => x.id === examId), sh = examScoresList.find(s => s.exam_id === examId && s.subject_name === subjectName);
  const savedMap = sh?.scores_json || {}, stds = getStdsForSubject(classLevel, subjectName), locked = sh && sh.sheet_status === "Confirmed";
  const rows = stds.map((st, i) => `<tr><td>${esc(st.admissionNo || i + 1)}</td><td style="text-align:left;font-weight:700;">${esc(st.name.toUpperCase())}</td><td>${sexLetter(st.gender)}</td><td><input data-adm="${esc(st.admissionNo)}" class="sc-inp" value="${esc(savedMap[st.admissionNo] ?? '')}" ${locked ? 'disabled' : ''} placeholder="0-100 / -" style="width:68px;padding:4px;text-align:center;" /></td></tr>`).join("");
  slot.innerHTML = `<div style="background:#f8fafc;border:1px solid var(--b);border-radius:14px;padding:12px;margin-top:10px;"><div style="display:flex;justify-content:space-between;margin-bottom:8px;"><button class="pill-btn" onclick="activeTeacherSheet=null;renderStaffSubPage();">← Rudi</button><div style="display:flex;gap:5px;"><button class="pill-btn active" onclick="exportScoreSheetDoc(${examId},'${esc(subjectName)}','pdf')">📄 PDF</button><button class="pill-btn teal-active" onclick="exportScoreSheetDoc(${examId},'${esc(subjectName)}','word')">📝 Word</button></div></div>${toast ? `<div class="toast-msg">${esc(toast)}</div>` : ""}<div style="text-align:center;font-size:.75rem;margin-bottom:8px;"><b>TASNIM MUSLIM SEC • ${esc(classLevel)} • ${esc(subjectName)}</b><br><small>Andika 0–100 au <b>-</b> kwa asiyefanya (ABS)</small></div><div class="table-scroll"><table class="data-table" border="1" style="text-align:center;"><thead><tr><th>C/NO</th><th style="text-align:left;">STUDENT NAME</th><th>SEX</th><th>SCORE</th></tr></thead><tbody>${rows || '<tr><td colspan="4">Hakuna waliosajiliwa somo hili.</td></tr>'}</tbody></table></div>${!locked ? `<div class="two-col-row" style="margin-top:10px;margin-bottom:0;"><button class="btn-action" style="background:var(--p);" onclick="saveTeacherScores('Draft')">💾 Save Draft</button><button class="btn-action" style="background:var(--a);" onclick="saveTeacherScores('Submitted')">📤 Submit Kwa Mtaaluma</button></div>` : `<div class="toast-msg" style="margin-top:8px;">✅ Confirmed na Mtaaluma.</div>`}</div>`;
};

saveTeacherScores = async function (status) {
  const { examId, classLevel, subjectName } = activeTeacherSheet, map = {}; let errMsg = "";
  document.querySelectorAll(".sc-inp").forEach(inp => {
    const raw = inp.value.trim().toUpperCase();
    if (raw !== "") {
      if (raw !== "-" && raw !== "X" && (isNaN(Number(raw)) || Number(raw) < 0 || Number(raw) > 100)) errMsg = "Alama lazima ziwe 0–100 au '-' (ABS)!";
      map[inp.getAttribute("data-adm")] = raw;
    }
  });
  if (errMsg) { alert(errMsg); return; }
  if (db) { await db.from("exam_scores").upsert([{ exam_id: examId, class_level: classLevel, subject_name: subjectName, staff_id: currentStaffObj.id, teacher_name: currentStaffObj.name, scores_json: map, sheet_status: status }], { onConflict: "exam_id,subject_name" }); await syncTaalumaBase(); }
  renderStaffSubPage(status === "Draft" ? "💾 Draft imehifadhiwa!" : "📤 Score Sheet imetumwa!");
};

/* Broadsheet & Individual Report: Hesabu kwa Masomo Aliyosajiliwa + '-' = ABS + Compile & Submit kwa Mkuu */
computeBroadsheet = function (examId) {
  const ex = academicExams.find(e => e.id === examId); if (!ex) return null;
  const subs = ex.subjects_json || [], stds = studentList.filter(s => s.form === ex.class_level && (s.accountStatus || "Active") === "Active").sort((a, b) => a.name.localeCompare(b.name));
  const anyReg = stds.some(s => Array.isArray(s.regSubjects) && s.regSubjects.length > 0);
  const rows = stds.map(st => {
    const stReg = (anyReg && Array.isArray(st.regSubjects) && st.regSubjects.length) ? subs.filter(sb => st.regSubjects.includes(sb)) : subs;
    const scores = {}; let total = 0, satCount = 0; const ptsList = [];
    subs.forEach(sb => {
      if (!stReg.includes(sb)) { scores[sb] = { raw: null, grade: "-", disp: "-", reg: false }; return; }
      const sh = examScoresList.find(s => s.exam_id === ex.id && s.subject_name === sb);
      const raw = sh?.scores_json?.[st.admissionNo];
      if (raw !== undefined && raw !== "" && raw !== "-" && String(raw).toUpperCase() !== "X") {
        const num = Number(raw), gr = calcGrade(num);
        scores[sb] = { raw: num, grade: gr, disp: `${num} ${gr}`, reg: true };
        total += num; satCount++; ptsList.push(gradePt(gr));
      } else {
        scores[sb] = { raw: null, grade: "ABS", disp: "ABS", reg: true };
      }
    });
    const regCount = stReg.length || subs.length;
    const avg = (regCount > 0 && satCount > 0) ? (total / regCount) : 0;
    ptsList.sort((a, b) => a - b);
    let pts = 0, div = "ABS";
    if (satCount > 0) {
      if (satCount < 7) { div = "INC"; pts = ptsList.reduce((a, b) => a + b, 0); }
      else { pts = ptsList.slice(0, 7).reduce((a, b) => a + b, 0); div = pts <= 17 ? "I" : pts <= 21 ? "II" : pts <= 25 ? "III" : pts <= 33 ? "IV" : "0"; }
    }
    return { st, regCount, stSubs: stReg, sex: sexLetter(st.gender), scores, total, satCount, avg, pts, div, pos: "-" };
  });
  const satRows = rows.filter(r => r.satCount > 0).sort((a, b) => b.avg - a.avg);
  satRows.forEach((r, i) => { r.pos = (i > 0 && Math.abs(r.avg - satRows[i - 1].avg) < 0.001) ? satRows[i - 1].pos : (i + 1); });
  const subStats = {};
  subs.forEach(sb => { let sum = 0, cnt = 0; const dist = { A:0,B:0,C:0,D:0,F:0,SUM:0 }; rows.forEach(r => { const sc = r.scores[sb]; if (sc.raw !== null) { sum += sc.raw; cnt++; dist[sc.grade]++; dist.SUM++; } }); const a = cnt > 0 ? sum / cnt : 0; subStats[sb] = { avg: a, grade: cnt > 0 ? calcGrade(a) : "-", pos: "-", dist }; });
  Object.keys(subStats).filter(sb => subStats[sb].dist.SUM > 0).sort((a, b) => subStats[b].avg - subStats[a].avg).forEach((sb, i) => { subStats[sb].pos = i + 1; });
  const classAvg = satRows.length ? (satRows.reduce((s, r) => s + r.avg, 0) / satRows.length) : 0;
  const perf = {}; ["I","II","III","IV","0","INC","ABS"].forEach(d => { perf[d] = { F:0,M:0,T:0 }; });
  rows.forEach(r => { perf[r.div][r.sex]++; perf[r.div].T++; });
  const passed = { F: perf.I.F+perf.II.F+perf.III.F+perf.IV.F, M: perf.I.M+perf.II.M+perf.III.M+perf.IV.M }; passed.T = passed.F + passed.M;
  const failed = { F: perf["0"].F, M: perf["0"].M, T: perf["0"].T };
  return { ex, subs, rows, satCountTotal: rows.length - perf.ABS.T, subStats, classAvg, perf, passed, failed };
};

const _origResGateV6 = renderTaalumaResults;
renderTaalumaResults = function (toast) {
  if (role === "mkuu") {
    const savedEx = academicExams;
    academicExams = savedEx.filter(e => e.exam_scope !== "Internal" || e.submitted_to_head);
    _origResGateV6(toast);
    academicExams = savedEx; return;
  }
  _origResGateV6(toast);
  const ex = academicExams.find(e => e.id === selectedResultExamId);
  const card = $("portalDynamicContent")?.querySelector(".subview-card");
  if (ex && card && role === "staff") {
    card.querySelector(".tab-row")?.insertAdjacentHTML("beforebegin", `
      <div style="margin-bottom:8px;">
        <button class="btn-action" style="background:${ex.submitted_to_head ? 'var(--s)' : 'var(--p)'};" onclick="submitCompiledToHead(${ex.id})">
          ${ex.submitted_to_head ? '✅ Yameshawasilishwa kwa Mkuu (Submitted)' : '📤 Compile &amp; Submit Results to Headmaster'}
        </button>
      </div>`);
  }
};

async function submitCompiledToHead(examId) {
  if (db) await db.from("academic_exams").update({ submitted_to_head: true }).eq("id", examId);
  await syncTaalumaBase(); renderTaalumaResults("Matokeo yamekusanywa na kuwasilishwa kwa Mkuu wa Shule!");
}

syncDeptLeaders(); syncTaalumaBase(); syncStudentsDb(); syncSettings();
