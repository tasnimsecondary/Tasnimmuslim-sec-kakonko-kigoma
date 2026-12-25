/* === FIXES V3: DB INDICATOR, SEQUENTIAL AUTO-ID, COLLAPSIBLE FORMS & STATUS === */
let showStaffForm = false, showStdForm = false;

dbBadgeHtml = function () {
  if (!navigator.onLine || !db) return `<span class="db-status" style="background:#0f172a;color:#fff;cursor:pointer;" onclick="showDbLegend()">DB ⚫</span>`;
  if (dbState === "online") return `<span class="db-status db-on" style="cursor:pointer;" onclick="showDbLegend()">DB 🟢</span>`;
  if (dbState === "error") {
    const isNet = /fetch|network|offline/i.test(dbErr || "");
    return `<span class="db-status" style="background:${isNet ? '#0f172a;color:#fff' : '#fee2e2;color:#b91c1c'};cursor:pointer;" onclick="showDbLegend()">DB ${isNet ? '⚫' : '🔴'}</span>`;
  }
  return `<span class="db-status" style="background:#fef3c7;color:#b45309;cursor:pointer;" onclick="showDbLegend()">DB 🟠</span>`;
};

function showDbLegend() {
  alert(`Hali ya Database:\nDB 🟢 = Salama (Online)\nDB 🟠 = Tatizo kidogo / Inapakia\nDB 🔴 = Hatari (${dbErr || 'Kosa la Ruhusa/Key'})\nDB ⚫ = Haifanyi kazi / Offline`);
}

const _origSyncStfV3 = syncStaffFromDb;
syncStaffFromDb = async function () {
  await _origSyncStfV3();
  if (!db) return;
  try {
    const { data, error } = await db.from("staff_members").select("staff_id,account_status");
    if (!error && data) {
      data.forEach(r => { const s = staffList.find(x => x.id === r.staff_id); if (s) s.accountStatus = r.account_status || "Active"; });
      save(K.stf, staffList);
    }
  } catch {}
};

const _origSyncStdV3 = syncStudentsDb;
syncStudentsDb = async function () {
  await _origSyncStdV3();
  if (!db) return;
  try {
    const { data, error } = await db.from("students").select("admission_no,account_status");
    if (!error && data) {
      data.forEach(r => { const s = studentList.find(x => x.admissionNo === r.admission_no); if (s) s.accountStatus = r.account_status || "Active"; });
      save(K.std, studentList);
    }
  } catch {}
};

async function generateUniqueStaffIdV3(sType) {
  const eat = await getServerEatNow(), dp = eat.dateStr.replace(/-/g, "").slice(2, 8);
  let allIds = staffList.map(s => String(s.id || "").toUpperCase());
  if (db) { try { const { data } = await db.from("staff_members").select("staff_id"); if (data) allIds = data.map(r => String(r.staff_id || "").toUpperCase()); } catch {} }
  const existingSet = new Set(allIds);
  let maxSeq = 0;
  allIds.forEach(id => { const m = id.match(/^ID(?:STF|NS)(\d{6})(\d+)$/); if (m && m[1] === dp) { const n = parseInt(m[2], 10); if (n > maxSeq) maxSeq = n; } });
  let seq = maxSeq + 1, candidate = `ID${sType}${dp}${String(seq).padStart(2, "0")}`;
  while (existingSet.has(candidate)) { seq++; candidate = `ID${sType}${dp}${String(seq).padStart(2, "0")}`; }
  return candidate;
}

