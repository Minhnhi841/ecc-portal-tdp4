/** @OnlyCurrentDoc */
const TDP4_EDITORIAL = {
  repository: 'Minhnhi841/ecc-portal-tdp4',
  branch: 'v2',
  responseSheetId: 718024287,
  reviewTab: 'Duyệt bài',
  headers: ['Mã bản gửi', 'Đường dẫn bài', 'Tiêu đề', 'Tóm tắt', 'Nội dung đăng',
    'Trạng thái', 'Giờ đăng (ISO)', 'SHA tệp', 'Commit GitHub', 'Kết quả'],
  category: 'Hoạt động khu dân cư'
};

function addTdp4EditorialMenu() {
  SpreadsheetApp.getUi().createMenu('TDP4')
    .addItem('Khởi tạo tab Duyệt bài', 'setupTdp4Editorial')
    .addItem('Đưa bản gửi vào duyệt', 'importTdp4EditorialResponse')
    .addSeparator()
    .addItem('Duyệt và đăng', 'publishTdp4Activity')
    .addItem('Gỡ bài khỏi website', 'archiveTdp4Activity')
    .addToUi();
}

function onOpen() {
  addTdp4EditorialMenu();
}

function setupTdp4Editorial() {
  tdp4EditorialAction_(() => {
    const book = SpreadsheetApp.getActiveSpreadsheet();
    tdp4ResponseColumns_(tdp4ResponseSheet_(book));
    const sheet = tdp4ReviewSheet_(book, true);
    book.setActiveSheet(sheet);
  });
}

function importTdp4EditorialResponse() {
  tdp4EditorialAction_(() => tdp4WithEditorialLock_(() => {
    const book = SpreadsheetApp.getActiveSpreadsheet();
    const source = tdp4ResponseSheet_(book);
    const range = tdp4SelectedEditorialRow_(source);
    const columns = tdp4ResponseColumns_(source);
    const width = Math.max(...Object.values(columns)) + 1;
    const values = source.getRange(range.getRow(), 1, 1, width).getValues()[0];
    const stamp = values[columns.stamp];
    const title = String(values[columns.title] || '').trim();
    const body = String(values[columns.body] || '').trim();
    if (!stamp || !title || !body) throw Error('Dòng đã chọn thiếu thời điểm gửi, tiêu đề hoặc nội dung.');

    const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,
      JSON.stringify([stamp, title, body]), Utilities.Charset.UTF_8);
    const key = digest.map(byte => ((byte + 256) % 256).toString(16).padStart(2, '0')).join('');
    const review = tdp4ReviewSheet_(book, true);
    const last = review.getLastRow();
    const existing = last > 1 && review.getRange(2, 1, last - 1, 1).createTextFinder(key)
      .matchEntireCell(true).findNext();
    const row = existing ? existing.getRow() : last + 1;
    if (!existing) {
      if (row > review.getMaxRows()) review.insertRowAfter(review.getMaxRows());
      const slug = 'hoat-dong-' + Utilities.getUuid();
      const summary = body.replace(/\s+/g, ' ').slice(0, 600).trim();
      const fields = review.getRange(row, 1, 1, 6);
      fields.setNumberFormat('@');
      fields.setRichTextValues([[key, slug, title, summary, body, 'Chờ duyệt']
        .map(value => SpreadsheetApp.newRichTextValue().setText(value).build())]);
    }
    book.setActiveSheet(review);
    review.setActiveRange(review.getRange(row, 3));
  }));
}

function publishTdp4Activity() {
  tdp4EditorialAction_(() => tdp4ConfirmEditorial_('published'));
}

function archiveTdp4Activity() {
  tdp4EditorialAction_(() => tdp4ConfirmEditorial_('archived'));
}

function tdp4EditorialAction_(action) {
  try {
    action();
  } catch (error) {
    SpreadsheetApp.getUi().alert('TDP4', error.message, SpreadsheetApp.getUi().ButtonSet.OK);
  }
}

function tdp4WithEditorialLock_(action) {
  const lock = LockService.getDocumentLock();
  if (!lock.tryLock(5000)) throw Error('Đang có thao tác khác. Vui lòng thử lại.');
  try {
    return action();
  } finally {
    try {
      SpreadsheetApp.flush();
    } finally {
      lock.releaseLock();
    }
  }
}

function tdp4ResponseSheet_(book) {
  const source = book.getSheets().find(sheet => sheet.getSheetId() === TDP4_EDITORIAL.responseSheetId);
  if (!source) throw Error('Không tìm thấy tab phản hồi đã liên kết.');
  return source;
}

