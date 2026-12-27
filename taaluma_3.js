/* === TAALUMA HATUA 3: MASTER_RESULTS BROADSHEET & INDIVIDUAL REPORT === */
let selectedResultExamId = null, resSubTab = "broadsheet", activeRepAdm = "";

function autoRemarkSw(g) {
  return { A: "Vizuri Sana", B: "Vizuri", C: "Wastani", D: "Dhaifu", F: "Ongeza Bidii", X: "Hakufanya" }[g] || "-";
}

function computeBroadsheet(examId) {
  const ex = academicExams.find(e => e.id === examId);
  if (!ex) return null;
  const subs = ex.subjects_json || [];
  const stds = studentList.filter(s => s.form === ex.class_level && (s.accountStatus || "Active") === "Active").sort((a, b) => a.name.localeCompare(b.name));

  const rows = stds.map(st => {
    const scores = {}; let total = 0, satCount = 0; const ptsList = [];
    subs.forEach(sb => {
      const sh = examScoresList.find(s => s.exam_id === ex.id && s.subject_name === sb);
      const raw = sh?.scores_json?.[st.admissionNo];
      if (raw !== undefined && raw !== "" && String(raw).toUpperCase() !== "X") {
        const num = Number(raw), gr = calcGrade(num);
        scores[sb] = { raw: num, grade: gr, disp: `${num} ${gr}` };
        total += num; satCount++; ptsList.push(gradePt(gr));
      } else {
        scores[sb] = { raw: null, grade: "X", disp: raw === "X" ? "X" : "-" };
      }
    });
    const avg = (subs.length > 0 && satCount > 0) ? (total / subs.length) : 0;
    ptsList.sort((a, b) => a - b);
    let pts = 0, div = "ABS";
    if (satCount > 0) {
      if (satCount < 7) { div = "INC"; pts = ptsList.reduce((a, b) => a + b, 0); }
      else {
        pts = ptsList.slice(0, 7).reduce((a, b) => a + b, 0);
        div = pts <= 17 ? "I" : pts <= 21 ? "II" : pts <= 25 ? "III" : pts <= 33 ? "IV" : "0";
      }
    }
    return { st, sex: sexLetter(st.gender), scores, total, satCount, avg, pts, div, pos: "-" };
  });

  const satRows = rows.filter(r => r.satCount > 0).sort((a, b) => b.avg - a.avg);
  satRows.forEach((r, i) => {
    r.pos = (i > 0 && Math.abs(r.avg - satRows[i - 1].avg) < 0.001) ? satRows[i - 1].pos : (i + 1);
  });

  /* Muhtasari kwa Kila Somo + Nafasi ya Somo */
  const subStats = {};
  subs.forEach(sb => {
    let sum = 0, cnt = 0; const dist = { A: 0, B: 0, C: 0, D: 0, F: 0, SUM: 0 };
    rows.forEach(r => {
      const sc = r.scores[sb];
      if (sc.raw !== null) { sum += sc.raw; cnt++; dist[sc.grade]++; dist.SUM++; }
    });
    const sAvg = cnt > 0 ? sum / cnt : 0;
    subStats[sb] = { avg: sAvg, grade: cnt > 0 ? calcGrade(sAvg) : "-", pos: "-", dist };
  });
  Object.keys(subStats).filter(sb => subStats[sb].dist.SUM > 0)
    .sort((a, b) => subStats[b].avg - subStats[a].avg)
    .forEach((sb, i) => { subStats[sb].pos = i + 1; });

  const classAvg = satRows.length ? (satRows.reduce((s, r) => s + r.avg, 0) / satRows.length) : 0;

  /* Performance Summary F / M / TOTAL */
  const perf = {};
  ["I", "II", "III", "IV", "0", "INC", "ABS"].forEach(d => { perf[d] = { F: 0, M: 0, T: 0 }; });
  rows.forEach(r => { perf[r.div][r.sex]++; perf[r.div].T++; });
  const passed = { F: perf.I.F + perf.II.F + perf.III.F + perf.IV.F, M: perf.I.M + perf.II.M + perf.III.M + perf.IV.M };
  passed.T = passed.F + passed.M;
  const failed = { F: perf["0"].F, M: perf["0"].M, T: perf["0"].T };
  const satTot = rows.length - perf.ABS.T;

  return { ex, subs, rows, satCountTotal: satTot, subStats, classAvg, perf, passed, failed };
}

