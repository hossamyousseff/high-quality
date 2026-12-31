/**
 * High Quality Volleyball Academy — attendance website (Google Apps Script backend)
 * Data lives in the Google Sheet this script is attached to.
 */

const ACADEMY_NAME = 'High Quality';
// The public website address (QR codes point here)
const SITE_URL = 'https://highquality-volleyball.vercel.app/';
const TZ = 'Africa/Cairo';
const TOKEN_DAYS = 60;

const SHEETS = {
  Players: ['id', 'password_hash', 'salt', 'name', 'birthdate', 'position', 'jersey', 'height',
    'phone', 'parent_phone', 'group', 'join_date', 'paid_until', 'photo', 'notes', 'active', 'created_at', 'status', 'branch', 'balance', 'password'],
  Attendance: ['timestamp', 'date', 'player_id', 'player_name', 'by', 'paid', 'charged'],
  Payments: ['timestamp', 'date', 'player_id', 'player_name', 'branch', 'package', 'sessions', 'amount', 'by', 'method'],
  Admins: ['username', 'password_hash', 'salt', 'name', 'created_at', 'phone', 'status', 'accounts']
};

// Session packages (EGP) per branch. Each check-in uses one session from the player's balance.
// "branches" = where the package is sold.
const PACKAGES = [
  { key: 'v1', sessions: 1, price: 185, label: 'تمرينة', branches: ['مصر الجديدة', 'المنيل'] },
  { key: 'v4', sessions: 4, price: 600, label: '4 تمرينات', branches: ['مصر الجديدة', 'المنيل'] },
  { key: 'v8', sessions: 8, price: 1150, label: '8 تمرينات', branches: ['مصر الجديدة', 'المنيل'] },
  { key: 'p1', sessions: 1, price: 250, label: 'برنامج فيتنس + فولي (حصة)', branches: ['مصر الجديدة', 'المنيل'] },
  { key: 'p8', sessions: 8, price: 1650, label: 'برنامج فيتنس + فولي (8 حصص)', branches: ['مصر الجديدة', 'المنيل'] },
  { key: 'n1', sessions: 1, price: 200, label: 'تمرينة', branches: ['مدينة نصر'] }
];

/** Packages a player can buy: those of their branch (all of them if no branch is set). */
// how a package was paid
const PAY_METHODS = { cash: 'كاش', instapay: 'انستا باي', wallet: 'محفظة' };

function packagesFor_(branch) {
  return PACKAGES.filter(function (k) { return !branch || k.branches.indexOf(branch) >= 0; });
}

const BRANCHES = ['مصر الجديدة', 'المنيل', 'مدينة نصر'];

const PLAYER_FIELDS = ['branch', 'name', 'birthdate', 'position', 'jersey', 'height', 'phone', 'parent_phone',
  'group', 'join_date', 'paid_until', 'notes'];

/* ---------------- web entry ---------------- */

/** Run once from the editor (▶ Run → setup) to create the sheets and grant permissions. */
/** Hours after a scan before the session is taken from the player's balance. */
const CHARGE_AFTER_HOURS = 4;

function setup() {
  ensureSheets_();
  secret_();
  settle_(null, false);
  // run the 4-hour deduction every hour even when nobody opens the site
  ScriptApp.getProjectTriggers().forEach(function (tr) {
    if (tr.getHandlerFunction() === 'settleCharges') ScriptApp.deleteTrigger(tr);
  });
  ScriptApp.newTrigger('settleCharges').timeBased().everyHours(1).create();
  const form = ensureForm_();
  Logger.log('Data sheet: ' + ss_().getUrl());
  Logger.log('Registration form: ' + form.getPublishedUrl());
}

/* ---------------- Google Form registration ---------------- */

// Form question title → Players column
const FORM_MAP = {
  'الفرع': 'branch',
  'الاسم بالكامل': 'name',
  'تاريخ الميلاد': 'birthdate',
  'المركز': 'position',
  'رقم القميص المفضل': 'jersey',
  'الطول (سم)': 'height',
  'رقم موبايل اللعيب (واتساب)': 'phone',
  'رقم موبايل ولي الأمر': 'parent_phone',
  'المجموعة / السن': 'group',
  'ملاحظات (إصابات، أمراض، أي حاجة نعرفها)': 'notes'
};
const FORM_POSITIONS = ['ضارب (Outside)', 'معد (Setter)', 'بلوكر (Middle)', 'ضارب مقابل (Opposite)', 'ليبرو (Libero)', 'لسه بيتحدد'];

// The "High Quality" Google Form the user already created (Drive → Forms)
const EXISTING_FORM_ID = '1_Z_2SlLmBB_7Sv0huyQJoObiLt5DfouHej8XmmsiaiE';

