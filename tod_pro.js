/* === T.O.D DAILY REPORT & STUDENTS PERMISSION GATE PASS (ENGLISH UI - PREVIEW MODE) === */
let todProList = load("sms_tod_pro1", []);
let gatePassList = load("sms_gate_pass1", []);
let todProTab = "report", editingTodProId = null, todViewMode = "list";

function getRegCounts() {
  const forms = ["Form I", "Form II", "Form III", "Form IV"];
  const out = {};
  forms.forEach(f => {
    const act = studentList.filter(s => s.form === f && (s.accountStatus || "Active") === "Active");
    const g = act.filter(s => /msichana|female|^g$/i.test((s.gender || "").trim())).length;
    const b = act.length - g;
    out[f] = { g, b, t: act.length };
  });
  return out;
}

function downloadWordDoc(filename, htmlInner) {
  const doc = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><style>body{font-family:Arial,sans-serif;font-size:11pt;}table{border-collapse:collapse;width:100%;margin:8px 0;}th,td{border:1px solid #333;padding:4px 6px;font-size:9.5pt;text-align:center;}th{background:#e2e8f0;}</style></head><body>${htmlInner}</body></html>`;
  const blob = new Blob(["\ufeff", doc], { type: "application/msword" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = filename; a.click();
}

function buildTodTableHtml(r, isForm) {
  const reg = r.reg || getRegCounts();
  const forms = ["Form I", "Form II", "Form III", "Form IV"];
  const labels = ["FORM 1", "FORM 2", "FORM 3", "FORM 4"];
  const cats = ["pres", "abs", "perm", "sick"];
  let rows = "", totReg = { g: 0, b: 0, t: 0 }, totCat = { pres: { g: 0, b: 0, t: 0 }, abs: { g: 0, b: 0, t: 0 }, perm: { g: 0, b: 0, t: 0 }, sick: { g: 0, b: 0, t: 0 } };

  forms.forEach((fm, fi) => {
    const rg = reg[fm] || { g: 0, b: 0, t: 0 };
    totReg.g += rg.g; totReg.b += rg.b; totReg.t += rg.t;
    let cells = `<td style="text-align:left;font-weight:700;">${labels[fi]}</td><td>${rg.g}</td><td>${rg.b}</td><td><b>${rg.t}</b></td>`;
    cats.forEach(c => {
      const v = r.stats?.[fm]?.[c] || { g: 0, b: 0 };
      const g = Number(v.g || 0), b = Number(v.b || 0), t = g + b;
      totCat[c].g += g; totCat[c].b += b; totCat[c].t += t;
      if (isForm) {
        cells += `<td><input id="td_${fi}_${c}_g" type="number" min="0" value="${g}" oninput="recalcTodTable()" style="width:38px;padding:3px;text-align:center;" /></td>
                  <td><input id="td_${fi}_${c}_b" type="number" min="0" value="${b}" oninput="recalcTodTable()" style="width:38px;padding:3px;text-align:center;" /></td>
                  <td id="td_${fi}_${c}_t" style="font-weight:700;background:#f8fafc;">${t}</td>`;
      } else {
        cells += `<td>${g}</td><td>${b}</td><td><b>${t}</b></td>`;
      }
    });
    rows += `<tr>${cells}</tr>`;
  });

  const totCells = `<td><b>TOTAL</b></td><td id="td_tot_reg_g"><b>${totReg.g}</b></td><td id="td_tot_reg_b"><b>${totReg.b}</b></td><td id="td_tot_reg_t"><b>${totReg.t}</b></td>` +
    cats.map(c => `<td id="td_tot_${c}_g"><b>${totCat[c].g}</b></td><td id="td_tot_${c}_b"><b>${totCat[c].b}</b></td><td id="td_tot_${c}_t"><b>${totCat[c].t}</b></td>`).join("");

  let pctRows = "";
  forms.forEach((fm, fi) => {
    const rgT = (reg[fm]?.t) || 0;
    const pct = c => {
      const v = r.stats?.[fm]?.[c] || { g: 0, b: 0 };
      const sum = Number(v.g || 0) + Number(v.b || 0);
      return rgT > 0 ? ((sum / rgT) * 100).toFixed(1) + "%" : "0.0%";
    };
    pctRows += `<tr><td style="text-align:left;font-weight:700;">${labels[fi]}</td><td id="pct_${fi}_pres">${pct("pres")}</td><td id="pct_${fi}_abs">${pct("abs")}</td><td id="pct_${fi}_perm">${pct("perm")}</td><td id="pct_${fi}_sick">${pct("sick")}</td></tr>`;
  });
  const totPct = c => totReg.t > 0 ? ((totCat[c].t / totReg.t) * 100).toFixed(1) + "%" : "0.0%";

  return `
    <div style="overflow-x:auto;">
      <table class="data-table" border="1" style="min-width:660px;text-align:center;border-collapse:collapse;">
        <thead>
          <tr><th rowspan="2">CLASS</th><th colspan="3">REGISTERED</th><th colspan="3">PRESENT</th><th colspan="3">ABSENTEES</th><th colspan="3">PERMITTED</th><th colspan="3">SICK</th></tr>
          <tr><th>G</th><th>B</th><th>T</th><th>G</th><th>B</th><th>T</th><th>G</th><th>B</th><th>T</th><th>G</th><th>B</th><th>T</th><th>G</th><th>B</th><th>T</th></tr>
        </thead>
        <tbody>${rows}<tr style="background:#e2e8f0;">${totCells}</tr></tbody>
      </table>
    </div>
    <p style="font-size:.78rem;font-weight:700;color:var(--p);margin:10px 0 4px;">ATTENDANCE IN PERCENTAGE (% OF REGISTERED)</p>
    <div style="overflow-x:auto;">
      <table class="data-table" border="1" style="text-align:center;border-collapse:collapse;">
        <thead><tr><th>CLASS</th><th>PRESENT %</th><th>ABSENTEES %</th><th>PERMITTED %</th><th>SICK %</th></tr></thead>
        <tbody>${pctRows}<tr style="background:#e2e8f0;"><td><b>TOTAL %</b></td><td id="pct_tot_pres"><b>${totPct("pres")}</b></td><td id="pct_tot_abs"><b>${totPct("abs")}</b></td><td id="pct_tot_perm"><b>${totPct("perm")}</b></td><td id="pct_tot_sick"><b>${totPct("sick")}</b></td></tr></tbody>
      </table>
    </div>`;
}

function recalcTodTable() {
  const reg = getRegCounts(), forms = ["Form I", "Form II", "Form III", "Form IV"], cats = ["pres", "abs", "perm", "sick"];
  let totRegT = 0; const totCat = { pres: { g: 0, b: 0, t: 0 }, abs: { g: 0, b: 0, t: 0 }, perm: { g: 0, b: 0, t: 0 }, sick: { g: 0, b: 0, t: 0 } };
  forms.forEach((fm, fi) => {
    const rgT = reg[fm]?.t || 0; totRegT += rgT;
    cats.forEach(c => {
      const g = Math.max(0, parseInt($(`td_${fi}_${c}_g`)?.value || 0)), b = Math.max(0, parseInt($(`td_${fi}_${c}_b`)?.value || 0)), t = g + b;
      if ($(`td_${fi}_${c}_t`)) $(`td_${fi}_${c}_t`).textContent = t;
      totCat[c].g += g; totCat[c].b += b; totCat[c].t += t;
      if ($(`pct_${fi}_${c}`)) $(`pct_${fi}_${c}`).textContent = rgT > 0 ? ((t / rgT) * 100).toFixed(1) + "%" : "0.0%";
    });
  });
  cats.forEach(c => {
    if ($(`td_tot_${c}_g`)) $(`td_tot_${c}_g`).innerHTML = `<b>${totCat[c].g}</b>`;
    if ($(`td_tot_${c}_b`)) $(`td_tot_${c}_b`).innerHTML = `<b>${totCat[c].b}</b>`;
    if ($(`td_tot_${c}_t`)) $(`td_tot_${c}_t`).innerHTML = `<b>${totCat[c].t}</b>`;
    if ($(`pct_tot_${c}`)) $(`pct_tot_${c}`).innerHTML = `<b>${totRegT > 0 ? ((totCat[c].t / totRegT) * 100).toFixed(1) + "%" : "0.0%"}</b>`;
  });
}
// === MWISHO WA TOD PRO 1 ===
function renderTodProMain(toast) {
  const isStaff = role === "staff";
  const isTod = isStaff && currentStaffObj && schoolSettings.currentTodId && currentStaffObj.id === schoolSettings.currentTodId;
  const secMaster = isStaff && isSecondMaster();
  const isAdminViewer = role === "mkuu" || secMaster;

  if (isStaff && !isTod && !secMaster) {
    $("portalDynamicContent").innerHTML = `<div class="subview-card"><div class="subview-header"><h2 class="subview-title">📝 T.O.D Report</h2><button class="subview-back-btn" onclick="staffSubView=null;renderStaffPortal();">← Back</button></div><div class="login-error" style="display:block;text-align:center;padding:18px;"><b>🔒 CLOSED</b><br><br>You are not T.O.D in this week.</div></div>`;
    return;
  }

  const backJs = role === "mkuu" ? "renderMkuuHome()" : "staffSubView=null;renderStaffPortal();";
  const tabs = `
    <div class="tab-row">
      <button class="tab-btn ${todProTab === 'report' ? 'active' : ''}" onclick="todProTab='report';todViewMode='list';renderTodProMain();">📋 T.O.D Daily Report</button>
      <button class="tab-btn ${todProTab === 'gatepass' ? 'active' : ''}" onclick="todProTab='gatepass';renderTodProMain();">🎫 Students Gate Pass</button>
    </div>`;

  let body = "";
  if (todProTab === "report") {
    const ed = editingTodProId ? todProList.find(x => x.id === editingTodProId) : null;
    if (todViewMode === "form" || ed) {
      const r = ed || { date: new Date().toISOString().slice(0, 10), school: schoolSettings.name, teacher: currentStaffObj?.name || "T.O.D", morning: "", stats: {}, events: {}, todComments: "" };
      body = `
        <form onsubmit="submitTodProForm(event)" style="background:#f8fafc;padding:12px;border-radius:14px;border:1px solid var(--b);">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <strong style="color:var(--p);">${ed ? `✏️ Edit T.O.D Report (Edit #${(ed.editCount || 0) + 1} of 5)` : "➕ New T.O.D Daily Report"}</strong>
            <button type="button" class="pill-btn" onclick="editingTodProId=null;todViewMode='list';renderTodProMain();">✖️ Cancel</button>
          </div>
          <div style="display:flex;justify-content:flex-end;margin-bottom:8px;"><div style="width:170px;"><label style="font-size:.72rem;font-weight:700;">DATE (Manual):</label><input id="tpDate" class="form-input" style="margin:0;" value="${esc(r.date)}" placeholder="DD/MM/YYYY" required /></div></div>
          <label style="font-size:.74rem;font-weight:700;">SCHOOL NAME:</label>
          <input id="tpSchool" class="form-input" value="${esc(r.school)}" required />
          <label style="font-size:.74rem;font-weight:700;">TEACHER'S NAME:</label>
          <input id="tpTeacher" class="form-input" value="${esc(r.teacher)}" required />
          <label style="font-size:.74rem;font-weight:700;">MORNING ACTIVITIES:</label>
          <textarea id="tpMorn" class="form-textarea" rows="2" placeholder="Morning assembly, inspection, cleanliness..." required>${esc(r.morning)}</textarea>
          <p class="section-heading">STATISTICAL ATTENDANCE TABLE</p>
          ${buildTodTableHtml(r, true)}
          <p class="section-heading" style="margin-top:12px;">EVENT ANALYSIS</p>
          <input id="ev_event" class="form-input" value="${esc(r.events?.event || "")}" placeholder="SCHOOL EVENT:" />
          <input id="ev_sec" class="form-input" value="${esc(r.events?.sec || "")}" placeholder="SCHOOL SECURITY:" />
          <input id="ev_vis" class="form-input" value="${esc(r.events?.vis || "")}" placeholder="SCHOOL VISITORS:" />
          <input id="ev_food" class="form-input" value="${esc(r.events?.food || "")}" placeholder="FOOD:" />
          <input id="ev_night" class="form-input" value="${esc(r.events?.night || "")}" placeholder="NIGHT PREPARATION:" />
          <input id="ev_eng" class="form-input" value="${esc(r.events?.eng || "")}" placeholder="ENGLISH CAMPING:" />
          <input id="ev_add" class="form-input" value="${esc(r.events?.add || "")}" placeholder="ADD++ (MENTION):" />
          <label style="font-size:.74rem;font-weight:700;">T.O.D'S COMMENTS:</label>
          <textarea id="tpTodCom" class="form-textarea" rows="2" required>${esc(r.todComments)}</textarea>
          <button class="btn-action" style="background:var(--a);">✅ Submit Report to Head &amp; Second Master</button>
        </form>`;
    } else {
      const mkuuSel = role === "mkuu" ? `
        <div class="tod-card" style="border-left:4px solid var(--a);">
          <strong style="font-size:.82rem;">👤 Assign T.O.D for This Week:</strong>
          <select id="todSelId" class="form-select" style="margin:6px 0;">
            <option value="">-- None --</option>
            ${staffList.filter(s => s.staffType === "STF").map(s => `<option value="${esc(s.id)}" ${s.id === schoolSettings.currentTodId ? "selected" : ""}>${esc(s.name)} (${esc(s.id)})</option>`).join("")}
          </select>
          <button class="btn-action" style="background:var(--a);" onclick="assignTodTeacher().then(()=>renderTodProMain('T.O.D Assigned!'))">Assign T.O.D (Open)</button>
        </div>` : "";
      const addBtn = isTod ? `<button class="btn-action" style="background:var(--p);margin-bottom:12px;" onclick="todViewMode='form';renderTodProMain();">➕ Fill New T.O.D Daily Report</button>` : "";
      const listHtml = todProList.length ? todProList.map(r => {
        const edTag = r.editCount > 0 ? `<span class="status-chip chip-blue">Edited ${r.editCount}</span>` : `<span class="status-chip chip-green">Original</span>`;
        const canEdit = isTod && !r.stamped && (r.editCount || 0) < 5;
        return `
          <div class="tod-card" style="border-left:4px solid ${r.stamped ? 'var(--s)' : 'var(--g)'};">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px;">
              <strong>📅 ${esc(r.date)} • ${esc(r.teacher)}</strong>
              <div>${edTag} <span class="status-chip ${r.stamped ? 'chip-green' : 'chip-yellow'}">${r.stamped ? 'STAMPED ✓' : 'Pending Review'}</span></div>
            </div>
            <div style="font-size:.76rem;margin-bottom:6px;"><b>Morning:</b> ${esc(r.morning)}</div>
            ${buildTodTableHtml(r, false)}
            <div style="font-size:.76rem;margin-top:8px;line-height:1.5;">
              <b>School Event:</b> ${esc(r.events?.event || "-")} | <b>Security:</b> ${esc(r.events?.sec || "-")}<br>
              <b>Visitors:</b> ${esc(r.events?.vis || "-")} | <b>Food:</b> ${esc(r.events?.food || "-")}<br>
              <b>Night Prep:</b> ${esc(r.events?.night || "-")} | <b>English Camping:</b> ${esc(r.events?.eng || "-")}<br>
              ${r.events?.add ? `<b>Additional:</b> ${esc(r.events.add)}<br>` : ""}
              <b>T.O.D's Comments:</b> ${esc(r.todComments)}<br>
              <b>Head/Second Master's Comments:</b> ${esc(r.headComments || "Pending")}
            </div>
            ${r.stamped ? `<div style="border:2px dashed var(--p);padding:6px;text-align:center;font-weight:800;font-size:.76rem;color:var(--p);margin:8px 0;">🏛️ OFFICIAL OFFICE STAMP • ${esc(r.stampedBy || "HEAD MASTER")}</div>` : ""}
            ${isAdminViewer && !r.stamped ? `<textarea id="hmc_${r.id}" class="form-textarea" rows="2" style="margin-top:8px;" placeholder="Head Master's / Second Master's Comments...">${esc(r.headComments || "")}</textarea><button class="btn-action" style="background:var(--s);margin-bottom:6px;" onclick="stampTodPro(${r.id})">🏛️ Save Comment &amp; Office Stamp</button>` : ""}
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;">
              ${canEdit ? `<button class="pill-btn" style="background:#e0f2fe;color:var(--p);" onclick="editingTodProId=${r.id};todViewMode='form';renderTodProMain();">✏️ Edit (${5 - (r.editCount || 0)} left)</button>` : ""}
              <button class="pill-btn active" onclick="exportTodProDoc(${r.id},'pdf')">📄 PDF</button>
              <button class="pill-btn teal-active" onclick="exportTodProDoc(${r.id},'word')">📝 Word (.doc)</button>
            </div>
          </div>`;
      }).join("") : `<p style="font-size:.82rem;color:var(--m);text-align:center;">No T.O.D reports submitted yet.</p>`;
      body = mkuuSel + addBtn + listHtml;
    }
  } else {
    const stdOpts = studentList.map(s => `<option value="${esc(s.name)}">`).join("");
    const gpForm = isTod ? `
      <form onsubmit="submitGatePass(event)" style="background:#f8fafc;padding:12px;border-radius:14px;border:1px solid var(--b);margin-bottom:14px;">
        <strong style="display:block;margin-bottom:8px;color:var(--p);">🎫 Issue Student Permission Gate Pass</strong>
        <input id="gpName" list="gpStdList" class="form-input" placeholder="STUDENT'S NAME:" required />
        <datalist id="gpStdList">${stdOpts}</datalist>
        <input id="gpReason" class="form-input" placeholder="REASON(S) FOR PERMISSION:" required />
        <input id="gpLoc" class="form-input" placeholder="LOCATION ORDERED TO:" required />
        <div class="two-col-row">
          <div><label style="font-size:.72rem;font-weight:700;">DEPARTING TIME:</label><input id="gpDep" type="time" class="form-input" style="margin:0;" required /></div>
          <div><label style="font-size:.72rem;font-weight:700;">REPORTING TIME:</label><input id="gpRep" type="time" class="form-input" style="margin:0;" required /></div>
        </div>
        <textarea id="gpTodCom" class="form-textarea" rows="2" placeholder="T.O.D'S COMMENTS:" required></textarea>
        <button class="btn-action" style="background:var(--a);">✅ Submit Gate Pass</button>
      </form>` : "";

    const gpCards = gatePassList.length ? gatePassList.map(g => `
      <div class="tod-card" style="border-left:4px solid ${g.signature ? 'var(--s)' : 'var(--g)'};">
        <div style="display:flex;justify-content:space-between;margin-bottom:4px;"><strong>🎫 ${esc(g.studentName)}</strong><span class="status-chip ${g.returned ? 'chip-green' : 'chip-yellow'}">${g.returned ? 'Returned ✓' : 'Out / Pending'}</span></div>
        <div class="tod-row"><span>Reason(s):</span><b>${esc(g.reason)}</b></div>
        <div class="tod-row"><span>Location Ordered To:</span><b>${esc(g.location)}</b></div>
        <div class="tod-row"><span>Depart / Report:</span><b>${esc(g.depTime)} &rarr; ${esc(g.repTime)}</b></div>
        <div class="tod-row"><span>T.O.D's Comments:</span><span>${esc(g.todComments)}</span></div>
        <div class="tod-row"><span>Head/Second Master Sign:</span><b style="color:var(--s);">${esc(g.signature || "Pending Signature")}</b></div>
        <div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:8px;">
          ${isAdminViewer && !g.signature ? `<button class="pill-btn teal-active" onclick="signGatePass(${g.id})">✍️ Sign Gate Pass</button>` : ""}
          ${(isTod || isAdminViewer) && !g.returned ? `<button class="pill-btn" style="background:#dcfce7;color:#15803d;" onclick="markGatePassReturned(${g.id})">✓ Mark Returned</button>` : ""}
          <button class="pill-btn active" onclick="exportGatePassDoc(${g.id},'pdf')">📄 PDF</button>
          <button class="pill-btn teal-active" onclick="exportGatePassDoc(${g.id},'word')">📝 Word</button>
        </div>
      </div>`).join("") : `<p style="font-size:.82rem;color:var(--m);text-align:center;">No Gate Passes issued yet.</p>`;
    body = gpForm + gpCards;
  }

  $("portalDynamicContent").innerHTML = `<div class="subview-card"><div class="subview-header"><h2 class="subview-title">📝 T.O.D Report &amp; Gate Pass</h2><button class="subview-back-btn" onclick="${backJs}">← Back</button></div>${toast ? `<div class="toast-msg">${esc(toast)}</div>` : ""}${tabs}${body}</div>`;
}

function submitTodProForm(e) {
  e.preventDefault();
  const forms = ["Form I", "Form II", "Form III", "Form IV"], cats = ["pres", "abs", "perm", "sick"];
  const stats = {};
  forms.forEach((fm, fi) => {
    stats[fm] = {};
    cats.forEach(c => { stats[fm][c] = { g: Math.max(0, parseInt($(`td_${fi}_${c}_g`).value || 0)), b: Math.max(0, parseInt($(`td_${fi}_${c}_b`).value || 0)) }; });
  });
  const payload = {
    date: $("tpDate").value.trim(), school: $("tpSchool").value.trim(), teacher: $("tpTeacher").value.trim(),
    morning: $("tpMorn").value.trim(), reg: getRegCounts(), stats,
    events: { event: $("ev_event").value.trim(), sec: $("ev_sec").value.trim(), vis: $("ev_vis").value.trim(), food: $("ev_food").value.trim(), night: $("ev_night").value.trim(), eng: $("ev_eng").value.trim(), add: $("ev_add").value.trim() },
    todComments: $("tpTodCom").value.trim()
  };
  if (editingTodProId) {
    const i = todProList.findIndex(x => x.id === editingTodProId);
    if (i > -1) todProList[i] = { ...todProList[i], ...payload, editCount: (todProList[i].editCount || 0) + 1 };
    editingTodProId = null;
  } else {
    todProList.unshift({ id: Date.now(), ...payload, editCount: 0, headComments: "", stamped: false, stampedBy: "" });
  }
  save("sms_tod_pro1", todProList); todViewMode = "list";
  renderTodProMain("T.O.D Report submitted successfully!");
}

function stampTodPro(id) {
  const r = todProList.find(x => x.id === id); if (!r) return;
  r.headComments = $(`hmc_${id}`)?.value.trim() || "Approved";
  r.stamped = true; r.stampedBy = role === "mkuu" ? "HEAD MASTER" : `SECOND MASTER (${currentStaffObj?.name || ""})`;
  save("sms_tod_pro1", todProList); renderTodProMain("Report stamped & approved!");
}

function submitGatePass(e) {
  e.preventDefault();
  gatePassList.unshift({ id: Date.now(), studentName: $("gpName").value.trim(), reason: $("gpReason").value.trim(), location: $("gpLoc").value.trim(), depTime: $("gpDep").value, repTime: $("gpRep").value, todComments: $("gpTodCom").value.trim(), signature: "", returned: false });
  save("sms_gate_pass1", gatePassList); renderTodProMain("Student Gate Pass issued!");
}
function signGatePass(id) {
  const g = gatePassList.find(x => x.id === id); if (!g) return;
  g.signature = role === "mkuu" ? "HEAD MASTER (Signed)" : `SECOND MASTER: ${currentStaffObj?.name || ""} (Signed)`;
  save("sms_gate_pass1", gatePassList); renderTodProMain("Gate Pass signed!");
}
function markGatePassReturned(id) {
  const g = gatePassList.find(x => x.id === id); if (g) { g.returned = true; save("sms_gate_pass1", gatePassList); }
  renderTodProMain("Marked as Returned!");
}

function exportTodProDoc(id, fmt) {
  const r = todProList.find(x => x.id === id); if (!r) return;
  if (fmt === "word") {
    const html = `<p style="text-align:right;"><b>DATE:</b> ${esc(r.date)}</p><h3 style="text-align:center;">${esc(r.school)} — T.O.D DAILY REPORT</h3><p><b>TEACHER'S NAME:</b> ${esc(r.teacher)} (${r.editCount > 0 ? 'Edited ' + r.editCount : 'Original'})<br><b>MORNING ACTIVITIES:</b> ${esc(r.morning)}</p>${buildTodTableHtml(r, false)}<p><b>SCHOOL EVENT:</b> ${esc(r.events?.event)}<br><b>SCHOOL SECURITY:</b> ${esc(r.events?.sec)}<br><b>SCHOOL VISITORS:</b> ${esc(r.events?.vis)}<br><b>FOOD:</b> ${esc(r.events?.food)}<br><b>NIGHT PREPARATION:</b> ${esc(r.events?.night)}<br><b>ENGLISH CAMPING:</b> ${esc(r.events?.eng)}<br><b>ADD++:</b> ${esc(r.events?.add)}</p><p><b>T.O.D'S COMMENTS:</b> ${esc(r.todComments)}</p><p><b>HEAD/SECOND MASTER'S COMMENTS:</b> ${esc(r.headComments || '-')}</p><p style="border:1px dashed #000;padding:8px;text-align:center;"><b>OFFICE STAMP:</b> ${r.stamped ? esc(r.stampedBy) : 'PENDING'}</p>`;
    downloadWordDoc(`TOD_Report_${r.date}.doc`, html);
  } else {
    const forms = ["Form I", "Form II", "Form III", "Form IV"];
    const statLines = forms.map(f => {
      const rg = r.reg?.[f] || { g: 0, b: 0, t: 0 }, pr = r.stats?.[f]?.pres || { g: 0, b: 0 }, ab = r.stats?.[f]?.abs || { g: 0, b: 0 }, pm = r.stats?.[f]?.perm || { g: 0, b: 0 }, sk = r.stats?.[f]?.sick || { g: 0, b: 0 };
      const pt = Number(pr.g) + Number(pr.b), at = Number(ab.g) + Number(ab.b), pmt = Number(pm.g) + Number(pm.b), st = Number(sk.g) + Number(sk.b);
      const pct = v => rg.t > 0 ? ((v / rg.t) * 100).toFixed(1) + "%" : "0.0%";
      return `${f}: REG(G:${rg.g} B:${rg.b} T:${rg.t}) | PRES(G:${pr.g} B:${pr.b} T:${pt} ${pct(pt)}) | ABS(${at} ${pct(at)}) | PERM(${pmt} ${pct(pmt)}) | SICK(${st} ${pct(st)})`;
    });
    makePdfDoc("T.O.D DAILY REPORT", [`DATE: ${r.date} | SCHOOL: ${r.school}`, `TEACHER: ${r.teacher} (${r.editCount > 0 ? 'Edited ' + r.editCount : 'Original'})`, `MORNING ACTIVITIES: ${r.morning}`, `--- STATISTICS ---`, ...statLines, `--- EVENTS ---`, `EVENT: ${r.events?.event} | SECURITY: ${r.events?.sec} | VISITORS: ${r.events?.vis}`, `FOOD: ${r.events?.food} | NIGHT PREP: ${r.events?.night} | ENGLISH: ${r.events?.eng} | ADD: ${r.events?.add}`, `T.O.D COMMENTS: ${r.todComments}`, `HEAD/SECOND MASTER COMMENTS: ${r.headComments || '-'}`, `OFFICE STAMP: ${r.stamped ? r.stampedBy : 'PENDING'}`], `TOD_Report_${r.date}.pdf`);
  }
}

function exportGatePassDoc(id, fmt) {
  const g = gatePassList.find(x => x.id === id); if (!g) return;
  if (fmt === "word") {
    downloadWordDoc(`GatePass_${g.studentName}.doc`, `<h3 style="text-align:center;">STUDENTS PERMISSION GATE PASS</h3><p><b>STUDENT'S NAME:</b> ${esc(g.studentName)}</p><p><b>REASON(S) FOR PERMISSION:</b> ${esc(g.reason)}</p><p><b>LOCATION ORDERED TO:</b> ${esc(g.location)}</p><p><b>DEPARTING TIME:</b> ${esc(g.depTime)} | <b>REPORTING TIME:</b> ${esc(g.repTime)}</p><p><b>T.O.D'S COMMENTS:</b> ${esc(g.todComments)}</p><p><b>HEAD MASTER / SECOND MASTER'S SIGNATURE:</b> ${esc(g.signature || '____________________')}</p>`);
  } else {
    makePdfDoc("STUDENTS PERMISSION GATE PASS", [`STUDENT'S NAME: ${g.studentName}`, `REASON(S) FOR PERMISSION: ${g.reason}`, `LOCATION ORDERED TO: ${g.location}`, `DEPARTING TIME: ${g.depTime} | REPORTING TIME: ${g.repTime}`, `T.O.D'S COMMENTS: ${g.todComments}`, `HEAD/SECOND MASTER SIGNATURE: ${g.signature || 'PENDING'}`, `STATUS: ${g.returned ? 'RETURNED' : 'OUT / PENDING'}`], `GatePass_${g.studentName}.pdf`);
  }
}

/* Unganisha kwa Mkuu, T.O.D Staff & Second Master */
const _origOpenMkuuTodP = openMkuuModule;
openMkuuModule = async function (m) {
  if (m === "tod") { mkuuSub = m; $("portalHeroCard").style.display = "none"; await syncStaffFromDb(); await syncStudentsDb(); renderTodProMain(); return; }
  return _origOpenMkuuTodP(m);
};

const _origStaffSubTodP = renderStaffSubPage;
renderStaffSubPage = async function (toast) {
  if (staffSubView && (staffSubView.type === "tod" || (staffSubView.type === "dept" && staffSubView.name.toLowerCase().includes("makamu mkuu")))) {
    await syncStudentsDb(); renderTodProMain(toast); return;
  }
  return _origStaffSubTodP(toast);
};
/* === UNGANISHA TOD PRO & GATE PASS NA SUPABASE === */
async function syncTodProDb() {
  if (!db) return;
  try {
    const [tr, gp] = await Promise.all([
      db.from("tod_pro_reports").select("*").order("id", { ascending: false }),
      db.from("student_gate_passes").select("*").order("id", { ascending: false })
    ]);
    if (!tr.error && tr.data) {
      todProList = tr.data.map(r => ({
        id: r.id, date: r.report_date, school: r.school_name, teacher: r.teacher_name,
        morning: r.morning_activities, reg: r.reg_json, stats: r.stats_json, events: r.events_json,
        todComments: r.tod_comments, headComments: r.head_comments, editCount: r.edit_count,
        stamped: r.stamped, stampedBy: r.stamped_by
      }));
      save("sms_tod_pro1", todProList);
    }
    if (!gp.error && gp.data) {
      gatePassList = gp.data.map(g => ({
        id: g.id, studentName: g.student_name, reason: g.reason, location: g.location_to,
        depTime: g.depart_time, repTime: g.report_time, todComments: g.tod_comments,
        signature: g.signature, returned: g.returned
      }));
      save("sms_gate_pass1", gatePassList);
    }
  } catch {}
}

submitTodProForm = async function (e) {
  e.preventDefault();
  const forms = ["Form I", "Form II", "Form III", "Form IV"], cats = ["pres", "abs", "perm", "sick"], stats = {};
  forms.forEach((fm, fi) => { stats[fm] = {}; cats.forEach(c => { stats[fm][c] = { g: Math.max(0, parseInt($(`td_${fi}_${c}_g`).value || 0)), b: Math.max(0, parseInt($(`td_${fi}_${c}_b`).value || 0)) }; }); });
  const row = {
    report_date: $("tpDate").value.trim(), school_name: $("tpSchool").value.trim(), teacher_name: $("tpTeacher").value.trim(),
    staff_id: currentStaffObj?.id || "", morning_activities: $("tpMorn").value.trim(), reg_json: getRegCounts(), stats_json: stats,
    events_json: { event: $("ev_event").value.trim(), sec: $("ev_sec").value.trim(), vis: $("ev_vis").value.trim(), food: $("ev_food").value.trim(), night: $("ev_night").value.trim(), eng: $("ev_eng").value.trim(), add: $("ev_add").value.trim() },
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
  todViewMode = "list"; renderTodProMain("T.O.D Report saved to Supabase!");
};

stampTodPro = async function (id) {
  const hc = $(`hmc_${id}`)?.value.trim() || "Approved";
  const by = role === "mkuu" ? "HEAD MASTER" : `SECOND MASTER (${currentStaffObj?.name || ""})`;
  if (db) { await db.from("tod_pro_reports").update({ head_comments: hc, stamped: true, stamped_by: by }).eq("id", id); await syncTodProDb(); }
  renderTodProMain("Report stamped & approved on Database!");
};

submitGatePass = async function (e) {
  e.preventDefault();
  if (db) {
    await db.from("student_gate_passes").insert([{
      student_name: $("gpName").value.trim(), reason: $("gpReason").value.trim(), location_to: $("gpLoc").value.trim(),
      depart_time: $("gpDep").value, report_time: $("gpRep").value, tod_comments: $("gpTodCom").value.trim(),
      signature: "", returned: false, issued_by: currentStaffObj?.name || ""
    }]);
    await syncTodProDb();
  }
  renderTodProMain("Gate Pass saved to Supabase!");
};

signGatePass = async function (id) {
  const sig = role === "mkuu" ? "HEAD MASTER (Signed)" : `SECOND MASTER: ${currentStaffObj?.name || ""} (Signed)`;
  if (db) { await db.from("student_gate_passes").update({ signature: sig }).eq("id", id); await syncTodProDb(); }
  renderTodProMain("Gate Pass signed!");
};

markGatePassReturned = async function (id) {
  if (db) { await db.from("student_gate_passes").update({ returned: true }).eq("id", id); await syncTodProDb(); }
  renderTodProMain("Marked as Returned!");
};

const _origMkuuTodSync = openMkuuModule;
openMkuuModule = async function (m) {
  if (m === "tod") { await syncTodProDb(); }
  return _origMkuuTodSync(m);
};

const _origStaffSubTodSync = renderStaffSubPage;
renderStaffSubPage = async function (toast) {
  if (staffSubView && (staffSubView.type === "tod" || (staffSubView.type === "dept" && staffSubView.name.toLowerCase().includes("makamu mkuu")))) {
    await syncTodProDb();
  }
  return _origStaffSubTodSync(toast);
};

syncTodProDb();
/* === A4 PDF YA KITAALAMU (BILA KUBEBANA) + DOWNLOAD YA UHAKIKA KWENYE SIMU === */
function saveJsPdfMobile(doc, filename) {
  const blob = doc.output("blob");
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();

  $("infoBadge").textContent = "PDF Tayari";
  $("infoTitle").textContent = filename;
  $("infoBody").innerHTML = `
    <div class="toast-msg">✅ Faili la PDF limetengenezwa!</div>
    <a href="${url}" download="${esc(filename)}" class="btn-action" style="display:block;text-align:center;text-decoration:none;background:var(--a);margin-bottom:8px;">⬇️ Pakua PDF (${esc(filename)})</a>
    <a href="${url}" target="_blank" class="btn-action" style="display:block;text-align:center;text-decoration:none;background:var(--p);">👁️ Fungua PDF Kwenye Simu</a>`;
  $("infoModal").classList.add("active");
}

execRealPdfDownload = function () {
  const c = window._pdfCache; if (!c) return;
  if (!(window.jspdf && window.jspdf.jsPDF)) { alert("Hakikisha index.html ina https://...jspdf.umd.min.js na una intaneti!"); return; }
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  let y = 16;
  doc.setFontSize(14); doc.setFont(undefined, "bold"); doc.text(String(schoolSettings.name).toUpperCase(), 105, y, { align: "center" }); y += 7;
  doc.setFontSize(11); doc.text(c.title, 105, y, { align: "center" }); y += 4;
  doc.line(12, y, 198, y); y += 8;
  doc.setFontSize(9.5); doc.setFont(undefined, "normal");
  c.lines.forEach(ln => {
    if (y > 278) { doc.addPage(); y = 16; }
    const w = doc.splitTextToSize(String(ln), 184);
    doc.text(w, 12, y); y += w.length * 5 + 1.5;
  });
  saveJsPdfMobile(doc, c.filename);
};

exportTodProDoc = function (id, fmt) {
  const r = todProList.find(x => x.id === id); if (!r) return;
  if (fmt === "word") {
    const html = `<p style="text-align:right;"><b>DATE:</b> ${esc(r.date)}</p><h3 style="text-align:center;">${esc(r.school)} — T.O.D DAILY REPORT</h3><p><b>TEACHER'S NAME:</b> ${esc(r.teacher)} (${r.editCount > 0 ? 'Edited ' + r.editCount : 'Original'})<br><b>MORNING ACTIVITIES:</b> ${esc(r.morning)}</p>${buildTodTableHtml(r, false)}<p><b>SCHOOL EVENT:</b> ${esc(r.events?.event)}<br><b>SCHOOL SECURITY:</b> ${esc(r.events?.sec)}<br><b>SCHOOL VISITORS:</b> ${esc(r.events?.vis)}<br><b>FOOD:</b> ${esc(r.events?.food)}<br><b>NIGHT PREPARATION:</b> ${esc(r.events?.night)}<br><b>ENGLISH CAMPING:</b> ${esc(r.events?.eng)}<br><b>ADD++:</b> ${esc(r.events?.add)}</p><p><b>T.O.D'S COMMENTS:</b> ${esc(r.todComments)}</p><p><b>HEAD/SECOND MASTER'S COMMENTS:</b> ${esc(r.headComments || '-')}</p><p style="border:1px dashed #000;padding:8px;text-align:center;"><b>OFFICE STAMP:</b> ${r.stamped ? esc(r.stampedBy) : 'PENDING'}</p>`;
    downloadWordDoc(`TOD_Report_${r.date}.doc`, html); return;
  }
  if (!(window.jspdf && window.jspdf.jsPDF)) { alert("Fungua kwenye Chrome (https://) kupakua PDF!"); return; }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const L = 12, W = 186; let y = 14;
  const chkY = need => { if (y + need > 280) { doc.addPage(); y = 15; } };

  const drawBox = (lbl, val) => {
    const lines = doc.splitTextToSize(String(val || "-"), W - 6);
    const bh = Math.max(11, 6.5 + lines.length * 4.5);
    chkY(bh + 2);
    doc.setDrawColor(180); doc.rect(L, y, W, bh);
    doc.setFont(undefined, "bold"); doc.setFontSize(8.5); doc.text(lbl, L + 3, y + 4.5);
    doc.setFont(undefined, "normal"); doc.setFontSize(9); doc.text(lines, L + 3, y + 9);
    y += bh + 2.5;
  };

  const drawTbl = (title, cW, groups, rowsData, totArr) => {
    chkY(32);
    doc.setFontSize(9); doc.setFont(undefined, "bold"); doc.text(title, L, y); y += 3;
    const gW = (W - cW) / groups.length, sW = gW / 3;
    doc.setFontSize(8); doc.setFillColor(226, 232, 240); doc.rect(L, y, W, 12, "F");
    doc.setDrawColor(60); doc.rect(L, y, cW, 12); doc.text("CLASS", L + cW / 2, y + 7.5, { align: "center" });
    groups.forEach((gp, gi) => {
      const gx = L + cW + gi * gW;
      doc.rect(gx, y, gW, 6); doc.text(gp, gx + gW / 2, y + 4.2, { align: "center" });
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
    rowsData.forEach(rw => putR(rw.lbl, rw.vals, false));
    putR("TOTAL", totArr, true); y += 6;
  };

  /* Header */
  doc.setFontSize(9.5); doc.setFont(undefined, "bold"); doc.text(`DATE: ${r.date || "-"}`, L + W, y, { align: "right" }); y += 6;
  doc.setFontSize(15); doc.text(String(r.school || schoolSettings.name).toUpperCase(), 105, y, { align: "center" }); y += 6;
  doc.setFontSize(11); doc.text("TEACHER ON DUTY (T.O.D) DAILY REPORT", 105, y, { align: "center" }); y += 3;
  doc.setLineWidth(0.5); doc.line(L, y, L + W, y); y += 5;

  const edLbl = r.editCount > 0 ? `Edited ${r.editCount}` : "Original";
  drawBox("TEACHER'S NAME & STATUS:", `${r.teacher}  (${edLbl})`);
  drawBox("MORNING ACTIVITIES:", r.morning);

  const forms = ["Form I", "Form II", "Form III", "Form IV"], fLbl = ["FORM 1", "FORM 2", "FORM 3", "FORM 4"], reg = r.reg || getRegCounts();
  let tR = [0, 0, 0], tP = [0, 0, 0], tA = [0, 0, 0], tPm = [0, 0, 0], tS = [0, 0, 0];
  const r1 = [], r2 = [];
  forms.forEach((fm, i) => {
    const rg = reg[fm] || { g: 0, b: 0, t: 0 }, pr = r.stats?.[fm]?.pres || { g: 0, b: 0 }, ab = r.stats?.[fm]?.abs || { g: 0, b: 0 }, pm = r.stats?.[fm]?.perm || { g: 0, b: 0 }, sk = r.stats?.[fm]?.sick || { g: 0, b: 0 };
    const pv = [Number(pr.g || 0), Number(pr.b || 0), Number(pr.g || 0) + Number(pr.b || 0)];
    const av = [Number(ab.g || 0), Number(ab.b || 0), Number(ab.g || 0) + Number(ab.b || 0)];
    const pmv = [Number(pm.g || 0), Number(pm.b || 0), Number(pm.g || 0) + Number(pm.b || 0)];
    const sv = [Number(sk.g || 0), Number(sk.b || 0), Number(sk.g || 0) + Number(sk.b || 0)];
    [0, 1, 2].forEach(k => { tR[k] += [rg.g, rg.b, rg.t][k]; tP[k] += pv[k]; tA[k] += av[k]; tPm[k] += pmv[k]; tS[k] += sv[k]; });
    r1.push({ lbl: fLbl[i], vals: [rg.g, rg.b, rg.t, ...pv, ...av] });
    r2.push({ lbl: fLbl[i], vals: [...pmv, ...sv] });
  });

  drawTbl("PART A: REGISTERED, PRESENT & ABSENTEES", 30, ["REGISTERED", "PRESENT", "ABSENTEES"], r1, [...tR, ...tP, ...tA]);
  drawTbl("PART B: PERMITTED & SICK", 46, ["PERMITTED", "SICK"], r2, [...tPm, ...tS]);

  /* Asilimia Table */
  chkY(42);
  doc.setFontSize(9); doc.setFont(undefined, "bold"); doc.text("ATTENDANCE IN PERCENTAGE (% OF REGISTERED)", L, y); y += 3;
  const pCols = [46, 35, 35, 35, 35];
  doc.setFontSize(8); doc.setFillColor(226, 232, 240); doc.rect(L, y, W, 6.5, "F");
  ["CLASS", "PRESENT %", "ABSENTEES %", "PERMITTED %", "SICK %"].forEach((h, i) => {
    const px = L + pCols.slice(0, i).reduce((a, b) => a + b, 0);
    doc.rect(px, y, pCols[i], 6.5); doc.text(h, px + pCols[i] / 2, y + 4.5, { align: "center" });
  });
  y += 6.5;
  const putP = (lbl, arr, bld) => {
    doc.setFont(undefined, bld ? "bold" : "normal");
    if (bld) { doc.setFillColor(241, 245, 249); doc.rect(L, y, W, 6, "F"); }
    [lbl, ...arr].forEach((v, i) => {
      const px = L + pCols.slice(0, i).reduce((a, b) => a + b, 0);
      doc.rect(px, y, pCols[i], 6); doc.text(String(v), i === 0 ? px + 2.5 : px + pCols[i] / 2, y + 4.2, i === 0 ? {} : { align: "center" });
    });
    y += 6;
  };
  forms.forEach((fm, i) => {
    const rt = reg[fm]?.t || 0;
    const arr = ["pres", "abs", "perm", "sick"].map(c => { const v = r.stats?.[fm]?.[c] || { g: 0, b: 0 }; const s = Number(v.g || 0) + Number(v.b || 0); return rt > 0 ? ((s / rt) * 100).toFixed(1) + "%" : "0.0%"; });
    putP(fLbl[i], arr, false);
  });
  putP("TOTAL %", [tP[2], tA[2], tPm[2], tS[2]].map(v => tR[2] > 0 ? ((v / tR[2]) * 100).toFixed(1) + "%" : "0.0%"), true);
  y += 6;

  /* Kila Category Peke Yake Bila Kubebana */
  chkY(12); doc.setFontSize(9.5); doc.setFont(undefined, "bold"); doc.text("EVENT ANALYSIS & COMMENTS", L, y); y += 4;
  drawBox("SCHOOL EVENT:", r.events?.event);
  drawBox("SCHOOL SECURITY:", r.events?.sec);
  drawBox("SCHOOL VISITORS:", r.events?.vis);
  drawBox("FOOD:", r.events?.food);
  drawBox("NIGHT PREPARATION:", r.events?.night);
  drawBox("ENGLISH CAMPING:", r.events?.eng);
  if (r.events?.add) drawBox("ADD++ (MENTION):", r.events.add);
  drawBox("T.O.D'S COMMENTS:", r.todComments);
  drawBox("HEAD MASTER'S / SECOND MASTER'S COMMENTS:", r.headComments || "Pending");

  chkY(18); doc.setDrawColor(15, 41, 66); doc.rect(L, y, W, 14);
  doc.setFont(undefined, "bold"); doc.setFontSize(9.5);
  doc.text(`OFFICIAL OFFICE STAMP: ${r.stamped ? r.stampedBy : "PENDING APPROVAL"}`, 105, y + 8.5, { align: "center" });

  saveJsPdfMobile(doc, `TOD_Report_${r.date}.pdf`);
};

exportGatePassDoc = function (id, fmt) {
  const g = gatePassList.find(x => x.id === id); if (!g) return;
  if (fmt === "word") {
    downloadWordDoc(`GatePass_${g.studentName}.doc`, `<h3 style="text-align:center;">STUDENTS PERMISSION GATE PASS</h3><p><b>STUDENT'S NAME:</b> ${esc(g.studentName)}</p><p><b>REASON(S):</b> ${esc(g.reason)}</p><p><b>LOCATION ORDERED TO:</b> ${esc(g.location)}</p><p><b>DEPART:</b> ${esc(g.depTime)} | <b>REPORT:</b> ${esc(g.repTime)}</p><p><b>T.O.D'S COMMENTS:</b> ${esc(g.todComments)}</p><p><b>SIGNATURE:</b> ${esc(g.signature || '____________________')}</p>`);
    return;
  }
  if (!(window.jspdf && window.jspdf.jsPDF)) { alert("Fungua kwenye Chrome (https://) kupakua PDF!"); return; }
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const L = 14, W = 182; let y = 18;
  doc.setFontSize(15); doc.setFont(undefined, "bold"); doc.text(String(schoolSettings.name).toUpperCase(), 105, y, { align: "center" }); y += 7;
  doc.setFontSize(12); doc.text("STUDENTS PERMISSION GATE PASS", 105, y, { align: "center" }); y += 5;
  doc.line(L, y, L + W, y); y += 6;
  const putG = (lbl, val) => {
    const ln = doc.splitTextToSize(String(val || "-"), W - 8);
    const bh = Math.max(12, 7 + ln.length * 5);
    doc.setDrawColor(150); doc.rect(L, y, W, bh);
    doc.setFont(undefined, "bold"); doc.setFontSize(9); doc.text(lbl, L + 4, y + 5);
    doc.setFont(undefined, "normal"); doc.setFontSize(10); doc.text(ln, L + 4, y + 10.5);
    y += bh + 3;
  };
  putG("STUDENT'S NAME:", g.studentName);
  putG("REASON(S) FOR PERMISSION:", g.reason);
  putG("LOCATION ORDERED TO:", g.location);
  putG("DEPARTING & REPORTING TIME:", `Departing: ${g.depTime}   |   Reporting: ${g.repTime}`);
  putG("T.O.D'S COMMENTS:", g.todComments);
  putG("STATUS:", g.returned ? "RETURNED" : "OUT / PENDING");
  putG("HEAD MASTER / SECOND MASTER'S SIGNATURE:", g.signature || "PENDING SIGNATURE");
  saveJsPdfMobile(doc, `GatePass_${g.studentName}.pdf`);
};