function renderTaalumaResults(toast) {
  const internals = academicExams.filter(e => e.exam_scope === "Internal");
  if (!selectedResultExamId && internals.length) selectedResultExamId = internals[0].id;
  const exOpts = internals.map(e => `<option value="${e.id}" ${e.id === selectedResultExamId ? "selected" : ""}>${esc(e.title)} (${esc(e.class_level)})</option>`).join("");
  const backJs = role === "mkuu" ? "renderMkuuHome()" : "taalumaSub='home';renderTaalumaPortal();";

  if (!internals.length) {
    $("portalDynamicContent").innerHTML = `<div class="subview-card"><div class="subview-header"><h2 class="subview-title">📊 Results</h2><button class="subview-back-btn" onclick="${backJs}">← Rudi</button></div><p style="font-size:.84rem;color:var(--m);">Hakuna mtihani uliofunguliwa bado. Nenda Examinations ufungue mtihani.</p></div>`;
    return;
  }

  const bs = computeBroadsheet(selectedResultExamId);
  const subTabs = `<div class="tab-row"><button class="tab-btn ${resSubTab === 'broadsheet' ? 'active' : ''}" onclick="resSubTab='broadsheet';renderTaalumaResults();">📋 MASTER_RESULTS</button><button class="tab-btn ${resSubTab === 'individual' ? 'active' : ''}" onclick="resSubTab='individual';renderTaalumaResults();">📄 INDIVIDUAL_REPORT</button></div>`;

  let content = "";
  if (resSubTab === "broadsheet" && bs) {
    const subHdrs = bs.subs.map(s => `<th>${esc(s.slice(0, 7))}</th>`).join("");
    const stdRows = bs.rows.map((r, i) => `<tr><td>${i + 1}</td><td style="text-align:left;white-space:nowrap;"><b>${esc(r.st.name.toUpperCase())}</b></td><td>${r.sex}</td>${bs.subs.map(sb => `<td>${esc(r.scores[sb].disp)}</td>`).join("")}<td><b>${r.satCount ? r.total : '-'}</b></td><td><b>${r.satCount ? r.avg.toFixed(1) : '-'}</b></td><td>${r.satCount ? r.pts : '-'}</td><td><b>${r.div}</b></td><td><b>${r.pos}</b></td></tr>`).join("");
    const sumRow = (lbl, fn) => `<tr style="background:#f1f5f9;font-weight:700;"><td colspan="3">${lbl}</td>${bs.subs.map(sb => `<td>${fn(sb)}</td>`).join("")}<td colspan="5"></td></tr>`;
    const perfRows = ["I", "II", "III", "IV", "0", "INC", "ABS"].map(k => `<tr><td style="text-align:left;"><b>${k === 'ABS' ? 'ABSENTEES' : k === 'INC' ? 'INCOMPLETE (INC)' : 'DIVISION ' + k}</b></td><td>${bs.perf[k].F}</td><td>${bs.perf[k].M}</td><td><b>${bs.perf[k].T}</b></td></tr>`).join("");
    const passPct = bs.satCountTotal > 0 ? ((bs.passed.T / bs.satCountTotal) * 100).toFixed(1) + "%" : "0.0%";
    const failPct = bs.satCountTotal > 0 ? ((bs.failed.T / bs.satCountTotal) * 100).toFixed(1) + "%" : "0.0%";
    const distRows = bs.subs.map(sb => { const d = bs.subStats[sb].dist; return `<tr><td style="text-align:left;"><b>${esc(sb)}</b></td><td>${d.A}</td><td>${d.B}</td><td>${d.C}</td><td>${d.D}</td><td>${d.F}</td><td><b>${d.SUM}</b></td></tr>`; }).join("");

    content = `
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;">
        <button class="pill-btn active" onclick="exportBroadsheetDoc('pdf')">📄 Broadsheet PDF (Landscape)</button>
        <button class="pill-btn teal-active" onclick="exportBroadsheetDoc('word')">📝 Word (.doc)</button>
        <button class="pill-btn" style="background:#dcfce7;color:#15803d;" onclick="exportBroadsheetDoc('csv')">📥 Excel (CSV)</button>
      </div>
      <div class="table-scroll"><table class="data-table" border="1" style="text-align:center;">
        <thead><tr><th>S/N</th><th style="text-align:left;">STUDENTS NAME</th><th>SEX</th>${subHdrs}<th>TOTAL</th><th>AVG</th><th>PTS</th><th>DIV</th><th>POS</th></tr></thead>
        <tbody>${stdRows}${sumRow("SUBJECT AVERAGE", sb => bs.subStats[sb].dist.SUM ? bs.subStats[sb].avg.toFixed(1) : "-")}${sumRow("SUBJECT GRADE", sb => bs.subStats[sb].grade)}${sumRow("SUBJECT POSITION", sb => bs.subStats[sb].pos)}<tr style="background:#e0f2fe;font-weight:800;"><td colspan="3">CLASS AVERAGE</td><td colspan="${bs.subs.length + 5}">${bs.classAvg.toFixed(2)}</td></tr></tbody>
      </table></div>
      <p class="section-heading" style="margin-top:12px;">PERFORMANCE SUMMARY</p>
      <div class="table-scroll"><table class="data-table" border="1" style="text-align:center;">
        <thead><tr><th style="text-align:left;">CATEGORY</th><th>F</th><th>M</th><th>TOTAL</th></tr></thead>
        <tbody>${perfRows}<tr><td style="text-align:left;"><b>TOTAL SAT / REGISTERED</b></td><td colspan="3"><b>${bs.satCountTotal} / ${bs.rows.length}</b></td></tr><tr style="background:#dcfce7;"><td style="text-align:left;"><b>PASSED (Div I-IV)</b></td><td>${bs.passed.F}</td><td>${bs.passed.M}</td><td><b>${bs.passed.T} (${passPct})</b></td></tr><tr style="background:#fee2e2;"><td style="text-align:left;"><b>FAILED (Div 0)</b></td><td>${bs.failed.F}</td><td>${bs.failed.M}</td><td><b>${bs.failed.T} (${failPct})</b></td></tr></tbody>
      </table></div>
      <p class="section-heading" style="margin-top:12px;">DIVISION SUMMARY PER SUBJECT (A - F)</p>
      <div class="table-scroll"><table class="data-table" border="1" style="text-align:center;"><thead><tr><th style="text-align:left;">SUBJECT</th><th>A</th><th>B</th><th>C</th><th>D</th><th>F</th><th>SUM</th></tr></thead><tbody>${distRows}</tbody></table></div>`;
  } else if (bs) {
    content = renderIndividualReportTab(bs);
  }

  $("portalDynamicContent").innerHTML = `
    <div class="subview-card">
      <div class="subview-header"><h2 class="subview-title">📊 Results &amp; Reports</h2><button class="subview-back-btn" onclick="${backJs}">← Rudi</button></div>
      ${toast ? `<div class="toast-msg">${esc(toast)}</div>` : ""}
      <select class="form-select" onchange="selectedResultExamId=Number(this.value);activeRepAdm='';renderTaalumaResults();">${exOpts}</select>
      ${subTabs}${content}
    </div>`;
}
function getReportExtra(examId, admNo) {
  return reportExtrasList.find(x => x.exam_id === examId && x.admission_no === admNo) || {
    quran_score: "", arabic_score: "", dini_comment: "", dini_sign: "", conduct_json: {}, academic_comment: ""
  };
}

