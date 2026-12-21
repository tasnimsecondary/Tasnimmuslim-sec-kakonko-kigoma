/* === 1. MKUU KU-EDIT & KUFUTA MESSAGES + 2. AFRICAN CODES & MULTI-POSITIONS === */
let editingMsgId = null;
let customPositions = load("sms_cpos", []);
customPositions.forEach(p => { if (!POSITIONS_LIST.includes(p)) POSITIONS_LIST.push(p); });

const AFRICA_CODES = [
  "+255 Tanzania", "+254 Kenya", "+256 Uganda", "+250 Rwanda", "+257 Burundi",
  "+243 DR Congo", "+265 Malawi", "+260 Zambia", "+258 Mozambique", "+27 South Africa",
  "+213 Algeria", "+244 Angola", "+229 Benin", "+267 Botswana", "+226 Burkina Faso",
  "+238 Cabo Verde", "+237 Cameroon", "+236 Central African Rep.", "+235 Chad", "+269 Comoros",
  "+242 Congo", "+225 Côte d'Ivoire", "+253 Djibouti", "+20 Egypt", "+240 Eq. Guinea",
  "+291 Eritrea", "+268 Eswatini", "+251 Ethiopia", "+241 Gabon", "+220 Gambia",
  "+233 Ghana", "+224 Guinea", "+245 Guinea-Bissau", "+266 Lesotho", "+231 Liberia",
  "+218 Libya", "+261 Madagascar", "+223 Mali", "+222 Mauritania", "+230 Mauritius",
  "+212 Morocco", "+264 Namibia", "+227 Niger", "+234 Nigeria", "+239 São Tomé",
  "+221 Senegal", "+248 Seychelles", "+232 Sierra Leone", "+252 Somalia", "+211 South Sudan",
  "+249 Sudan", "+228 Togo", "+216 Tunisia", "+263 Zimbabwe"
];

/* Sasisha syncMessages ihifadhi ID halisi ya Supabase kwa Edit/Delete */
syncMessages = async function () {
  if (!db) { dbState = "local"; return; }
  try {
    const { data, error } = await db.from("messages").select("*").order("created_at", { ascending: false });
    if (error) { dbState = "error"; dbErr = error.message; return; }
    dbState = "online"; dbErr = "";
    sentMessages = data.map(m => ({
      id: m.id, targetType: m.target_type, to: m.recipient, title: m.title, body: m.body,
      time: new Date(m.created_at).toLocaleString([], { dateStyle: "short", timeStyle: "short" })
    }));
  } catch (e) { dbState = "error"; dbErr = e.message || "Mtandao umegoma"; }
};