const _origSubmitStaffV3 = submitStaffForm;
submitStaffForm = async function (e) {
  e.preventDefault();
  if (editingStaffId) { await _origSubmitStaffV3(e); showStaffForm = false; renderWaalimuModule(); return; }
  const code = $("stfPhoneCode").value, rawNum = $("stfPhoneNum").value.replace(/\D/g, "").replace(/^0+/, "");
  if (rawNum.length < 7) { alert("Weka namba sahihi ya simu!"); return; }
  const checkedPos = Array.from(document.querySelectorAll(".pos-chk:checked")).map(c => c.value);
  if (!checkedPos.length) { alert("Chagua angalau Position moja!"); return; }
  const fullPhone = code + rawNum, posStr = checkedPos.join(", "), dob = readScrollDate("stfDob");
  const btn = $("stfSubmitBtn"); btn.disabled = true; btn.textContent = "Inazalisha ID...";
  const name = $("stfName").value.trim(), sType = $("stfType").value, mar = $("stfMar").value, edu = $("stfEdu").value;
  const subs = Array.from(document.querySelectorAll(".sub-chk:checked")).map(c => c.value);
  if ($("chkOtherSub")?.checked) { const ext = $("stfOtherSub").value.trim(); if (ext) subs.push(ext); }
  const subjectsStr = subs.length ? subs.join(", ") : (sType === "NS" ? "Si Mwalimu" : "-");

  const newId = await generateUniqueStaffIdV3(sType);
  if (db) {
    const { error } = await db.from("staff_members").insert([{ staff_id: newId, full_name: name, password: "1234", must_change_pass: true, staff_type: sType, phone: fullPhone, dob, subjects: subjectsStr, marital_status: mar, education_level: edu, position: posStr, avatar: "m1", account_status: "Active" }]);
    if (error) { renderWaalimuModule("Tatizo la kusajili: " + error.message); return; }
    await syncStaffFromDb();
  }
  showStaffForm = false;
  renderWaalimuModule(`Amesajiliwa! <b>ID: ${esc(newId)}</b> • Pass: <b>1234</b>`);
};

const _origLoginV3 = handleLogin;
handleLogin = async function (e) {
  e.preventDefault();
  if (role === "staff") {
    const id = $("userId").value.trim(), pw = $("userPass").value;
    await syncStaffFromDb();
    const f = staffList.find(s => s.id.toLowerCase() === id.toLowerCase() && s.pass === pw);
    if (f) {
      if (f.accountStatus === "Stopped") { $("loginError").textContent = "⛔ Akaunti yako imesimamishwa (Stopped)."; $("loginError").style.display = "block"; return; }
      if (f.accountStatus === "Pending") { $("loginError").textContent = "⏳ Akaunti yako iko Pending."; $("loginError").style.display = "block"; return; }
    }
  }
  return _origLoginV3(e);
};
function linkifyPhoneRows() {
  document.querySelectorAll("#portalDynamicContent .tod-row b").forEach(b => {
    const txt = b.textContent.trim();
    if (/^\+\d{8,15}$/.test(txt)) b.innerHTML = `<a href="tel:${esc(txt)}" style="color:var(--p);text-decoration:none;">📞 ${esc(txt)}</a> <a href="sms:${esc(txt)}" style="text-decoration:none;margin-left:6px;">💬</a>`;
  });
}

const _origWaalimuV3 = renderWaalimuModule;
renderWaalimuModule = function (toast) {
  if (editingStaffId) showStaffForm = true;
  _origWaalimuV3(toast);
  const form = $("portalDynamicContent")?.querySelector(".subview-card form");
  if (form) {
    if (!showStaffForm) { form.style.display = "none"; form.insertAdjacentHTML("beforebegin", `<button type="button" class="btn-action" style="background:var(--a);margin-bottom:12px;" onclick="showStaffForm=true;renderWaalimuModule();">➕ Sajili Mwalimu / Mtumishi Mpya</button>`); }
    else if (!editingStaffId) { form.insertAdjacentHTML("afterbegin", `<div style="text-align:end;margin-bottom:6px;"><button type="button" class="pill-btn" style="font-size:.72rem;" onclick="showStaffForm=false;renderWaalimuModule();">✖️ Ficha Fomu (Hide)</button></div>`); }
  }
  decorateAccountStatusBadges("staff"); linkifyPhoneRows();
};