function renderIndividualReportTab(bs) {
  if (!bs.rows.length) return `<p style="font-size:.82rem;color:var(--m);">Hakuna wanafunzi katika darasa hili.</p>`;
  if (!activeRepAdm || !bs.rows.find(r => r.st.admissionNo === activeRepAdm)) activeRepAdm = bs.rows[0].st.admissionNo;
  const stdOpts = bs.rows.map((r, i) => `<option value="${esc(r.st.admissionNo)}" ${r.st.admissionNo === activeRepAdm ? "selected" : ""}>${i + 1}. ${esc(r.st.name)} (${esc(r.st.admissionNo)})</option>`).join("");
  const row = bs.rows.find(r => r.st.admissionNo === activeRepAdm);
  const ext = getReportExtra(bs.ex.id, activeRepAdm);

  const subRows = bs.subs.map(sb => {
    const sc = row.scores[sb];
    const mk = sc.raw !== null ? sc.raw : sc.disp;
    return `<tr><td style="text-align:left;"><b>${esc(sb.toUpperCase())}</b></td><td>${esc(mk)}</td><td><b>${esc(sc.grade)}</b></td><td>${esc(autoRemarkSw(sc.grade))}</td></tr>`;
  }).join("");
  const maxTot = bs.subs.length * 100;
  const condItems = [
    ["a", "Kutii na kufuata sheria za shule"], ["b", "Heshima kwa walimu na wanafunzi wenzake"],
    ["c", "Kuhudhuria katika ibada"], ["d", "Kuhudhuria darasani"],
    ["e", "Kujituma katika shughuli za nje"], ["f", "Usafi wa kimwili na mavazi"], ["g", "Kushiriki katika michezo"]
  ];
  const condRows = condItems.map(([k, lbl]) => {
    const cg = ext.conduct_json?.[k]?.g || "B", cm = ext.conduct_json?.[k]?.m || "Nzuri";
    return `<tr><td style="text-align:left;">(${k}) ${lbl}</td><td><select id="cg_${k}" style="padding:3px;">${["A","B","C","D","F"].map(x=>`<option ${cg===x?"selected":""}>${x}</option>`).join("")}</select></td><td><input id="cm_${k}" value="${esc(cm)}" style="width:100%;padding:3px;" /></td></tr>`;
  }).join("");

  const qSc = ext.quran_score, aSc = ext.arabic_score || (row.scores["Arabic"]?.raw ?? "");
  return `
    <select class="form-select" onchange="activeRepAdm=this.value;renderTaalumaResults();">${stdOpts}</select>
    <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;">
      <button class="pill-btn active" onclick="exportSingleReportDoc('${esc(activeRepAdm)}','pdf')">📄 Ripoti Hii (PDF)</button>
      <button class="pill-btn teal-active" onclick="exportSingleReportDoc('${esc(activeRepAdm)}','word')">📝 Ripoti Hii (Word)</button>
      <button class="pill-btn" style="background:#7c3aed;color:#fff;" onclick="exportAllClassReportsDoc('pdf')">📚 Darasa Zima (PDF)</button>
      <button class="pill-btn" style="background:#0f2942;color:#fff;" onclick="exportAllClassReportsDoc('word')">📚 Darasa Zima (Word)</button>
    </div>
    <div class="tod-card" style="background:#fff;border:1.5px solid var(--p);">
      <div style="text-align:center;font-size:.82rem;margin-bottom:8px;"><b>${esc(schoolSettings.name.toUpperCase())}</b><br><b>TAARIFA YA MAENDELEO YA MWANAFUNZI KITAALUMA NA NIDHAMU</b><br><small>${esc(bs.ex.title)}</small></div>
      <div class="tod-row"><span>Jina: <b>${esc(row.st.name.toUpperCase())}</b></span><span>Kidato: <b>${esc(bs.ex.class_level)}</b></span></div>
      <div class="tod-row"><span>S/N: <b>${esc(row.st.admissionNo)}</b></span><span>Jinsia: <b>${row.sex}</b></span></div>
      <p class="section-heading">SEHEMU A: MAENDELEO YA KITAALUMA</p>
      <div class="table-scroll"><table class="data-table" border="1" style="text-align:center;"><thead><tr><th style="text-align:left;">SOMO</th><th>ALAMA</th><th>GREDI</th><th>MAONI</th></tr></thead><tbody>${subRows}<tr style="background:#f1f5f9;"><td><b>JUMLA</b></td><td colspan="3"><b>${row.total} kati ya ${maxTot}</b></td></tr></tbody></table></div>
      <div class="info-box-item" style="margin-top:8px;">Wastani: <b>${row.avg.toFixed(2)}</b> | Division: <b>${row.div}</b> | Pointi: <b>${row.pts}</b> | Nafasi: <b>${row.pos} kati ya ${bs.rows.length}</b><br>Maendeleo yake kitaaluma ni: <b>${autoRemarkSw(calcGrade(row.avg))}</b></div>

      <form onsubmit="saveReportExtrasForm(event,${bs.ex.id},'${esc(activeRepAdm)}')">
        <p class="section-heading">SEHEMU B: MAENDELEO YA MASOMO YA DINI</p>
        <div class="two-col-row"><input id="exQuran" class="form-input" style="margin:0;" value="${esc(qSc)}" placeholder="Quran &amp; Hadithi (Alama)" /><input id="exArabic" class="form-input" style="margin:0;" value="${esc(aSc)}" placeholder="Lugha ya Kiarabu (Alama)" /></div>
        <div class="two-col-row"><input id="exDiniCom" class="form-input" style="margin:0;" value="${esc(ext.dini_comment)}" placeholder="Maoni ya Mwalimu wa Dini" /><input id="exDiniSign" class="form-input" style="margin:0;" value="${esc(ext.dini_sign)}" placeholder="Jina/Saini Mwalimu wa Dini" /></div>

        <p class="section-heading">SEHEMU C: MAENDELEO YA KINIDHAMU</p>
        <div class="table-scroll"><table class="data-table" border="1"><thead><tr><th style="text-align:left;">TABIA</th><th>GREDI</th><th>MAONI</th></tr></thead><tbody>${condRows}</tbody></table></div>
        <input id="exAcadCom" class="form-input" style="margin-top:8px;" value="${esc(ext.academic_comment)}" placeholder="Maoni ya Mwalimu wa Taaluma..." />
        <button class="btn-action" style="background:var(--a);">💾 Hifadhi Sehemu B &amp; C (Supabase)</button>
      </form>
    </div>`;
}

