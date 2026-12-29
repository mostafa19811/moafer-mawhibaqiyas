/* تشخيص مقياس موهبة القصير (16 سؤالًا) — واجهة فقط.
   الأسئلة والتصحيح من Supabase RPC: get_diagnostic / submit_diagnostic.
   لا إجابات صحيحة في المتصفح، ولا أي ترشيح في النتيجة. */
(function (global) {
'use strict';
var SB_BASE = 'https://utvfrsmyilijkkdrjeop.supabase.co/rest/v1';
var SHORT_N = 16;

var T = {
  ar: {
    title: 'تشخيص قصير — مقياس موهبة', loading: 'جارٍ تحميل أسئلة التشخيص…',
    unavailable: 'التشخيص غير متاح حاليًا. يمكنك تجربة المحاكاة الكاملة أو العودة لاحقًا.',
    netErr: 'تعذّر الاتصال بالخادم. تحقق من الإنترنت ثم أعد المحاولة — إجاباتك محفوظة.',
    retry: 'إعادة المحاولة', question: 'السؤال', of: 'من', answered: 'مُجاب',
    prev: 'السابق', next: 'التالي', submit: 'تسليم التشخيص',
    confirmTitle: 'تسليم التشخيص؟',
    confirmBody: function (un) { return un ? 'لديك ' + un + ' سؤالًا بلا إجابة. هل تريد التسليم الآن؟' : 'أجبت عن كل الأسئلة. هل تريد التسليم الآن؟'; },
    confirmYes: 'نعم، سلّم', confirmNo: 'عودة للأسئلة', sending: 'جارٍ إرسال إجاباتك…',
    timeLeft: 'الوقت الإرشادي المتبقي', timeUp: 'انتهى الوقت الإرشادي — يمكنك الإكمال والتسليم متى جاهز.',
    result: 'نتيجة التشخيص', readiness: 'مستوى الاستعداد', score: 'درجتك',
    weakest: 'أضعف قسم / مهارة', sections: 'درجات الأقسام والمهارات',
    review: 'مراجعة الإجابات', your: 'إجابتك', correct: 'الإجابة الصحيحة',
    right: 'صحيحة', wrong: 'غير صحيحة', explanation: 'التوضيح', noAnswer: 'بلا إجابة',
    full: 'المحاكاة الكاملة (40 سؤالًا)', back: 'عودة لاختيار الاختبار',
    register: 'التسجيل في أكاديمية معافر', section: 'القسم'
  },
  en: {
    title: 'Short diagnostic — Mawhiba scale', loading: 'Loading diagnostic questions…',
    unavailable: 'The diagnostic is not available right now. You can try the full simulation or come back later.',
    netErr: 'Could not reach the server. Check your connection and retry — your answers are kept.',
    retry: 'Retry', question: 'Question', of: 'of', answered: 'answered',
    prev: 'Previous', next: 'Next', submit: 'Submit diagnostic',
    confirmTitle: 'Submit the diagnostic?',
    confirmBody: function (un) { return un ? 'You have ' + un + ' unanswered question(s). Submit now?' : 'You answered every question. Submit now?'; },
    confirmYes: 'Yes, submit', confirmNo: 'Back to questions', sending: 'Sending your answers…',
    timeLeft: 'Suggested time left', timeUp: 'Suggested time is up — you can still finish and submit.',
    result: 'Diagnostic result', readiness: 'Readiness level', score: 'Your score',
    weakest: 'Weakest section / skill', sections: 'Section & skill scores',
    review: 'Answer review', your: 'Your answer', correct: 'Correct answer',
    right: 'Correct', wrong: 'Incorrect', explanation: 'Explanation', noAnswer: 'No answer',
    full: 'Full simulation (40 questions)', back: 'Back to test choice',
    register: 'Register at Moafer Academy', section: 'Section'
  }
};
function t(lang) { return T[lang === 'en' ? 'en' : 'ar']; }
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function imgSrc(s) {
  s = String(s || '').trim();
  if (/^(https?:\/\/|\/|\.\/|\.\.\/|[A-Za-z0-9_-]+\/)/.test(s) && !/["'<>]/.test(s)) return s;
  return '';
}
function imgTag(s, cls) {
  var src = imgSrc(s);
  return src ? '<img class="' + (cls || 'dimg') + '" src="' + esc(src) + '" alt="" loading="lazy">' : '';
}

/* ---------- RPC client (fetch قابل للحقن للاختبار) ---------- */
function createClient(opts) {
  opts = opts || {};
  var doFetch = opts.fetch || (typeof fetch !== 'undefined' ? fetch : null);
  var base = opts.base || SB_BASE;
  var key = opts.key || (global.NSMO && global.NSMO.SB && global.NSMO.SB.key) || '';
  function rpc(name, body) {
    if (!doFetch) return Promise.reject(new Error('no fetch'));
    return doFetch(base + '/rpc/' + name, {
      method: 'POST',
      headers: { 'apikey': key, 'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    }).then(function (r) {
      if (!r || r.ok === false) throw new Error('http ' + (r && r.status));
      return r.json();
    });
  }
  return {
    getDiagnostic: function (level, lang) {
      return rpc('get_diagnostic', { p_key: 'mawhiba', p_mode: 'short', p_level: level, p_lang: lang });
    },
    submitDiagnostic: function (payload) {
      return rpc('submit_diagnostic', { p_payload: payload });
    }
  };
}

/* ---------- التحقق من رد الخادم: لا أسئلة مخترعة ---------- */
function normalizeDiagnostic(data) {
  if (!data || data.visible !== true || !Array.isArray(data.questions) || data.questions.length < SHORT_N) {
    return { available: false, questions: [], title: '', minutes: null };
  }
  var qs = data.questions.slice(0, SHORT_N).filter(function (q) {
    return q && q.id != null && Array.isArray(q.opts) && q.opts.length >= 2;
  });
  if (qs.length < SHORT_N) return { available: false, questions: [], title: '', minutes: null };
  return {
    available: true,
    title: data.title || '',
    minutes: (typeof data.minutes === 'number' && data.minutes > 0) ? data.minutes : null,
    questions: qs
  };
}

function sectionsOf(questions) {
  var seen = [], by = {};
  questions.forEach(function (q, i) {
    var name = q.section || q.skill || '';
    if (!by[name]) { by[name] = { name: name, idx: [] }; seen.push(by[name]); }
    by[name].idx.push(i);
  });
  return seen;
}

/* ---------- جلسة الإجابة (الحالة تبقى عند فشل الشبكة) ---------- */
function createSession(questions) {
  var s = {
    questions: questions, cur: 0, answers: {},
    sections: sectionsOf(questions),
    answer: function (id, idx) {
      if (s.answers[id] === idx) delete s.answers[id]; else s.answers[id] = idx;
    },
    answeredCount: function () {
      return questions.filter(function (q) { return s.answers[q.id] != null; }).length;
    },
    unanswered: function () { return questions.length - s.answeredCount(); },
    go: function (i) { s.cur = Math.max(0, Math.min(questions.length - 1, i)); return s.cur; },
    next: function () { return s.go(s.cur + 1); },
    prev: function () { return s.go(s.cur - 1); },
    payloadAnswers: function () {
      var out = {};
      questions.forEach(function (q) { if (s.answers[q.id] != null) out[q.id] = s.answers[q.id]; });
      return out;
    }
  };
  return s;
}

function buildSubmitPayload(student, level, lang, answers) {
  return {
    key: 'mawhiba', mode: 'short', level: level, lang: lang,
    answers: answers || {},
    name: student.name || '', phone: student.phone || '',
    grade: student.grade == null ? null : +student.grade,
    grade_label: student.gradeLabel || student.grade_label || '',
    consent: true, source: 'exams.moaferacademy.com'
  };
}

/* ---------- العرض (نصوص HTML قابلة للاختبار) ---------- */
function optHtml(o) {
  if (o && typeof o === 'object') return (o.t ? '<span>' + esc(o.t) + '</span>' : '') + imgTag(o.img, 'dimg oimg');
  return '<span>' + esc(o) + '</span>';
}
function renderSections(session, lang) {
  return '<div class="dsecs" role="tablist" aria-label="' + esc(t(lang).sections) + '">' +
    session.sections.map(function (sec, k) {
      var done = sec.idx.filter(function (i) { return session.answers[session.questions[i].id] != null; }).length;
      var active = sec.idx.indexOf(session.cur) !== -1;
      return '<button type="button" class="dsec' + (active ? ' on' : '') + '" data-sec="' + k + '">' +
        '<b>' + esc(sec.name || (t(lang).section + ' ' + (k + 1))) + '</b>' +
        '<small>' + done + '/' + sec.idx.length + '</small></button>';
    }).join('') + '</div>';
}
function renderQuestion(session, lang, title, timerText) {
  var L = t(lang), q = session.questions[session.cur], n = session.questions.length;
  var letters = lang === 'en' ? 'ABCDEFGH' : 'أبجدهوزح';
  var pct = Math.round(session.answeredCount() / n * 100);
  return '<div class="dhead"><h1>' + esc(title || L.title) + '</h1>' +
    (timerText ? '<div class="dtimer" id="dtimer">' + esc(timerText) + '</div>' : '') + '</div>' +
    renderSections(session, lang) +
    '<div class="dprog" aria-hidden="true"><i style="width:' + pct + '%"></i></div>' +
    '<p class="dcount">' + L.question + ' <b>' + (session.cur + 1) + '</b> ' + L.of + ' ' + n +
    ' · ' + session.answeredCount() + ' ' + L.answered + '</p>' +
    '<section class="dcard"><p class="dskill">' + esc(q.section || '') +
    (q.skill && q.skill !== q.section ? ' — ' + esc(q.skill) : '') + '</p>' +
    '<div class="dq">' + esc(q.q || '') + '</div>' + imgTag(q.img) +
    '<div class="dopts">' + q.opts.map(function (o, i) {
      var sel = session.answers[q.id] === i;
      return '<button type="button" class="dopt' + (sel ? ' sel' : '') + '" data-opt="' + i +
        '" aria-pressed="' + sel + '"><i>' + letters[i] + '</i><span>' + optHtml(o) + '</span></button>';
    }).join('') + '</div></section>' +
    '<nav class="dnav"><button type="button" class="dbtn" data-act="prev"' +
    (session.cur === 0 ? ' disabled' : '') + '>' + L.prev + '</button>' +
    (session.cur < n - 1
      ? '<button type="button" class="dbtn pri" data-act="next">' + L.next + '</button>'
      : '<button type="button" class="dbtn pri" data-act="submit">' + L.submit + '</button>') +
    '</nav>' +
    (session.cur < n - 1
      ? '<button type="button" class="dsubmit-link" data-act="submit">' + L.submit + '</button>' : '');
}
function renderConfirm(session, lang) {
  var L = t(lang);
  return '<section class="dcard center"><h2>' + L.confirmTitle + '</h2><p>' +
    esc(L.confirmBody(session.unanswered())) + '</p>' +
    '<div class="dnav"><button type="button" class="dbtn" data-act="cancel">' + L.confirmNo + '</button>' +
    '<button type="button" class="dbtn pri" data-act="confirm">' + L.confirmYes + '</button></div></section>';
}
function renderUnavailable(lang, fullHref) {
  var L = t(lang);
  return '<section class="dcard center"><h2>' + esc(L.title) + '</h2><p>' + esc(L.unavailable) + '</p>' +
    '<p class="dlinks">' + (fullHref ? '<a class="dbtn pri" href="' + esc(fullHref) + '">' + L.full + '</a>' : '') +
    '<a class="dbtn" href="https://moaferacademy.com/" target="_blank" rel="noopener">' + L.register + '</a>' +
    '<a class="dbtn" href="./">' + L.back + '</a></p></section>';
}
function renderError(lang) {
  var L = t(lang);
  return '<section class="dcard center" role="alert"><p>' + esc(L.netErr) + '</p>' +
    '<button type="button" class="dbtn pri" data-act="retry">' + L.retry + '</button></section>';
}
function skillScoreText(v) {
  if (v && typeof v === 'object') {
    var sc = v.score != null ? v.score : v.correct;
    if (sc != null && v.total != null) return { text: sc + ' / ' + v.total, pct: v.total ? Math.round(sc / v.total * 100) : null };
    if (v.percent != null) return { text: v.percent + '%', pct: +v.percent };
    return { text: '', pct: null };
  }
  if (typeof v === 'number') return { text: String(v), pct: null };
  return { text: String(v == null ? '' : v), pct: null };
}
function renderResult(res, session, lang, fullHref) {
  var L = t(lang);
  var letters = lang === 'en' ? 'ABCDEFGH' : 'أبجدهوزح';
  var byId = {};
  if (session) session.questions.forEach(function (q) { byId[q.id] = q; });
  var skills = res.skill_scores && typeof res.skill_scores === 'object'
    ? Object.keys(res.skill_scores).map(function (k) {
        var s = skillScoreText(res.skill_scores[k]);
        return '<div class="dskill-row"><span>' + esc(k) + '</span><b>' + esc(s.text) + '</b>' +
          (s.pct != null ? '<div class="dprog sm"><i style="width:' + Math.max(0, Math.min(100, s.pct)) + '%"></i></div>' : '') + '</div>';
      }).join('') : '';
  var review = Array.isArray(res.review) && res.review.length
    ? '<h3>' + L.review + '</h3><div class="dreview">' + res.review.map(function (r, i) {
        var q = byId[r.id] || {};
        var mine = session ? session.answers[r.id] : null;
        return '<article class="drev ' + (r.correct ? 'y' : 'n') + '"><b>' + (i + 1) + '. ' +
          (r.correct ? L.right : L.wrong) + '</b>' +
          (q.q ? '<div class="dq">' + esc(q.q) + '</div>' + imgTag(q.img) : '') +
          '<p>' + L.your + ': ' + (mine == null ? L.noAnswer : letters[mine]) +
          ' — ' + L.correct + ': ' + (r.answer == null ? '—' : (letters[r.answer] || esc(r.answer))) + '</p>' +
          (r.explanation ? '<p><b>' + L.explanation + ':</b> ' + esc(r.explanation) + '</p>' : '') +
          '</article>';
      }).join('') + '</div>' : '';
  return '<section class="dcard center"><h2>' + L.result + '</h2>' +
    '<div class="dscore">' + esc(res.score) + ' / ' + esc(res.total) + '</div>' +
    '<p class="dpct">' + esc(res.percent) + '%</p>' +
    (res.level_label ? '<p>' + L.readiness + ': <b>' + esc(res.level_label) + '</b></p>' : '') +
    (res.weakest_skill ? '<p>' + L.weakest + ': <b>' + esc(res.weakest_skill) + '</b></p>' : '') +
    (skills ? '<h3>' + L.sections + '</h3><div class="dskills">' + skills + '</div>' : '') +
    '<p class="dlinks">' + (fullHref ? '<a class="dbtn pri" href="' + esc(fullHref) + '">' + L.full + '</a>' : '') +
    '<a class="dbtn" href="./">' + L.back + '</a></p></section>' + review;
}

/* ---------- تشغيل المتصفح ---------- */
function init() {
  var app = document.getElementById('diag-app');
  if (!app || !global.NSMO) return;
  var student = NSMO.get();
  if (!student || student.consent !== true || !NSMO.LV[student.grade]) {
    location.replace(NSMO.BASE || './'); return;
  }
  var lang = student.lang === 'en' ? 'en' : 'ar';
  var level = NSMO.LV[student.grade];
  var L = t(lang);
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'en' ? 'ltr' : 'rtl';
  document.title = L.title + ' | أكاديمية معافر';
  var fullHref = NSMO.BASE + NSMO.path(student);
  var client = createClient({});
  var session = null, title = '', deadline = null, timerId = null, phase = 'load';
  var STORE = 'mawhiba_diag_answers';

  function timerText() {
    if (!deadline) return '';
    var left = Math.round((deadline - Date.now()) / 1000);
    if (left <= 0) return L.timeUp;
    var m = Math.floor(left / 60), s = left % 60;
    return L.timeLeft + ': ' + m + ':' + (s < 10 ? '0' : '') + s;
  }
  function draw() {
    if (phase === 'quiz') app.innerHTML = renderQuestion(session, lang, title, timerText());
    else if (phase === 'confirm') app.innerHTML = renderConfirm(session, lang);
    window.scrollTo(0, 0);
  }
  function persist() {
    try {
      sessionStorage.setItem(STORE, JSON.stringify({
        level: level, lang: lang,
        ids: session.questions.map(function (q) { return q.id; }),
        answers: session.answers
      }));
    } catch (e) {}
  }
  function restore() {
    try {
      var saved = JSON.parse(sessionStorage.getItem(STORE) || 'null');
      if (saved && saved.level === level && saved.lang === lang &&
          JSON.stringify(saved.ids) === JSON.stringify(session.questions.map(function (q) { return q.id; }))) {
        session.answers = saved.answers || {};
      }
    } catch (e) {}
  }
  function load() {
    phase = 'load';
    app.innerHTML = '<section class="dcard center"><p>' + esc(L.loading) + '</p></section>';
    client.getDiagnostic(level, lang).then(function (data) {
      var d = normalizeDiagnostic(data);
      if (!d.available) { phase = 'unavailable'; app.innerHTML = renderUnavailable(lang, fullHref); return; }
      title = d.title; session = createSession(d.questions); restore();
      if (d.minutes) {
        deadline = Date.now() + d.minutes * 60000;
        timerId = setInterval(function () {
          var el = document.getElementById('dtimer');
          if (el) el.textContent = timerText();
          if (deadline && Date.now() > deadline) { clearInterval(timerId); timerId = null; }
        }, 1000);
      }
      phase = 'quiz'; draw();
    }).catch(function () { phase = 'load-error'; app.innerHTML = renderError(lang); });
  }
  function submit() {
    phase = 'sending';
    app.innerHTML = '<section class="dcard center"><p>' + esc(L.sending) + '</p></section>';
    var payload = buildSubmitPayload(student, level, lang, session.payloadAnswers());
    client.submitDiagnostic(payload).then(function (res) {
      phase = 'result';
      if (timerId) clearInterval(timerId);
      try { sessionStorage.removeItem(STORE); } catch (e) {}
      app.innerHTML = renderResult(res || {}, session, lang, fullHref);
      window.scrollTo(0, 0);
    }).catch(function () {
      phase = 'submit-error';           // الإجابات باقية في session + sessionStorage
      app.innerHTML = renderError(lang) +
        '<p class="center"><button type="button" class="dbtn" data-act="back-quiz">' + L.confirmNo + '</button></p>';
    });
  }
  app.addEventListener('click', function (ev) {
    var b = ev.target.closest ? ev.target.closest('button') : null;
    if (!b || b.disabled) return;
    if (b.hasAttribute('data-opt')) {
      session.answer(session.questions[session.cur].id, +b.getAttribute('data-opt'));
      persist(); draw(); return;
    }
    if (b.hasAttribute('data-sec')) {
      session.go(session.sections[+b.getAttribute('data-sec')].idx[0]); draw(); return;
    }
    var act = b.getAttribute('data-act');
    if (act === 'prev') { session.prev(); draw(); }
    else if (act === 'next') { session.next(); draw(); }
    else if (act === 'submit') { phase = 'confirm'; draw(); }
    else if (act === 'cancel' || act === 'back-quiz') { phase = 'quiz'; draw(); }
    else if (act === 'confirm') submit();
    else if (act === 'retry') { if (phase === 'submit-error') submit(); else load(); }
  });
  load();
}

var api = {
  SB_BASE: SB_BASE, SHORT_N: SHORT_N, T: T, esc: esc,
  createClient: createClient, normalizeDiagnostic: normalizeDiagnostic,
  sectionsOf: sectionsOf, createSession: createSession,
  buildSubmitPayload: buildSubmitPayload, renderQuestion: renderQuestion,
  renderConfirm: renderConfirm, renderUnavailable: renderUnavailable,
  renderError: renderError, renderResult: renderResult
};
global.MawhibaDiag = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof document !== 'undefined' && document.getElementById && document.getElementById('diag-app')) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
}
})(typeof window !== 'undefined' ? window : globalThis);
