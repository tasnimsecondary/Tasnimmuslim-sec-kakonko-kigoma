/* === AWMU B: STUDENT REGISTRATION, ACCOUNT & FINANCE, AUDIT LOG, EXCEL & PDF === */
var currentUserId = "Admin";
let feeTypes = [], feePayments = [], finRequests = [], auditLogs = [];
let stdFilterForm = "ALL", stdSearch = "", editingStdAdm = null, expandedStdAdm = null;
let stmtMode = "full", stmtYear = String(new Date().getFullYear());
let finTab = "dash", debtorForm = "ALL", lastReceipt = null;

function fmtTsh(n) {
  return "Tsh " + Number(n || 0).toLocaleString("en-US");
}

async function syncStudentsDb() {
  if (!db) return;
  try {
    const { data, error } = await db.from("students").select("*").order("id", { ascending: false });
    if (!error && data) {
      studentList = data.map(r => ({
        id: r.id, admissionNo: r.admission_no, premNo: r.prem_no || "",
        name: r.full_name, gender: r.gender || "Mvulana", dob: r.dob || "",
        form: r.form_level || "Form I", stream: r.stream || "A",
        entryYear: Number(r.entry_year || 2026), annualFee: Number(r.annual_fee || 0),
        parentName: r.parent_name || "", parentPhone: r.parent_phone || "",
        residence: r.residence || "", primarySchool: r.primary_school || "",
        status: "Attended"
      }));
      save(K.std, studentList);
    }
  } catch {}
}

async function syncFinanceDb() {
  if (!db) return;
  try {
    const [ft, fp, fr, fa] = await Promise.all([
      db.from("fee_types").select("*").order("id", { ascending: true }),
      db.from("fee_payments").select("*").order("id", { ascending: false }),
      db.from("finance_requests").select("*").order("id", { ascending: false }),
      db.from("finance_audit_logs").select("*").order("id", { ascending: false }).limit(80)
    ]);
    if (!ft.error && ft.data) feeTypes = ft.data;
    if (!fp.error && fp.data) feePayments = fp.data;
    if (!fr.error && fr.data) finRequests = fr.data;
    if (!fa.error && fa.data) auditLogs = fa.data;
  } catch {}
}

async function addAuditLog(action, details, reason) {
  const actor = role === "mkuu" ? `Mkuu (${currentUserId || "Admin"})` : (currentStaffObj ? `${currentStaffObj.name} (${currentStaffObj.id})` : "Mfumo");
  if (db) {
    try { await db.from("finance_audit_logs").insert([{ actor, action, details, reason: reason || "-" }]); } catch {}
  }
  auditLogs.unshift({ actor, action, details, reason: reason || "-", created_at: new Date().toISOString() });
}

function getStudentTotals(admNo, yearFilter) {
  const st = studentList.find(s => s.admissionNo === admNo);
  const fee = st ? Number(st.annualFee || 0) : 0;
  const allPays = feePayments.filter(p => p.student_admission === admNo);
  const pays = yearFilter ? allPays.filter(p => String(p.payment_year) === String(yearFilter)) : allPays;
  const adaPays = allPays.filter(p => p.fee_type === "Ada ya Mwaka");
  const paidAda = adaPays.reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const totalPaidAll = pays.reduce((sum, p) => sum + Number(p.amount || 0), 0);
  return { st, fee, paidAda, balance: Math.max(0, fee - paidAda), pays, totalPaidAll };
}

