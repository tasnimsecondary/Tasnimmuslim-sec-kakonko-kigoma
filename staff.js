/* === MFUMO WA WAALIMU / STAFF (AUTO ID, 1234 -> 8-CHAR PASS, ORODHA & EDIT) === */
const POSITIONS_LIST = [
  "Taaluma",
  "Makamu Mkuu wa Shule (Second Master)",
  "Nidhamu",
  "Bweni",
  "Ushauri na Unasihi",
  "Michezo",
  "Stoo, Mazingira na Chakula",
  "Internal School Quality Assure",
  "Examination Officer",
  "Watchman / Security Man",
  "Chefs",
  "Accountant",
  "Mwalimu wa Kawaida / Darasa"
];

const SUBJECTS_LIST = [
  "Physics",
  "ELIMU YA DINI YA KIISLAM (EDK)",
  "ARABIC",
  "CHEMISTRY",
  "BIOLOGY",
  "FRENCH",
  "GEOGRAPHY",
  "HISTORY",
  "HISTORIA YA TANZANIA NA MAADILI (HTM)",
  "KISWAHILI",
  "ENGLISH"
];

const NS_POSITIONS = ["Watchman / Security Man", "Chefs", "Accountant"];
let editingStaffId = null, currentStaffObj = null, staffFormOpen = true;

async function syncStaffFromDb() {
  if (!db) return;
  try {
    const { data, error } = await db.from("staff_members").select("*").order("id", { ascending: false });
    if (!error && data) {
      staffList = data.map(r => ({
        dbId: r.id, id: r.staff_id, name: r.full_name, pass: r.password,
        mustChangePass: Boolean(r.must_change_pass), staffType: r.staff_type || "STF",
        dob: r.dob || "", subjects: r.subjects || "", maritalStatus: r.marital_status || "",
        educationLevel: r.education_level || "", position: r.position || "", role: r.position || ""
      }));
      save(K.stf, staffList);
    }
  } catch {}
}

function generateAutoStaffId(staffType) {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const datePart = yy + mm + dd;
  let maxSeq = 0;
  staffList.forEach(s => {
    const m = String(s.id || "").match(/^ID(?:STF|NS)(\d{6})(\d+)$/);
    if (m && m[1] === datePart) {
      const n = parseInt(m[2], 10);
      if (n > maxSeq) maxSeq = n;
    }
  });
  return `ID${staffType}${datePart}${String(maxSeq + 1).padStart(2, "0")}`;
}

/* Sasisha Dashibodi ya Mkuu iwe na "Orodha ya Waalimu" & "Frontpage Image" */
renderMkuuHome = function () {
  mkuuSub = null; $("portalHeroCard").style.display = "block";
  const t = T[lang], tot = studentList.length, att = studentList.filter(s => s.status === "Attended").length;
  const on = Boolean(schoolSettings.showFrontImage);
  $("portalDynamicContent").innerHTML = `
    <div class="stats-strip">
      <div class="stat-box"><div class="stat-val">${tot}</div><div class="stat-lbl">${t.s1}</div></div>
      <div class="stat-box"><div class="stat-val" style="color:var(--a);">${staffList.length}</div><div class="stat-lbl">${t.s2}</div></div>
      <div class="stat-box"><div class="stat-val" style="color:var(--s);">${tot ? Math.round(att / tot * 100) : 0}%</div><div class="stat-lbl">${t.s3}</div></div>
    </div>
    <p class="section-heading">${t.hdng}</p>
    <div class="dashboard-grid">
      <div class="dash-tile" onclick="openMkuuModule('ujumbe')"><span class="tile-badge">Cloud</span><div class="dash-tile-icon" style="background:#2563eb;">📩</div><h4>${t.u}</h4><p>${t.ud}</p></div>
      <div class="dash-tile" onclick="openMkuuModule('taaluma')"><span class="tile-badge">I-IV</span><div class="dash-tile-icon" style="background:#7c3aed;">🎓</div><h4>${t.ta}</h4><p>${t.tad}</p></div>
      <div class="dash-tile" onclick="openMkuuModule('tod')"><span class="tile-badge">T.O.D</span><div class="dash-tile-icon" style="background:#d97706;">📝</div><h4>${t.td}</h4><p>${t.tdd}</p></div>
      <div class="dash-tile" onclick="openMkuuModule('attendance')"><span class="tile-badge">Kalenda</span><div class="dash-tile-icon" style="background:#0d9488;">✅</div><h4>${t.at}</h4><p>${t.atd}</p></div>
      <div class="dash-tile" onclick="openMkuuModule('waalimu')"><span class="tile-badge">Auto ID</span><div class="dash-tile-icon" style="background:#059669;">👩‍🏫</div><h4>Orodha ya Waalimu</h4><p>Sajili, Edit &amp; Taarifa</p></div>
      <div class="dash-tile" onclick="openMkuuModule('usajili')"><div class="dash-tile-icon" style="background:#475569;">🎒</div><h4>Usajili Wanafunzi</h4><p>Ongeza &amp; Dhibiti</p></div>
      <div class="dash-tile" onclick="openMkuuModule('mipangilio')"><div class="dash-tile-icon" style="background:#0f2942;">⚙️</div><h4>${t.st}</h4><p>${t.std}</p></div>
      <div class="dash-tile" onclick="openMkuuModule('frontlogo')"><span class="tile-badge">${on ? '🟢' : '🔴'}</span><div class="dash-tile-icon" style="background:#0284c7;">🖼️</div><h4>Frontpage Image</h4><p>Nembo ya Shule</p></div>
    </div>`;
};