// Recognise a question by words in its title, so questions the user wrote themselves map too
function fieldForTitle_(title) {
  const t = String(title || '');
  if (FORM_MAP[t]) return FORM_MAP[t];
  if (/فرع|branch/i.test(t)) return 'branch';
  if (/ولي|والد|الأب|الام|الأم|parent/i.test(t)) return 'parent_phone';
  if (/موبايل|تليفون|هاتف|واتس|رقم ت|phone/i.test(t)) return 'phone';
  if (/ميلاد|birth/i.test(t)) return 'birthdate';
  if (/مركز|position/i.test(t)) return 'position';
  if (/قميص|jersey/i.test(t)) return 'jersey';
  if (/طول|height/i.test(t)) return 'height';
  if (/مجموع|السن|group/i.test(t)) return 'group';
  if (/ملاحظ|إصاب|اصاب|notes/i.test(t)) return 'notes';
  if (/اسم|name/i.test(t)) return 'name';
  return '';
}

function ensureForm_() {
  const props = PropertiesService.getScriptProperties();
  let form = null;
  [props.getProperty('FORM_ID'), EXISTING_FORM_ID].some(function (id) {
    if (!id) return false;
    try { form = FormApp.openById(id); return true; } catch (e) { return false; }
  });
  if (!form) form = FormApp.create('High Quality');

  form.setTitle('High Quality — تسجيل لعيب جديد')
    .setDescription('أكاديمية High Quality للكرة الطائرة 🏐\nاملا بياناتك، وإدارة الأكاديمية هتبعتلك الـ ID وكلمة السر على واتساب.')
    .setConfirmationMessage('اتسجلت ✅ إدارة الأكاديمية هتبعتلك الـ ID وكلمة السر على واتساب قريب.\nموقع الأكاديمية: ' + SITE_URL)
    .setAllowResponseEdits(false)
    .setShowLinkToRespondAgain(false);

  // add only the questions the form doesn't already have
  const have = {};
  form.getItems().forEach(function (it) { const f = fieldForTitle_(it.getTitle()); if (f) have[f] = true; });
  const phoneRule = FormApp.createTextValidation().setHelpText('اكتب رقم موبايل صحيح (11 رقم)')
    .requireTextMatchesPattern('^\\+?[0-9 ]{10,15}$').build();
  if (!have.branch) {
    const b = form.addMultipleChoiceItem().setTitle('الفرع').setChoiceValues(BRANCHES).setRequired(true);
    form.moveItem(b.getIndex(), 0);
  }
  if (!have.name) form.addTextItem().setTitle('الاسم بالكامل').setRequired(true);
  if (!have.birthdate) form.addDateItem().setTitle('تاريخ الميلاد').setRequired(true);
  if (!have.position) form.addMultipleChoiceItem().setTitle('المركز').setChoiceValues(FORM_POSITIONS).setRequired(true);
  if (!have.jersey) form.addTextItem().setTitle('رقم القميص المفضل');
  if (!have.height) form.addTextItem().setTitle('الطول (سم)');
  if (!have.phone) form.addTextItem().setTitle('رقم موبايل اللعيب (واتساب)').setValidation(phoneRule);
  if (!have.parent_phone) form.addTextItem().setTitle('رقم موبايل ولي الأمر').setRequired(true).setValidation(phoneRule);
  if (!have.group) form.addTextItem().setTitle('المجموعة / السن').setHelpText('مثال: تحت 14');
  if (!have.notes) form.addParagraphTextItem().setTitle('ملاحظات (إصابات، أمراض، أي حاجة نعرفها)');

  // exactly one submit trigger
  ScriptApp.getProjectTriggers().forEach(function (tr) {
    if (tr.getHandlerFunction() === 'onPlayerForm') ScriptApp.deleteTrigger(tr);
  });
  ScriptApp.newTrigger('onPlayerForm').forForm(form).onFormSubmit().create();
  props.setProperty('FORM_ID', form.getId());
  return form;
}

/** Trigger: every form submission becomes a new player marked "new" on the website */
function onPlayerForm(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    ensureSheets_();
    const data = {};
    e.response.getItemResponses().forEach(function (ir) {
      const field = fieldForTitle_(ir.getItem().getTitle());
      if (field && !data[field]) data[field] = ir.getResponse();
    });
    createPlayerRow_(data, 'new');
  } finally {
    lock.releaseLock();
  }
}

function createPlayerRow_(p, status) {
  const name = clean_(p.name);
  if (!name) throw new Error('اسم اللعيب مطلوب');
  const t = table_('Players');
  const id = nextId_(t.rows);
  const password = clean_(p.password) || randomPassword_();
  if (password.length < 4) throw new Error('كلمة السر لازم تبقى 4 حروف على الأقل');
  const salt = Utilities.getUuid();
  const row = { id: id, password_hash: hash_(password, salt), salt: salt, password: password, active: 'yes', created_at: now_(), status: status || '' };
  PLAYER_FIELDS.forEach(function (f) { row[f] = clean_(p[f]); });
  if (!row.join_date) row.join_date = today_();
  row.photo = checkPhoto_(p.photo);
  append_('Players', row);
  return { id: id, password: password, name: name };
}

function doGet() {
  return json_({ ok: true, data: { academy: ACADEMY_NAME, site: SITE_URL } });
}

