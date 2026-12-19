const TDP4_P1 = {
  categoryQuestion: 'Chuyên mục',
  sourceQuestion: 'Liên kết nguồn tin (HTTPS)',
  pending: 'P1 · Đang kiểm tra bài và ảnh.',
  ready: 'P1 · Đã kiểm tra ảnh và định dạng bản gửi. Chờ người duyệt.',
  error: 'P1 · Cần bổ sung: ',
  cacheSeconds: 1800,
  cacheChunkSize: 80000
};

// Spreadsheet-bound, installable On form submit. Only opens the event row.
function tdp4OnEditorialFormSubmit(event) {
  if (!event || !event.triggerUid || !event.range || event.range.getNumRows() !== 1) return;
  const sheet = event.range.getSheet();
  if (sheet.getSheetId() !== TDP4_EDITORIAL.responseSheetId || event.range.getRow() < 2) return;
  tdp4P1Intake_(sheet, event.range.getRow());
}

function tdp4P1ResponseColumns_(source) {
  const headers = source.getRange(1, 1, 1, source.getLastColumn()).getDisplayValues()[0];
  const columns = {};
  for (const [field, name] of Object.entries({
    stamp: 'Timestamp', title: 'Tên hoạt động', body: 'Nội dung đăng tải',
    photos: 'Hình ảnh hoạt động', category: TDP4_P1.categoryQuestion, source: TDP4_P1.sourceQuestion
  })) {
    if (headers.filter(value => value === name).length !== 1) {
      throw Error('P1 cần đúng một cột phản hồi mang tên ' + name + '.');
    }
    columns[field] = headers.indexOf(name) + 1;
  }
  return columns;
}

function tdp4P1Intake_(source, responseRow) {
  const columns = tdp4P1ResponseColumns_(source);
  const cell = field => source.getRange(responseRow, columns[field]);
  const answer = field => String(cell(field).getValue() || '').trim();
  const stamp = cell('stamp').getValue();
  if (!(stamp instanceof Date) || !Number.isFinite(stamp.getTime())) {
    throw Error('P1 chưa đọc được thời điểm gửi. Hãy kiểm tra dòng phản hồi.');
  }
  const title = answer('title');
  const body = answer('body');
  const category = answer('category');
  const sourceUrl = answer('source');
  const photoCell = cell('photos');
  const upload = String(photoCell.getValue() || '').trim();
  let photoValue;
  try {
    photoValue = tdp4PhotoLinks_(photoCell, upload)
      .map(id => 'https://drive.google.com/open?id=' + id).join('\n');
  } catch (_) {
    // Keep an explicit blocked value so validation cannot mistake bad uploads for a text-only post.
    photoValue = 'Liên kết hoặc số lượng ảnh không hợp lệ. Kiểm tra bản gửi gốc.';
  }
  const legacyKey = tdp4Hash_(JSON.stringify([stamp, title, body]));
  const key = category || sourceUrl ?
    tdp4Hash_(JSON.stringify([stamp, title, body, category, sourceUrl, photoValue])) : legacyKey;
  const sheet = tdp4ReviewSheet_(source.getParent(), false);
  const row = tdp4WithEditorialLock_(() => {
    const last = sheet.getLastRow();
    const existing = last > 1 && sheet.getRange(2, 1, last - 1, 1).createTextFinder(key)
      .matchEntireCell(true).findNext();
    if (existing) return existing.getRow();

    const nextRow = last + 1;
    if (nextRow > sheet.getMaxRows()) sheet.insertRowAfter(sheet.getMaxRows());
    const summary = body.replace(/\s+/g, ' ').slice(0, 600).trim();
    const fields = [key, 'hoat-dong-' + Utilities.getUuid(), title, summary, body, 'Chờ duyệt',
      '', '', '', TDP4_P1.pending, photoValue, category || TDP4_EDITORIAL.category, sourceUrl];
    sheet.getRange(nextRow, 1, 1, fields.length).setRichTextValues([fields.map(value =>
      SpreadsheetApp.newRichTextValue().setText(value).build())]);
    return nextRow;
  });
  tdp4P1Process_(sheet, row, false);
  return {sheet, row};
}

function tdp4RetryEditorialIntake() {
  tdp4EditorialAction_(() => {
    const sheet = tdp4ReviewSheet_(SpreadsheetApp.getActiveSpreadsheet(), false);
    const row = tdp4SelectedEditorialRow_(sheet).getRow();
    tdp4P1Process_(sheet, row, true);
  });
}