/* Sasisha renderUjumbe, sendMsg, startEditMsg & deleteMsg */
renderUjumbe = function (toast) {
  const t = T[lang], mz = msgTab === "mzazi";
  const ed = editingMsgId ? sentMessages.find(m => String(m.id) === String(editingMsgId)) : null;
  const optsList = mz
    ? ["Wazazi Wote (Form I-IV)", "Wazazi Form One", "Wazazi Form Two", "Wazazi Form Three", "Wazazi Form IV"]
    : ["Walimu & Staff Wote", "Class Teachers", "Idara ya Taaluma"];
  const opts = optsList.map(o => `<option value="${esc(o)}" ${ed && ed.to === o ? "selected" : ""}>${esc(o)}</option>`).join("");

  const logs = sentMessages.filter(m => m.targetType === msgTab).map((m, idx) => {
    const mid = m.id !== undefined ? m.id : idx;
    return `<div class="msg-log-item">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;">
        <div><strong>${esc(m.to)}</strong> <small>(${esc(m.time)})</small></div>
        <div style="display:flex;gap:4px;flex-shrink:0;">
          <button class="pill-btn" style="padding:3px 8px;font-size:.7rem;background:#e0f2fe;border-color:#7dd3fc;color:var(--p);" onclick="startEditMsg('${esc(mid)}')">✏️ Edit</button>
          <button class="mini-del-btn" onclick="deleteMsg('${esc(mid)}')">🗑️ Futa</button>
        </div>
      </div>
      <div style="margin-top:3px;"><b>${esc(m.title)}</b></div>
      <div style="color:var(--m);">${esc(m.body)}</div>
    </div>`;
  }).join("") || `<p style="font-size:.8rem;color:var(--m);margin-top:8px;">Hakuna ujumbe bado.</p>`;

  $("portalDynamicContent").innerHTML = `
    <div class="subview-card">
      <div class="subview-header"><h2 class="subview-title">📩 ${t.u}</h2><button class="subview-back-btn" onclick="editingMsgId=null;renderMkuuHome()">${t.db}</button></div>
      ${dbBadgeHtml()}${toast ? `<div class="toast-msg">${esc(toast)}</div>` : ""}
      <div class="tab-row">
        <button class="tab-btn ${mz ? "active" : ""}" onclick="editingMsgId=null;msgTab='mzazi';renderUjumbe();">👪 Kwa Mzazi</button>
        <button class="tab-btn ${!mz ? "active" : ""}" onclick="editingMsgId=null;msgTab='staff';renderUjumbe();">👩‍🏫 Kwa Teacher (Staff)</button>
      </div>
      <form onsubmit="sendMsg(event)">
        <select id="msgRec" class="form-select">${opts}</select>
        <input id="msgT" class="form-input" value="${ed ? esc(ed.title) : ""}" placeholder="Kichwa cha ujumbe..." required />
        <textarea id="msgB" class="form-textarea" rows="3" placeholder="Andika ujumbe..." required>${ed ? esc(ed.body) : ""}</textarea>
        <div style="display:flex;gap:8px;">
          <button id="sendBtn" class="btn-action" style="background:var(--a);">${ed ? "💾 Hifadhi Mabadiliko" : "Tuma Ujumbe"}</button>
          ${ed ? `<button type="button" class="btn-action" style="background:#64748b;width:38%;" onclick="editingMsgId=null;renderUjumbe();">Ghairi</button>` : ""}
        </div>
      </form>
      ${logs}
    </div>`;
};

sendMsg = async function (e) {
  e.preventDefault();
  const rec = $("msgRec").value, title = $("msgT").value.trim(), body = $("msgB").value.trim(), btn = $("sendBtn");
  btn.disabled = true; btn.textContent = "Inahifadhi...";

  if (editingMsgId !== null) {
    if (db) {
      const { error } = await db.from("messages").update({ target_type: msgTab, recipient: rec, title, body }).eq("id", editingMsgId);
      if (!error) { editingMsgId = null; await syncMessages(); renderUjumbe("Ujumbe umehaririwa kikamilifu!"); return; }
    }
    const i = sentMessages.findIndex(m => String(m.id) === String(editingMsgId));
    if (i > -1) sentMessages[i] = { ...sentMessages[i], to: rec, title, body };
    editingMsgId = null; save(K.msg, sentMessages); renderUjumbe("Ujumbe umehaririwa!"); return;
  }

  if (db) {
    const { error } = await db.from("messages").insert([{ target_type: msgTab, recipient: rec, title, body }]);
    if (!error) { await syncMessages(); renderUjumbe("Ujumbe umehifadhiwa kwenye Database mtandaoni!"); return; }
  }
  sentMessages.unshift({ id: Date.now(), targetType: msgTab, to: rec, title, body, time: "Sasa hivi" });
  save(K.msg, sentMessages);
  renderUjumbe(db ? "Imeshindwa kufikia mtandao, imehifadhiwa kwenye simu." : "Imehifadhiwa kwenye simu (Local).");
};