/** The website calls: POST {action, token, payload} as text/plain JSON */
function doPost(e) {
  let req = {};
  try { req = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) { req = {}; }
  return json_(api(req.action, req.token, req.payload));
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/** Single entry point for every request */
function api(action, token, payload) {
  const def = ACTIONS[action];
  if (!def) return { ok: false, error: 'طلب غير معروف' };
  let lock = null;
  try {
    ensureSheets_();
    if (def.write) {
      lock = LockService.getScriptLock();
      lock.waitLock(20000);
    }
    if (!lock && hasDueCharges_()) { lock = LockService.getScriptLock(); lock.waitLock(20000); }
    settle_(null, false);
    const ctx = def.role ? auth_(token, def.role) : null;
    const data = def.fn(payload || {}, ctx);
    return { ok: true, data: data };
  } catch (e) {
    return { ok: false, error: (e && e.message) ? e.message : String(e) };
  } finally {
    if (lock) lock.releaseLock();
  }
}

/* ---------------- actions ---------------- */

const ACTIONS = {
  info: {
    fn: function () {
      return { academy: ACADEMY_NAME, hasAdmin: table_('Admins').rows.length > 0, appUrl: appUrl_(), packages: PACKAGES, formUrl: formUrl_() };
    }
  },

  setupAdmin: {
    write: true,
    fn: function (p) {
      if (table_('Admins').rows.length > 0) throw new Error('حساب المدير موجود بالفعل');
      const username = clean_(p.username);
      if (!username || !p.password || String(p.password).length < 6) throw new Error('اكتب اسم مستخدم وكلمة سر 6 حروف على الأقل');
      const salt = Utilities.getUuid();
      const hash = hash_(p.password, salt);
      append_('Admins', { username: username, password_hash: hash, salt: salt, name: clean_(p.name) || username, created_at: now_() });
      return session_('admin', username, hash, { username: username, name: clean_(p.name) || username, owner: true });
    }
  },

  login: {
    fn: function (p) {
      const login = clean_(p.id);
      const pw = String(p.password || '');
      if (!login || !pw) throw new Error('اكتب الـ ID وكلمة السر');
      const admin = findAdmin_(login);
      if (admin && hash_(pw, admin.salt) === admin.password_hash) {
        if (admin.status === 'pending') throw new Error('طلبك لسه مستني موافقة مدير الأكاديمية ⏳');
        if (admin.status === 'rejected') throw new Error('طلب الحساب ده اترفض. كلم إدارة الأكاديمية');
        return session_('admin', admin.username, admin.password_hash, adminUser_(admin));
      }
      const player = findPlayer_(table_('Players'), login);
      if (player && hash_(pw, player.salt) === player.password_hash) {
        if (player.active === 'no') throw new Error('الحساب موقوف، كلم إدارة الأكاديمية');
        return session_('player', player.id, player.password_hash, { id: player.id, name: player.name });
      }
      throw new Error('الـ ID أو كلمة السر غلط');
    }
  },

  me: {
    role: 'any',
    fn: function (p, ctx) {
      return ctx.role === 'admin'
        ? { role: 'admin', user: adminUser_(ctx.user) }
        : { role: 'player', user: { id: ctx.user.id, name: ctx.user.name } };
    }
  },

  /* ----- player ----- */
  myProfile: {
    role: 'player',
    fn: function (p, ctx) { return playerDetail_(ctx.user.id); }
  },

  /* ----- admin ----- */
  listPlayers: {
    role: 'admin',
    fn: function () {
      const stats = attendanceStats_();
      const today = today_();
      return table_('Players').rows.map(function (r) {
        const v = publicPlayer_(r, stats, today);
        delete v.photo;
        v.has_photo = !!r.photo;
        return v;
      }).sort(function (a, b) { return a.id < b.id ? -1 : 1; });
    }
  },

  playerDetail: {
    role: 'admin',
    fn: function (p, ctx) {
      const v = playerDetail_(p.id);
      // the player's login password, only for coaches allowed to see accounts
      if (canAccounts_(ctx.user)) {
        const row = findPlayer_(table_('Players'), p.id);
        v.password = (row && row.password) || '';
        v.can_see_password = true;
      }
      return v;
    }
  },

  createPlayer: {
    role: 'admin', write: true,
    fn: function (p) { return createPlayerRow_(p, ''); }
  },

  formInfo: {
    role: 'admin',
    fn: function () {
      return { url: formUrl_() };
    }
  },

  updatePlayer: {
    role: 'admin', write: true,
    fn: function (p) {
      const t = table_('Players');
      const row = findPlayer_(t, p.id);
      if (!row) throw new Error('اللعيب مش موجود');
      PLAYER_FIELDS.forEach(function (f) { if (p[f] !== undefined) row[f] = clean_(p[f]); });
      if (!row.name) throw new Error('اسم اللعيب مطلوب');
      if (p.photo !== undefined) row.photo = checkPhoto_(p.photo);
      update_(t, row);
      return { id: row.id };
    }
  },

  resetPassword: {
    role: 'admin', write: true,
    fn: function (p) {
      const t = table_('Players');
      const row = findPlayer_(t, p.id);
      if (!row) throw new Error('اللعيب مش موجود');
      const password = clean_(p.password) || randomPassword_();
      row.salt = Utilities.getUuid();
      row.password_hash = hash_(password, row.salt);
      row.password = password; // shown to coaches with accounts access
      row.status = ''; // credentials sent → no longer "new"
      update_(t, row);
      return { id: row.id, name: row.name, password: password, phone: row.phone || row.parent_phone };
    }
  },

  setActive: {
    role: 'admin', write: true,
    fn: function (p) {
      const t = table_('Players');
      const row = findPlayer_(t, p.id);
      if (!row) throw new Error('اللعيب مش موجود');
      row.active = p.active ? 'yes' : 'no';
      update_(t, row);
      return { id: row.id, active: row.active };
    }
  },

  addPackage: {
    role: 'admin', write: true,
    fn: function (p, ctx) {
      const t = table_('Players');
      const row = findPlayer_(t, p.id);
      if (!row) throw new Error('اللعيب مش موجود');
      const pkg = packagesFor_(row.branch).filter(function (k) { return k.key === p.key; })[0];
      if (!pkg) throw new Error('الباقة دي مش موجودة في فرع اللعيب');
      if (!PAY_METHODS[p.method]) throw new Error('اختار طريقة الدفع: كاش أو انستا باي أو محفظة');
      append_('Payments', { timestamp: now_(), date: today_(), player_id: row.id, player_name: row.name, branch: row.branch,
        package: pkg.label, sessions: pkg.sessions, amount: pkg.price, by: ctx.user.username, method: p.method });
      row.balance = String(balance_(row) + pkg.sessions);
      update_(t, row);
      // sessions he already attended without paying get covered first (oldest first);
      // they are taken from the balance by settle_ (old ones right away, today's after 4 hours)
      const at = table_('Attendance');
      let covered = 0;
      at.rows.filter(function (x) { return x.player_id === row.id && x.paid !== 'yes'; })
        .sort(function (x, y) { return x.timestamp < y.timestamp ? -1 : 1; })
        .forEach(function (x) { if (available_(row) > 0) { x.paid = 'yes'; x.charged = ''; update_(at, x); covered++; } });
      settle_(row.id, false);
      const today = today_();
      const todayRow = at.rows.filter(function (x) { return x.player_id === row.id && x.date === today; })[0];
      return { id: row.id, balance: balance_(row), covered: covered, amount: pkg.price, label: pkg.label,
        paid_now: !!(todayRow && todayRow.paid === 'yes'), charge_at: todayRow ? chargeAt_(todayRow) : '' };
    }
  },

  checkin: {
    role: 'admin', write: true,
    fn: function (p, ctx) {
      const id = extractId_(p.id);
      const row = findPlayer_(table_('Players'), id);
      if (!row) throw new Error('الكود ده مش مسجل لأي لعيب: ' + id);
      const today = today_();
      const att = table_('Attendance').rows.filter(function (a) { return a.player_id === row.id; });
      const already = att.some(function (a) { return a.date === today; });
      const previous = att.filter(function (a) { return a.date !== today; })
        .map(function (a) { return a.timestamp; }).sort();
      let status = 'ok';
      if (row.active === 'no') status = 'inactive';
      else if (already) status = 'duplicate';
      else {
        // the session is reserved now and taken from the balance CHARGE_AFTER_HOURS later (settle_)
        const paid = available_(row) > 0;
        append_('Attendance', { timestamp: now_(), date: today, player_id: row.id, player_name: row.name, by: ctx.user.username,
          paid: paid ? 'yes' : 'no', charged: '' });
      }
      const todayRow = table_('Attendance').rows.filter(function (a) { return a.player_id === row.id && a.date === today; })[0];
      const count = att.length + (status === 'ok' ? 1 : 0);
      const v = publicPlayer_(row, null, today);
      v.count = count;
      v.last_before = previous.length ? previous[previous.length - 1] : '';
      v.month_count = att.filter(function (a) { return a.date.slice(0, 7) === today.slice(0, 7); }).length + (status === 'ok' ? 1 : 0);
      return { status: status, player: v, paid_now: !!(todayRow && todayRow.paid === 'yes'),
        charged: !!(todayRow && todayRow.charged === 'yes'), charge_at: todayRow ? chargeAt_(todayRow) : '',
        time: Utilities.formatDate(new Date(), TZ, 'HH:mm') };
    }
  },

  // Take the reserved session(s) from a player's balance now instead of waiting 4 hours.
  chargeNow: {
    role: 'admin', write: true,
    fn: function (p, ctx) {
      accountsOnly_(ctx);
      const row = findPlayer_(table_('Players'), p.id);
      if (!row) throw new Error('اللعيب مش موجود');
      const n = settle_(row.id, true);
      if (!n) throw new Error('مفيش حصة مستنية الخصم للعيب ده');
      return { id: row.id, charged: n, balance: balance_(row) };
    }
  },

  // Take every reserved session of a day (optionally one branch) now.
  chargeDayNow: {
    role: 'admin', write: true,
    fn: function (p, ctx) {
      accountsOnly_(ctx);
      const date = /^\d{4}-\d{2}-\d{2}$/.test(p.date || '') ? p.date : today_();
      const players = table_('Players').rows;
      let n = 0;
      players.forEach(function (r) {
        if (p.branch && r.branch !== p.branch) return;
        n += settle_(r.id, true, date);
      });
      return { charged: n };
    }
  },

  // End-of-day money view: who attended, what they paid that day, and whether the session was taken.
  accountsReport: {
    role: 'admin',
    fn: function (p, ctx) {
      accountsOnly_(ctx);
      const date = /^\d{4}-\d{2}-\d{2}$/.test(p.date || '') ? p.date : today_();
      const players = table_('Players').rows;
      const byId = {};
      players.forEach(function (r) { byId[r.id] = r; });
      const inBranch = function (id) { return !p.branch || (byId[id] && byId[id].branch === p.branch); };
      const pays = table_('Payments').rows.filter(function (x) { return x.date === date && inBranch(x.player_id); });
      const paidBy = {};
      pays.forEach(function (x) {
        (paidBy[x.player_id] = paidBy[x.player_id] || []).push({ label: x.package, amount: Number(x.amount) || 0, time: x.timestamp.slice(11, 16), by: x.by, method: x.method || '' });
      });
      const seen = {};
      const rows = [];
      table_('Attendance').rows.forEach(function (a) {
        if (a.date !== date || seen[a.player_id] || !inBranch(a.player_id)) return;
        seen[a.player_id] = true;
        const r = byId[a.player_id] || {};
        rows.push({ id: a.player_id, name: a.player_name, branch: r.branch || '', time: a.timestamp.slice(11, 16),
          paid: a.paid === 'yes', charged: a.charged === 'yes', charge_at: chargeAt_(a), balance: balance_(r),
          payments: paidBy[a.player_id] || [] });
      });
      // paid that day without attending
      const others = Object.keys(paidBy).filter(function (id) { return !seen[id]; }).map(function (id) {
        const r = byId[id] || {};
        return { id: id, name: r.name || id, branch: r.branch || '', balance: balance_(r), payments: paidBy[id] };
      });
      const income = pays.reduce(function (s, x) { return s + (Number(x.amount) || 0); }, 0);
      const byMethod = {};
      pays.forEach(function (x) { const m = x.method || 'unknown'; byMethod[m] = (byMethod[m] || 0) + (Number(x.amount) || 0); });
      return { date: date, attended: rows, paid_only: others, income: income, payments: pays.length, by_method: byMethod };
    }
  },

  todayReport: {
    role: 'admin',
    fn: function (p, ctx) {
      const date = /^\d{4}-\d{2}-\d{2}$/.test(p.date || '') ? p.date : today_();
      const att = table_('Attendance').rows.filter(function (a) { return a.date === date; });
      const seen = {};
      const present = [];
      att.forEach(function (a) {
        if (seen[a.player_id]) return;
        seen[a.player_id] = true;
        present.push({ id: a.player_id, name: a.player_name, time: a.timestamp.slice(11, 16),
          paid: a.paid === 'yes', charged: a.charged === 'yes', charge_at: chargeAt_(a) });
      });
      const branchOf = {};
      const players = table_('Players').rows;
      players.forEach(function (r) { branchOf[r.id] = r.branch; });
      const inBranch = function (id) { return !p.branch || branchOf[id] === p.branch; };
      const absent = players
        .filter(function (r) { return r.active !== 'no' && !seen[r.id] && inBranch(r.id); })
        .map(function (r) { return { id: r.id, name: r.name, position: r.position, group: r.group, branch: r.branch }; });
      present.splice(0, present.length, ...present.filter(function (x) { return inBranch(x.id); }));
      const pays = table_('Payments').rows.filter(function (x) { return x.date === date && (!p.branch || x.branch === p.branch); });
      const income = pays.reduce(function (sum, x) { return sum + (Number(x.amount) || 0); }, 0);
      if (!canAccounts_(ctx.user)) return { date: date, present: present, absent: absent };
      return { date: date, present: present, absent: absent, income: income, payments: pays.length };
    }
  },

  absences: {
    role: 'admin',
    fn: function (p) {
      const days = Math.max(1, Number(p.days) || 7);
      const today = today_();
      const stats = attendanceStats_();
      const list = [];
      table_('Players').rows.forEach(function (r) {
        if (r.active === 'no') return;
        if (p.branch && r.branch !== p.branch) return;
        const s = stats[r.id];
        const ref = s ? s.last.slice(0, 10) : (r.join_date || r.created_at.slice(0, 10));
        const gap = daysBetween_(ref, today);
        if (gap >= days) {
          list.push({ id: r.id, name: r.name, position: r.position, parent_phone: r.parent_phone, phone: r.phone,
            last: s ? s.last : '', days: gap, never: !s });
        }
      });
      return list.sort(function (a, b) { return b.days - a.days; });
    }
  },

  listAdmins: {
    role: 'admin',
    fn: function (p, ctx) {
      ownerOnly_(ctx);
      return table_('Admins').rows.filter(function (r) { return r.status !== 'pending' && r.status !== 'rejected'; })
        .map(function (r) { return { username: r.username, name: r.name, owner: isOwner_(r), accounts: canAccounts_(r) }; });
    }
  },

  setAdminAccess: {
    role: 'admin', write: true,
    fn: function (p, ctx) {
      ownerOnly_(ctx);
      const t = table_('Admins');
      const row = findAdmin_(p.username);
      if (!row) throw new Error('المدرب ده مش موجود');
      if (isOwner_(row)) throw new Error('صاحب الأكاديمية بيشوف الحسابات دايماً');
      row.accounts = p.accounts ? 'yes' : 'no';
      update_(t, row);
      return { username: row.username, accounts: row.accounts === 'yes' };
    }
  },

  addAdmin: {
    role: 'admin', write: true,
    fn: function (p, ctx) {
      ownerOnly_(ctx);
      const username = clean_(p.username);
      if (!username || !p.password || String(p.password).length < 6) throw new Error('اكتب اسم مستخدم وكلمة سر 6 حروف على الأقل');
      if (findAdmin_(username)) throw new Error('اسم المستخدم ده موجود');
      if (/^HQ-\d+$/i.test(username)) throw new Error('اسم المستخدم ماينفعش يبدأ بـ HQ-');
      const salt = Utilities.getUuid();
      append_('Admins', { username: username, password_hash: hash_(p.password, salt), salt: salt, name: clean_(p.name) || username, created_at: now_(),
        status: 'active', accounts: p.accounts ? 'yes' : 'no' });
      return { username: username };
    }
  },

  changeMyPassword: {
    role: 'admin', write: true,
    fn: function (p, ctx) {
      if (hash_(String(p.old || ''), ctx.user.salt) !== ctx.user.password_hash) throw new Error('كلمة السر الحالية غلط');
      if (!p.password || String(p.password).length < 6) throw new Error('كلمة السر الجديدة 6 حروف على الأقل');
      const t = table_('Admins');
      const row = t.rows.filter(function (r) { return r.username === ctx.user.username; })[0];
      row.salt = Utilities.getUuid();
      row.password_hash = hash_(p.password, row.salt);
      update_(t, row);
      return session_('admin', row.username, row.password_hash, adminUser_(row));
    }
  }
};

/* ---------------- domain helpers ---------------- */

function playerDetail_(id) {
  const row = findPlayer_(table_('Players'), id);
  if (!row) throw new Error('اللعيب مش موجود');
  const today = today_();
  const att = table_('Attendance').rows.filter(function (a) { return a.player_id === row.id; })
    .map(function (a) { return { t: a.timestamp, paid: a.paid === 'yes', charged: a.charged === 'yes', charge_at: chargeAt_(a) }; })
    .sort(function (a, b) { return a.t < b.t ? 1 : -1; });
  const v = publicPlayer_(row, null, today);
  v.attendance = att;
  v.count = att.length;
  v.unpaid_count = att.filter(function (a) { return !a.paid; }).length;
  v.pending = att.filter(function (a) { return a.paid && !a.charged; }).map(function (a) { return a.charge_at; });
  v.month_count = att.filter(function (a) { return a.t.slice(0, 7) === today.slice(0, 7); }).length;
  v.last = att.length ? att[0].t : '';
  v.qr = appUrl_() + '?p=' + encodeURIComponent(row.id);
  v.payments = table_('Payments').rows.filter(function (x) { return x.player_id === row.id; })
    .map(function (x) { return { t: x.timestamp, label: x.package, amount: Number(x.amount) || 0, method: x.method || '' }; })
    .sort(function (a, b) { return a.t < b.t ? 1 : -1; });
  return v;
}

function publicPlayer_(r, stats, today) {
  const v = {};
  ['id'].concat(PLAYER_FIELDS).concat(['photo', 'active', 'status']).forEach(function (f) { v[f] = r[f] || ''; });
  v.active = r.active !== 'no';
  v.balance = balance_(r);
  v.sub_status = v.balance > 0 ? 'paid' : 'none';
  if (stats) {
    const s = stats[r.id];
    v.count = s ? s.count : 0;
    v.last = s ? s.last : '';
  }
  return v;
}

/** Sessions reserved by a scan but not yet taken from the balance. */
function pendingOf_(playerId) {
  return table_('Attendance').rows.filter(function (a) { return a.player_id === playerId && a.paid === 'yes' && a.charged !== 'yes'; }).length;
}
/** Balance a new scan can use: the balance minus sessions already reserved. */
function available_(r) { return balance_(r) - pendingOf_(r.id); }

/** "HH:mm" when a scan's session gets taken from the balance. */
function chargeAt_(a) {
  if (a.charged === 'yes' || a.paid !== 'yes') return '';
  const d = tsDate_(a.timestamp);
  return d ? Utilities.formatDate(new Date(d.getTime() + CHARGE_AFTER_HOURS * 36e5), TZ, 'HH:mm') : '';
}
function tsDate_(ts) {
  const m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})/.exec(ts || '');
  if (!m) return null;
  // timestamps are Cairo time; build the instant through an ISO string with Cairo's offset
  const off = Utilities.formatDate(new Date(), TZ, 'XXX');
  return new Date(m[1] + '-' + m[2] + '-' + m[3] + 'T' + m[4] + ':' + m[5] + ':00' + off);
}
function dueCutoff_() { return Utilities.formatDate(new Date(Date.now() - CHARGE_AFTER_HOURS * 36e5), TZ, 'yyyy-MM-dd HH:mm'); }

