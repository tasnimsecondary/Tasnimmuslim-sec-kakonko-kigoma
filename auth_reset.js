/* === FORGOT PASSWORD, SEE PASSWORD & Ficha Demo Hints === */
function togglePassById(inpId, btn) {
  const p = $(inpId); if (!p) return;
  p.type = p.type === "password" ? "text" : "password";
  btn.textContent = p.type === "password" ? (T[lang]?.sh || "Onyesha") : (T[lang]?.hd || "Ficha");
}

/* Sync head_id & head_pass kutoka Supabase */
const _origSyncSetAuth = syncSettings;
syncSettings = async function () {
  await _origSyncSetAuth();
  if (!db) return;
  try {
    const { data, error } = await db.from("school_settings").select("head_id,head_pass").eq("id", 1).single();
    if (!error && data) {
      if (data.head_id) schoolSettings.headId = data.head_id;
      if (data.head_pass) schoolSettings.headPass = data.head_pass;
      save(K.set, schoolSettings);
    }
  } catch {}
};

const _origSaveSetAuth = saveSet;
saveSet = async function (e) {
  await _origSaveSetAuth(e);
  if (db) {
    try { await db.from("school_settings").update({ head_id: schoolSettings.headId, head_pass: schoolSettings.headPass }).eq("id", 1); } catch {}
  }
};

/* Ondoa Demo Hint + Ongeza Forgot Password kwenye Login Modal */
const _origOpenRoleAuth = openRole;
openRole = async function (r) {
  await _origOpenRoleAuth(r);
  const dh = $("loginDemoHint");
  if (dh) { dh.innerHTML = ""; dh.style.display = "none"; }
  const lf = $("loginForm"); if (lf) lf.style.display = "block";
  const fb = $("forgotBox"); if (fb) fb.style.display = "none";

  if (lf && !$("forgotTriggerBtn")) {
    lf.insertAdjacentHTML("afterend", `
      <div style="text-align:center;margin-top:10px;">
        <button type="button" id="forgotTriggerBtn" onclick="openForgotBox()" style="background:none;border:none;color:var(--a);font-size:.82rem;font-weight:700;cursor:pointer;text-decoration:underline;">🔑 Umesahau Nenosiri? (Forgot Password)</button>
      </div>
      <div id="forgotBox" style="display:none;margin-top:8px;"></div>`);
  }
  const fBtn = $("forgotTriggerBtn");
  if (fBtn) fBtn.style.display = (r === "mkuu" || r === "staff") ? "inline-block" : "none";
};

/* Login ya Mkuu isome password mpya kutoka Supabase (ya zamani isifanye kazi) */
const _origHandleLoginAuth = handleLogin;
handleLogin = async function (e) {
  e.preventDefault();
  if (role === "mkuu") {
    const id = $("userId").value.trim(), pw = $("userPass").value;
    const btn = $("submitBtn"); btn.disabled = true; btn.textContent = "Inakagua...";
    await syncSettings();
    btn.disabled = false; btn.textContent = T[lang].lb;
    if ((id.toLowerCase() === schoolSettings.headId.toLowerCase() || id.toUpperCase() === "MKUU-01") && pw === schoolSettings.headPass) {
      currentUserId = id; closeLogin(); openPortal("mkuu", id); return;
    }
    $("loginError").textContent = T[lang].err; $("loginError").style.display = "block"; return;
  }
  return _origHandleLoginAuth(e);
};

function openForgotBox() {
  $("loginForm").style.display = "none";
  $("forgotTriggerBtn").style.display = "none";
  $("loginError").style.display = "none";
  const box = $("forgotBox"); box.style.display = "block";
  const isMkuu = role === "mkuu";

  box.innerHTML = `
    <div style="background:#f8fafc;border:1px solid var(--b);border-radius:14px;padding:12px;">
      <strong style="color:var(--p);display:block;margin-bottom:8px;">🔐 Badilisha Nenosiri (${isMkuu ? "Mkuu wa Shule" : "Staff"})</strong>
      <div id="fpErr" class="login-error"></div>
      <div id="fpOk" class="toast-msg" style="display:none;"></div>
      <form onsubmit="submitForgotPass(event)">
        <input id="fpId" class="form-input" placeholder="${isMkuu ? 'Login ID / Barua Pepe ya Mkuu' : 'Staff ID (mf. IDSTF...)'}" required />
        <input id="fpPhone" type="tel" class="form-input" placeholder="${isMkuu ? 'Namba ya Simu ya Shule iliyosajiliwa' : 'Namba yako ya Simu iliyosajiliwa'}" required />
        ${!isMkuu ? `<label style="font-size:.74rem;font-weight:700;display:block;margin-bottom:4px;">Tarehe yako ya Kuzaliwa:</label><div style="margin-bottom:8px;">${renderScrollDate("fpDob", "1990-01-01", "")}</div>` : ""}
        <div class="input-wrap" style="margin-bottom:8px;">
          <input id="fpP1" type="password" class="form-input" style="margin:0;padding-right:65px;" ${!isMkuu ? 'maxlength="8"' : ''} placeholder="${isMkuu ? 'Nenosiri jipya' : 'Nenosiri jipya (herufi+namba 8)'}" required />
          <button type="button" class="toggle-pass" onclick="togglePassById('fpP1',this)">Onyesha</button>
        </div>
        <div class="input-wrap" style="margin-bottom:10px;">
          <input id="fpP2" type="password" class="form-input" style="margin:0;padding-right:65px;" ${!isMkuu ? 'maxlength="8"' : ''} placeholder="Rudia nenosiri jipya" required />
          <button type="button" class="toggle-pass" onclick="togglePassById('fpP2',this)">Onyesha</button>
        </div>
        <button id="fpBtn" class="btn-action" style="background:var(--a);margin-bottom:6px;">Hifadhi Nenosiri Jipya</button>
        <button type="button" class="btn-action" style="background:#64748b;" onclick="backToLoginForm()">← Rudi Kwenye Login</button>
      </form>
    </div>`;
}