async function saveReportExtrasForm(e, examId, admNo) {
  e.preventDefault();
  const conduct = {};
  ["a", "b", "c", "d", "e", "f", "g"].forEach(k => { conduct[k] = { g: $(`cg_${k}`).value, m: $(`cm_${k}`).value.trim() }; });
  const row = {
    exam_id: examId, admission_no: admNo, quran_score: $("exQuran").value.trim(), arabic_score: $("exArabic").value.trim(),
    dini_comment: $("exDiniCom").value.trim(), dini_sign: $("exDiniSign").value.trim(), conduct_json: conduct, academic_comment: $("exAcadCom").value.trim()
  };
  if (db) { await db.from("student_report_extras").upsert([row], { onConflict: "exam_id,admission_no" }); await syncTaalumaBase(); }
  renderTaalumaResults("Sehemu B & C zimehifadhiwa!");
}
function exportBroadsheetDoc(fmt) {
  const bs = computeBroadsheet(selectedResultExamId); if (!bs) return;
  const exTitle = `${bs.ex.title} (${bs.ex.class_level} - ${bs.ex.exam_year})`;
  if (fmt === "csv") {
    const hdr = ["S/N", "STUDENTS NAME", "SEX", ...bs.subs, "TOTAL", "AVERAGE", "POINTS", "DIVISION", "POSITION"];
    const rows = [hdr, ...bs.rows.map((r, i) => [i + 1, r.st.name.toUpperCase(), r.sex, ...bs.subs.map(sb => r.scores[sb].disp), r.satCount ? r.total : "-", r.satCount ? r.avg.toFixed(1) : "-", r.satCount ? r.pts : "-", r.div, r.pos])];
    rows.push(["", "SUBJECT AVERAGE", "", ...bs.subs.map(sb => bs.subStats[sb].dist.SUM ? bs.subStats[sb].avg.toFixed(1) : "-")]);
    rows.push(["", "SUBJECT GRADE", "", ...bs.subs.map(sb => bs.subStats[sb].grade)]);
    rows.push(["", "SUBJECT POSITION", "", ...bs.subs.map(sb => bs.subStats[sb].pos)]);
    rows.push(["", "CLASS AVERAGE", "", bs.classAvg.toFixed(2)]);
    downloadCsv(`MASTER_RESULTS_${bs.ex.class_level}_${bs.ex.exam_year}.csv`, rows); return;
  }
  if (fmt === "word") {
    const sh = bs.subs.map(s => `<th>${esc(s.slice(0, 7))}</th>`).join("");
    const sr = bs.rows.map((r, i) => `<tr><td>${i + 1}</td><td style="text-align:left;">${esc(r.st.name.toUpperCase())}</td><td>${r.sex}</td>${bs.subs.map(sb => `<td>${esc(r.scores[sb].disp)}</td>`).join("")}<td>${r.satCount ? r.total : '-'}</td><td>${r.satCount ? r.avg.toFixed(1) : '-'}</td><td>${r.satCount ? r.pts : '-'}</td><td><b>${r.div}</b></td><td><b>${r.pos}</b></td></tr>`).join("");
    const pr = ["I","II","III","IV","0","INC","ABS"].map(k => `<tr><td style="text-align:left;">${k==='ABS'?'ABSENTEES':k==='INC'?'INCOMPLETE':'DIV '+k}</td><td>${bs.perf[k].F}</td><td>${bs.perf[k].M}</td><td><b>${bs.perf[k].T}</b></td></tr>`).join("");
    const dr = bs.subs.map(sb => { const d = bs.subStats[sb].dist; return `<tr><td style="text-align:left;">${esc(sb)}</td><td>${d.A}</td><td>${d.B}</td><td>${d.C}</td><td>${d.D}</td><td>${d.F}</td><td><b>${d.SUM}</b></td></tr>`; }).join("");
    downloadWordDoc(`MASTER_RESULTS_${bs.ex.class_level}.doc`, `<h3 style="text-align:center;">${esc(schoolSettings.name.toUpperCase())}<br>${esc(exTitle)}</h3><table><thead><tr><th>S/N</th><th>STUDENT NAME</th><th>SEX</th>${sh}<th>TOT</th><th>AVG</th><th>PTS</th><th>DIV</th><th>POS</th></tr></thead><tbody>${sr}</tbody></table><h4>PERFORMANCE SUMMARY</h4><table><thead><tr><th>CATEGORY</th><th>F</th><th>M</th><th>TOTAL</th></tr></thead><tbody>${pr}</tbody></table><h4>GRADE DISTRIBUTION</h4><table><thead><tr><th>SUBJECT</th><th>A</th><th>B</th><th>C</th><th>D</th><th>F</th><th>SUM</th></tr></thead><tbody>${dr}</tbody></table>`);
    return;
  }
  if (!(window.jspdf && window.jspdf.jsPDF)) { alert("Fungua kwenye Chrome (https://) kupakua PDF!"); return; }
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
    vals.forEach((v, i) => {
      doc.rect(x, y, cols[i], 5.5);
      doc.text(String(v).slice(0, i === 1 ? 26 : 8), i === 1 ? x + 1 : x + cols[i] / 2, y + 3.8, i === 1 ? {} : { align: "center" });
      x += cols[i];
    });
    y += 5.5;
  };
  drawRow(hdrs, true, true);
  bs.rows.forEach((r, i) => drawRow([i + 1, r.st.name.toUpperCase(), r.sex, ...bs.subs.map(sb => r.scores[sb].disp), r.satCount ? r.total : "-", r.satCount ? r.avg.toFixed(1) : "-", r.satCount ? r.pts : "-", r.div, r.pos], false, false));
  drawRow(["", "SUBJECT AVG", "", ...bs.subs.map(sb => bs.subStats[sb].dist.SUM ? bs.subStats[sb].avg.toFixed(1) : "-"), "", "", "", "", ""], true, true);
  drawRow(["", "SUBJECT GRADE", "", ...bs.subs.map(sb => bs.subStats[sb].grade), "", "", "", "", ""], true, false);
  drawRow(["", "SUBJECT POS", "", ...bs.subs.map(sb => bs.subStats[sb].pos), "", "", "", "", ""], true, false);
  y += 5; if (y > 165) { doc.addPage(); y = 14; }
  doc.setFontSize(8.5); doc.setFont(undefined, "bold"); doc.text(`CLASS AVERAGE: ${bs.classAvg.toFixed(2)}  |  SAT: ${bs.satCountTotal}/${bs.rows.length}  |  PASSED: ${bs.passed.T}  |  FAILED: ${bs.failed.T}`, L, y);
  saveJsPdfMobile(doc, `MASTER_RESULTS_${bs.ex.class_level}_${bs.ex.exam_year}.pdf`);
}