function tdp4ResponseColumns_(source) {
  const headers = source.getRange(1, 1, 1, source.getLastColumn()).getDisplayValues()[0];
  const columns = {
    stamp: headers.indexOf('Timestamp'),
    title: headers.indexOf('Tên hoạt động'),
    body: headers.indexOf('Nội dung đăng tải')
  };
  if (Object.values(columns).some(index => index < 0)) {
    throw Error('Tab phản hồi thiếu cột Timestamp, Tên hoạt động hoặc Nội dung đăng tải.');
  }
  return columns;
}

function tdp4ReviewSheet_(book, create) {
  let sheet = book.getSheetByName(TDP4_EDITORIAL.reviewTab);
  const headers = TDP4_EDITORIAL.headers;
  if (!sheet && create) {
    sheet = book.insertSheet(TDP4_EDITORIAL.reviewTab);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers])
      .setFontWeight('bold').setBackground('#d9ead3');
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(3, 240);
    sheet.setColumnWidths(4, 2, 320);
    sheet.setColumnWidths(6, 5, 180);
  }
  if (!sheet || sheet.getRange(1, 1, 1, headers.length).getDisplayValues()[0]
    .some((value, index) => value !== headers[index])) {
    throw Error('Tab Duyệt bài chưa có hoặc tiêu đề cột đã thay đổi. Hãy kiểm tra cấu trúc tab.');
  }
  return sheet;
}

function tdp4SelectedEditorialRow_(sheet) {
  const book = sheet.getParent();
  const range = book.getActiveRange();
  if (!range || range.getSheet().getSheetId() !== sheet.getSheetId() ||
      range.getNumRows() !== 1 || range.getRow() < 2) {
    throw Error('Hãy chọn một ô trên dòng cần xử lý trong tab ' + sheet.getName() + '.');
  }
  return range;
}

function tdp4ReadEditorialRow_(sheet, row) {
  const range = sheet.getRange(row, 1, 1, TDP4_EDITORIAL.headers.length);
  if (range.getFormulas()[0].some(Boolean)) throw Error('Dòng duyệt chỉ dùng văn bản thuần.');
  const [key, slug, title, summary, body, state, publishedAt, fileSha, commitUrl, note] =
    range.getDisplayValues()[0];
  if (!/^[0-9a-f]{64}$/.test(key) || !/^hoat-dong-[0-9a-f-]{36}$/.test(slug) ||
      (fileSha && !/^[0-9a-f]{40}$/.test(fileSha))) {
    throw Error('Mã bài hoặc SHA không hợp lệ. Hãy dùng menu để nhập dòng từ tab phản hồi.');
  }
  return {key, slug, title, summary, body, state, publishedAt, fileSha, commitUrl, note};
}

function tdp4EditorialArticle_(record, publishedAt) {
  const limits = {title: 160, summary: 600, body: 40000};
  for (const [field, limit] of Object.entries(limits)) {
    if (!record[field].trim() || record[field].length > limit) {
      throw Error('Tiêu đề, tóm tắt và nội dung phải có chữ và nằm trong giới hạn 160 / 600 / 40.000 ký tự.');
    }
  }
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:Z|[+-]\d{2}:\d{2})$/.test(publishedAt) ||
      !Number.isFinite(Date.parse(publishedAt))) throw Error('Giờ đăng không hợp lệ.');
  return {
    id: record.slug,
    slug: record.slug,
    status: 'published',
    publishedAt,
    category: TDP4_EDITORIAL.category,
    title: record.title.trim(),
    summary: record.summary.trim(),
    body: record.body.trim()
  };
}