function hasDueCharges_() {
  const cut = dueCutoff_();
  return table_('Attendance').rows.some(function (a) { return a.paid === 'yes' && a.charged !== 'yes' && a.timestamp <= cut; });
}

/**
 * Take reserved sessions from balances: those scanned 4+ hours ago, or all of them when force is true.
 * Limited to one player and/or one date when given. Returns how many sessions were taken.
 */
function settle_(playerId, force, date) {
  const props = PropertiesService.getScriptProperties();
  const at = table_('Attendance');
  if (props.getProperty('CHARGE_V2') !== 'yes') {
    // before this version the session was taken at scan time: mark those as already taken
    at.rows.forEach(function (a) { if (a.paid === 'yes' && a.charged !== 'yes') { a.charged = 'yes'; update_(at, a); } });
    props.setProperty('CHARGE_V2', 'yes');
  }
  const cut = dueCutoff_();
  const pt = table_('Players');
  let n = 0;
  at.rows.forEach(function (a) {
    if (a.paid !== 'yes' || a.charged === 'yes') return;
    if (playerId && a.player_id !== playerId) return;
    if (date && a.date !== date) return;
    if (!force && a.timestamp > cut) return;
    const r = findPlayer_(pt, a.player_id);
    if (r) { r.balance = String(Math.max(0, balance_(r) - 1)); update_(pt, r); }
    a.charged = 'yes';
    update_(at, a);
    n++;
  });
  return n;
}