function startEditMsg(id) {
  editingMsgId = id;
  renderUjumbe();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function deleteMsg(id) {
  if (db) {
    const { error } = await db.from("messages").delete().eq("id", id);
    if (!error) { if (String(editingMsgId) === String(id)) editingMsgId = null; await syncMessages(); renderUjumbe("Ujumbe umefutwa kwenye Database!"); return; }
  }
  sentMessages = sentMessages.filter((m, idx) => String(m.id !== undefined ? m.id : idx) !== String(id));
  if (String(editingMsgId) === String(id)) editingMsgId = null;
  save(K.msg, sentMessages); renderUjumbe("Ujumbe umefutwa!");
}
// === MWISHO WA KIPANDE CHA 1 ===
/* Sync custom positions kutoka school_settings */
const _origSyncSettings2 = syncSettings;
syncSettings = async function () {
  await _origSyncSettings2();
  if (!db) return;
  try {
    const { data, error } = await db.from("school_settings").select("custom_positions").eq("id", 1).single();
    if (!error && data && data.custom_positions) {
      const arr = JSON.parse(data.custom_positions);
      if (Array.isArray(arr)) {
        customPositions = arr; save("sms_cpos", customPositions);
        arr.forEach(p => { if (!POSITIONS_LIST.includes(p)) POSITIONS_LIST.push(p); });
      }
    }
  } catch {}
};

/* Sasisha syncStaffFromDb isome pia namba ya simu */
syncStaffFromDb = async function () {
  if (!db) return;
  try {
    const { data, error } = await db.from("staff_members").select("*").order("id", { ascending: false });
    if (!error && data) {
      staffList = data.map(r => ({
        dbId: r.id, id: r.staff_id, name: r.full_name, pass: r.password,
        mustChangePass: Boolean(r.must_change_pass), staffType: r.staff_type || "STF",
        phone: r.phone || "", dob: r.dob || "", subjects: r.subjects || "",
        maritalStatus: r.marital_status || "", educationLevel: r.education_level || "",
        position: r.position || "", role: r.position || ""
      }));
      save(K.stf, staffList);
    }
  } catch {}
};

function splitAfricaPhone(full) {
  if (!full) return { code: "+255", num: "" };
  const codes = AFRICA_CODES.map(c => c.split(" ")[0]).sort((a, b) => b.length - a.length);
  const found = codes.find(c => full.startsWith(c));
  return found ? { code: found, num: full.slice(found.length) } : { code: "+255", num: full.replace(/^\+/, "") };
}

function onMultiPosChange() {
  const checked = Array.from(document.querySelectorAll(".pos-chk:checked")).map(c => c.value);
  if (!checked.length) return;
  const allNS = checked.every(p => NS_POSITIONS.includes(p));
  if ($("stfType")) $("stfType").value = allNS ? "NS" : "STF";
}

async function addCustomPosition() {
  const inp = $("newPosInp");
  const val = inp ? inp.value.trim() : "";
  if (!val) return;
  if (!POSITIONS_LIST.includes(val)) {
    POSITIONS_LIST.push(val);
    customPositions.push(val);
    save("sms_cpos", customPositions);
    if (db) { try { await db.from("school_settings").update({ custom_positions: JSON.stringify(customPositions) }).eq("id", 1); } catch {} }
    const grid = $("posCheckGrid");
    if (grid) {
      grid.insertAdjacentHTML("beforeend", `
        <label style="display:flex;align-items:center;gap:6px;font-size:.75rem;background:#e0f2fe;padding:6px 8px;border:1px solid #7dd3fc;border-radius:8px;cursor:pointer;">
          <input type="checkbox" class="pos-chk" value="${esc(val)}" checked onchange="onMultiPosChange()" /> <span>${esc(val)}</span>
        </label>`);
      onMultiPosChange();
    }
  }
  if (inp) inp.value = "";
}

renderWaalimuModule = function (toast) {
  const ed = editingStaffId ? staffList.find(s => s.id === editingStaffId) : null;
  const ph = splitAfricaPhone(ed ? ed.phone : "");
  const edSubs = ed && ed.subjects ? ed.subjects.split(",").map(x => x.trim()).filter(Boolean) : [];
  const edPoss = ed && ed.position ? ed.position.split(",").map(x => x.trim()).filter(Boolean) : [];
  const customSubs = edSubs.filter(s => !SUBJECTS_LIST.includes(s) && s !== "Si Mwalimu");
  const hasOther = customSubs.length > 0;

  const phoneOpts = AFRICA_CODES.map(c => {
    const code = c.split(" ")[0];
    return `<option value="${code}" ${ph.code === code ? "selected" : ""}>${esc(c)}</option>`;
  }).join("");

  const posChecks = POSITIONS_LIST.map(p => `
    <label style="display:flex;align-items:center;gap:6px;font-size:.75rem;background:#f8fafc;padding:6px 8px;border:1px solid var(--b);border-radius:8px;cursor:pointer;">
      <input type="checkbox" class="pos-chk" value="${esc(p)}" ${edPoss.includes(p) ? "checked" : ""} onchange="onMultiPosChange()" /> <span>${esc(p)}</span>
    </label>`).join("");

  const subChecks = SUBJECTS_LIST.map(s => `
    <label style="display:flex;align-items:center;gap:6px;font-size:.75rem;background:#f8fafc;padding:6px 8px;border:1px solid var(--b);border-radius:8px;cursor:pointer;">
      <input type="checkbox" class="sub-chk" value="${esc(s)}" ${edSubs.includes(s) ? "checked" : ""} /> <span>${esc(s)}</span>
    </label>`).join("");

  const eduOpts = ["Certificate", "Diploma", "Bachelor Degree", "Masters", "Doctor of Philosophy (PhD)"]
    .map(lv => `<option value="${esc(lv)}" ${ed && ed.educationLevel === lv ? "selected" : ""}>${esc(lv)}</option>`).join("");
  const marOpts = ["Ameoa / Ameolewa", "Hajaoa / Hajaolewa", "Mjane / Mgane", "Ameachana / Talaka"]
    .map(m => `<option value="${esc(m)}" ${ed && ed.maritalStatus === m ? "selected" : ""}>${esc(m)}</option>`).join("");

  const cards = staffList.length ? staffList.map((s, idx) => `
    <div class="tod-card" style="border-left:4px solid ${s.staffType === 'NS' ? 'var(--g)' : 'var(--a)'};">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
        <div><strong style="color:var(--p);font-size:.95rem;">${idx + 1}. ${esc(s.name)}</strong><div style="font-size:.74rem;color:var(--a);font-weight:700;">ID: ${esc(s.id)}</div></div>
        <div style="display:flex;gap:5px;">
          <button class="pill-btn" style="padding:4px 10px;background:#e0f2fe;border-color:#7dd3fc;color:var(--p);" onclick="startEditStaff('${esc(s.id)}')">✏️ Edit</button>
          <button class="mini-del-btn" onclick="deleteStaffRec('${esc(s.id)}')">Futa</button>
        </div>
      </div>
      <div class="tod-row"><span>Simu (Africa):</span><b>${esc(s.phone || "-")}</b></div>
      <div class="tod-row"><span>a. Tarehe ya Kuzaliwa:</span><b>${esc(s.dob || "-")}</b></div>
      <div class="tod-row"><span>b. Masomo:</span><b>${esc(s.subjects || "-")}</b></div>
      <div class="tod-row"><span>c. Hali ya Kindoa:</span><b>${esc(s.maritalStatus || "-")}</b></div>
      <div class="tod-row"><span>d. Elimu:</span><b>${esc(s.educationLevel || "-")}</b></div>
      <div class="tod-row"><span>e. Position:</span><b>${esc(s.position || "-")}</b></div>
    </div>`).join("") : `<p style="font-size:.84rem;color:var(--m);text-align:center;padding:12px;">Bado hujasajili mtumishi yeyote.</p>`;

  $("portalDynamicContent").innerHTML = `
    <div class="subview-card">
      <div class="subview-header">
        <h2 class="subview-title">👩‍🏫 Orodha ya Waalimu (${staffList.length})</h2>
        <button class="subview-back-btn" onclick="renderMkuuHome()">${T[lang].db}</button>
      </div>
      ${dbBadgeHtml()}${toast ? `<div class="toast-msg">${toast}</div>` : ""}
      <form onsubmit="submitStaffForm(event)" style="background:#f8fafc;padding:12px;border-radius:14px;border:1px solid var(--b);margin-bottom:16px;">
        <strong style="display:block;margin-bottom:10px;color:var(--p);">${ed ? `✏️ Hariri (${esc(ed.id)})` : "➕ Sajili Mwalimu / Mtumishi"}</strong>
        <label style="font-size:.76rem;font-weight:700;">Jina Kamili:</label>
        <input id="stfName" class="form-input" value="${ed ? esc(ed.name) : ""}" placeholder="Mfano: Mwl. Asha Juma" required />

        <label style="font-size:.76rem;font-weight:700;">Namba ya Simu (Codes za Afrika Tu):</label>
        <div class="two-col-row" style="grid-template-columns:44% 1fr;">
          <select id="stfPhoneCode" class="form-select" style="margin-bottom:0;">${phoneOpts}</select>
          <input id="stfPhoneNum" type="tel" class="form-input" style="margin-bottom:0;" value="${esc(ph.num)}" placeholder="712345678" required />
        </div>

        <div class="two-col-row">
          <div><label style="font-size:.76rem;font-weight:700;">a. Tarehe ya Kuzaliwa:</label><input id="stfDob" type="date" class="form-input" style="margin-bottom:0;" value="${ed ? esc(ed.dob) : ""}" required /></div>
          <div><label style="font-size:.76rem;font-weight:700;">c. Hali ya Kindoa:</label><select id="stfMar" class="form-select" style="margin-bottom:0;">${marOpts}</select></div>
        </div>

        <div class="two-col-row">
          <div><label style="font-size:.76rem;font-weight:700;">d. Level ya Elimu:</label><select id="stfEdu" class="form-select" style="margin-bottom:0;">${eduOpts}</select></div>
          <div><label style="font-size:.76rem;font-weight:700;">Aina (Auto ID):</label>
            <select id="stfType" class="form-select" style="margin-bottom:0;">
              <option value="STF" ${!ed || ed.staffType === "STF" ? "selected" : ""}>Mwalimu (IDSTF)</option>
              <option value="NS" ${ed && ed.staffType === "NS" ? "selected" : ""}>Si Mwalimu (IDNS)</option>
            </select>
          </div>
        </div>

        <label style="font-size:.76rem;font-weight:700;display:block;margin:6px 0;">e. Position (Chagua 1 au Zaidi):</label>
        <div class="two-col-row" id="posCheckGrid" style="margin-bottom:8px;">${posChecks}</div>
        <div style="display:flex;gap:6px;margin-bottom:12px;">
          <input id="newPosInp" class="form-input" style="margin-bottom:0;" placeholder="Andika position mpya..." />
          <button type="button" class="pill-btn teal-active" style="white-space:nowrap;border-radius:10px;padding:0 12px;" onclick="addCustomPosition()">+ Add Position</button>
        </div>

        <label style="font-size:.76rem;font-weight:700;display:block;margin-bottom:6px;">b. Masomo Anayofundisha:</label>
        <div class="two-col-row" style="margin-bottom:8px;">
          ${subChecks}
          <label style="display:flex;align-items:center;gap:6px;font-size:.75rem;background:#fffbeb;padding:6px 8px;border:1px solid #fcd34d;border-radius:8px;cursor:pointer;">
            <input type="checkbox" id="chkOtherSub" onchange="toggleOtherSubInput()" ${hasOther ? "checked" : ""} /> <span>OTHERS: MENTION</span>
          </label>
        </div>
        <input id="stfOtherSub" class="form-input" style="display:${hasOther ? "block" : "none"};" value="${esc(customSubs.join(", "))}" placeholder="Andika masomo mengine..." />

        <div style="display:flex;gap:8px;margin-top:6px;">
          <button type="submit" id="stfSubmitBtn" class="btn-action" style="background:var(--a);">${ed ? "💾 Save Changes" : "✅ Submit (Sajili)"}</button>
          ${ed ? `<button type="button" class="btn-action" style="background:#64748b;width:40%;" onclick="editingStaffId=null;renderWaalimuModule();">Ghairi</button>` : ""}
        </div>
      </form>
      <p class="section-heading">Orodha Kamili ya Waalimu &amp; Watumishi</p>
      ${cards}
    </div>`;
};

submitStaffForm = async function (e) {
  e.preventDefault();
  const code = $("stfPhoneCode").value;
  const rawNum = $("stfPhoneNum").value.replace(/\D/g, "").replace(/^0+/, "");
  if (rawNum.length < 7) { alert("Weka namba sahihi ya simu (angalau tarakimu 7)!"); return; }
  const fullPhone = code + rawNum;

  const checkedPos = Array.from(document.querySelectorAll(".pos-chk:checked")).map(c => c.value);
  if (!checkedPos.length) { alert("Chagua angalau Position moja!"); return; }
  const posStr = checkedPos.join(", ");

  const btn = $("stfSubmitBtn"); btn.disabled = true; btn.textContent = "Inahifadhi...";
  const name = $("stfName").value.trim(), sType = $("stfType").value;
  const dob = $("stfDob").value, mar = $("stfMar").value, edu = $("stfEdu").value;
  const subs = Array.from(document.querySelectorAll(".sub-chk:checked")).map(c => c.value);
  if ($("chkOtherSub")?.checked) { const ext = $("stfOtherSub").value.trim(); if (ext) subs.push(ext); }
  const subjectsStr = subs.length ? subs.join(", ") : (sType === "NS" ? "Si Mwalimu" : "-");

  if (editingStaffId) {
    if (db) {
      const { error } = await db.from("staff_members").update({
        full_name: name, staff_type: sType, phone: fullPhone, dob, subjects: subjectsStr,
        marital_status: mar, education_level: edu, position: posStr
      }).eq("staff_id", editingStaffId);
      if (error) { renderWaalimuModule("Tatizo: " + error.message); return; }
    }
    const idx = staffList.findIndex(s => s.id === editingStaffId);
    if (idx > -1) staffList[idx] = { ...staffList[idx], name, staffType: sType, phone: fullPhone, dob, subjects: subjectsStr, maritalStatus: mar, educationLevel: edu, position: posStr, role: posStr };
    save(K.stf, staffList);
    const doneId = editingStaffId; editingStaffId = null;
    renderWaalimuModule(`Taarifa za <b>${esc(name)}</b> (${esc(doneId)}) zimehaririwa!`);
    return;
  }

  const newId = generateAutoStaffId(sType);
  if (db) {
    const { error } = await db.from("staff_members").insert([{
      staff_id: newId, full_name: name, password: "1234", must_change_pass: true,
      staff_type: sType, phone: fullPhone, dob, subjects: subjectsStr, marital_status: mar, education_level: edu, position: posStr
    }]);
    if (error) { renderWaalimuModule("Tatizo: " + error.message); return; }
    await syncStaffFromDb();
  } else {
    staffList.unshift({ id: newId, name, pass: "1234", mustChangePass: true, staffType: sType, phone: fullPhone, dob, subjects: subjectsStr, maritalStatus: mar, educationLevel: edu, position: posStr, role: posStr });
    save(K.stf, staffList);
  }
  renderWaalimuModule(`Amesajiliwa! <b>ID: ${esc(newId)}</b> • Pass: <b>1234</b>`);
};

syncSettings(); syncStaffFromDb(); syncMessages();