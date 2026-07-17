/* ═══════════════════════════════════════════════════════════
   ARNI SCALES — SITE BEHAVIOR
   Shared across index.html / about.html / apply.html.
   Typeform engine (apply.html only), mobile menu, stat counters,
   scroll reveal, spots badge.
   ═══════════════════════════════════════════════════════════ */

// ─────────────────────────────────────────────
// TYPEFORM ENGINE (only runs where the form exists, i.e. apply.html)
// ─────────────────────────────────────────────
const TF = { step:1, total:10, data:{ revenue:null, spend:null, platforms:[], goal:null } };

function tfUI() {
  const pct = Math.round(((TF.step-1)/TF.total)*100);
  document.getElementById('tfFill').style.width = pct+'%';
  document.getElementById('tfPct').textContent = pct+'%';
  document.getElementById('tfBackBtn').style.visibility = TF.step>1 ? 'visible' : 'hidden';
  document.getElementById('tfStepCount').textContent = TF.step+' of '+TF.total;
}

function tfShowStep(n) {
  const stage = document.getElementById('tfStage');
  const cur = document.getElementById('tfQ'+TF.step);
  const goingBack = n < TF.step;
  stage.classList.add('transitioning');
  cur.classList.add(goingBack ? 'leaving-rev' : 'leaving');

  setTimeout(() => {
    cur.style.display = 'none';
    cur.classList.remove('leaving', 'leaving-rev');
    TF.step = n;
    const next = document.getElementById('tfQ'+TF.step);
    next.style.display = 'block';
    // force reflow so the entrance animation restarts every time
    next.style.animation = 'none';
    next.classList.remove('entering-rev');
    void next.offsetHeight;
    if (goingBack) {
      next.classList.add('entering-rev');
    } else {
      next.style.animation = '';
    }
    const inp = next.querySelector('input,textarea');
    if (inp) setTimeout(() => inp.focus(), 60);
    tfUI();
    setTimeout(() => stage.classList.remove('transitioning'), 320);
  }, 200);
}

function tfValidate() {
  const s = TF.step;
  const fail = id => { document.getElementById(id).classList.add('show'); return false; };
  const pass = id => { document.getElementById(id)?.classList.remove('show'); return true; };
  const val  = id => document.getElementById(id)?.value.trim();
  if (s===1) return val('tfFirst') ? pass('tfE1') : fail('tfE1');
  if (s===2) return val('tfLast')  ? pass('tfE2') : fail('tfE2');
  if (s===3) {
    const v=val('tfEmail');
    return (v && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) ? pass('tfE3') : fail('tfE3');
  }
  if (s===4) return val('tfBrand') ? pass('tfE4') : fail('tfE4');
  if (s===5) {
    const v=val('tfUrl');
    const ok=/^(https?:\/\/)?(www\.)?[a-z0-9][a-z0-9-]*(\.[a-z]{2,})+/i.test(v);
    return (v && ok) ? pass('tfE5') : fail('tfE5');
  }
  if (s===6) return TF.data.revenue          ? pass('tfE6') : fail('tfE6');
  if (s===7) return TF.data.spend            ? pass('tfE7') : fail('tfE7');
  if (s===8) return TF.data.platforms.length ? pass('tfE8') : fail('tfE8');
  if (s===9) return TF.data.goal             ? pass('tfE9') : fail('tfE9');
  return true;
}

function tfNext() {
  if (!tfValidate()) return;
  if (TF.step===1) document.getElementById('tfNameLabel').textContent = document.getElementById('tfFirst').value.trim();
  if (TF.step===4) document.getElementById('tfBrandLabel').textContent = document.getElementById('tfBrand').value.trim();
  if (TF.step < TF.total) tfShowStep(TF.step+1);
}

function tfPrev() { if (TF.step>1) tfShowStep(TF.step-1); }