function tdp4P1Process_(sheet, row, retry) {
  const start = () => {
    const note = sheet.getRange(row, 10).getDisplayValue();
    if (note !== TDP4_P1.pending && !(retry && note.startsWith(TDP4_P1.error))) return null;
    const fields = sheet.getRange(row, 1, 1, TDP4_EDITORIAL.headers.length).getDisplayValues()[0];
    return fields[5] === 'Chờ duyệt' && !fields[7] ? JSON.stringify(fields) : null;
  };
  const revision = tdp4WithEditorialLock_(start);
  if (!revision) return;
  let result = TDP4_P1.ready;
  try {
    const record = tdp4ReadEditorialRow_(sheet, row);
    if (record.source.length > 2048) throw Error('Liên kết nguồn tối đa 2.048 ký tự.');
    tdp4EditorialArticle_(record, tdp4PublishedAt_(record));
    record.photos.forEach((id, index) => tdp4P1Photo_(id, index, record.key));
  } catch (error) {
    const message = String(error.message || '');
    const safe = /^(Ảnh \d+ |Cột ảnh |Mỗi bài |Dòng duyệt |Tin tức |Liên kết nguồn |Tiêu đề, |Chuyên mục )/.test(message);
    result = TDP4_P1.error + (safe ? message : 'Không kiểm tra được bản gửi. Kiểm tra dữ liệu và thử lại từ menu TDP4.');
  }
  tdp4WithEditorialLock_(() => {
    if (start() === revision) sheet.getRange(row, 10).setValue(result);
  });
}

function tdp4P1CheckReady_(record) {
  if (record.note === TDP4_P1.pending || record.note.startsWith(TDP4_P1.error)) {
    throw Error(record.note + ' Sau khi kiểm tra, chọn TDP4 → Kiểm tra lại bản gửi.');
  }
}

// Drive originals remain the source of truth. The cache only retains short-lived,
// cleaned derivatives and is safe to lose between intake, preview and approval.
function tdp4P1Photo_(id, index, key) {
  const revision = () => {
    try {
      const file = tdp4FormFile_(id, index);
      return [file.getLastUpdated().getTime(), file.getSize(), file.getMimeType()];
    } catch (error) {
      if (/^Ảnh \d+ /.test(error.message)) throw error;
      throw Error('Ảnh ' + (index + 1) + ' không đọc được. Kiểm tra tệp hoặc quyền Drive của quản trị viên.');
    }
  };
  const before = JSON.stringify(revision());
  const prefix = 'tdp4-p1:' + tdp4Hash_(JSON.stringify([key, id, before])) + ':';
  const chunkSize = TDP4_P1.cacheChunkSize;
  const maximumChunks = Math.ceil(Math.ceil(TDP4_EDITORIAL.maximumPhotoBytes / 3) * 4 / chunkSize);
  let cache;
  let cached;
  try {
    cache = CacheService.getDocumentCache();
    const manifest = JSON.parse(cache.get(prefix + 'manifest'));
    if (manifest && Number.isInteger(manifest.count) && manifest.count > 0 && manifest.count <= maximumChunks) {
      const keys = Array.from({length: manifest.count}, (_, i) => prefix + i);
      const chunks = cache.getAll(keys);
      if (keys.every(part => Object.prototype.hasOwnProperty.call(chunks, part))) {
        const data = keys.map(part => chunks[part]).join('');
        if (tdp4Hash_(data) === manifest.digest) cached = data;
      }
    }
  } catch (_) {
    // Cache loss never prevents checking an original.
  }
  const data = cached || tdp4MenuPhoto_(id, index);
  if (JSON.stringify(revision()) !== before) {
    throw Error('Ảnh ' + (index + 1) + ' vừa thay đổi. Hãy kiểm tra lại bản gửi.');
  }
  if (cache && !cached) {
    try {
      const chunks = {};
      let count = 0;
      for (let offset = 0; offset < data.length; offset += chunkSize) {
        chunks[prefix + count++] = data.slice(offset, offset + chunkSize);
      }
      chunks[prefix + 'manifest'] = JSON.stringify({count, digest: tdp4Hash_(data)});
      cache.putAll(chunks, TDP4_P1.cacheSeconds);
    } catch (_) {
      // The validated Drive original remains available to the review menu.
    }
  }
  return data;
}