function buildSingleReportHtml(bs, row) {
  const ext = getReportExtra(bs.ex.id, row.st.admissionNo), maxTot = bs.subs.length * 100;
  const subRows = bs.subs.map(sb => { const sc = row.scores[sb]; return `<tr><td style="text-align:left;">${esc(sb.toUpperCase())}</td><td>${sc.raw !== null ? sc.raw : sc.disp}</td><td><b>${sc.grade}</b></td><td>${autoRemarkSw(sc.grade)}</td></tr>`; }).join("");
  const aSc = ext.arabic_score || (row.scores["Arabic"]?.raw ?? "");
  const condItems = [["a","Kutii na kufuata sheria za shule"],["b","Heshima kwa walimu na wanafunzi wenzake"],["c","Kuhudhuria katika ibada"],["d","Kuhudhuria darasani"],["e","Kujituma katika shughuli za nje"],["f","Usafi wa kimwili na mavazi"],["g","Kushiriki katika michezo"]];
  const condRows = condItems.map(([k, l]) => `<tr><td style="text-align:left;">(${k}) ${l}</td><td><b>${esc(ext.conduct_json?.[k]?.g || "B")}</b></td><td>${esc(ext.conduct_json?.[k]?.m || "Nzuri")}</td></tr>`).join("");
  return `
    <div style="text-align:center;"><b>${esc(schoolSettings.name.toUpperCase())}</b><br><b>TAARIFA YA MAENDELEO YA MWANAFUNZI KITAALUMA NA NIDHAMU</b><br><small>${esc(bs.ex.title)}</small></div>
    <p><b>Jina:</b> ${esc(row.st.name.toUpperCase())} &nbsp; | &nbsp; <b>Kidato:</b> ${esc(bs.ex.class_level)} &nbsp; | &nbsp; <b>S/N:</b> ${esc(row.st.admissionNo)}</p>
    <h4>SEHEMU A: MAENDELEO YA KITAALUMA</h4>
    <table><thead><tr><th>SOMO</th><th>ALAMA</th><th>GREDI</th><th>MAONI</th></tr></thead><tbody>${subRows}<tr><td><b>JUMLA</b></td><td colspan="3"><b>${row.total} kati ya ${maxTot}</b></td></tr></tbody></table>
    <p>Mwanao amepata jumla ya alama <b>${row.total}</b> kati ya <b>${maxTot}</b>. Wastani: <b>${row.avg.toFixed(2)}</b> | Division: <b>${row.div}</b> | Pointi: <b>${row.pts}</b> | Nafasi: <b>${row.pos} kati ya ${bs.rows.length}</b>. Maendeleo yake kitaaluma ni: <b>${autoRemarkSw(calcGrade(row.avg))}</b>.</p>
    <h4>SEHEMU B: MAENDELEO YA MASOMO YA DINI</h4>
    <table><thead><tr><th>SOMO</th><th>ALAMA</th><th>GREDI</th><th>MAONI</th></tr></thead><tbody><tr><td style="text-align:left;">QURAN NA HADITHI</td><td>${esc(ext.quran_score || "-")}</td><td>${esc(calcGrade(ext.quran_score))}</td><td>${esc(autoRemarkSw(calcGrade(ext.quran_score)))}</td></tr><tr><td style="text-align:left;">LUGHA YA KIARABU</td><td>${esc(aSc || "-")}</td><td>${esc(calcGrade(aSc))}</td><td>${esc(autoRemarkSw(calcGrade(aSc)))}</td></tr></tbody></table>
    <p><b>Maoni ya Mwalimu wa Dini:</b> ${esc(ext.dini_comment || "____________________")} &nbsp; | &nbsp; <b>Saini:</b> ${esc(ext.dini_sign || "____________")}</p>
    <h4>SEHEMU C: MAENDELEO YA KINIDHAMU</h4>
    <table><thead><tr><th>TABIA</th><th>GREDI</th><th>MAONI</th></tr></thead><tbody>${condRows}</tbody></table>
    <p><b>Maoni ya Mwalimu wa Taaluma:</b> ${esc(ext.academic_comment || "____________________")}<br><br><b>Saini ya Mwalimu wa Taaluma:</b> ____________________ &nbsp;&nbsp; <b>Saini ya Mkuu wa Shule:</b> ____________________</p>`;
}