const _origUsajiliV3 = renderUsajili;
renderUsajili = function (toast) {
  if (editingStdAdm) showStdForm = true;
  _origUsajiliV3(toast);
  const form = $("portalDynamicContent")?.querySelector(".subview-card form");
  if (form) {
    if (!showStdForm) { form.style.display = "none"; form.insertAdjacentHTML("beforebegin", `<button type="button" class="btn-action" style="background:var(--p);margin-bottom:12px;" onclick="showStdForm=true;renderUsajili();">➕ Sajili Mwanafunzi Mpya</button>`); }
    else if (!editingStdAdm) { form.insertAdjacentHTML("afterbegin", `<div style="text-align:end;margin-bottom:6px;"><button type="button" class="pill-btn" style="font-size:.72rem;" onclick="showStdForm=false;renderUsajili();">✖️ Ficha Fomu (Hide)</button></div>`); }
  }
  const srch = document.querySelector('input[placeholder*="Tafuta kwa Jina"]');
  if (srch) {
    srch.outerHTML = `<div style="display:flex;gap:6px;margin-bottom:10px;"><input id="stdSearchInp" class="form-input" style="margin:0;flex:1;" value="${esc(stdSearch)}" placeholder="🔍 Jina, Admission au PReM..." /><button type="button" class="pill-btn active" style="border-radius:10px;padding:0 12px;" onclick="stdSearch=$('stdSearchInp').value;renderUsajili();">Tafuta</button>${stdSearch ? `<button type="button" class="pill-btn" style="border-radius:10px;" onclick="stdSearch='';renderUsajili();">✕</button>` : ""}</div>`;
  }
  decorateAccountStatusBadges("student"); linkifyPhoneRows();
};

const _origSubStdV3 = submitStudentForm;
submitStudentForm = async function (e) { await _origSubStdV3(e); showStdForm = false; renderUsajili(); };

const _origAttActiveFix = renderAttendance;
renderAttendance = function () {
  const savedAll = studentList;
  studentList = savedAll.filter(s => (s.accountStatus || "Active") === "Active");
  _origAttActiveFix(); studentList = savedAll;
};

function decorateAccountStatusBadges(kind) {
  (kind === "staff" ? staffList : studentList).forEach(item => {
    const key = kind === "staff" ? item.id : item.admissionNo, st = item.accountStatus || "Active";
    const btn = document.querySelector(kind === "staff" ? `[onclick*="toggleStaffProfile('${key}')"]` : `[onclick*="toggleStdProfile('${key}')"]`);
    if (btn && st !== "Active") {
      const card = btn.closest(".tod-card");
      if (card) {
        card.style.opacity = "0.82"; card.style.borderLeftColor = st === "Stopped" ? "var(--d)" : "var(--g)";
        const hdr = card.querySelector("strong");
        if (hdr && !hdr.querySelector(".st-tag")) hdr.insertAdjacentHTML("afterend", ` <span class="status-chip st-tag ${st === 'Stopped' ? 'chip-red' : 'chip-yellow'}">${st}</span>`);
        if (!card.querySelector(".ret-btn")) card.insertAdjacentHTML("beforeend", `<button class="pill-btn teal-active ret-btn" style="width:100%;margin-top:8px;font-size:.74rem;" onclick="retrieveAccountV3('${kind}','${esc(key)}')">♻️ Rejesha (Retrieve to Active)</button>`);
      }
    }
  });
}

