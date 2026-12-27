/***** نسخة روشان الاحتياطية الأسبوعية — Google Apps Script *****
 * تعبّي الثلاث خانات تحت، تحفظ، وتشغّل «install» مرة وحدة.
 * بعدها كل أسبوع توصلك رسالة على الإيميل فيها ملف النسخة، ونسخة ثانية تنحفظ في Google Drive
 * داخل مجلد «Roshan Backups». تقدر ترجعها من البرنامج: الإعدادات ← النسخ الاحتياطي ← استيراد.
 */
const BK_USER  = 'backup';               // اسم مستخدم حساب النسخ في روشان
const BK_PASS  = 'ضع-كلمة-المرور-هنا';     // كلمة مرور الحساب نفسه
const BK_EMAIL = 'mqirad@gmail.com';      // وين توصل النسخة

const FB_KEY  = 'AIzaSyBI70ei5Lnfh_rvWMe6edQHEKd5WHFfgQ0';
const FB_PROJ = 'roshan-eb5f1';
const FS = 'https://firestore.googleapis.com/v1/projects/' + FB_PROJ + '/databases/(default)/documents';
const MONTHLY = ['vatIn','days','warehouse','whIn','expenses','partnerDebts','debtMoves','fundMoves','payroll','spend','deps','shifts','audit'];
const SINGLE  = ['creditors','permits','empDocs','funds','staff','companies','fixedExp','cars','vatQ','owners'];

/* شغّلها مرة وحدة: تسوي الجدولة الأسبوعية (كل سبت الساعة 8 الصبح تقريباً) وترسل أول نسخة الحين */
function install() {
  ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === 'weeklyBackup') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('weeklyBackup').timeBased().onWeekDay(ScriptApp.WeekDay.SATURDAY).atHour(8).everyWeeks(1)
    .inTimezone('Asia/Riyadh').create();
  weeklyBackup();
}

function weeklyBackup() {
  try {
    const token = signIn_();
    const docs = listKv_(token);
    const out = toAppBackup_(docs);
    const day = Utilities.formatDate(new Date(), 'Asia/Riyadh', 'yyyy-MM-dd');
    const name = 'roshan-backup-' + day + '.json';
    const json = JSON.stringify(out);
    const blob = Utilities.newBlob(json, 'application/json', name);
    const n = Object.keys(out.data).reduce((a, k) => a + (out.data[k] || []).length, 0);
    let saved = '';
    try { folder_().createFile(blob.copyBlob()); saved = '\nونسخة منها محفوظة في Google Drive ← Roshan Backups.'; } catch (e) {}
    MailApp.sendEmail({
      to: BK_EMAIL,
      subject: '🗂️ نسخة روشان الاحتياطية — ' + day,
      body: 'مرفق نسخة بيانات روشان الكاملة (' + n + ' سجل، ' + Math.round(json.length / 1024) + ' كيلوبايت).' + saved +
            '\n\nللاسترجاع: البرنامج ← الإعدادات ← النسخ الاحتياطي ← استيراد، واختر هذا الملف.',
      attachments: [blob]
    });
  } catch (e) {
    MailApp.sendEmail(BK_EMAIL, '⚠️ نسخة روشان الاحتياطية ما نجحت', 'السبب: ' + (e && e.message || e) +
      '\n\nتأكد إن حساب «' + BK_USER + '» شغّال في روشان وكلمة المرور صحيحة.');
    throw e;
  }
}

/* --- تسجيل الدخول بحساب روشان --- */
function signIn_() {
  let email = BK_USER.trim().toLowerCase() + '@roshan-app.com';
  try { // بعض الحسابات لها إيميل دخول ثاني محفوظ في logins
    const r = UrlFetchApp.fetch(FS + '/logins/' + encodeURIComponent(BK_USER.trim().toLowerCase()), { muteHttpExceptions: true });
    if (r.getResponseCode() === 200) { const f = JSON.parse(r.getContentText()).fields || {}; if (f.email && f.email.stringValue) email = f.email.stringValue; }
  } catch (e) {}
  const r = UrlFetchApp.fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=' + FB_KEY, {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    payload: JSON.stringify({ email: email, password: BK_PASS, returnSecureToken: true })
  });
  const j = JSON.parse(r.getContentText());
  if (!j.idToken) throw new Error('ما قدر يسجّل دخول: ' + ((j.error && j.error.message) || r.getResponseCode()));
  return j.idToken;
}

/* --- قراءة كل مستندات البيانات --- */
function listKv_(token) {
  const docs = {}; let page = '';
  do {
    const r = UrlFetchApp.fetch(FS + '/kv?pageSize=300' + (page ? '&pageToken=' + encodeURIComponent(page) : ''),
      { headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) throw new Error('ما قدر يقرأ البيانات (' + r.getResponseCode() + '): الحساب لازم يكون مالك أو شريك');
    const j = JSON.parse(r.getContentText());
    (j.documents || []).forEach(d => { docs[d.name.split('/').pop()] = fsObj_(d.fields || {}); });
    page = j.nextPageToken || '';
  } while (page);
  return docs;
}

function fsVal_(v) {
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('nullValue' in v) return null;
  if ('timestampValue' in v) return v.timestampValue;
  if ('mapValue' in v) return fsObj_(v.mapValue.fields || {});
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(fsVal_);
  return null;
}
function fsObj_(f) { const o = {}; Object.keys(f).forEach(k => o[k] = fsVal_(f[k])); return o; }

/* --- نفس شكل «تصدير النسخة» في البرنامج، عشان ينفع للاستيراد --- */
function toAppBackup_(docs) {
  const data = {}; MONTHLY.concat(SINGLE).forEach(k => data[k] = []);
  Object.keys(docs).forEach(id => {
    const d = docs[id]; if (!d || d.moved) return;
    const m = id.match(/^([A-Za-z]+)\.(.+)$/);
    if (m) {
      const k = m[1] === 'spendS' ? 'spend' : m[1] === 'auditS' ? 'audit' : m[1];
      if (MONTHLY.indexOf(k) >= 0 && Array.isArray(d.rows)) data[k] = data[k].concat(d.rows);
    } else if (SINGLE.indexOf(id) >= 0 && Array.isArray(d.rows)) data[id] = d.rows;
  });
  const meta = docs.meta || {};
  return {
    v: 2, shop: meta.shop, lists: meta.lists, fundPolicy: meta.fundPolicy,
    archive: docs.archive || undefined,
    data: data, meta: meta, secure: docs.secure || undefined,
    exported: new Date().toISOString(), by: 'weekly-backup'
  };
}

function folder_() {
  const it = DriveApp.getFoldersByName('Roshan Backups');
  return it.hasNext() ? it.next() : DriveApp.createFolder('Roshan Backups');
}