function drawSingleReportOnPdf(doc, bs, row) {
  const ext = getReportExtra(bs.ex.id, row.st.admissionNo), L = 12, W = 186; let y = 12;
  doc.setFontSize(12); doc.setFont(undefined, "bold"); doc.text(String(schoolSettings.name).toUpperCase(), 105, y, { align: "center" }); y += 5;
  doc.setFontSize(9.5); doc.text("TAARIFA YA MAENDELEO YA MWANAFUNZI KITAALUMA NA NIDHAMU", 105, y, { align: "center" }); y += 4.5;
  doc.setFontSize(8.5); doc.text(String(bs.ex.title), 105, y, { align: "center" }); y += 4;
  doc.line(L, y, L + W, y); y += 5;
  doc.text(`JINA: ${row.st.name.toUpperCase()}   |   KIDATO: ${bs.ex.class_level}   |   S/N: ${row.st.admissionNo}`, L, y); y += 5;

  const putTbl = (hdrs, widths, rws) => {
    doc.setFontSize(7.5); doc.setFont(undefined, "bold"); doc.setFillColor(226, 232, 240); doc.rect(L, y, W, 5.5, "F");
    let x = L; hdrs.forEach((h, i) => { doc.rect(x, y, widths[i], 5.5); doc.text(h, i === 0 ? x + 2 : x + widths[i] / 2, y + 3.8, i === 0 ? {} : { align: "center" }); x += widths[i]; });
    y += 5.5; doc.setFont(undefined, "normal");
    rws.forEach(rw => {
      x = L; rw.forEach((v, i) => { doc.rect(x, y, widths[i], 5); doc.text(String(v).slice(0, 44), i === 0 ? x + 2 : x + widths[i] / 2, y + 3.5, i === 0 ? {} : { align: "center" }); x += widths[i]; });
      y += 5;
    });
  };

  doc.setFontSize(8.5); doc.setFont(undefined, "bold"); doc.text("SEHEMU A: MAENDELEO YA KITAALUMA", L, y); y += 2;
  putTbl(["SOMO", "ALAMA", "GREDI", "MAONI"], [82, 26, 24, 54], [
    ...bs.subs.map(sb => { const sc = row.scores[sb]; return [sb.toUpperCase(), sc.raw !== null ? sc.raw : sc.disp, sc.grade, autoRemarkSw(sc.grade)]; }),
    ["JUMLA YA ALAMA", `${row.total} / ${bs.subs.length * 100}`, "-", "-"]
  ]);
  y += 4; doc.setFontSize(8); doc.setFont(undefined, "bold");
  doc.text(`Wastani: ${row.avg.toFixed(2)}  |  Division: ${row.div}  |  Pointi: ${row.pts}  |  Nafasi: ${row.pos} kati ya ${bs.rows.length}  |  Maendeleo: ${autoRemarkSw(calcGrade(row.avg))}`, L, y); y += 5;

  doc.setFontSize(8.5); doc.text("SEHEMU B: MAENDELEO YA MASOMO YA DINI", L, y); y += 2;
  const aSc = ext.arabic_score || (row.scores["Arabic"]?.raw ?? "");
  putTbl(["SOMO", "ALAMA", "GREDI", "MAONI"], [82, 26, 24, 54], [
    ["QURAN NA HADITHI", ext.quran_score || "-", calcGrade(ext.quran_score), autoRemarkSw(calcGrade(ext.quran_score))],
    ["LUGHA YA KIARABU", aSc || "-", calcGrade(aSc), autoRemarkSw(calcGrade(aSc))]
  ]);
  y += 4; doc.setFontSize(8); doc.setFont(undefined, "normal");
  doc.text(`Maoni ya Mwalimu wa Dini: ${ext.dini_comment || "____________________"}   |   Saini: ${ext.dini_sign || "____________"}`, L, y); y += 5;

  doc.setFontSize(8.5); doc.setFont(undefined, "bold"); doc.text("SEHEMU C: MAENDELEO YA KINIDHAMU", L, y); y += 2;
  const condItems = [["a","Kutii na kufuata sheria za shule"],["b","Heshima kwa walimu na wanafunzi wenzake"],["c","Kuhudhuria katika ibada"],["d","Kuhudhuria darasani"],["e","Kujituma katika shughuli za nje"],["f","Usafi wa kimwili na mavazi"],["g","Kushiriki katika michezo"]];
  putTbl(["TABIA", "GREDI", "MAONI"], [96, 24, 66], condItems.map(([k, l]) => [`(${k}) ${l}`, ext.conduct_json?.[k]?.g || "B", ext.conduct_json?.[k]?.m || "Nzuri"]));
  y += 5; doc.setFontSize(8);
  doc.text(`Maoni ya Mwalimu wa Taaluma: ${ext.academic_comment || "____________________________________"}`, L, y); y += 7;
  doc.text("Saini ya Mwalimu wa Taaluma: ______________________      Saini ya Mkuu wa Shule: ______________________", L, y);
}