/** Hourly trigger (made by setup): take sessions scanned 4+ hours ago. */
function settleCharges() {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { ensureSheets_(); settle_(null, false); } finally { lock.releaseLock(); }
}

function balance_(r) { return Math.max(0, parseInt(r.balance, 10) || 0); }

function attendanceStats_() {
  const stats = {};
  table_('Attendance').rows.forEach(function (a) {
    const s = stats[a.player_id] || (stats[a.player_id] = { count: 0, last: '' });
    s.count++;
    if (a.timestamp > s.last) s.last = a.timestamp;
  });
  return stats;
}

function nextId_(rows) {
  let max = 0;
  rows.forEach(function (r) {
    const m = /^HQ-(\d+)$/.exec(r.id);
    if (m) max = Math.max(max, Number(m[1]));
  });
  return 'HQ-' + ('000' + (max + 1)).slice(-4);
}

function extractId_(raw) {
  let s = String(raw || '').trim();
  const m = /[?&]p=([^&#]+)/.exec(s);
  if (m) s = decodeURIComponent(m[1]);
  s = s.toUpperCase().replace(/\s+/g, '');
  if (/^\d+$/.test(s)) s = 'HQ-' + ('000' + s).slice(-4);
  return s;
}

function findPlayer_(t, id) {
  const key = extractId_(id);
  return t.rows.filter(function (r) { return r.id === key; })[0] || null;
}

/** The owner is the first account ever created; only they approve new coaches. */
function isOwner_(admin) {
  const first = table_('Admins').rows[0];
  return !!(admin && first && first.username === admin.username);
}
function adminUser_(a) { return { username: a.username, name: a.name, owner: isOwner_(a), accounts: canAccounts_(a) }; }
/** Who may see money and deduct sessions: the owner, and coaches given the "accounts" permission. */
function canAccounts_(a) { return isOwner_(a) || a.accounts === 'yes'; }
function accountsOnly_(ctx) { if (!canAccounts_(ctx.user)) throw new Error('مش مسموح لك تشوف الحسابات'); }
function ownerOnly_(ctx) { if (!isOwner_(ctx.user)) throw new Error('الصلاحية دي لصاحب الأكاديمية بس'); }

function formUrl_() {
  const id = PropertiesService.getScriptProperties().getProperty('FORM_ID');
  if (!id) return '';
  try { return FormApp.openById(id).getPublishedUrl(); } catch (e) { return ''; }
}

function findAdmin_(username) {
  const u = String(username || '').toLowerCase();
  return table_('Admins').rows.filter(function (r) { return r.username.toLowerCase() === u; })[0] || null;
}

function checkPhoto_(photo) {
  if (!photo) return '';
  photo = String(photo);
  if (!/^data:image\/(jpeg|png|webp);base64,/.test(photo)) throw new Error('صيغة الصورة مش مدعومة');
  if (photo.length > 45000) throw new Error('الصورة كبيرة، جرب صورة تانية');
  return photo;
}

function randomPassword_() {
  let s = '';
  for (let i = 0; i < 6; i++) s += Math.floor(Math.random() * 10);
  return s;
}

/* ---------------- auth ---------------- */

function hash_(password, salt) {
  let h = salt + ':' + password;
  for (let i = 0; i < 200; i++) {
    h = hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, h, Utilities.Charset.UTF_8));
  }
  return h;
}