const _origOpenMkuu2 = openMkuuModule;
openMkuuModule = async function (m) {
  if (m === "waalimu") {
    mkuuSub = m; editingStaffId = null; $("portalHeroCard").style.display = "none";
    await syncStaffFromDb(); renderWaalimuModule();
    window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }
  if (m === "usajili") { regTab = "std"; }
  return _origOpenMkuu2(m);
};
// === MWISHO WA KIPANDE CHA 1 ===
function onPosChange(val) {
  const typeEl = $("stfType");
  if (typeEl) typeEl.value = NS_POSITIONS.includes(val) ? "NS" : "STF";
}

function toggleOtherSubInput() {
  const chk = $("chkOtherSub"), inp = $("stfOtherSub");
  if (chk && inp) inp.style.display = chk.checked ? "block" : "none";
}

function renderWaalimuModule(toast) {
  const ed = editingStaffId ? staffList.find(s => s.id === editingStaffId) : null;
  const edSubs = ed && ed.subjects ? ed.subjects.split(",").map(x => x.trim()).filter(Boolean) : [];
  const customSubs = edSubs.filter(s => !SUBJECTS_LIST.includes(s) && s !== "Si Mwalimu");
  const hasOther = customSubs.length > 0;

  const subChecks = SUBJECTS_LIST.map((s, i) => `
    <label style="display:flex;align-items:center;gap:6px;font-size:.76rem;background:#f8fafc;padding:6px 8px;border:1px solid var(--b);border-radius:8px;cursor:pointer;">
      <input type="checkbox" class="sub-chk" value="${esc(s)}" ${edSubs.includes(s) ? "checked" : ""} /> <span>${esc(s)}</span>
    </label>`).join("");

  const posOpts = POSITIONS_LIST.map(p => `<option value="${esc(p)}" ${ed && ed.position === p ? "selected" : ""}>${esc(p)}</option>`).join("");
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
      <div class="tod-row"><span>a. Tarehe ya Kuzaliwa:</span><b>${esc(s.dob || "-")}</b></div>
      <div class="tod-row"><span>b. Masomo:</span><b>${esc(s.subjects || "-")}</b></div>
      <div class="tod-row"><span>c. Hali ya Kindoa:</span><b>${esc(s.maritalStatus || "-")}</b></div>
      <div class="tod-row"><span>d. Elimu:</span><b>${esc(s.educationLevel || "-")}</b></div>
      <div class="tod-row"><span>e. Position:</span><b>${esc(s.position || "-")}</b></div>
    </div>`).join("") : `<p style="font-size:.84rem;color:var(--m);text-align:center;padding:12px;">Bado hujasajili mtumishi yeyote. Tumia fomu hapo juu.</p>`;

  $("portalDynamicContent").innerHTML = `
    <div class="subview-card">
      <div class="subview-header">
        <h2 class="subview-title">👩‍🏫 Orodha ya Waalimu (${staffList.length})</h2>
        <button class="subview-back-btn" onclick="renderMkuuHome()">${T[lang].db}</button>
      </div>
      ${dbBadgeHtml()}
      ${toast ? `<div class="toast-msg">${toast}</div>` : ""}
      <form onsubmit="submitStaffForm(event)" style="background:#f8fafc;padding:12px;border-radius:14px;border:1px solid var(--b);margin-bottom:16px;">
        <strong style="display:block;margin-bottom:10px;color:var(--p);">${ed ? `✏️ Hariri Taarifa (${esc(ed.id)})` : "➕ Sajili Mwalimu / Mtumishi Mpya"}</strong>
        <label style="font-size:.76rem;font-weight:700;">Jina Kamili:</label>
        <input id="stfName" class="form-input" value="${ed ? esc(ed.name) : ""}" placeholder="Mfano: Mwl. Asha Juma" required />

        <div class="two-col-row">
          <div>
            <label style="font-size:.76rem;font-weight:700;">e. Position (Nafasi):</label>
            <select id="stfPos" class="form-select" style="margin-bottom:0;" onchange="onPosChange(this.value)">${posOpts}</select>
          </div>
          <div>
            <label style="font-size:.76rem;font-weight:700;">Aina (ID Auto):</label>
            <select id="stfType" class="form-select" style="margin-bottom:0;">
              <option value="STF" ${!ed || ed.staffType === 'STF' ? 'selected' : ''}>Mwalimu (IDSTF)</option>
              <option value="NS" ${ed && ed.staffType === 'NS' ? 'selected' : ''}>Si Mwalimu (IDNS)</option>
            </select>
          </div>
        </div>

        <div class="two-col-row">
          <div>
            <label style="font-size:.76rem;font-weight:700;">a. Tarehe ya Kuzaliwa:</label>
            <input id="stfDob" type="date" class="form-input" style="margin-bottom:0;" value="${ed ? esc(ed.dob) : ""}" required />
          </div>
          <div>
            <label style="font-size:.76rem;font-weight:700;">c. Hali ya Kindoa:</label>
            <select id="stfMar" class="form-select" style="margin-bottom:0;">${marOpts}</select>
          </div>
        </div>

        <label style="font-size:.76rem;font-weight:700;">d. Level ya Elimu:</label>
        <select id="stfEdu" class="form-select">${eduOpts}</select>

        <label style="font-size:.76rem;font-weight:700;display:block;margin-bottom:6px;">b. Masomo Anayofundisha:</label>
        <div class="two-col-row" style="margin-bottom:8px;">
          ${subChecks}
          <label style="display:flex;align-items:center;gap:6px;font-size:.76rem;background:#fffbeb;padding:6px 8px;border:1px solid #fcd34d;border-radius:8px;cursor:pointer;">
            <input type="checkbox" id="chkOtherSub" onchange="toggleOtherSubInput()" ${hasOther ? "checked" : ""} /> <span>OTHERS: MENTION</span>
          </label>
        </div>
        <input id="stfOtherSub" class="form-input" style="display:${hasOther ? 'block' : 'none'};" value="${esc(customSubs.join(", "))}" placeholder="Andika masomo mengine (mf. Mathematics, Civics)" />

        <div style="display:flex;gap:8px;margin-top:6px;">
          <button type="submit" id="stfSubmitBtn" class="btn-action" style="background:var(--a);">${ed ? "💾 Save Changes (Update)" : "✅ Submit (Sajili)"}</button>
          ${ed ? `<button type="button" class="btn-action" style="background:#64748b;width:40%;" onclick="editingStaffId=null;renderWaalimuModule();">Ghairi</button>` : ""}
        </div>
      </form>
      <p class="section-heading">Orodha Kamili ya Waalimu &amp; Watumishi</p>
      ${cards}
    </div>`;
}
// === MWISHO WA KIPANDE CHA 2 ===
async function submitStaffForm(e) {
  e.preventDefault();
  const btn = $("stfSubmitBtn"); btn.disabled = true; btn.textContent = "Inahifadhi...";
  const name = $("stfName").value.trim(), pos = $("stfPos").value, sType = $("stfType").value;
  const dob = $("stfDob").value, mar = $("stfMar").value, edu = $("stfEdu").value;

  const subs = Array.from(document.querySelectorAll(".sub-chk:checked")).map(c => c.value);
  if ($("chkOtherSub")?.checked) {
    const ext = $("stfOtherSub").value.trim();
    if (ext) subs.push(ext);
  }
  const subjectsStr = subs.length ? subs.join(", ") : (sType === "NS" ? "Si Mwalimu" : "-");

  if (editingStaffId) {
    if (db) {
      const { error } = await db.from("staff_members").update({
        full_name: name, staff_type: sType, dob, subjects: subjectsStr,
        marital_status: mar, education_level: edu, position: pos
      }).eq("staff_id", editingStaffId);
      if (error) { renderWaalimuModule("Tatizo: " + error.message); return; }
    }
    const idx = staffList.findIndex(s => s.id === editingStaffId);
    if (idx > -1) {
      staffList[idx] = { ...staffList[idx], name, staffType: sType, dob, subjects: subjectsStr, maritalStatus: mar, educationLevel: edu, position: pos, role: pos };
    }
    save(K.stf, staffList);
    const doneId = editingStaffId; editingStaffId = null;
    renderWaalimuModule(`Taarifa za <b>${esc(name)}</b> (${esc(doneId)}) zimehaririwa!`);
    return;
  }

  const newId = generateAutoStaffId(sType);
  const newObj = {
    id: newId, name, pass: "1234", mustChangePass: true, staffType: sType,
    dob, subjects: subjectsStr, maritalStatus: mar, educationLevel: edu, position: pos, role: pos
  };
  if (db) {
    const { error } = await db.from("staff_members").insert([{
      staff_id: newId, full_name: name, password: "1234", must_change_pass: true,
      staff_type: sType, dob, subjects: subjectsStr, marital_status: mar, education_level: edu, position: pos
    }]);
    if (error) { renderWaalimuModule("Tatizo: " + error.message); return; }
    await syncStaffFromDb();
  } else {
    staffList.unshift(newObj);
    save(K.stf, staffList);
  }
  renderWaalimuModule(`Amesajiliwa! <b>ID: ${esc(newId)}</b> • Password ya mwanzo: <b>1234</b>`);
}

function startEditStaff(id) {
  editingStaffId = id;
  renderWaalimuModule();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function deleteStaffRec(id) {
  if (db) await db.from("staff_members").delete().eq("staff_id", id);
  staffList = staffList.filter(s => s.id !== id);
  save(K.stf, staffList);
  if (editingStaffId === id) editingStaffId = null;
  renderWaalimuModule(`Mtumishi ${esc(id)} ameondolewa.`);
}

/* Login ya Staff kutoka Supabase & Kubadili Password (1234 -> Herufi+Namba 8) */
const _origOpenRole2 = openRole;
openRole = async function (r) {
  _origOpenRole2(r);
  if (r === "staff") {
    await syncStaffFromDb();
    const first = staffList[0];
    $("loginDemoHint").innerHTML = first
      ? `<b>Mfano wa ID:</b> <code>${esc(first.id)}</code> (Password mpya ni <code>1234</code>)`
      : `Mkuu wa Shule hajasajili mtumishi bado.`;
  }
};

const _origHandleLogin2 = handleLogin;
handleLogin = async function (e) {
  e.preventDefault();
  if (role === "staff") {
    const id = $("userId").value.trim(), pw = $("userPass").value;
    await syncStaffFromDb();
    const f = staffList.find(s => s.id.toLowerCase() === id.toLowerCase() && s.pass === pw);
    if (f) {
      currentStaffObj = f;
      closeLogin();
      openPortal("staff", `${f.name} (${f.id})`);
      return;
    }
    $("loginError").textContent = T[lang].err;
    $("loginError").style.display = "block";
    return;
  }
  return _origHandleLogin2(e);
};

const _origRenderStaffPortal2 = renderStaffPortal;
renderStaffPortal = function () {
  if (currentStaffObj && (currentStaffObj.mustChangePass || currentStaffObj.pass === "1234")) {
    $("portalDynamicContent").innerHTML = `
      <div class="subview-card" style="border-top:4px solid var(--g);">
        <h3 style="color:var(--p);margin-bottom:6px;">🔐 Unda Nenosiri Lako Jipya</h3>
        <p style="font-size:.82rem;color:var(--m);margin-bottom:12px;line-height:1.45;">
          Kwa usalama wako, badili nenosiri la mwanzo (<b>1234</b>). Lazima liwe na <b>tarakimu 8 kamili</b>, mchanganyiko wa <b>herufi na namba pekee</b> (mfano: <code>Mwalim26</code>).
        </p>
        <div id="pwErr" class="login-error"></div>
        <form onsubmit="saveNewStaffPass(event)">
          <input id="np1" type="password" class="form-input" maxlength="8" placeholder="Nenosiri jipya (herufi+namba 8)" required />
          <input id="np2" type="password" class="form-input" maxlength="8" placeholder="Rudia nenosiri jipya" required />
          <button type="submit" id="npBtn" class="btn-action" style="background:var(--a);">Hifadhi Nenosiri &amp; Endelea</button>
        </form>
      </div>`;
    return;
  }
  _origRenderStaffPortal2();
};

async function saveNewStaffPass(e) {
  e.preventDefault();
  const p1 = $("np1").value.trim(), p2 = $("np2").value.trim(), err = $("pwErr");
  if (!/^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8}$/.test(p1)) {
    err.textContent = "Lazima liwe na herufi na namba pekee zenye urefu wa tarakimu 8 kamili!";
    err.style.display = "block"; return;
  }
  if (p1 !== p2) {
    err.textContent = "Nenosiri ulizorudia hazifanani!";
    err.style.display = "block"; return;
  }
  $("npBtn").disabled = true; $("npBtn").textContent = "Inahifadhi...";
  if (db) {
    const { error } = await db.from("staff_members").update({ password: p1, must_change_pass: false }).eq("staff_id", currentStaffObj.id);
    if (error) { err.textContent = "Tatizo: " + error.message; err.style.display = "block"; $("npBtn").disabled = false; return; }
  }
  currentStaffObj.pass = p1; currentStaffObj.mustChangePass = false;
  const idx = staffList.findIndex(s => s.id === currentStaffObj.id);
  if (idx > -1) staffList[idx] = { ...currentStaffObj };
  save(K.stf, staffList);
  _origRenderStaffPortal2();
}

syncStaffFromDb();