function openFutaOptions(kind, key, labelName) {
  window._futaTarget = { kind, key, labelName };
  $("infoBadge").textContent = "Chaguo la Akaunti"; $("infoTitle").textContent = `Dhibiti: ${labelName}`;
  $("infoBody").innerHTML = `<p style="font-size:.82rem;color:var(--m);margin-bottom:10px;">Chagua hatua (kwenye a na b anaweza kurejeshwa):</p><button class="btn-action" style="background:var(--g);margin-bottom:8px;" onclick="execAccountAction('Stopped')">⏸️ a. Stop Temporary</button><button class="btn-action" style="background:#0284c7;margin-bottom:8px;" onclick="execAccountAction('Pending')">⏳ b. Put Pending</button><button class="btn-action" style="background:var(--d);margin-bottom:6px;" onclick="confirmDeleteStep()">🗑️ c. Delete Account</button><button class="btn-action" style="background:#64748b;" onclick="closeInfo()">Ghairi</button>`;
  $("infoModal").classList.add("active");
}
function confirmDeleteStep() {
  const t = window._futaTarget; if (!t) return;
  $("infoBody").innerHTML = `<div class="login-error" style="display:block;text-align:center;"><b>⚠️ THIBITISHA KUFUTA KABISA</b><br><br>Futa kabisa akaunti ya <b>${esc(t.labelName)}</b>?</div><div class="two-col-row" style="margin-top:12px;"><button class="btn-action" style="background:var(--d);" onclick="execAccountAction('DELETE')">✅ Confirm</button><button class="btn-action" style="background:#64748b;" onclick="closeInfo()">❌ Ignore</button></div>`;
}
async function execAccountAction(act) {
  const t = window._futaTarget; if (!t) return; closeInfo();
  const isStf = t.kind === "staff", tbl = isStf ? "staff_members" : "students", col = isStf ? "staff_id" : "admission_no";
  if (act === "DELETE") {
    if (db) await db.from(tbl).delete().eq(col, t.key);
    if (isStf) { staffList = staffList.filter(s => s.id !== t.key); save(K.stf, staffList); if (editingStaffId === t.key) editingStaffId = null; renderWaalimuModule(`Imefutwa kabisa!`); }
    else { await addAuditLog("Delete Mwanafunzi", `${t.labelName} (${t.key})`, "Imefutwa kabisa"); await syncStudentsDb(); renderUsajili(`Amefutwa kabisa!`); }
    return;
  }
  if (db) await db.from(tbl).update({ account_status: act }).eq(col, t.key);
  if (isStf) { const s = staffList.find(x => x.id === t.key); if (s) { s.accountStatus = act; save(K.stf, staffList); } renderWaalimuModule(`${esc(t.labelName)}: <b>${act}</b>`); }
  else { const s = studentList.find(x => x.admissionNo === t.key); if (s) { s.accountStatus = act; save(K.std, studentList); } await addAuditLog(`Status: ${act}`, `${t.labelName} (${t.key})`, "Hatua ya Mkuu"); renderUsajili(`${esc(t.labelName)}: <b>${act}</b>`); }
}
async function retrieveAccountV3(kind, key) {
  const isStf = kind === "staff";
  if (db) await db.from(isStf ? "staff_members" : "students").update({ account_status: "Active" }).eq(isStf ? "staff_id" : "admission_no", key);
  if (isStf) { const s = staffList.find(x => x.id === key); if (s) { s.accountStatus = "Active"; save(K.stf, staffList); } renderWaalimuModule(`♻️ Amerejeshwa (Active)!`); }
  else { const s = studentList.find(x => x.admissionNo === key); if (s) { s.accountStatus = "Active"; save(K.std, studentList); } renderUsajili(`♻️ Amerejeshwa (Active)!`); }
}
deleteStaffRec = function (id) { const s = staffList.find(x => x.id === id); openFutaOptions("staff", id, s ? s.name : id); };
deleteStudentDb = function (adm) { const s = studentList.find(x => x.admissionNo === adm); openFutaOptions("student", adm, s ? s.name : adm); };