let tfAdvanceTimer = null;
function tfSel(btn, key, grpId) {
  document.getElementById(grpId).querySelectorAll('.tf-opt').forEach(b => b.classList.remove('sel'));
  btn.classList.add('sel');
  btn.classList.remove('pop'); void btn.offsetWidth; btn.classList.add('pop');
  TF.data[key] = btn.dataset.val;
  const errs = { revenue:'tfE6', spend:'tfE7', goal:'tfE9' };
  if (errs[key]) document.getElementById(errs[key])?.classList.remove('show');
  if (tfAdvanceTimer) clearTimeout(tfAdvanceTimer);
  tfAdvanceTimer = setTimeout(() => { tfAdvanceTimer = null; tfNext(); }, 300);
}

function tfTog(btn, key) {
  btn.classList.toggle('sel');
  btn.classList.remove('pop'); void btn.offsetWidth; btn.classList.add('pop');
  const v = btn.dataset.val;
  TF.data[key] = btn.classList.contains('sel')
    ? [...TF.data[key], v]
    : TF.data[key].filter(x => x!==v);
  document.getElementById('tfE8')?.classList.remove('show');
}

function normalizeUrl(v) {
  if (!v) return '';
  return /^https?:\/\//i.test(v) ? v : 'https://'+v;
}

let tfSubmitted = false;
function tfSubmit() {
  const g = id => document.getElementById(id)?.value.trim();
  const payload = {
    first: g('tfFirst'), last: g('tfLast'), email: g('tfEmail'),
    brand: g('tfBrand'), url: normalizeUrl(g('tfUrl')),
    revenue: TF.data.revenue, spend: TF.data.spend,
    platforms: [...TF.data.platforms].join(', '),
    goal: TF.data.goal, challenge: g('tfChallenge'),
    timestamp: new Date().toISOString()
  };
  tfSubmitted = true; // stop the beforeunload warning once the form is actually sent
  document.getElementById('tfStage').style.display  = 'none';
  document.getElementById('tfBottom').style.display = 'none';
  document.getElementById('tfSuccess').classList.add('show');
  document.getElementById('tfFill').style.width = '100%';
  document.getElementById('tfPct').textContent  = '100%';
  // NOTE: mode:'no-cors' means we get an opaque response and can NEVER read
  // whether the Apps Script actually succeeded (e.g. permissions/quota errors
  // on the sheet side stay invisible here — this is a fundamental limit of
  // no-cors, not something JS can detect). The catch below only covers true
  // network-level failures (offline, DNS, blocked request), and backs those
  // up locally so a submission is never silently lost.
  fetch('https://script.google.com/macros/s/AKfycbyyDXwA7sO9dPo8C5zeCvBqiC11XEXCDOyqi71of6h0CaSskjdGdx3mVoUHQ468ISI/exec', {
    method:'POST', mode:'no-cors',
    headers:{'Content-Type':'text/plain;charset=utf-8'},
    body:JSON.stringify(payload)
  }).catch(e => {
    console.error('Sheet error:', e);
    try {
      const key = 'arni_failed_submissions';
      const queued = JSON.parse(localStorage.getItem(key) || '[]');
      queued.push(payload);
      localStorage.setItem(key, JSON.stringify(queued));
    } catch (storageErr) {
      console.error('Could not back up failed submission:', storageErr);
    }
  });
}

// ─────────────────────────────────────────────
// WARN BEFORE LOSING APPLICATION PROGRESS
// (Only relevant on apply.html — guarded by checking the form exists.)
// ─────────────────────────────────────────────
function tfHasProgress() {
  if (tfSubmitted) return false;
  if (TF.step > 1) return true;
  return ['tfFirst','tfLast','tfEmail','tfBrand','tfUrl','tfChallenge'].some(id => {
    const el = document.getElementById(id);
    return el && el.value.trim();
  });
}

