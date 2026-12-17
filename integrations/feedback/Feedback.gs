/* Google Apps Script V8. Bound only to the dedicated private responses spreadsheet. */
const CASE_HEADERS = ['Case ID','Source event key','Source row','Received at','Category','Assigned to','Status','Resolution','Resolved at','Email status','Email sent at','Attempts','Last error'];
const CATEGORIES = ['Góp ý','Phản ánh','Kiến nghị','Khác'];
const HANDLER = 'onTdp4FeedbackSubmit';
const TZ = 'Asia/Ho_Chi_Minh';

function settings_() {
  const p = PropertiesService.getScriptProperties();
  const sid = p.getProperty('FEEDBACK_SPREADSHEET_ID');
  const gid = p.getProperty('FEEDBACK_RESPONSE_SHEET_ID');
  const mode = p.getProperty('FEEDBACK_MODE') || 'DRY_RUN';
  if (!sid || !/^\d+$/.test(gid || '') || !['DRY_RUN','ENABLED'].includes(mode)) throw new Error('FEEDBACK_CONFIGURATION_INVALID');
  let to = [];
  if (mode === 'ENABLED') {
    to = ['MINH','LOAN','HONG'].map(role => (p.getProperty('FEEDBACK_' + role + '_EMAIL') || '').trim().toLowerCase());
    if (p.getProperty('FEEDBACK_RECIPIENTS_VERIFIED') !== 'YES' ||
        new Set(to).size !== 3 || to.some(x => !/^[a-z0-9.!#$%&'*+/=?^`{|}~-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(x))) {
      throw new Error('FEEDBACK_RECIPIENTS_INVALID');
    }
  }
  return {sid, gid:Number(gid), mode, to};
}

function setupTdp4Feedback() {
  const cfg = settings_();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss || ss.getId() !== cfg.sid || ss.getSpreadsheetTimeZone() !== TZ ||
      !ss.getSheets().some(s => s.getSheetId() === cfg.gid && s.getName() !== 'Cases')) {
    throw new Error('FEEDBACK_WRONG_BOUND_SHEET_OR_TIMEZONE');
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const cases = ss.getSheetByName('Cases') || ss.insertSheet('Cases');
    if (!cases.getLastRow()) {
      cases.getRange(1,1,1,CASE_HEADERS.length).setValues([CASE_HEADERS]);
      cases.setFrozenRows(1);
    }
    assertCases_(cases);
    const triggers = ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === HANDLER);
    if (triggers.length > 1 || (triggers[0] && (triggers[0].getTriggerSourceId() !== cfg.sid || triggers[0].getEventType() !== ScriptApp.EventType.ON_FORM_SUBMIT))) throw new Error('FEEDBACK_TRIGGER_CONFLICT');
    if (!triggers.length) ScriptApp.newTrigger(HANDLER).forSpreadsheet(ss).onFormSubmit().create();
  } finally { lock.releaseLock(); }
}

function assertCases_(cases) {
  if (!cases || JSON.stringify(cases.getRange(1,1,1,CASE_HEADERS.length).getValues()[0]) !== JSON.stringify(CASE_HEADERS)) throw new Error('FEEDBACK_CASE_SCHEMA_MISMATCH');
}

function onTdp4FeedbackSubmit(e) {
  const cfg = settings_();
  const sheet = e && e.range && e.range.getSheet();
  if (!sheet || sheet.getSheetId() !== cfg.gid || sheet.getParent().getId() !== cfg.sid ||
      e.range.getRow() < 2 || e.range.getNumRows() !== 1 || e.range.getColumn() !== 1 || !Array.isArray(e.values)) throw new Error('FEEDBACK_EVENT_INVALID');
  const headers = sheet.getRange(1,1,1,e.values.length).getDisplayValues()[0];
  const expected = ['Loại nội dung','Nội dung'];
  if (expected.some(h => headers.filter(x => x === h).length !== 1)) throw new Error('FEEDBACK_RESPONSE_SCHEMA_MISMATCH');
  const category = String(e.values[headers.indexOf(expected[0])] || '').trim();
  const body = String(e.values[headers.indexOf(expected[1])] || '').trim();
  const received = sheet.getRange(e.range.getRow(),1).getValue();
  if (!CATEGORIES.includes(category) || !body || body.length > 2000 || !(received instanceof Date) ||
      !Number.isFinite(received.getTime())) throw new Error('FEEDBACK_RESPONSE_INVALID');

  const row = e.range.getRow();
  // Timestamp and row are validated operational pointers. No untrusted values go to Cases or email.
  const key = cfg.gid + ':' + row + ':' + received.getTime();
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const cases = sheet.getParent().getSheetByName('Cases');
    assertCases_(cases);
    let found = null;
    if (cases.getLastRow() > 1) {
      found = cases.getRange(2,2,cases.getLastRow()-1,1).createTextFinder(key).matchEntireCell(true).findNext();
    }
    if (found) {
      const i = found.getRow();
      if (cases.getRange(i,10).getValue() === 'SENDING') {
        cases.getRange(i,10,1,4).setValues([['REVIEW','',1,'UNCERTAIN_PRIOR_SEND']]);
        SpreadsheetApp.flush();
      }
      return; // Never automatically resend existing events, even definite failures.
    }
    const id = 'PA-' + Utilities.formatDate(received,TZ,'yyyyMMdd') + '-' + Utilities.getUuid();
    const i = cases.getLastRow()+1;
    cases.getRange(i,1,1,CASE_HEADERS.length).setValues([[id,key,row,received,category,'','NEW','','','PENDING','',0,'']]);
    const status = (name,sent,tries,error) => {
      cases.getRange(i,10,1,4).setValues([[name,sent,tries,error]]);
      SpreadsheetApp.flush();
    };
    if (cfg.mode !== 'ENABLED') return status('DRY_RUN','',0,'');
    let quota;
    try { quota = MailApp.getRemainingDailyQuota(); }
    catch (_) { return status('FAILED','',0,'QUOTA_UNAVAILABLE'); }
    if (!Number.isFinite(quota) || quota < cfg.to.length) return status('FAILED','',0,'INSUFFICIENT_QUOTA');
    status('SENDING','',1,'');
    try {
      MailApp.sendEmail({
        to:cfg.to.join(','),
        subject:'[TDP4] Phiếu phản ánh mới – ' + id,
        body:[
          'Mã phiếu: ' + id,
          'Tiếp nhận: ' + Utilities.formatDate(received,TZ,'dd/MM/yyyy HH:mm'),
          'Phân loại: ' + category,
          'Hồ sơ riêng: ' + sheet.getParent().getUrl().split('#')[0] + '#gid=' + cases.getSheetId(),
          'Chỉ người có quyền mới được mở. Không chuyển tiếp thông báo này.'
        ].join('\n')
      });
    } catch (_) { return status('REVIEW','',1,'UNCERTAIN_MAIL_OUTCOME'); }
    status('SENT',new Date(),1,'');
  } finally { lock.releaseLock(); }
}
