/**
 * Full Charge website lead intake.
 * Bound to a Google Sheet: every form submission becomes a row, and an email goes
 * to info@fullcharge.biz. Setup steps are in ../README.md ("Contact form").
 *
 * Script Properties required:
 *   FORM_SECRET  - same value as the website's FORM_SECRET env var
 *   NOTIFY_EMAIL - where lead emails go (info@fullcharge.biz)
 */
var COLUMNS = ['submitted_at', 'name', 'phone', 'email', 'business', 'need', 'best_time', 'message', 'page'];

function doPost(e) {
  var props = PropertiesService.getScriptProperties();
  var body;
  try {
    body = JSON.parse(e.postData.contents);
  } catch (err) {
    return reply({ ok: false, error: 'bad_json' });
  }
  if (!body || body.secret !== props.getProperty('FORM_SECRET')) {
    return reply({ ok: false, error: 'unauthorized' });
  }
  var lead = body.lead || {};

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Leads')
      || SpreadsheetApp.getActiveSpreadsheet().insertSheet('Leads');
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(COLUMNS.concat(['status']));
      sheet.setFrozenRows(1);
    }
    // Prefix with ' so Sheets never evaluates submitted text as a formula.
    var row = COLUMNS.map(function (k) { return "'" + String(lead[k] || ''); });
    row.push('New');
    sheet.appendRow(row);
  } finally {
    lock.releaseLock();
  }

  var to = props.getProperty('NOTIFY_EMAIL');
  if (to) {
    var lines = [
      'New call-back request from fullcharge.biz',
      '',
      'Name:        ' + (lead.name || ''),
      'Phone:       ' + (lead.phone || ''),
      'Email:       ' + (lead.email || ''),
      'Business:    ' + (lead.business || ''),
      'Topic/Need:  ' + (lead.need || ''),
      'Quote Track: ' + (lead.quote_track || 'Not specified'),
      'Best time:   ' + (lead.best_time || ''),
      'Page:        ' + (lead.page || ''),
      '',
      (lead.message || '(no message)'),
      '',
      'Sheet: ' + SpreadsheetApp.getActiveSpreadsheet().getUrl()
    ];
    var opts = { name: 'Full Charge website' };
    if (lead.email) opts.replyTo = lead.email;
    MailApp.sendEmail(to, 'Call back: ' + (lead.name || 'website lead') + ' ' + (lead.phone || ''), lines.join('\n'), opts);
  }
  return reply({ ok: true });
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