function hex_(bytes) {
  return bytes.map(function (b) { return ('0' + ((b + 256) % 256).toString(16)).slice(-2); }).join('');
}

function secret_() {
  const props = PropertiesService.getScriptProperties();
  let s = props.getProperty('TOKEN_SECRET');
  if (!s) {
    s = Utilities.getUuid() + Utilities.getUuid();
    props.setProperty('TOKEN_SECRET', s);
  }
  return s;
}

function sign_(s) {
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(s, secret_()));
}

function session_(role, id, hash, user) {
  const payload = JSON.stringify({ r: role, u: id, v: hash.slice(0, 12), e: Date.now() + TOKEN_DAYS * 864e5 });
  const b = Utilities.base64EncodeWebSafe(payload, Utilities.Charset.UTF_8);
  return { token: b + '.' + sign_(b), role: role, user: user };
}

function auth_(token, role) {
  const fail = new Error('AUTH: سجل دخول تاني');
  const parts = String(token || '').split('.');
  if (parts.length !== 2 || sign_(parts[0]) !== parts[1]) throw fail;
  let p;
  try {
    p = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(parts[0], Utilities.Charset.UTF_8)).getDataAsString('UTF-8'));
  } catch (e) { throw fail; }
  if (!p || p.e < Date.now()) throw fail;
  if (role !== 'any' && p.r !== role) throw new Error('مش مسموح لك بالصفحة دي');
  let user = null;
  if (p.r === 'admin') {
    user = findAdmin_(p.u);
    if (user && (user.status === 'pending' || user.status === 'rejected')) throw fail;
  }
  else if (p.r === 'player') {
    user = findPlayer_(table_('Players'), p.u);
    if (user && user.active === 'no') throw new Error('AUTH: الحساب موقوف');
  }
  if (!user || user.password_hash.slice(0, 12) !== p.v) throw fail;
  return { role: p.r, user: user };
}