function backToLoginForm() {
  $("forgotBox").style.display = "none";
  $("loginForm").style.display = "block";
  $("forgotTriggerBtn").style.display = "inline-block";
}

async function submitForgotPass(e) {
  e.preventDefault();
  const id = $("fpId").value.trim(), ph9 = $("fpPhone").value.replace(/\D/g, "").slice(-9);
  const p1 = $("fpP1").value.trim(), p2 = $("fpP2").value.trim(), err = $("fpErr"), ok = $("fpOk");
  err.style.display = "none"; ok.style.display = "none";

  if (p1 !== p2) { err.textContent = "Nenosiri ulizorudia hazifanani!"; err.style.display = "block"; return; }
  $("fpBtn").disabled = true; $("fpBtn").textContent = "Inakagua...";

  if (role === "mkuu") {
    await syncSettings();
    const schPh9 = (schoolSettings.phone || "").replace(/\D/g, "").slice(-9);
    const idOk = id.toLowerCase() === schoolSettings.headId.toLowerCase() || id.toUpperCase() === "MKUU-01";
    if (!idOk || ph9.length < 7 || ph9 !== schPh9) {
      $("fpBtn").disabled = false; $("fpBtn").textContent = "Hifadhi Nenosiri Jipya";
      err.textContent = "Login ID au Namba ya Simu ya Shule si sahihi!"; err.style.display = "block"; return;
    }
    if (p1.length < 4) { $("fpBtn").disabled = false; $("fpBtn").textContent = "Hifadhi Nenosiri Jipya"; err.textContent = "Weka angalau tarakimu 4!"; err.style.display = "block"; return; }
    if (db) await db.from("school_settings").update({ head_pass: p1 }).eq("id", 1);
    schoolSettings.headPass = p1; save(K.set, schoolSettings);
  } else {
    if (!/^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8}$/.test(p1)) {
      $("fpBtn").disabled = false; $("fpBtn").textContent = "Hifadhi Nenosiri Jipya";
      err.textContent = "Lazima liwe na herufi na namba pekee zenye urefu wa tarakimu 8 kamili!"; err.style.display = "block"; return;
    }
    await syncStaffFromDb();
    const dob = readScrollDate("fpDob");
    const stf = staffList.find(s => s.id.toLowerCase() === id.toLowerCase() && (s.phone || "").replace(/\D/g, "").slice(-9) === ph9 && s.dob === dob);
    if (!stf || ph9.length < 7) {
      $("fpBtn").disabled = false; $("fpBtn").textContent = "Hifadhi Nenosiri Jipya";
      err.textContent = "Staff ID, Simu, au Tarehe ya Kuzaliwa havilingani!"; err.style.display = "block"; return;
    }
    if (db) await db.from("staff_members").update({ password: p1, must_change_pass: false }).eq("staff_id", stf.id);
    stf.pass = p1; stf.mustChangePass = false; save(K.stf, staffList);
  }

  $("fpBtn").disabled = false; $("fpBtn").textContent = "Hifadhi Nenosiri Jipya";
  ok.textContent = "✅ Nenosiri limebadilishwa! Ya zamani imefutwa. Rudi kwenye Login uingie na mpya.";
  ok.style.display = "block";
}

/* Ongeza See Password pia kwenye skrini ya Staff Kubadili Password ya 1234 */
const _origStaffPortalAuth = renderStaffPortal;
renderStaffPortal = function () {
  _origStaffPortalAuth();
  const np1 = $("np1"), np2 = $("np2");
  if (np1 && !np1.parentElement.classList.contains("input-wrap")) {
    [np1, np2].forEach(el => {
      const wrap = document.createElement("div");
      wrap.className = "input-wrap"; wrap.style.marginBottom = "10px";
      el.style.marginBottom = "0"; el.style.paddingRight = "65px";
      el.parentNode.insertBefore(wrap, el); wrap.appendChild(el);
      wrap.insertAdjacentHTML("beforeend", `<button type="button" class="toggle-pass" onclick="togglePassById('${el.id}',this)">Onyesha</button>`);
    });
  }
};

syncSettings();