function tdp4ConfirmEditorial_(status) {
  const ui = SpreadsheetApp.getUi();
  const sheet = tdp4ReviewSheet_(SpreadsheetApp.getActiveSpreadsheet(), false);
  const row = tdp4SelectedEditorialRow_(sheet).getRow();
  const record = tdp4ReadEditorialRow_(sheet, row);
  const properties = PropertiesService.getScriptProperties();
  const writing = properties.getProperty('TDP4_EDITORIAL_MODE') === 'WRITE';
  const publishedAt = record.publishedAt || Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', "yyyy-MM-dd'T'HH:mm:ssXXX");
  const article = status === 'published' ? tdp4EditorialArticle_(record, publishedAt) : null;
  if (!article && !record.fileSha) throw Error('Dòng này chưa ghi bài lên GitHub.');
  const prompt = article ? 'Tiêu đề: ' + article.title + '\nTóm tắt: ' + article.summary
    : 'Gỡ bài theo đường dẫn /hoat-dong/' + record.slug + '/';
  const button = ui.alert(writing ? 'Xác nhận ghi vào nhánh v2' : 'Chạy thử',
    prompt + '\n\n' + (writing ? 'Thao tác sẽ ghi thay đổi vào kho GitHub riêng.'
      : 'Chế độ thử chỉ kiểm tra dữ liệu và không ghi lên GitHub.'), ui.ButtonSet.OK_CANCEL);
  if (button !== ui.Button.OK) return;

  tdp4WithEditorialLock_(() => {
    const latest = tdp4ReadEditorialRow_(sheet, row);
    if (JSON.stringify(latest) !== JSON.stringify(record)) {
      throw Error('Dòng vừa thay đổi. Hãy đọc lại rồi xác nhận lần nữa.');
    }
    if (!writing) {
      sheet.getRange(row, 10).setValue('Chạy thử đạt. Chưa ghi GitHub.');
      return;
    }
    const token = properties.getProperty('TDP4_GITHUB_TOKEN');
    if (!token) throw Error('Thiếu TDP4_GITHUB_TOKEN trong Script properties.');
    if (article && !record.publishedAt) {
      sheet.getRange(row, 7).setNumberFormat('@').setValue(publishedAt);
      SpreadsheetApp.flush();
    }
    try {
      const result = tdp4WriteEditorial_(record, article, token);
      sheet.getRange(row, 6, 1, 5).setNumberFormat('@').setValues([[
        article ? 'Đã ghi GitHub' : 'Đã ghi yêu cầu gỡ', publishedAt, result.fileSha,
        result.commitUrl, 'Chưa xác minh trên website'
      ]]);
    } catch (error) {
      sheet.getRange(row, 10).setValue(error.message);
      throw error;
    }
  });
}

function tdp4WriteEditorial_(record, article, token) {
  const {repository, branch} = TDP4_EDITORIAL;
  const endpoint = '/repos/' + repository + '/contents/content/activities/' + record.slug + '.json';
  const previous = tdp4GithubEditorial_('get', endpoint + '?ref=' + branch, token, null, [200, 404]);
  const current = previous.status === 200 ? previous.body : null;
  const currentText = current && Utilities.newBlob(Utilities.base64Decode(current.content.replace(/\s/g, '')))
    .getDataAsString('UTF-8');
  if (!article && !current) throw Error('Không tìm thấy bài cần gỡ trên GitHub.');
  if (!article) {
    const previousArticle = JSON.parse(currentText);
    if (previousArticle.id !== record.slug) throw Error('Mã bài trên GitHub không khớp.');
    article = Object.assign(previousArticle, {status: 'archived'});
  }
  const serialized = JSON.stringify(article, null, 2) + '\n';
  if (current && currentText === serialized) {
    return {fileSha: current.sha, commitUrl: record.fileSha === current.sha ? record.commitUrl : ''};
  }
  if ((current ? current.sha : '') !== record.fileSha) {
    throw Error('Tệp trên GitHub đã thay đổi. Hãy đối chiếu trước khi ghi lại.');
  }
  const payload = {
    message: (article.status === 'archived' ? 'Gỡ bài ' : 'Cập nhật bài ') + record.slug,
    branch,
    content: Utilities.base64Encode(serialized, Utilities.Charset.UTF_8)
  };
  if (current) payload.sha = current.sha;
  const result = tdp4GithubEditorial_('put', endpoint, token, payload, [200, 201]).body;
  return {fileSha: result.content.sha, commitUrl: result.commit.html_url};
}

function tdp4GithubEditorial_(method, endpoint, token, payload, accepted) {
  const options = {
    method,
    headers: {Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28'},
    muteHttpExceptions: true,
    followRedirects: false
  };
  if (payload) {
    options.contentType = 'application/json';
    options.payload = JSON.stringify(payload);
  }
  let response;
  try {
    response = UrlFetchApp.fetch('https://api.github.com' + endpoint, options);
  } catch (_) {
    throw Error('Không xác định được kết quả ghi GitHub. Mở lại đúng dòng và thử lại để đối chiếu.');
  }
  const status = response.getResponseCode();
  if (!accepted.includes(status)) {
    throw Error('GitHub trả HTTP ' + status + '. Kiểm tra quyền, nhánh và trạng thái tệp trước khi thử lại.');
  }
  return {status, body: status === 404 ? null : JSON.parse(response.getContentText())};
}