if (document.getElementById('tfShell')) {
  tfUI();
  window.addEventListener('beforeunload', e => {
    if (tfHasProgress()) {
      e.preventDefault();
      e.returnValue = '';
    }
  });

  // ── Typeform-style keyboard shortcuts ──
  document.addEventListener('keydown', e => {
    const stage = document.getElementById('tfStage');
    if (!stage || document.getElementById('tfSuccess').classList.contains('show')) return;
    const q = document.getElementById('tfQ'+TF.step);
    if (!q || q.style.display === 'none') return;
    const tag = (document.activeElement.tagName || '').toLowerCase();
    const typing = tag === 'input' || tag === 'textarea';

    // A–E / 1–6 select an option by its visible shortcut key
    if (!typing || e.altKey || e.metaKey) {
      const btn = q.querySelector(`.tf-opt[data-shortcut="${e.key.toUpperCase()}"]`);
      if (btn) { e.preventDefault(); btn.click(); return; }
    }

    // Enter on a multi-select question (no text field to catch Enter itself)
    if (e.key === 'Enter' && !typing && q.querySelector('.tf-opts')) {
      e.preventDefault();
      tfNext();
      return;
    }

    // Go back: ArrowLeft anywhere, or Backspace on an empty/non-text step
    if (e.key === 'ArrowLeft' && !typing) {
      e.preventDefault();
      tfPrev();
    }
  });
}

// ─────────────────────────────────────────────
// MOBILE MENU
// ─────────────────────────────────────────────
function toggleMenu() {
  const open = document.getElementById('mobileMenu').classList.toggle('open');
  document.getElementById('mobileOverlay').classList.toggle('show', open);
  document.getElementById('hamburger').classList.toggle('open', open);
}
function closeMenu() {
  ['mobileMenu','mobileOverlay','hamburger'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.remove('open','show');
  });
}
document.addEventListener('keydown', e => { if (e.key==='Escape') closeMenu(); });

// ─────────────────────────────────────────────
// SPOTS BADGE
// ─────────────────────────────────────────────
const spotsLeft = 2;
const spotsTxt = spotsLeft+' brand spot'+(spotsLeft!==1?'s':'')+' left';
document.querySelectorAll('.spots-badge').forEach(el => { el.textContent = spotsTxt; });

// ─────────────────────────────────────────────
// STAT COUNTERS
// ─────────────────────────────────────────────
function animateCounter(el, target, suffix, prefix) {
  const start = performance.now();
  const run = now => {
    const p    = Math.min((now-start)/1400, 1);
    const ease = 1 - Math.pow(1-p, 3);
    const val  = Math.floor(ease * target);
    const disp = val>=1000 ? (val/1000).toFixed(0)+'K' : val;
    el.innerHTML = (prefix||'')+disp+'<b>'+(suffix||'')+'</b>';
    if (p < 1) requestAnimationFrame(run);
    else {
      const fin = target>=1000 ? (target/1000).toFixed(0)+'K' : target;
      el.innerHTML = (prefix||'')+fin+'<b>'+(suffix||'')+'</b>';
    }
  };
  requestAnimationFrame(run);
}
const statsObserver = new IntersectionObserver((entries, obs) => {
  entries.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.querySelectorAll('[data-count]').forEach(n =>
      animateCounter(n, +n.dataset.count, n.dataset.suffix||'', n.dataset.prefix||'')
    );
    obs.unobserve(e.target);
  });
}, { threshold:0.3 });
document.querySelectorAll('.stats-row,.about-stats').forEach(el => statsObserver.observe(el));

// ─────────────────────────────────────────────
// SCROLL REVEAL
// ─────────────────────────────────────────────
const revealObs = new IntersectionObserver((entries, obs) => {
  entries.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('visible');
    obs.unobserve(e.target);
  });
}, { threshold:0.08 });
document.querySelectorAll('[data-reveal]').forEach(el => {
  el.classList.add('reveal');
  revealObs.observe(el);
});