/* ---------------- sheet helpers ---------------- */

/** The data spreadsheet: the bound one, or one this script creates and remembers. */
let SS_ = null;
function ss_() {
  if (SS_) return SS_;
  SS_ = SpreadsheetApp.getActiveSpreadsheet();
  if (SS_) return SS_;
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('SHEET_ID');
  if (id) {
    try { SS_ = SpreadsheetApp.openById(id); return SS_; } catch (e) { /* deleted → create again */ }
  }
  SS_ = SpreadsheetApp.create('High Quality — الحضور');
  props.setProperty('SHEET_ID', SS_.getId());
  return SS_;
}

let SHEETS_READY_ = false;
function ensureSheets_() {
  if (SHEETS_READY_) return;
  const ss = ss_();
  Object.keys(SHEETS).forEach(function (name) {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    const width = sh.getLastColumn();
    if (sh.getLastRow() > 0 && width < SHEETS[name].length) {
      // new columns added in an update → extend the header row
      sh.getRange(1, 1, 1, SHEETS[name].length).setValues([SHEETS[name]]);
    }
    if (sh.getLastRow() === 0) {
      const headers = SHEETS[name];
      sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold').setBackground('#0b1d3a').setFontColor('#ffffff');
      sh.setFrozenRows(1);
    }
  });
  SHEETS_READY_ = true;
}

