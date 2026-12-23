/* =========================================================
   Rapolu Ramu — Admin Studio (private editor)
   Only the owner (GitHub token) can edit descriptions,
   skills and the résumé. Publish commits to the repo and
   GitHub Pages redeploys automatically.
   ========================================================= */
(function () {
  'use strict';

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  const panel = $('#adminPanel');
  if (!panel) return;

  const overlay = $('#adminOverlay');
  const openBtn = $('#adminOpen');
  const closeBtn = $('#adminClose');
  const signOutBtn = $('#adminSignOut');
  const whoEl = $('#adminWho');
  const gate = $('#adminGate');
  const editor = $('#adminEditor');
  const foot = $('#adminFoot');
  const statusEl = $('#adminStatus');
  const publishBtn = $('#adminPublish');
  const publishLabel = $('#adminPublishLabel');
  const discardBtn = $('#adminDiscard');
  const tokenInput = $('#adminTokenInput');
  const loginBtn = $('#adminLogin');
  const previewBtn = $('#adminPreviewOnly');
  const gateMsg = $('#adminGateMsg');
  const gateMsgDefault = gateMsg ? gateMsg.textContent : '';
  const fileInput = $('#edResumeFile');
  const resumeNote = $('#edResumeNote');
  const resumeNoteDefault = resumeNote ? resumeNote.textContent : '';
  const skillList = $('#edSkillList');
  const skillCount = $('#edSkillCount');
  const paraList = $('#edAboutParas');

  const ed = {
    status: $('#edHeroStatus'),
    lead: $('#edHeroLead'),
    aboutLead: $('#edAboutLead'),
    tagline: $('#edTagline'),
    contactLead: $('#edContactLead'),
    resumeName: $('#edResumeName'),
    resumeMeta: $('#edResumeMeta'),
    resumeView: $('#edResumeView')
  };

  const REPO = { owner: 'ramrapolu007', name: 'ramrapolu007.github.io', branch: 'main' };
  const API = 'https://api.github.com/repos/' + REPO.owner + '/' + REPO.name;
  const TOKEN_KEY = 'rr_admin_token';
  const MODE_KEY = 'rr_admin_mode';
  const MAX_PDF = 4 * 1024 * 1024;
  const ICONS = ['terminal', 'chip', 'chart', 'db', 'code', 'layers', 'braces', 'atom', 'bolt', 'table', 'scatter', 'neural', 'matrix', 'eye', 'sparkles', 'link', 'window', 'git'];

  let content = null;      // last saved state
  let draft = null;        // working copy
  let mode = 'github';     // 'github' (publish) | 'local' (preview only)
  let token = '';
  let login = '';
  let openPicker = -1;     // index of the skill whose icon picker is open
  let pendingFile = null;  // résumé PDF chosen for upload
  let pendingUrl = '';     // object URL previewing the chosen PDF
  let busy = false;
  let toastTimer = null;

  /* ---------- Tiny helpers ---------- */
  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function store(key, val) {
    try {
      if (val == null) localStorage.removeItem(key);
      else localStorage.setItem(key, val);
    } catch (err) { /* storage may be unavailable */ }
  }

  function read(key) {
    try { return localStorage.getItem(key) || ''; } catch (err) { return ''; }
  }

  function toast(msg) {
    const el = $('#toast');
    const msgEl = $('#toastMsg');
    if (!el) return;
    if (msgEl) msgEl.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
  }

  function prettySize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(0) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  function iconFor(name) {
    return ICONS.indexOf(name) === -1 ? 'sparkles' : name;
  }

  /* Editor shows a friendly & while the stored HTML keeps &amp; */
  function forEditing(html) {
    return String(html || '').replace(/&amp;/g, '&');
  }
  function forStorage(html) {
    return String(html || '').replace(/&(?!(?:[a-zA-Z][a-zA-Z0-9]{1,10}|#\d+|#x[0-9a-fA-F]+);)/g, '&amp;');
  }

  /* ---------- Site content: load, fallback, apply ---------- */
  function readDomContent() {
    const html = (sel) => { const el = $(sel); return el ? el.innerHTML.trim() : ''; };
    const resumeLink = $('[data-resume-link]');
    const href = (resumeLink && resumeLink.getAttribute('href')) || 'assets/Rapolu_Ramu_Resume.pdf';
    const skills = $$('#skillsGrid .skill-card').map((card) => {
      const use = card.querySelector('.skill-icon use');
      const id = use ? (use.getAttribute('href') || '').replace('#i-', '') : '';
      const h3 = card.querySelector('h3');
      const p = card.querySelector('p');
      return {
        name: h3 ? h3.textContent.trim() : '',
        desc: p ? p.textContent.trim() : '',
        icon: iconFor(id),
        core: card.classList.contains('core')
      };
    });
    return {
      hero: { status: html('#heroStatusText'), lead: html('#heroLead') },
      about: {
        lead: html('#aboutLead'),
        paragraphs: $$('#aboutParas p').map((p) => p.textContent.trim()).filter(Boolean),
        tagline: (($('#profileTagline') || {}).textContent || '').trim()
      },
      contact: { lead: html('#contactLead') },
      resume: {
        path: href.split('?')[0],
        filename: (resumeLink && resumeLink.getAttribute('download')) || 'Rapolu_Ramu_Resume.pdf',
        updated: '',
        v: '1'
      },
      skills: skills
    };
  }

  function applyContent(c) {
    if (!c) return;
    const setHTML = (sel, value) => {
      const el = $(sel);
      if (el && typeof value === 'string') el.innerHTML = value;
    };
    setHTML('#heroStatusText', c.hero && c.hero.status);
    setHTML('#heroLead', c.hero && c.hero.lead);
    setHTML('#aboutLead', c.about && c.about.lead);
    setHTML('#contactLead', c.contact && c.contact.lead);

    const paras = $('#aboutParas');
    if (paras && c.about && Array.isArray(c.about.paragraphs)) {
      paras.innerHTML = '';
      c.about.paragraphs.forEach((text) => {
        const p = document.createElement('p');
        p.textContent = text;
        paras.appendChild(p);
      });
    }
    const tag = $('#profileTagline');
    if (tag && c.about) tag.textContent = c.about.tagline || '';

    const r = c.resume || {};
    const path = r.path || 'assets/Rapolu_Ramu_Resume.pdf';
    const suffix = r.v ? '?v=' + encodeURIComponent(r.v) : '';
    $$('[data-resume-link]').forEach((a) => {
      a.setAttribute('href', path + suffix);
      if (r.filename) a.setAttribute('download', r.filename);
    });
    if (ed.resumeView) ed.resumeView.setAttribute('href', path + suffix);

    const grid = $('#skillsGrid');
    if (grid && Array.isArray(c.skills)) {
      grid.innerHTML = '';
      const frag = document.createDocumentFragment();
      c.skills.forEach((s, i) => {
        const card = document.createElement('article');
        card.className = 'skill-card reveal in' + (s.core ? ' core' : '');
        card.style.setProperty('--reveal-delay', (i * 55) + 'ms');
        card.innerHTML = '<span class="skill-icon"><svg class="icon"><use href="#i-' + iconFor(s.icon) + '"/></svg></span>' +
          '<h3>' + esc(s.name) + '</h3><p>' + esc(s.desc) + '</p>';
        card.addEventListener('pointermove', (e) => {
          const rect = card.getBoundingClientRect();
          card.style.setProperty('--mx', (((e.clientX - rect.left) / rect.width) * 100).toFixed(1) + '%');
          card.style.setProperty('--my', (((e.clientY - rect.top) / rect.height) * 100).toFixed(1) + '%');
        });
        frag.appendChild(card);
      });
      grid.appendChild(frag);
    }
  }

  const contentReady = (async () => {
    let data = null;
    try {
      const res = await fetch('data/content.json?v=' + Date.now(), { cache: 'no-store' });
      if (res.ok) data = await res.json();
    } catch (err) { data = null; }
    if (data && data.hero && data.about && data.contact && Array.isArray(data.skills) && data.skills.length) {
      content = data;
      applyContent(content);
    } else {
      content = readDomContent();
    }
  })();
  /* ---------- Status + view sync ---------- */
  function setStatus(msg, type) {
    if (!statusEl) return;
    statusEl.textContent = msg;
    statusEl.className = 'admin-status' + (type ? ' ' + type : '');
  }

  function isDirty() { return !!draft && JSON.stringify(draft) !== JSON.stringify(content); }

  function refreshStatus() {
    if (busy || !draft) return;
    if (isDirty()) setStatus('Unsaved changes', 'busy');
    else if (pendingFile) setStatus(mode === 'local' ? 'New résumé selected (needs GitHub sign-in)' : 'New résumé ready — publish to apply', 'busy');
    else setStatus(mode === 'local' ? 'Preview mode · local to this browser' : 'All changes saved', '');
  }

  function setResumeNote() {
    if (!resumeNote) return;
    resumeNote.textContent = mode === 'local'
      ? 'Preview mode: descriptions and skills apply to this page only. Uploading a new résumé needs your GitHub token.'
      : resumeNoteDefault;
  }

  function gateMessage(msg, type) {
    if (!gateMsg) return;
    gateMsg.textContent = msg;
    gateMsg.classList.toggle('err', type === 'err');
    gateMsg.classList.toggle('ok', type === 'ok');
  }

  function isUnlocked() { return !!draft && (mode === 'local' || !!token); }

  function syncView() {
    const unlocked = isUnlocked();
    if (gate) gate.hidden = unlocked;
    if (editor) editor.hidden = !unlocked;
    if (foot) foot.hidden = !unlocked;
    if (signOutBtn) signOutBtn.hidden = !unlocked;
    if (whoEl) {
      whoEl.textContent = mode === 'local'
        ? 'Preview mode — local to this browser'
        : (token ? (login ? 'Signed in as @' + login : 'Admin mode — token saved') : 'Private editing mode');
    }
    if (publishLabel) publishLabel.textContent = mode === 'local' ? 'Apply locally' : 'Publish to site';
    setResumeNote();
  }

  /* ---------- Panel open / close ---------- */
  let overlayTimer = null;

  function openPanel() {
    clearTimeout(overlayTimer);
    if (overlay) {
      overlay.hidden = false;
      requestAnimationFrame(() => overlay.classList.add('open'));
    }
    panel.classList.add('open');
    panel.setAttribute('aria-hidden', 'false');
    document.body.classList.add('admin-open');
    document.body.style.paddingRight = Math.max(0, window.innerWidth - document.documentElement.clientWidth) + 'px';
    setTimeout(() => {
      let target = null;
      if (gate && !gate.hidden) target = (tokenInput && !tokenInput.value) ? tokenInput : loginBtn;
      else target = $('.admin-tab.active', panel);
      if (target) target.focus({ preventScroll: true });
    }, 140);
  }

  function closePanel() {
    if (!panel.classList.contains('open')) return;
    panel.classList.remove('open');
    panel.setAttribute('aria-hidden', 'true');
    if (overlay) {
      overlay.classList.remove('open');
      clearTimeout(overlayTimer);
      overlayTimer = setTimeout(() => { overlay.hidden = true; }, 420);
    }
    document.body.classList.remove('admin-open');
    document.body.style.paddingRight = '';
    if (openBtn) openBtn.focus({ preventScroll: true });
  }

  /* ---------- GitHub API ---------- */
  function authHeaders(extra) {
    return Object.assign({
      'Accept': 'application/vnd.github+json',
      'Authorization': 'Bearer ' + token,
      'X-GitHub-Api-Version': '2022-11-28'
    }, extra || {});
  }

  async function gh(path, opts) {
    const o = opts || {};
    const init = { method: o.method || 'GET', headers: authHeaders(o.headers) };
    if (o.body != null) {
      init.headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(o.body);
    }
    let res;
    try {
      res = await fetch(API + path, init);
    } catch (err) {
      const e = new Error('Network error — check your connection');
      e.status = 0;
      throw e;
    }
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch (err) { data = null; }
    if (!res.ok) {
      const e = new Error((data && data.message) || ('GitHub API error ' + res.status));
      e.status = res.status;
      throw e;
    }
    return data;
  }

  function describeAuthError(err) {
    if (err.status === 401) return 'Token not recognised (401). Paste the whole token and try again.';
    if (err.status === 404) return 'This token cannot see ' + REPO.owner + '/' + REPO.name + '. Give it access to that repository with Contents: Read and write.';
    if (err.status === 403) return 'Access denied (403). The token needs Contents: Read and write on this repository.';
    return 'Could not reach GitHub: ' + err.message;
  }

  async function loginWithToken(raw) {
    const candidate = (raw || '').trim();
    if (!candidate) {
      gateMessage('Paste your GitHub token to unlock the studio.', 'err');
      if (tokenInput) tokenInput.focus();
      return;
    }
    if (loginBtn) { loginBtn.disabled = true; loginBtn.textContent = 'Checking…'; }
    const previous = token;
    token = candidate;
    let user = null;
    try {
      const res = await fetch('https://api.github.com/user', { headers: authHeaders() });
      if (res.ok) user = await res.json();
      await gh('');
      login = (user && user.login) || '';
      mode = 'github';
      store(TOKEN_KEY, token);
      store(MODE_KEY, 'github');
      gateMessage(gateMsgDefault, '');
      setDraftFromContent();
      syncView();
      refreshStatus();
      toast('Signed in' + (login ? ' as @' + login : ''));
    } catch (err) {
      token = previous;
      gateMessage(describeAuthError(err), 'err');
    } finally {
      if (loginBtn) { loginBtn.disabled = false; loginBtn.textContent = 'Unlock studio'; }
    }
  }

  async function restoreSession() {
    token = read(TOKEN_KEY);
    const savedMode = read(MODE_KEY);
    login = '';
    if (token) {
      mode = 'github';
      if (tokenInput) tokenInput.value = token;
      let expired = false;
      try {
        const res = await fetch('https://api.github.com/user', { headers: authHeaders() });
        if (res.ok) {
          const u = await res.json();
          login = (u && u.login) || '';
        } else if (res.status === 401) {
          expired = true;
        }
      } catch (err) { /* offline: keep the saved token */ }
      if (expired) {
        token = '';
        store(TOKEN_KEY, null);
        if (tokenInput) tokenInput.value = '';
        return 'expired';
      }
    } else if (savedMode === 'local') {
      mode = 'local';
    } else {
      mode = 'github';
    }
    return 'ok';
  }

  function signOut() {
    if (busy) return;
    token = '';
    login = '';
    mode = 'github';
    store(TOKEN_KEY, null);
    store(MODE_KEY, null);
    if (tokenInput) tokenInput.value = '';
    clearPendingFile();
    setDraftFromContent();
    gateMessage(gateMsgDefault, '');
    syncView();
    refreshStatus();
    if (tokenInput) tokenInput.focus({ preventScroll: true });
    toast('Signed out of Admin Studio');
  }

  /* ---------- Draft <-> editor ---------- */
  function setDraftFromContent() {
    if (!content) return;
    draft = clone(content);
    openPicker = -1;
    fillEditor();
  }

  function fillEditor() {
    if (!draft) return;
    if (ed.status) ed.status.value = forEditing(draft.hero.status);
    if (ed.lead) ed.lead.value = forEditing(draft.hero.lead);
    if (ed.aboutLead) ed.aboutLead.value = forEditing(draft.about.lead);
    if (ed.tagline) ed.tagline.value = draft.about.tagline || '';
    if (ed.contactLead) ed.contactLead.value = forEditing(draft.contact.lead);
    renderParas();
    renderSkills();
    fillResume();
  }

  function bindField(el, apply) {
    if (!el) return;
    el.addEventListener('input', () => {
      if (!draft || busy) return;
      apply(el.value);
      refreshStatus();
    });
  }

  bindField(ed.status, (v) => { draft.hero.status = v; });
  bindField(ed.lead, (v) => { draft.hero.lead = v; });
  bindField(ed.aboutLead, (v) => { draft.about.lead = v; });
  bindField(ed.tagline, (v) => { draft.about.tagline = v; });
  bindField(ed.contactLead, (v) => { draft.contact.lead = v; });
  /* ---------- About paragraphs ---------- */
  function renderParas() {
    if (!paraList || !draft) return;
    paraList.innerHTML = '';
    const list = draft.about.paragraphs || [];
    if (!list.length) {
      const empty = document.createElement('p');
      empty.className = 'admin-note';
      empty.textContent = 'No additional paragraphs — click “Add paragraph” to write one.';
      paraList.appendChild(empty);
      return;
    }
    list.forEach((text, i) => {
      const row = document.createElement('div');
      row.className = 'admin-para';
      const ta = document.createElement('textarea');
      ta.rows = 3;
      ta.value = text;
      ta.placeholder = 'Write a paragraph…';
      ta.setAttribute('aria-label', 'About paragraph ' + (i + 1));
      ta.addEventListener('input', () => { draft.about.paragraphs[i] = ta.value; refreshStatus(); });
      const rm = document.createElement('button');
      rm.type = 'button';
      rm.className = 'admin-row-btn danger';
      rm.title = 'Remove paragraph';
      rm.setAttribute('aria-label', 'Remove paragraph ' + (i + 1));
      rm.innerHTML = '<svg class="icon"><use href="#i-trash"/></svg>';
      rm.addEventListener('click', () => {
        draft.about.paragraphs.splice(i, 1);
        renderParas();
        refreshStatus();
      });
      row.appendChild(ta);
      row.appendChild(rm);
      paraList.appendChild(row);
    });
  }

  const addParaBtn = $('#edAddPara');
  if (addParaBtn) {
    addParaBtn.addEventListener('click', () => {
      if (!draft || busy) return;
      draft.about.paragraphs = draft.about.paragraphs || [];
      draft.about.paragraphs.push('');
      renderParas();
      refreshStatus();
      const tas = $$('textarea', paraList);
      const last = tas[tas.length - 1];
      if (last) { last.focus(); last.scrollIntoView({ block: 'nearest' }); }
    });
  }

  /* ---------- Résumé pane ---------- */
  function revokePendingUrl() {
    if (!pendingUrl) return;
    try { URL.revokeObjectURL(pendingUrl); } catch (err) { /* ignore */ }
    pendingUrl = '';
  }

  function clearPendingFile() {
    pendingFile = null;
    revokePendingUrl();
    if (fileInput) fileInput.value = '';
  }

  function fillResume() {
    if (!draft) return;
    const r = draft.resume || {};
    if (ed.resumeName) ed.resumeName.textContent = pendingFile ? pendingFile.name : (r.filename || 'Rapolu_Ramu_Resume.pdf');
    if (ed.resumeMeta) {
      ed.resumeMeta.textContent = pendingFile
        ? 'New PDF · ' + prettySize(pendingFile.size) + (mode === 'local' ? ' · needs GitHub token to publish' : ' · ready to publish')
        : ('Current résumé on the live site' + (r.updated ? ' · updated ' + r.updated : ''));
    }
    if (ed.resumeView) {
      if (pendingFile) {
        revokePendingUrl();
        pendingUrl = URL.createObjectURL(pendingFile);
        ed.resumeView.setAttribute('href', pendingUrl);
      } else {
        const p = r.path || 'assets/Rapolu_Ramu_Resume.pdf';
        ed.resumeView.setAttribute('href', p + (r.v ? '?v=' + encodeURIComponent(r.v) : ''));
      }
    }
    const zone = fileInput ? fileInput.closest('.admin-upload') : null;
    if (zone) zone.classList.toggle('has-file', !!pendingFile);
  }

  function selectResume(file) {
    if (!file) return;
    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
    if (!isPdf) { toast('Please choose a PDF file'); return; }
    if (file.size > MAX_PDF) { toast('That PDF is ' + prettySize(file.size) + ' — the limit is 4 MB'); return; }
    pendingFile = file;
    fillResume();
    refreshStatus();
  }

  if (fileInput) {
    fileInput.addEventListener('change', () => {
      const f = fileInput.files && fileInput.files[0];
      if (f) selectResume(f);
    });
    const zone = fileInput.closest('.admin-upload');
    if (zone) {
      zone.addEventListener('dragenter', (e) => { e.preventDefault(); zone.classList.add('drag'); });
      zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('drag'); });
      zone.addEventListener('dragleave', () => zone.classList.remove('drag'));
      zone.addEventListener('drop', (e) => {
        e.preventDefault();
        zone.classList.remove('drag');
        const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (f) selectResume(f);
      });
    }
  }

  /* ---------- Skills pane ---------- */
  function moveSkill(i, dir) {
    const arr = draft && draft.skills;
    if (!arr) return;
    const j = i + dir;
    if (j < 0 || j >= arr.length) return;
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
    openPicker = -1;
    renderSkills();
    refreshStatus();
    const rows = $$('.admin-skill', skillList);
    const btn = rows[j] && rows[j].querySelector(dir < 0 ? '.admin-mini.up' : '.admin-mini.down');
    if (btn && !btn.disabled) btn.focus({ preventScroll: true });
  }

  function renderSkills() {
    if (!skillList || !draft) return;
    const skills = draft.skills || [];
    if (skillCount) skillCount.textContent = skills.length + (skills.length === 1 ? ' item' : ' items');
    skillList.innerHTML = '';
    const frag = document.createDocumentFragment();

    skills.forEach((s, i) => {
      const icon = iconFor(s.icon);
      const row = document.createElement('div');
      row.className = 'admin-skill' + (s.core ? ' core' : '');

      const ico = document.createElement('button');
      ico.type = 'button';
      ico.className = 'admin-skill-ico';
      ico.title = 'Change icon';
      ico.setAttribute('aria-label', 'Change icon for ' + (s.name || 'skill'));
      ico.setAttribute('aria-expanded', String(openPicker === i));
      ico.innerHTML = '<svg class="icon"><use href="#i-' + icon + '"/></svg>';
      ico.addEventListener('click', () => {
        openPicker = openPicker === i ? -1 : i;
        renderSkills();
        if (openPicker === i) {
          const rows = $$('.admin-skill', skillList);
          const pick = rows[i] && rows[i].querySelector('.admin-pick.on');
          if (pick) pick.focus({ preventScroll: true });
          if (rows[i]) rows[i].scrollIntoView({ block: 'nearest' });
        }
      });

      const fields = document.createElement('div');
      fields.className = 'admin-skill-fields';
      const name = document.createElement('input');
      name.type = 'text';
      name.className = 'name';
      name.value = s.name || '';
      name.placeholder = 'Skill name';
      name.maxLength = 40;
      name.setAttribute('aria-label', 'Skill name');
      name.addEventListener('input', () => { draft.skills[i].name = name.value; refreshStatus(); });
      const desc = document.createElement('input');
      desc.type = 'text';
      desc.className = 'desc';
      desc.value = s.desc || '';
      desc.placeholder = 'Short description';
      desc.maxLength = 120;
      desc.setAttribute('aria-label', 'Skill description');
      desc.addEventListener('input', () => { draft.skills[i].desc = desc.value; refreshStatus(); });
      fields.appendChild(name);
      fields.appendChild(desc);

      const tools = document.createElement('div');
      tools.className = 'admin-skill-tools';

      const core = document.createElement('button');
      core.type = 'button';
      core.className = 'admin-toggle';
      core.title = 'Core skills get the gradient icon';
      core.setAttribute('aria-pressed', String(!!s.core));
      core.innerHTML = '<span class="dot"></span>Core';
      core.addEventListener('click', () => {
        draft.skills[i].core = !draft.skills[i].core;
        renderSkills();
        const rows = $$('.admin-skill', skillList);
        const btn = rows[i] && rows[i].querySelector('.admin-toggle');
        if (btn) btn.focus({ preventScroll: true });
      });

      const mini = (iconId, label, cls, fn) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'admin-mini ' + cls;
        b.title = label;
        b.setAttribute('aria-label', label);
        b.innerHTML = '<svg class="icon"><use href="#i-' + iconId + '"/></svg>';
        b.addEventListener('click', fn);
        return b;
      };

      const up = mini('arrow-up', 'Move up', 'up', () => moveSkill(i, -1));
      up.disabled = i === 0;
      const down = mini('arrow-down', 'Move down', 'down', () => moveSkill(i, 1));
      down.disabled = i === skills.length - 1;
      const del = mini('trash', 'Remove skill', 'danger', () => {
        draft.skills.splice(i, 1);
        if (openPicker === i) openPicker = -1;
        else if (openPicker > i) openPicker--;
        renderSkills();
        refreshStatus();
        const rows = $$('.admin-skill', skillList);
        const next = rows[Math.min(i, rows.length - 1)];
        const btn = next && next.querySelector('.admin-mini.danger');
        if (btn) btn.focus({ preventScroll: true });
      });

      tools.appendChild(core);
      tools.appendChild(up);
      tools.appendChild(down);
      tools.appendChild(del);

      row.appendChild(ico);
      row.appendChild(fields);
      row.appendChild(tools);

      if (openPicker === i) {
        const picker = document.createElement('div');
        picker.className = 'admin-picker';
        picker.setAttribute('role', 'group');
        picker.setAttribute('aria-label', 'Choose an icon');
        ICONS.forEach((id) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'admin-pick' + (id === icon ? ' on' : '');
          b.title = id;
          b.setAttribute('aria-label', 'Icon: ' + id);
          b.innerHTML = '<svg class="icon"><use href="#i-' + id + '"/></svg>';
          b.addEventListener('click', () => {
            draft.skills[i].icon = id;
            openPicker = -1;
            renderSkills();
            refreshStatus();
            const rows = $$('.admin-skill', skillList);
            const ib = rows[i] && rows[i].querySelector('.admin-skill-ico');
            if (ib) ib.focus({ preventScroll: true });
          });
          picker.appendChild(b);
        });
        row.appendChild(picker);
      }

      frag.appendChild(row);
    });

    skillList.appendChild(frag);
  }

  const addSkillBtn = $('#edAddSkill');
  if (addSkillBtn) {
    addSkillBtn.addEventListener('click', () => {
      if (!draft || busy) return;
      const used = draft.skills.map((s) => s.icon);
      const free = ICONS.find((id) => used.indexOf(id) === -1) || 'sparkles';
      draft.skills.push({ name: 'New skill', desc: 'Short description.', icon: free, core: false });
      openPicker = -1;
      renderSkills();
      refreshStatus();
      const rows = $$('.admin-skill', skillList);
      const last = rows[rows.length - 1];
      if (last) {
        const inp = last.querySelector('input.name');
        if (inp) { inp.focus(); inp.select(); }
        last.scrollIntoView({ block: 'nearest' });
      }
    });
  }

  /* ---------- Tabs ---------- */
  $$('.admin-tab', panel).forEach((tab) => {
    tab.addEventListener('click', () => {
      const name = tab.getAttribute('data-tab');
      const hadPicker = openPicker !== -1;
      openPicker = -1;
      $$('.admin-tab', panel).forEach((t) => {
        const on = t === tab;
        t.classList.toggle('active', on);
        t.setAttribute('aria-selected', String(on));
      });
      $$('.admin-pane', panel).forEach((p) => { p.hidden = p.getAttribute('data-pane') !== name; });
      if (name === 'skills' && hadPicker) renderSkills();
      const body = $('.admin-body', panel);
      if (body) body.scrollTop = 0;
    });
  });
  /* ---------- Publish pipeline ---------- */
  function bytesToBase64(bytes) {
    let bin = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(bin);
  }
  function textToBase64(str) { return bytesToBase64(new TextEncoder().encode(str)); }
  async function fileToBase64(file) { return bytesToBase64(new Uint8Array(await file.arrayBuffer())); }

  function safePdfName(name) {
    let n = String(name || '').replace(/^.*[\\/]/, '').replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^[_.]+|_+$/g, '');
    if (!/\.pdf$/i.test(n)) n += '.pdf';
    if (!n || n === '.pdf') n = 'Rapolu_Ramu_Resume.pdf';
    return n;
  }

  function cleanDraft() {
    const out = clone(draft);
    out.hero = out.hero || {};
    out.about = out.about || {};
    out.contact = out.contact || {};
    out.resume = out.resume || { path: 'assets/Rapolu_Ramu_Resume.pdf', filename: 'Rapolu_Ramu_Resume.pdf', updated: '', v: '1' };
    out.hero.status = forStorage(out.hero.status).trim();
    out.hero.lead = forStorage(out.hero.lead).trim();
    out.about.lead = forStorage(out.about.lead).trim();
    out.about.tagline = String(out.about.tagline || '').trim();
    out.about.paragraphs = (out.about.paragraphs || []).map((t) => String(t).trim()).filter(Boolean);
    out.contact.lead = forStorage(out.contact.lead).trim();
    out.skills = (out.skills || []).map((s) => ({
      name: String(s.name || '').trim(),
      desc: String(s.desc || '').trim(),
      icon: iconFor(s.icon),
      core: !!s.core
    }));
    return out;
  }

  function validate(c) {
    if (!c.hero.status) return 'The availability badge cannot be empty.';
    if (!c.hero.lead) return 'The hero description cannot be empty.';
    if (!c.about.lead) return 'The About opening paragraph cannot be empty.';
    if (!c.contact.lead) return 'The contact description cannot be empty.';
    if (!c.skills.length) return 'Add at least one skill before publishing.';
    for (let i = 0; i < c.skills.length; i++) {
      if (!c.skills[i].name) return 'Skill #' + (i + 1) + ' needs a name.';
      if (!c.skills[i].desc) return 'The skill “' + c.skills[i].name + '” needs a short description.';
    }
    if (!c.about.tagline) return 'The profile card tagline cannot be empty.';
    return '';
  }

  async function publishGitHub(c) {
    const ref = await gh('/git/ref/heads/' + REPO.branch);
    const headSha = ref.object.sha;
    const commit = await gh('/git/commits/' + headSha);
    const baseTree = commit.tree.sha;
    const tree = [];

    if (pendingFile) {
      const blob = await gh('/git/blobs', {
        method: 'POST',
        body: { content: await fileToBase64(pendingFile), encoding: 'base64' }
      });
      const name = safePdfName(pendingFile.name);
      tree.push({ path: 'assets/' + name, mode: '100644', type: 'blob', sha: blob.sha });
      c.resume = {
        path: 'assets/' + name,
        filename: name,
        updated: new Date().toISOString().slice(0, 10),
        v: String(Date.now())
      };
    }

    const json = JSON.stringify(c, null, 2) + '\n';
    const jsonBlob = await gh('/git/blobs', {
      method: 'POST',
      body: { content: textToBase64(json), encoding: 'base64' }
    });
    tree.push({ path: 'data/content.json', mode: '100644', type: 'blob', sha: jsonBlob.sha });

    const newTree = await gh('/git/trees', {
      method: 'POST',
      body: { base_tree: baseTree, tree: tree }
    });
    const message = pendingFile
      ? 'Update descriptions, skills and résumé via Admin Studio'
      : 'Update portfolio content via Admin Studio';
    const newCommit = await gh('/git/commits', {
      method: 'POST',
      body: { message: message, tree: newTree.sha, parents: [headSha] }
    });
    await gh('/git/refs/heads/' + REPO.branch, {
      method: 'PATCH',
      body: { sha: newCommit.sha, force: false }
    });
  }

  async function onPublish() {
    if (busy || !draft) return;
    if (!isDirty() && !pendingFile) {
      toast(mode === 'local' ? 'Nothing new to apply yet' : 'Everything is already up to date');
      return;
    }
    const c = cleanDraft();
    const problem = validate(c);
    if (problem) {
      setStatus(problem, 'err');
      toast(problem);
      return;
    }

    if (mode === 'local') {
      content = c;
      applyContent(content);
      setDraftFromContent();
      syncView();
      refreshStatus();
      if (pendingFile) setStatus('Applied on this page — résumé upload needs GitHub sign-in', 'ok');
      else setStatus('Applied on this page — reload to restore saved content', 'ok');
      toast('Preview updated on this page');
      return;
    }

    if (!token) {
      gateMessage('Sign in with your GitHub token to publish.', 'err');
      syncView();
      return;
    }

    busy = true;
    if (publishBtn) { publishBtn.disabled = true; publishBtn.classList.add('is-busy'); }
    if (discardBtn) discardBtn.disabled = true;
    if (publishLabel) publishLabel.textContent = 'Publishing…';
    setStatus('Publishing to GitHub…', 'busy');

    try {
      const hadFile = !!pendingFile;
      await publishGitHub(c);
      content = c;
      if (hadFile) clearPendingFile();
      applyContent(content);
      setDraftFromContent();
      syncView();
      setStatus('Published — live in about a minute', 'ok');
      toast('Published to ramrapolu007.github.io');
    } catch (err) {
      let msg = err.message || 'Publish failed';
      if (err.status === 401) msg = 'Token expired (401). Sign out, then sign in again.';
      else if (err.status === 403) msg = 'GitHub refused the write (403). The token needs Contents: Read and write.';
      else if (err.status === 409) msg = 'The branch changed while publishing (409). Try again.';
      else if (err.status === 422) msg = 'GitHub rejected the commit (422): ' + msg;
      setStatus(msg, 'err');
      toast('Publish failed — ' + msg);
    } finally {
      busy = false;
      if (publishBtn) { publishBtn.disabled = false; publishBtn.classList.remove('is-busy'); }
      if (discardBtn) discardBtn.disabled = false;
      if (publishLabel) publishLabel.textContent = mode === 'local' ? 'Apply locally' : 'Publish to site';
    }
  }

  function discardChanges() {
    if (busy || !content) return;
    clearPendingFile();
    setDraftFromContent();
    refreshStatus();
    toast('Changes discarded');
  }

  /* ---------- Events ---------- */
  if (openBtn) openBtn.addEventListener('click', openPanel);
  if (closeBtn) closeBtn.addEventListener('click', closePanel);
  if (overlay) overlay.addEventListener('click', closePanel);
  if (signOutBtn) signOutBtn.addEventListener('click', signOut);
  if (discardBtn) discardBtn.addEventListener('click', discardChanges);
  if (publishBtn) publishBtn.addEventListener('click', onPublish);

  if (loginBtn) loginBtn.addEventListener('click', () => loginWithToken(tokenInput ? tokenInput.value : ''));
  if (tokenInput) {
    tokenInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        loginWithToken(tokenInput.value);
      }
    });
  }

  if (previewBtn) {
    previewBtn.addEventListener('click', async () => {
      await contentReady;
      if (!draft) setDraftFromContent();
      token = '';
      login = '';
      mode = 'local';
      store(MODE_KEY, 'local');
      store(TOKEN_KEY, null);
      gateMessage(gateMsgDefault, '');
      syncView();
      refreshStatus();
      const tab = $('.admin-tab.active', panel);
      if (tab) tab.focus({ preventScroll: true });
      toast('Preview mode — edits stay in this browser');
    });
  }

  document.addEventListener('keydown', (e) => {
    if (!panel.classList.contains('open')) return;
    if (e.key === 'Escape') {
      if (openPicker !== -1) {
        openPicker = -1;
        renderSkills();
      } else {
        closePanel();
      }
      return;
    }
    if (e.key !== 'Tab') return;
    const items = $$('button, [href], input, textarea, select', panel).filter((el) => !el.disabled && el.offsetParent !== null);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && (document.activeElement === first || !panel.contains(document.activeElement))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });

  /* ---------- Boot ---------- */
  contentReady.then(() => {
    const session = restoreSession();
    setDraftFromContent();
    syncView();
    refreshStatus();
    session.then((result) => {
      syncView();
      refreshStatus();
      if (result === 'expired') gateMessage('Your saved token expired. Paste it again to unlock the studio.', 'err');
    });
    if (location.hash === '#admin') openPanel();
  }).catch(() => { /* leave the page as-is */ });

})();