submitStaffAtt = async function (e) {
  e.preventDefault();
  const dt = readScrollDate("saDate"), reason = $("saReason").value.trim();
  if (db) await db.from("staff_attendance").insert([{ staff_id: currentStaffObj.id, teacher_name: currentStaffObj.name, record_date: dt, record_type: "Permission", reason, status: "Pending", head_comment: "" }]);
  await syncStaffAtt(); renderStaffSubPage("Ombi la ruhusa limetumwa (Pending kwa Mkuu)!");
};
const _origMkuuAttV3 = renderMkuuStaffAtt;
renderMkuuStaffAtt = async function (toast) {
  await _origMkuuAttV3(toast);
  if (mkuuAttTab === "perm") {
    const cards = staffAttList.length ? staffAttList.map(r => `<div class="tod-card"><div style="display:flex;justify-content:space-between;margin-bottom:4px;"><strong>${esc(r.teacher_name)}</strong><span class="status-chip ${r.status === 'Approved' ? 'chip-green' : r.status === 'Rejected' ? 'chip-red' : 'chip-yellow'}">${esc(r.status)}</span></div><div class="tod-row"><span>Tarehe:</span><b>${esc(r.record_date)}</b></div>${r.reason ? `<div class="tod-row"><span>Sababu:</span><span>${esc(r.reason)}</span></div>` : ""}${r.head_comment ? `<div class="tod-row"><span>Maoni ya Mkuu:</span><b style="color:var(--a);">${esc(r.head_comment)}</b></div>` : ""}${r.status === "Pending" ? `<textarea id="hc_${r.id}" class="form-textarea" rows="2" style="margin-top:8px;margin-bottom:6px;" placeholder="Maoni kwa mwalimu..."></textarea><div style="display:flex;gap:6px;"><button class="pill-btn teal-active" style="flex:1;" onclick="reviewPermWithComment(${r.id},'Approved')">✓ Idhinisha</button><button class="mini-del-btn" style="flex:1;" onclick="reviewPermWithComment(${r.id},'Rejected')">✗ Kataa</button></div>` : ""}</div>`).join("") : '<p style="font-size:.82rem;color:var(--m);">Hakuna maombi.</p>';
    const box = $("portalDynamicContent")?.querySelector(".subview-card");
    if (box) { box.querySelectorAll(".tod-card, p").forEach(el => el.remove()); box.insertAdjacentHTML("beforeend", cards); }
  }
};
async function reviewPermWithComment(id, st) {
  const cmt = $(`hc_${id}`)?.value.trim() || "";
  if (db) await db.from("staff_attendance").update({ status: st, head_comment: cmt }).eq("id", id);
  await syncStaffAtt(); renderMkuuStaffAtt(`Ombi: ${st} na maoni yametumwa!`);
}
const _origStaffSubV3 = renderStaffSubPage;
renderStaffSubPage = async function (toast) {
  await _origStaffSubV3(toast);
  if (staffSubView && staffSubView.type === "att_perm") {
    const mine = staffAttList.filter(r => r.staff_id === currentStaffObj?.id);
    const box = $("portalDynamicContent")?.querySelector(".subview-card");
    if (box) {
      box.querySelectorAll(".list-item-row").forEach(el => { if (el.innerHTML.includes(":") && !el.innerHTML.includes("In:")) el.remove(); });
      box.insertAdjacentHTML("beforeend", mine.map(r => `<div class="tod-card" style="padding:9px 11px;margin-top:6px;"><div style="display:flex;justify-content:space-between;"><b>${esc(r.record_date)}</b><span class="status-chip ${r.status === 'Approved' ? 'chip-green' : r.status === 'Rejected' ? 'chip-red' : 'chip-yellow'}">${esc(r.status)}</span></div><div style="font-size:.78rem;margin-top:3px;">${esc(r.reason)}</div>${r.head_comment ? `<div style="font-size:.76rem;color:var(--a);margin-top:4px;font-weight:700;">💬 Maoni ya Mkuu: ${esc(r.head_comment)}</div>` : ""}</div>`).join(""));
    }
  }
};
syncStaffFromDb(); syncStudentsDb();