const TABLE_CACHE_ = {};
function table_(name) {
  if (TABLE_CACHE_[name]) return TABLE_CACHE_[name];
  const sh = ss_().getSheetByName(name);
  const headers = SHEETS[name];
  const values = sh.getDataRange().getValues();
  const rows = [];
  for (let i = 1; i < values.length; i++) {
    const o = { _row: i + 1 };
    let empty = true;
    headers.forEach(function (h, c) {
      o[h] = cell_(values[i][c]);
      if (o[h] !== '') empty = false;
    });
    if (!empty) rows.push(o);
  }
  TABLE_CACHE_[name] = { sh: sh, headers: headers, rows: rows };
  return TABLE_CACHE_[name];
}

function cell_(v) {
  if (v === null || v === undefined) return '';
  if (v instanceof Date) return Utilities.formatDate(v, TZ, 'yyyy-MM-dd');
  return String(v);
}

/** Leading apostrophe keeps Sheets from turning phones/dates/numbers into other types. */
function out_(v) {
  v = (v === null || v === undefined) ? '' : String(v);
  return v === '' ? '' : "'" + v;
}

function append_(name, obj) {
  const t = table_(name);
  t.sh.appendRow(t.headers.map(function (h) { return out_(obj[h]); }));
  delete TABLE_CACHE_[name];
}

function update_(t, row) {
  t.sh.getRange(row._row, 1, 1, t.headers.length).setValues([t.headers.map(function (h) { return out_(row[h]); })]);
}

/* ---------------- small utils ---------------- */

function clean_(v) { return (v === null || v === undefined) ? '' : String(v).trim().slice(0, 300); }
function today_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'); }
function now_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'); }
function appUrl_() { return SITE_URL; }

function addMonths_(ymd, months) {
  const p = ymd.split('-').map(Number);
  const d = new Date(Date.UTC(p[0], p[1] - 1 + months, p[2]));
  return d.toISOString().slice(0, 10);
}

function daysBetween_(a, b) {
  const pa = a.split('-').map(Number), pb = b.split('-').map(Number);
  return Math.round((Date.UTC(pb[0], pb[1] - 1, pb[2]) - Date.UTC(pa[0], pa[1] - 1, pa[2])) / 864e5);
}
