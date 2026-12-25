/* ==========================================================
   GENESIS 2.0 — Registration confirmation email (Google Apps Script)
   Runs inside the Google Sheet linked to a Google Form. No keys needed.

   SETUP (repeat once for each form's response sheet):
   1. Open the form > Responses > "Link to Sheets".
   2. In that Sheet: Extensions > Apps Script. Paste this whole file.
   3. Change EVENT_CODE_FALLBACK below if needed (KZN for the Kaizen form).
   4. Make sure the form collects email ("Settings > Responses > Collect
      email addresses") OR has a question titled exactly "Email".
   5. Run "installTrigger" once from the toolbar and accept permissions.
   Every new submission then gets an ID like GEN2-KZN-0001 and an email.
   ========================================================== */

const STATUS_TEXT = 'Registration Received – Under Verification';
const ID_HEADER = 'Registration ID';
const STATUS_HEADER = 'Status';
const EVENT_QUESTION = 'Event'; // Title of the event question in the shared form
const EVENT_CODE_FALLBACK = 'KZN'; // Used when the form has no event question

const EVENT_CODES = {
  'KAIZEN HACK': 'KZN',
  'SQL DONJON': 'SQL',
  'AI TANZŌ': 'AIT',
  'TECH SENSAI': 'TSN'
};

function installTrigger() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet();
  ScriptApp.getProjectTriggers()
    .filter((t) => t.getHandlerFunction() === 'onFormSubmit')
    .forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('onFormSubmit').forSpreadsheet(sheet).onFormSubmit().create();
}

function onFormSubmit(e) {
  if (!e || !e.range) throw new Error('Run installTrigger once; onFormSubmit runs automatically on form submit.');
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const sheet = e.range.getSheet();
    const row = e.range.getRow();
    const idCol = ensureColumn_(sheet, ID_HEADER);
    const statusCol = ensureColumn_(sheet, STATUS_HEADER);

    // Avoid duplicate IDs if the trigger fires twice for the same row.
    if (sheet.getRange(row, idCol).getValue()) return;

    const answers = normalizeKeys_(e.namedValues || {});
    const eventName = firstValue_(answers[EVENT_QUESTION.toLowerCase()]) || 'KAIZEN HACK';
    const code = EVENT_CODES[eventName.toUpperCase()] || EVENT_CODE_FALLBACK;

    const props = PropertiesService.getDocumentProperties();
    const counterKey = 'counter_' + code;
    const next = Number(props.getProperty(counterKey) || 0) + 1;
    props.setProperty(counterKey, String(next));
    const registrationId = 'GEN2-' + code + '-' + ('0000' + next).slice(-4);

    sheet.getRange(row, idCol).setValue(registrationId);
    sheet.getRange(row, statusCol).setValue(STATUS_TEXT);

    const email =
      firstValue_(answers['email address']) || firstValue_(answers['email']) || '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return;

    const name =
      firstValue_(answers['team leader name']) || firstValue_(answers['name']) || 'Participant';

    try {
    MailApp.sendEmail({
      to: email,
      subject: 'GENESIS 2.0 – ' + eventName + ' – ' + registrationId,
      htmlBody:
        '<p>Dear ' + escape_(name) + ',</p>' +
        '<p>Thank you for registering for <b>' + escape_(eventName) + '</b> at GENESIS 2.0, ' +
        'St. Thomas College of Arts and Science, Chennai on 28 January 2027.</p>' +
        '<p><b>Registration ID:</b> ' + registrationId + '<br>' +
        '<b>Status:</b> ' + STATUS_TEXT + '</p>' +
        '<p>Our team will verify your details and contact you. Please keep this ID for reference.</p>' +
        '<p>— Team GENESIS 2.0</p>',
      name: 'GENESIS 2.0'
    });
    } catch (err) {
      sheet.getRange(row, statusCol).setValue(STATUS_TEXT + ' (email failed: ' + err.message + ')');
    }
  } finally {
    lock.releaseLock();
  }
}

function ensureColumn_(sheet, header) {
  const lastCol = Math.max(sheet.getLastColumn(), 1);
  const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  const index = headers.indexOf(header);
  if (index !== -1) return index + 1;
  sheet.getRange(1, lastCol + 1).setValue(header);
  return lastCol + 1;
}

function normalizeKeys_(map) {
  const out = {};
  Object.keys(map).forEach((k) => { out[k.trim().toLowerCase()] = map[k]; });
  return out;
}

function firstValue_(value) {
  return Array.isArray(value) ? String(value[0] || '').trim() : '';
}

function escape_(text) {
  return String(text).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
}