function exportSingleReportDoc(admNo, fmt) {
  const bs = computeBroadsheet(selectedResultExamId); if (!bs) return;
  const row = bs.rows.find(r => r.st.admissionNo === admNo); if (!row) return;
  if (fmt === "word") { downloadWordDoc(`Report_${row.st.admissionNo}.doc`, buildSingleReportHtml(bs, row)); return; }
  if (!(window.jspdf && window.jspdf.jsPDF)) { alert("Fungua kwenye Chrome (https://) kupakua PDF!"); return; }
  const { jsPDF } = window.jspdf; const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  drawSingleReportOnPdf(doc, bs, row);
  saveJsPdfMobile(doc, `Report_${row.st.admissionNo}.pdf`);
}

function exportAllClassReportsDoc(fmt) {
  const bs = computeBroadsheet(selectedResultExamId); if (!bs || !bs.rows.length) return;
  if (fmt === "word") {
    const htmlAll = bs.rows.map((r, i) => (i > 0 ? `<br clear="all" style="page-break-before:always;" />` : "") + buildSingleReportHtml(bs, r)).join("");
    downloadWordDoc(`Reports_${bs.ex.class_level}_${bs.ex.exam_year}.doc`, htmlAll); return;
  }
  if (!(window.jspdf && window.jspdf.jsPDF)) { alert("Fungua kwenye Chrome (https://) kupakua PDF!"); return; }
  const { jsPDF } = window.jspdf; const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  bs.rows.forEach((r, i) => { if (i > 0) doc.addPage(); drawSingleReportOnPdf(doc, bs, r); });
  saveJsPdfMobile(doc, `Reports_${bs.ex.class_level}_${bs.ex.exam_year}.pdf`);
}

/* Mkuu aone Tab ya Matokeo ndani ya Taaluma */
const _origMkuuT3 = renderMkuuTaalumaAdmin;
renderMkuuTaalumaAdmin = function (toast) {
  _origMkuuT3(toast);
  const hdr = $("portalDynamicContent")?.querySelector(".subview-card div[style*='flex-wrap']");
  if (hdr) hdr.insertAdjacentHTML("beforeend", `<button class="pill-btn teal-active" onclick="renderTaalumaResults()">📊 Matokeo (Results)</button>`);
};

syncTaalumaBase();