/* Hamisha Excel (CSV) & PDF */
function downloadCsv(filename, rows) {
  const csv = "\uFEFF" + rows.map(r => r.map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = filename; a.click();
}

function makePdfDoc(title, lines, filename) {
  try {
    if (window.jspdf && window.jspdf.jsPDF) {
      const { jsPDF } = window.jspdf;
      const doc = new jsPDF();
      let y = 16;
      doc.setFontSize(14); doc.text(schoolSettings.name.toUpperCase(), 14, y); y += 7;
      doc.setFontSize(11); doc.text(title, 14, y); y += 8;
      doc.setDrawColor(15, 41, 66); doc.line(14, y, 196, y); y += 7;
      doc.setFontSize(9.5);
      lines.forEach(ln => {
        if (y > 278) { doc.addPage(); y = 16; }
        const wrapped = doc.splitTextToSize(String(ln), 180);
        doc.text(wrapped, 14, y);
        y += wrapped.length * 5.2;
      });
      doc.save(filename);
      return;
    }
  } catch {}
  window.print();
}
// === MWISHO WA KIPANDE CHA 1 ===
function suggestAdmissionNo() {
  const yr = new Date().getFullYear();
  return `ADM-${yr}-${String(studentList.length + 1).padStart(3, "0")}`;
}

function toggleStdProfile(adm) {
  expandedStdAdm = expandedStdAdm === adm ? null : adm;
  renderUsajili();
}

renderUsajili = function (toast) {
  const ed = editingStdAdm ? studentList.find(s => s.admissionNo === editingStdAdm) : null;
  const ph = splitAfricaPhone(ed ? ed.parentPhone : "");
  const phoneOpts = AFRICA_CODES.map(c => { const cd = c.split(" ")[0]; return `<option value="${cd}" ${ph.code === cd ? "selected" : ""}>${esc(c)}</option>`; }).join("");

  let filtered = stdFilterForm === "ALL" ? studentList : studentList.filter(s => s.form === stdFilterForm);
  if (stdSearch.trim()) {
    const q = stdSearch.toLowerCase();
    filtered = filtered.filter(s => s.name.toLowerCase().includes(q) || (s.admissionNo || "").toLowerCase().includes(q) || (s.premNo || "").toLowerCase().includes(q));
  }

  const cards = filtered.length ? filtered.map((s, idx) => {
    const adm = s.admissionNo || `ID-${s.id}`;
    const isOpen = expandedStdAdm === adm;
    const tot = getStudentTotals(adm);
    const pCountry = getPhoneCountryName(s.parentPhone);
    return `
      <div class="tod-card" style="border-left:4px solid ${tot.balance > 0 ? 'var(--g)' : 'var(--s)'};padding:11px 12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
          <div><strong style="color:var(--p);font-size:.92rem;">${idx + 1}. ${esc(s.name)}</strong><div style="font-size:.72rem;color:var(--m);">${esc(adm)} • ${esc(s.form)} (${esc(s.stream)}) • Deni: <b style="color:${tot.balance > 0 ? 'var(--d)' : 'var(--s)'};">${fmtTsh(tot.balance)}</b></div></div>
          <div style="display:flex;gap:5px;">
            <button class="pill-btn teal-active" style="padding:4px 9px;font-size:.72rem;" onclick="openStudentPaymentSheet('${esc(adm)}')">💳 Payment Status</button>
            <button class="pill-btn" style="padding:4px 9px;font-size:.72rem;" onclick="toggleStdProfile('${esc(adm)}')">${isOpen ? "Hide" : "See Profile"}</button>
          </div>
        </div>
        ${isOpen ? `
          <div style="margin-top:9px;padding-top:8px;border-top:1px dashed var(--b);">
            <div class="tod-row"><span>Jinsia:</span><b>${esc(s.gender || "-")}</b></div>
            <div class="tod-row"><span>Tarehe ya Kuzaliwa:</span><b>${esc(s.dob || "-")}</b></div>
            <div class="tod-row"><span>PReM Namba:</span><b>${esc(s.premNo || "-")}</b></div>
            <div class="tod-row"><span>Admission Namba:</span><b>${esc(adm)}</b></div>
            <div class="tod-row"><span>Ada kwa Mwaka:</span><b>${fmtTsh(s.annualFee)}</b></div>
            <div class="tod-row"><span>Mzazi/Mlezi:</span><b>${esc(s.parentName || "-")}</b></div>
            <div class="tod-row"><span>Simu (${esc(pCountry)}):</span><b>${esc(s.parentPhone || "-")}</b></div>
            <div class="tod-row"><span>Eneo Analotoka:</span><b>${esc(s.residence || "-")}</b></div>
            <div class="tod-row"><span>Shule ya Msingi:</span><b>${esc(s.primarySchool || "-")}</b></div>
            <div style="display:flex;gap:8px;margin-top:8px;">
              <button class="pill-btn" style="flex:1;background:#e0f2fe;border-color:#7dd3fc;color:var(--p);" onclick="startEditStd('${esc(adm)}')">✏️ Edit</button>
              <button class="mini-del-btn" style="flex:1;padding:7px;" onclick="deleteStudentDb('${esc(adm)}')">🗑️ Futa</button>
            </div>
          </div>` : ""}
      </div>`;
  }).join("") : `<p style="font-size:.82rem;color:var(--m);text-align:center;padding:10px;">Hakuna wanafunzi waliopatikana.</p>`;

  $("portalDynamicContent").innerHTML = `
    <div class="subview-card">
      <div class="subview-header"><h2 class="subview-title">🎒 Student Registration (${studentList.length})</h2><button class="subview-back-btn" onclick="renderMkuuHome()">${T[lang].db}</button></div>
      ${dbBadgeHtml()}${toast ? `<div class="toast-msg">${esc(toast)}</div>` : ""}
      <form onsubmit="submitStudentForm(event)" style="background:#f8fafc;padding:12px;border-radius:14px;border:1px solid var(--b);margin-bottom:14px;">
        <strong style="display:block;margin-bottom:8px;color:var(--p);">${ed ? `✏️ Hariri Mwanafunzi (${esc(ed.admissionNo)})` : "➕ Sajili Mwanafunzi Mpya"}</strong>
        <input id="stdName" class="form-input" value="${ed ? esc(ed.name) : ""}" placeholder="Majina 3 Kamili (mf. Amina Juma Ally)" required />
        <div class="two-col-row">
          <select id="stdGen" class="form-select" style="margin:0;"><option value="Mvulana" ${ed && ed.gender === "Mvulana" ? "selected" : ""}>Mvulana</option><option value="Msichana" ${ed && ed.gender === "Msichana" ? "selected" : ""}>Msichana</option></select>
          <input id="stdAdm" class="form-input" style="margin:0;" value="${ed ? esc(ed.admissionNo) : suggestAdmissionNo()}" placeholder="Admission No" ${ed ? "readonly" : ""} required />
        </div>
        <div class="two-col-row">
          <input id="stdPrem" class="form-input" style="margin:0;" value="${ed ? esc(ed.premNo) : ""}" placeholder="PReM Namba" required />
          <input id="stdFee" type="number" class="form-input" style="margin:0;" value="${ed ? esc(ed.annualFee) : ""}" placeholder="Ada kwa Mwaka (Tsh)" required />
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin-bottom:8px;">
          <select id="stdForm" class="form-select" style="margin:0;">${["Form I", "Form II", "Form III", "Form IV"].map(f => `<option ${ed && ed.form === f ? "selected" : ""}>${f}</option>`).join("")}</select>
          <select id="stdStream" class="form-select" style="margin:0;"><option value="A" ${ed && ed.stream === "A" ? "selected" : ""}>Stream A</option><option value="B" ${ed && ed.stream === "B" ? "selected" : ""}>Stream B</option></select>
          <input id="stdYear" type="number" class="form-input" style="margin:0;" value="${ed ? esc(ed.entryYear) : 2026}" placeholder="Mwaka" required />
        </div>
        <label style="font-size:.74rem;font-weight:700;display:block;margin-bottom:4px;">Tarehe ya Kuzaliwa (Scroll hadi 1900):</label>
        <div style="margin-bottom:8px;">${renderScrollDate("stdDob", ed && ed.dob ? ed.dob : "2010-01-01", "")}</div>
        <input id="stdParName" class="form-input" value="${ed ? esc(ed.parentName) : ""}" placeholder="Majina ya Mzazi / Mlezi" required />
        <div class="two-col-row" style="grid-template-columns:44% 1fr;"><select id="stdParCode" class="form-select" style="margin:0;">${phoneOpts}</select><input id="stdParPhone" type="tel" class="form-input" style="margin:0;" value="${esc(ph.num)}" placeholder="Simu ya Mzazi (712345678)" required /></div>
        <div class="two-col-row">
          <input id="stdRes" class="form-input" style="margin:0;" value="${ed ? esc(ed.residence) : ""}" placeholder="Eneo Analotoka" required />
          <input id="stdPri" class="form-input" style="margin:0;" value="${ed ? esc(ed.primarySchool) : ""}" placeholder="Shule ya Msingi Aliyomalizia" required />
        </div>
        <div style="display:flex;gap:8px;margin-top:4px;">
          <button type="submit" id="stdSubBtn" class="btn-action">${ed ? "💾 Save Changes" : "✅ Sajili Mwanafunzi"}</button>
          ${ed ? `<button type="button" class="btn-action" style="background:#64748b;width:40%;" onclick="editingStdAdm=null;renderUsajili();">Ghairi</button>` : ""}
        </div>
      </form>
      <div class="filter-pills">${["ALL", "Form I", "Form II", "Form III", "Form IV"].map(f => `<button class="pill-btn ${stdFilterForm === f ? 'active' : ''}" onclick="stdFilterForm='${f}';renderUsajili();">${f === 'ALL' ? 'Wote' : f}</button>`).join("")}</div>
      <input class="form-input" value="${esc(stdSearch)}" oninput="stdSearch=this.value;renderUsajili();" placeholder="🔍 Tafuta kwa Jina, Admission au PReM..." />
      ${cards}
    </div>`;
};

async function submitStudentForm(e) {
  e.preventDefault();
  const rawPh = $("stdParPhone").value.replace(/\D/g, "").replace(/^0+/, "");
  if (rawPh.length < 7) { alert("Weka namba sahihi ya simu ya mzazi!"); return; }
  const btn = $("stdSubBtn"); btn.disabled = true; btn.textContent = "Inahifadhi...";
  const rec = {
    admission_no: $("stdAdm").value.trim().toUpperCase(),
    prem_no: $("stdPrem").value.trim(),
    full_name: $("stdName").value.trim(),
    gender: $("stdGen").value,
    dob: readScrollDate("stdDob"),
    form_level: $("stdForm").value,
    stream: $("stdStream").value,
    entry_year: parseInt($("stdYear").value) || 2026,
    annual_fee: parseFloat($("stdFee").value) || 0,
    parent_name: $("stdParName").value.trim(),
    parent_phone: $("stdParCode").value + rawPh,
    residence: $("stdRes").value.trim(),
    primary_school: $("stdPri").value.trim()
  };

  if (editingStdAdm) {
    if (db) {
      const { error } = await db.from("students").update(rec).eq("admission_no", editingStdAdm);
      if (error) { renderUsajili("Tatizo: " + error.message); return; }
    }
    await addAuditLog("Edit Mwanafunzi", `${rec.full_name} (${rec.admission_no})`, "Marekebisho ya taarifa");
    editingStdAdm = null; await syncStudentsDb();
    renderUsajili(`Taarifa za ${rec.full_name} zimehaririwa!`); return;
  }

  if (db) {
    const { error } = await db.from("students").insert([rec]);
    if (error) { renderUsajili("Tatizo: " + error.message); return; }
    await addAuditLog("Usajili Mwanafunzi", `${rec.full_name} (${rec.admission_no}) • Ada: ${fmtTsh(rec.annual_fee)}`, "Usajili mpya");
    await syncStudentsDb();
  }
  renderUsajili(`Mwanafunzi ${rec.full_name} (${rec.admission_no}) amesajiliwa!`);
}

function startEditStd(adm) { editingStdAdm = adm; renderUsajili(); window.scrollTo({ top: 0, behavior: "smooth" }); }
async function deleteStudentDb(adm) {
  if (db) await db.from("students").delete().eq("admission_no", adm);
  await addAuditLog("Futa Mwanafunzi", adm, "Ameondolewa kwenye mfumo");
  await syncStudentsDb();
  renderUsajili(`Mwanafunzi ${adm} ameondolewa.`);
}
// === MWISHO WA KIPANDE CHA 2 ===
let paySheetBack = "usajili";

function openStudentPaymentSheet(admNo, fromWhere) {
  if (fromWhere) paySheetBack = fromWhere;
  const yrFilter = stmtMode === "mini" ? stmtYear : null;
  const { st, fee, paidAda, balance, pays, totalPaidAll } = getStudentTotals(admNo, yrFilter);
  if (!st) { alert("Mwanafunzi hajapatikana!"); return; }

  const backJs = paySheetBack === "account" ? "renderAccountMod()"
               : paySheetBack === "parent" ? "renderParentPortal()"
               : "renderUsajili()";
  const rowsHtml = pays.length ? pays.map(p => `
    <tr>
      <td>${esc(String(p.created_at || "").slice(0, 10))}</td>
      <td><b>${esc(p.receipt_no)}</b></td>
      <td>${esc(p.fee_type)}</td>
      <td>${esc(p.method)}</td>
      <td><b>${fmtTsh(p.amount)}</b></td>
    </tr>`).join("") : `<tr><td colspan="5" style="text-align:center;color:var(--m);">Hakuna malipo kwa kipindi hiki.</td></tr>`;

  const yrOpts = [2027, 2026, 2025, 2024, 2023].map(y => `<option value="${y}" ${String(stmtYear) === String(y) ? "selected" : ""}>${y}</option>`).join("");

  $("portalDynamicContent").innerHTML = `
    <div class="subview-card">
      <div class="subview-header"><h2 class="subview-title">💳 Payment Status</h2><button class="subview-back-btn" onclick="${backJs}">← Rudi</button></div>
      <div class="tod-card" style="border-left:4px solid var(--p);">
        <strong style="color:var(--p);display:block;margin-bottom:6px;">Taarifa za Mwanafunzi</strong>
        <div class="tod-row"><span>Majina 3:</span><b>${esc(st.name)}</b></div>
        <div class="tod-row"><span>Admission / PReM:</span><b>${esc(st.admissionNo)} / ${esc(st.premNo || "-")}</b></div>
        <div class="tod-row"><span>Kidato / Jinsia:</span><b>${esc(st.form)} (${esc(st.stream)}) • ${esc(st.gender)}</b></div>
        <div class="tod-row"><span>Mzazi &amp; Simu:</span><b>${esc(st.parentName)} (${esc(st.parentPhone)})</b></div>
        <div class="tod-row"><span>Eneo / Shule Msingi:</span><b>${esc(st.residence)} / ${esc(st.primarySchool)}</b></div>
        <div class="tod-row"><span>Ada kwa Mwaka:</span><b>${fmtTsh(fee)}</b></div>
        <div class="tod-row"><span>Amelipa (Ada):</span><b style="color:var(--s);">${fmtTsh(paidAda)}</b></div>
        <div class="tod-row"><span>Salio / Deni la Ada:</span><b style="color:${balance > 0 ? 'var(--d)' : 'var(--s)'};">${fmtTsh(balance)}</b></div>
      </div>

      <p class="section-heading">Trend ya Malipo (Payment Statement)</p>
      <div class="tab-row">
        <button class="tab-btn ${stmtMode === 'full' ? 'active' : ''}" onclick="stmtMode='full';openStudentPaymentSheet('${esc(admNo)}');">Full Statement (Form I-Sasa)</button>
        <button class="tab-btn ${stmtMode === 'mini' ? 'active' : ''}" onclick="stmtMode='mini';openStudentPaymentSheet('${esc(admNo)}');">Mini Statement (Year)</button>
      </div>
      ${stmtMode === "mini" ? `<select class="form-select" onchange="stmtYear=this.value;openStudentPaymentSheet('${esc(admNo)}');">${yrOpts}</select>` : ""}

      <div class="table-scroll" style="margin-bottom:12px;">
        <table class="data-table">
          <thead><tr><th>Tarehe</th><th>Risiti</th><th>Aina</th><th>Njia</th><th>Kiasi</th></tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
      <div style="font-size:.82rem;font-weight:700;margin-bottom:12px;text-align:end;">Jumla Kwenye Statement Hii: <span style="color:var(--a);">${fmtTsh(totalPaidAll)}</span></div>
      <button class="btn-action" style="background:var(--p);" onclick="downloadStudentStatementPdf('${esc(admNo)}')">📄 Download Payment Sheet (PDF)</button>
    </div>`;
}

function downloadStudentStatementPdf(admNo) {
  const yrFilter = stmtMode === "mini" ? stmtYear : null;
  const { st, fee, paidAda, balance, pays, totalPaidAll } = getStudentTotals(admNo, yrFilter);
  if (!st) return;
  const modeLabel = stmtMode === "full" ? "FULL STATEMENT (FORM I TO PRESENT)" : `MINI STATEMENT (MWAKA ${stmtYear})`;
  const lines = [
    `AINA: ${modeLabel}`,
    `Jina la Mwanafunzi: ${st.name} | Jinsia: ${st.gender} | DOB: ${st.dob}`,
    `Admission No: ${st.admissionNo} | PReM No: ${st.premNo} | Kidato: ${st.form} (${st.stream})`,
    `Mzazi: ${st.parentName} (${st.parentPhone}) | Eneo: ${st.residence}`,
    `Shule ya Msingi: ${st.primarySchool}`,
    `Ada kwa Mwaka: ${fmtTsh(fee)} | Amelipa (Ada): ${fmtTsh(paidAda)} | Deni: ${fmtTsh(balance)}`,
    `----------------------------------------------------------------`,
    `TREND YA MALIPO:`,
    ...(pays.length ? pays.map((p, i) => `${i + 1}. ${String(p.created_at || "").slice(0, 10)} | ${p.receipt_no} | ${p.fee_type} | ${p.method} (${p.ref_no || '-'}) | ${fmtTsh(p.amount)}`) : ["Hakuna malipo katika kipindi hiki."]),
    `----------------------------------------------------------------`,
    `JUMLA KWENYE STATEMENT HII: ${fmtTsh(totalPaidAll)}`
  ];
  makePdfDoc("TAARIFA YA MALIPO YA MWANAFUNZI", lines, `PaymentSheet_${st.admissionNo}.pdf`);
}

/* ======================================================
   ACCOUNT & FINANCE (MKUU WA SHULE & MHASIBU)
   ====================================================== */
renderAccountMod = function (toast) {
  const isMkuu = role === "mkuu";
  const tabs = `
    <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:12px;">
      <button class="pill-btn ${finTab === 'dash' ? 'active' : ''}" onclick="finTab='dash';renderAccountMod();">📊 Ripoti</button>
      <button class="pill-btn ${finTab === 'pay' ? 'active' : ''}" onclick="finTab='pay';renderAccountMod();">💵 Malipo &amp; Risiti</button>
      <button class="pill-btn ${finTab === 'debt' ? 'active' : ''}" onclick="finTab='debt';renderAccountMod();">⚠️ Wanadaiwa</button>
      <button class="pill-btn ${finTab === 'req' ? 'active' : ''}" onclick="finTab='req';renderAccountMod();">📝 Idhini &amp; Ada</button>
      <button class="pill-btn ${finTab === 'audit' ? 'active' : ''}" onclick="finTab='audit';renderAccountMod();">🔍 Ukaguzi</button>
    </div>`;

  let body = "";
  if (finTab === "dash") {
    const todayStr = new Date().toISOString().slice(0, 10);
    const monthStr = todayStr.slice(0, 7);
    const yearStr = todayStr.slice(0, 4);
    const sumWhere = fn => feePayments.filter(fn).reduce((s, p) => s + Number(p.amount || 0), 0);
    const daySum = sumWhere(p => String(p.created_at || "").startsWith(todayStr));
    const monSum = sumWhere(p => String(p.created_at || "").startsWith(monthStr));
    const yrSum = sumWhere(p => String(p.payment_year) === yearStr);
    const totalDebt = studentList.reduce((s, st) => s + getStudentTotals(st.admissionNo).balance, 0);

    const byType = feeTypes.map(ft => `<div class="tod-row"><span>${esc(ft.name)} (${esc(ft.category)})</span><b>${fmtTsh(sumWhere(p => p.fee_type === ft.name))}</b></div>`).join("");
    const byForm = ["Form I", "Form II", "Form III", "Form IV"].map(fm => `<div class="tod-row"><span>${fm}</span><b>${fmtTsh(sumWhere(p => p.form_level === fm))}</b></div>`).join("");

    body = `
      <div class="stats-strip">
        <div class="stat-box"><div class="stat-val" style="font-size:.88rem;">${fmtTsh(daySum)}</div><div class="stat-lbl">Leo</div></div>
        <div class="stat-box"><div class="stat-val" style="font-size:.88rem;color:var(--a);">${fmtTsh(monSum)}</div><div class="stat-lbl">Mwezi Huu</div></div>
        <div class="stat-box"><div class="stat-val" style="font-size:.88rem;color:var(--s);">${fmtTsh(yrSum)}</div><div class="stat-lbl">Mwaka ${yearStr}</div></div>
      </div>
      <div class="tod-card" style="border-left:4px solid var(--d);"><div class="tod-row"><span><b>Jumla ya Madeni ya Ada (Shule Nzima):</b></span><b style="color:var(--d);">${fmtTsh(totalDebt)}</b></div></div>
      <div class="tod-card"><strong>Makusanyo kwa Aina ya Ada / Mchango</strong>${byType}</div>
      <div class="tod-card"><strong>Makusanyo kwa Darasa</strong>${byForm}</div>
      <div class="two-col-row">
        <button class="btn-action" style="background:var(--s);" onclick="exportFinanceExcel()">📥 Pakua Excel (CSV)</button>
        <button class="btn-action" onclick="exportFinancePdf()">📄 Pakua Ripoti (PDF)</button>
      </div>`;
  } else if (finTab === "pay") {
    const stdOpts = studentList.map(s => `<option value="${esc(s.admissionNo)}">${esc(s.name)} (${esc(s.admissionNo)} - ${esc(s.form)})</option>`).join("");
    const ftOpts = feeTypes.map(ft => `<option value="${esc(ft.name)}">${esc(ft.name)} (${esc(ft.category)})</option>`).join("");
    const recBox = lastReceipt ? `
      <div class="tod-card" style="border:2px solid var(--s);background:#f0fdf4;">
        <strong style="color:var(--s);">🧾 RISITI YA MALIPO: ${esc(lastReceipt.receipt_no)}</strong>
        <div class="tod-row"><span>Mwanafunzi:</span><b>${esc(lastReceipt.student_name)} (${esc(lastReceipt.student_admission)})</b></div>
        <div class="tod-row"><span>Aina / Kiasi:</span><b>${esc(lastReceipt.fee_type)} • ${fmtTsh(lastReceipt.amount)}</b></div>
        <div class="tod-row"><span>Njia / Kumbukumbu:</span><b>${esc(lastReceipt.method)} (${esc(lastReceipt.ref_no || 'Taslimu')})</b></div>
        <div class="two-col-row" style="margin-top:8px;margin-bottom:0;">
          <button class="pill-btn active" onclick="downloadReceiptPdf()">📄 Risiti PDF</button>
          <button class="pill-btn teal-active" onclick="sendReceiptMsg()">💬 Tuma SMS/WhatsApp</button>
        </div>
      </div>` : "";

    body = `
      ${recBox}
      <form onsubmit="recordFeePayment(event)" style="background:#f8fafc;padding:12px;border-radius:14px;border:1px solid var(--b);">
        <strong style="display:block;margin-bottom:8px;color:var(--p);">💵 Sajili Malipo Mapya</strong>
        <select id="payStd" class="form-select" required>${stdOpts || '<option value="">Sajili wanafunzi kwanza</option>'}</select>
        <div class="two-col-row">
          <select id="payType" class="form-select" style="margin:0;">${ftOpts}</select>
          <input id="payYr" type="number" class="form-input" style="margin:0;" value="${new Date().getFullYear()}" required />
        </div>
        <div class="two-col-row">
          <input id="payAmt" type="number" class="form-input" style="margin:0;" placeholder="Kiasi (Tsh)" required />
          <select id="payMet" class="form-select" style="margin:0;"><option value="Taslimu">Taslimu (Cash)</option><option value="M-Pesa/Simu">M-Pesa / Simu</option><option value="Benki">Benki</option></select>
        </div>
        <input id="payRef" class="form-input" placeholder="Namba ya Kumbukumbu (M-Pesa / Bank Slip)" />
        <button type="submit" id="paySubBtn" class="btn-action" style="background:var(--a);">✅ Hifadhi Malipo &amp; Toa Risiti</button>
      </form>`;
  } else if (finTab === "debt") {
    body = renderFinDebtorsHtml();
  } else if (finTab === "req") {
    body = renderFinRequestsHtml();
  } else {
    body = renderFinAuditHtml();
  }

  const backAction = isMkuu ? "renderMkuuHome()" : "staffSubView=null;renderStaffPortal();";
  $("portalDynamicContent").innerHTML = `
    <div class="subview-card">
      <div class="subview-header"><h2 class="subview-title">💰 Account &amp; Finance</h2><button class="subview-back-btn" onclick="${backAction}">← Rudi</button></div>
      ${dbBadgeHtml()}${toast ? `<div class="toast-msg">${esc(toast)}</div>` : ""}${tabs}${body}
    </div>`;
};
// === MWISHO WA KIPANDE CHA 3 ===
async function recordFeePayment(e) {
  e.preventDefault();
  const adm = $("payStd").value, fType = $("payType").value, yr = parseInt($("payYr").value) || 2026;
  const amt = parseFloat($("payAmt").value) || 0, met = $("payMet").value, ref = $("payRef").value.trim();
  const st = studentList.find(s => s.admissionNo === adm);
  if (!st || amt <= 0) { alert("Chagua mwanafunzi na weka kiasi sahihi!"); return; }
  if (met !== "Taslimu" && !ref) { alert("Weka nambari ya kumbukumbu (M-Pesa / Benki)!"); return; }

  const btn = $("paySubBtn"); btn.disabled = true; btn.textContent = "Inahifadhi...";
  const rcpNo = `RCP-${yr}-${String(feePayments.length + 1).padStart(4, "0")}-${String(Date.now()).slice(-3)}`;
  const recBy = role === "mkuu" ? "Mkuu wa Shule" : (currentStaffObj?.name || "Mhasibu");
  const row = { receipt_no: rcpNo, student_admission: st.admissionNo, student_name: st.name, form_level: st.form, fee_type: fType, payment_year: yr, amount: amt, method: met, ref_no: ref || "Taslimu", recorded_by: recBy };

  if (db) {
    const { error } = await db.from("fee_payments").insert([row]);
    if (error) { renderAccountMod("Tatizo: " + error.message); return; }
    await addAuditLog("Malipo", `${rcpNo}: ${st.name} (${st.admissionNo}) amelipa ${fmtTsh(amt)} (${fType} - ${met})`, ref || "Malipo ya kawaida");
    await syncFinanceDb();
  }
  lastReceipt = row;
  renderAccountMod(`Malipo yamehifadhiwa! Risiti: ${rcpNo}`);
}

function downloadReceiptPdf() {
  if (!lastReceipt) return;
  const r = lastReceipt, tot = getStudentTotals(r.student_admission);
  makePdfDoc("RISITI RASMI YA MALIPO", [
    `Namba ya Risiti: ${r.receipt_no}`,
    `Tarehe: ${new Date().toLocaleDateString()}`,
    `Mwanafunzi: ${r.student_name} (${r.student_admission}) - ${r.form_level}`,
    `Aina ya Malipo: ${r.fee_type} (Mwaka ${r.payment_year})`,
    `Kiasi Kilicholipwa: ${fmtTsh(r.amount)}`,
    `Njia ya Malipo: ${r.method} | Kumbukumbu: ${r.ref_no}`,
    `Salio la Ada Lililobaki: ${fmtTsh(tot.balance)}`,
    `Imetolewa na: ${r.recorded_by}`
  ], `Risiti_${r.receipt_no}.pdf`);
}

function sendReceiptMsg() {
  if (!lastReceipt) return;
  const r = lastReceipt, tot = getStudentTotals(r.student_admission);
  const ph = (tot.st?.parentPhone || "").replace(/\D/g, "");
  const txt = encodeURIComponent(`${schoolSettings.name}: Tumepokea malipo ya ${fmtTsh(r.amount)} (${r.fee_type}) kwa ${r.student_name} (${r.student_admission}). Risiti: ${r.receipt_no}. Salio la ada: ${fmtTsh(tot.balance)}. Asante!`);
  window.open(ph ? `https://wa.me/${ph}?text=${txt}` : `sms:?body=${txt}`, "_blank");
}

function exportFinanceExcel() {
  const rows = [["Tarehe", "Risiti", "Admission", "Mwanafunzi", "Darasa", "Aina", "Mwaka", "Kiasi", "Njia", "Kumbukumbu", "Mpokeaji"]];
  feePayments.forEach(p => rows.push([String(p.created_at || "").slice(0, 10), p.receipt_no, p.student_admission, p.student_name, p.form_level, p.fee_type, p.payment_year, p.amount, p.method, p.ref_no, p.recorded_by]));
  downloadCsv(`Ripoti_Fedha_${new Date().toISOString().slice(0, 10)}.csv`, rows);
}

function exportFinancePdf() {
  const totalIn = feePayments.reduce((s, p) => s + Number(p.amount || 0), 0);
  const totalDebt = studentList.reduce((s, st) => s + getStudentTotals(st.admissionNo).balance, 0);
  const lines = [
    `Tarehe ya Ripoti: ${new Date().toLocaleDateString()}`,
    `Jumla ya Makusanyo Yote: ${fmtTsh(totalIn)}`,
    `Jumla ya Madeni ya Ada: ${fmtTsh(totalDebt)}`,
    `----------------------------------------------------------------`,
    `MIAMALA YA HIVI KARIBUNI (${feePayments.length}):`,
    ...feePayments.slice(0, 40).map((p, i) => `${i + 1}. ${String(p.created_at || "").slice(0, 10)} | ${p.receipt_no} | ${p.student_name} (${p.form_level}) | ${p.fee_type} | ${fmtTsh(p.amount)}`)
  ];
  makePdfDoc("RIPOTI YA FEDHA YA SHULE", lines, `Ripoti_Fedha_${new Date().toISOString().slice(0, 10)}.pdf`);
}

function renderFinDebtorsHtml() {
  const list = studentList.map(s => ({ ...s, ...getStudentTotals(s.admissionNo) }))
    .filter(x => x.balance > 0 && (debtorForm === "ALL" || x.form === debtorForm))
    .sort((a, b) => b.balance - a.balance);

  const cards = list.length ? list.map((d, i) => `
    <div class="tod-card" style="border-left:4px solid var(--d);padding:10px 12px;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
        <div><strong>${i + 1}. ${esc(d.name)}</strong><div style="font-size:.74rem;color:var(--m);">${esc(d.admissionNo)} • ${esc(d.form)} • Mzazi: ${esc(d.parentPhone)}</div></div>
        <b style="color:var(--d);font-size:.88rem;">${fmtTsh(d.balance)}</b>
      </div>
      <div style="display:flex;gap:6px;margin-top:8px;">
        <button class="pill-btn teal-active" style="flex:1;font-size:.72rem;" onclick="remindDebtor('${esc(d.admissionNo)}')">💬 Kumbusha (SMS/WA)</button>
        <button class="pill-btn" style="flex:1;font-size:.72rem;" onclick="openStudentPaymentSheet('${esc(d.admissionNo)}','account')">💳 Statement</button>
      </div>
    </div>`).join("") : `<p style="font-size:.82rem;color:var(--s);text-align:center;padding:10px;">Hakuna mwanafunzi anayedaiwa katika darasa hili! 🎉</p>`;

  return `
    <div class="filter-pills">${["ALL", "Form I", "Form II", "Form III", "Form IV"].map(f => `<button class="pill-btn ${debtorForm === f ? 'active' : ''}" onclick="debtorForm='${f}';renderAccountMod();">${f === 'ALL' ? 'Wote' : f}</button>`).join("")}</div>
    ${cards}`;
}

function remindDebtor(adm) {
  const { st, balance } = getStudentTotals(adm); if (!st) return;
  const ph = (st.parentPhone || "").replace(/\D/g, "");
  const msg = encodeURIComponent(`Habari Mzazi wa ${st.name} (${st.admissionNo}, ${st.form}). Tunakukumbusha kukamilisha salio la ada la ${fmtTsh(balance)} katika ${schoolSettings.name}. Asante.`);
  window.open(ph ? `https://wa.me/${ph}?text=${msg}` : `sms:?body=${msg}`, "_blank");
}
// === MWISHO WA KIPANDE CHA 4 ===
function renderFinRequestsHtml() {
  const isMkuu = role === "mkuu";
  const stdOpts = `<option value="">-- Chagua Mwanafunzi (kama inahusu ada) --</option>` + studentList.map(s => `<option value="${esc(s.admissionNo)}">${esc(s.name)} (${esc(s.admissionNo)})</option>`).join("");
  const reqCards = finRequests.length ? finRequests.map(r => `
    <div class="tod-card">
      <div style="display:flex;justify-content:space-between;margin-bottom:4px;"><strong>${esc(r.req_type)}</strong><span class="status-chip ${r.status === 'Approved' ? 'chip-green' : r.status === 'Rejected' ? 'chip-red' : 'chip-yellow'}">${esc(r.status)}</span></div>
      ${r.student_name ? `<div class="tod-row"><span>Mwanafunzi:</span><b>${esc(r.student_name)} (${esc(r.student_admission)})</b></div>` : ""}
      <div class="tod-row"><span>Kiasi:</span><b>${fmtTsh(r.amount)}</b></div>
      <div class="tod-row"><span>Sababu:</span><span>${esc(r.reason)}</span></div>
      <div class="tod-row"><span>Aliyeomba:</span><small>${esc(r.requested_by)}</small></div>
      ${isMkuu && r.status === "Pending" ? `<div style="display:flex;gap:6px;margin-top:8px;"><button class="pill-btn teal-active" style="flex:1;" onclick="reviewFinRequest(${r.id},'Approved')">✓ Idhinisha</button><button class="mini-del-btn" style="flex:1;" onclick="reviewFinRequest(${r.id},'Rejected')">✗ Kataa</button></div>` : ""}
    </div>`).join("") : `<p style="font-size:.82rem;color:var(--m);">Hakuna maombi ya idhini bado.</p>`;

  const addTypeBox = isMkuu ? `
    <form onsubmit="addNewFeeType(event)" style="background:#f8fafc;padding:10px;border-radius:12px;border:1px solid var(--b);margin-bottom:12px;">
      <strong style="font-size:.82rem;color:var(--p);display:block;margin-bottom:6px;">➕ Ongeza Aina ya Mchango / Ada</strong>
      <div class="two-col-row"><input id="newFtName" class="form-input" style="margin:0;" placeholder="Jina (mf. Mahafali)" required /><input id="newFtAmt" type="number" class="form-input" style="margin:0;" placeholder="Kiasi (Tsh)" required /></div>
      <button class="btn-action" style="background:var(--p);">Ongeza Mchango</button>
    </form>` : "";

  return `
    ${addTypeBox}
    <form onsubmit="submitFinRequest(event)" style="background:#f8fafc;padding:12px;border-radius:14px;border:1px solid var(--b);margin-bottom:14px;">
      <strong style="display:block;margin-bottom:6px;color:var(--p);">📝 Omba Idhini ya Mkuu (Msamaha / Badili Ada / Matumizi)</strong>
      <select id="reqType" class="form-select"><option value="Msamaha / Punguzo">Msamaha / Punguzo la Ada</option><option value="Badili Ada">Mabadiliko ya Ada ya Mwanafunzi</option><option value="Matumizi Makubwa">Matumizi Makubwa ya Shule</option></select>
      <select id="reqStd" class="form-select">${stdOpts}</select>
      <input id="reqAmt" type="number" class="form-input" placeholder="Kiasi (Tsh)" required />
      <input id="reqReason" class="form-input" placeholder="Sababu ya ombi hili..." required />
      <button class="btn-action" style="background:var(--g);">Tuma Ombi kwa Mkuu</button>
    </form>
    ${reqCards}`;
}

async function submitFinRequest(e) {
  e.preventDefault();
  const rType = $("reqType").value, adm = $("reqStd").value, amt = parseFloat($("reqAmt").value) || 0, rsn = $("reqReason").value.trim();
  const st = studentList.find(s => s.admissionNo === adm);
  if (rType !== "Matumizi Makubwa" && !st) { alert("Chagua mwanafunzi husika!"); return; }
  const who = role === "mkuu" ? "Mkuu wa Shule" : (currentStaffObj?.name || "Mhasibu");
  if (db) {
    await db.from("finance_requests").insert([{ req_type: rType, student_admission: adm, student_name: st ? st.name : "", amount: amt, reason: rsn, requested_by: who, status: "Pending" }]);
    await addAuditLog("Ombi la Idhini", `${rType}: ${fmtTsh(amt)} (${st ? st.name : 'Shule'})`, rsn);
    await syncFinanceDb();
  }
  renderAccountMod("Ombi limetumwa kwa Mkuu wa Shule!");
}

async function reviewFinRequest(id, status) {
  const req = finRequests.find(r => r.id === id); if (!req) return;
  if (db) {
    await db.from("finance_requests").update({ status, reviewed_by: "Mkuu wa Shule" }).eq("id", id);
    if (status === "Approved" && req.student_admission && req.req_type !== "Matumizi Makubwa") {
      const st = studentList.find(s => s.admissionNo === req.student_admission);
      if (st) {
        const newFee = req.req_type === "Msamaha / Punguzo" ? Math.max(0, Number(st.annualFee) - Number(req.amount)) : Number(req.amount);
        await db.from("students").update({ annual_fee: newFee }).eq("admission_no", st.admissionNo);
        await syncStudentsDb();
      }
    }
    await addAuditLog(`Idhini (${status})`, `${req.req_type}: ${req.student_name || 'Shule'} (${fmtTsh(req.amount)})`, req.reason);
    await syncFinanceDb();
  }
  renderAccountMod(`Ombi limepewa hali ya: ${status}!`);
}

async function addNewFeeType(e) {
  e.preventDefault();
  const name = $("newFtName").value.trim(), amt = parseFloat($("newFtAmt").value) || 0;
  if (db) {
    const { error } = await db.from("fee_types").insert([{ name, category: "Mchango", default_amount: amt }]);
    if (error) { renderAccountMod("Tatizo: " + error.message); return; }
    await addAuditLog("Mchango Mpya", `${name} (${fmtTsh(amt)})`, "Aina mpya ya mchango");
    await syncFinanceDb();
  }
  renderAccountMod(`Mchango "${name}" umeongezwa!`);
}

function renderFinAuditHtml() {
  const rows = auditLogs.length ? auditLogs.map(a => `
    <div class="msg-log-item" style="border-left-color:var(--p);">
      <div style="display:flex;justify-content:space-between;font-size:.74rem;"><b>${esc(a.action)}</b><span style="color:var(--m);">${esc(String(a.created_at || "").slice(0, 16).replace("T", " "))}</span></div>
      <div style="font-size:.78rem;margin:2px 0;">${esc(a.details)}</div>
      <div style="font-size:.72rem;color:var(--m);">Na: ${esc(a.actor)} • Sababu: ${esc(a.reason)}</div>
    </div>`).join("") : `<p style="font-size:.82rem;color:var(--m);">Hakuna rekodi ya ukaguzi bado.</p>`;
  return `<button class="btn-action" style="background:var(--p);margin-bottom:10px;" onclick="downloadFinanceBackup()">💾 Pakua Backup Kamili (JSON)</button>${rows}`;
}

function downloadFinanceBackup() {
  const data = { exportedAt: new Date().toISOString(), school: schoolSettings.name, students: studentList, staff: staffList, payments: feePayments, requests: finRequests, audit: auditLogs };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `Backup_Shule_${new Date().toISOString().slice(0, 10)}.json`; a.click();
}

/* Unganisha Student Registration, Accountant (Mhasibu) & Mzazi Balance Lookup */
const _origOpenMkuuB = openMkuuModule;
openMkuuModule = async function (m) {
  if (m === "usajili" || m === "account" || m === "attendance") { await syncStudentsDb(); await syncFinanceDb(); }
  return _origOpenMkuuB(m);
};

const _origOpenPortalB = openPortal;
openPortal = async function (r, uid) {
  await Promise.all([syncStudentsDb(), syncFinanceDb()]);
  return _origOpenPortalB(r, uid);
};

const _origStaffSubB = renderStaffSubPage;
renderStaffSubPage = function (toast) {
  if (staffSubView && staffSubView.type === "dept" && staffSubView.name === "Accountant") {
    renderAccountMod(toast); return;
  }
  return _origStaffSubB(toast);
};

const _origParentB = renderParentPortal;
renderParentPortal = function () {
  _origParentB();
  const box = `
    <div class="subview-card" style="margin-top:12px;border-top:4px solid var(--g);">
      <h3 style="font-size:.96rem;color:var(--p);margin-bottom:6px;">💰 Angalia Salio &amp; Historia ya Malipo ya Mtoto</h3>
      <p style="font-size:.78rem;color:var(--m);margin-bottom:10px;">Weka Admission Namba ya mtoto wako na Namba yako ya simu iliyosajiliwa shuleni.</p>
      <div id="parLookupErr" class="login-error"></div>
      <form onsubmit="lookupParentStudent(event)">
        <input id="parAdmInp" class="form-input" placeholder="Admission Namba (mf. ADM-2026-001)" required />
        <input id="parPhInp" type="tel" class="form-input" placeholder="Namba yako ya simu (mf. 0712345678)" required />
        <button class="btn-action" style="background:var(--g);">🔍 Angalia Salio &amp; Statement</button>
      </form>
    </div>`;
  $("portalDynamicContent").insertAdjacentHTML("beforeend", box);
};

function lookupParentStudent(e) {
  e.preventDefault();
  const adm = $("parAdmInp").value.trim().toUpperCase();
  const ph9 = $("parPhInp").value.replace(/\D/g, "").slice(-9);
  const st = studentList.find(s => (s.admissionNo || "").toUpperCase() === adm && (s.parentPhone || "").replace(/\D/g, "").slice(-9) === ph9);
  if (!st) {
    $("parLookupErr").textContent = "Taarifa hazilingani! Hakikisha Admission Namba na Simu ya Mzazi iliyosajiliwa.";
    $("parLookupErr").style.display = "block"; return;
  }
  openStudentPaymentSheet(st.admissionNo, "parent");
}

syncStudentsDb(); syncFinanceDb();
makePdfDoc = function (title, lines, filename) {
  window._pdfCache = { title, lines, filename };
  $("infoBadge").textContent = "PDF Document";
  $("infoTitle").textContent = title;
  const txtHtml = lines.map(l => `<div style="font-size:.78rem;padding:2px 0;border-bottom:1px dashed #f1f5f9;">${esc(l)}</div>`).join("");
  $("infoBody").innerHTML = `
    <div style="background:#fff;border:1px solid var(--b);border-radius:12px;padding:10px;max-height:46vh;overflow-y:auto;margin-bottom:10px;">
      <div style="font-weight:800;color:var(--p);margin-bottom:6px;">${esc(schoolSettings.name)}</div>
      ${txtHtml}
    </div>
    <button class="btn-action" style="background:var(--a);margin-bottom:6px;" onclick="execRealPdfDownload()">⬇️ Pakua PDF Kwenye Simu</button>
    <button class="btn-action" style="background:var(--p);" onclick="window.print()">🖨️ Print / Save as PDF</button>
    <p style="font-size:.7rem;color:var(--m);margin-top:8px;line-height:1.4;">💡 Kumbuka: Fungua <b>localhost:7700</b> kwenye <b>Chrome</b> (au weka kwenye GitHub Pages) ili PDF ishuke kwenye Downloads ya simu yako.</p>`;
  $("infoModal").classList.add("active");
};

function execRealPdfDownload() {
  const c = window._pdfCache; if (!c) return;
  if (!(window.jspdf && window.jspdf.jsPDF)) {
    alert("Maktaba ya PDF haijapakia! Hakikisha mstari wa jspdf uko sahihi kwenye index.html na una intaneti."); return;
  }
  const { jsPDF } = window.jspdf; const doc = new jsPDF(); let y = 16;
  doc.setFontSize(14); doc.text(schoolSettings.name.toUpperCase(), 14, y); y += 7;
  doc.setFontSize(11); doc.text(c.title, 14, y); y += 8;
  doc.setDrawColor(15, 41, 66); doc.line(14, y, 196, y); y += 7; doc.setFontSize(9.5);
  c.lines.forEach(ln => { if (y > 278) { doc.addPage(); y = 16; } const w = doc.splitTextToSize(String(ln), 180); doc.text(w, 14, y); y += w.length * 5.2; });
  doc.save(c.filename);
}