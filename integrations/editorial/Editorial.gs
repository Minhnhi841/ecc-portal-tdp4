const TDP4_EDITORIAL = {
  repository: 'Minhnhi841/ecc-portal-tdp4',
  branch: 'v2',
  responseSheetId: 718024287,
  reviewTab: 'Duyệt bài',
  uploadFolder: '1nug615FnW5NTbR57zEZaoaBUj6kdG_991zOSwGuvZt5bYzGqAeCySa51ADKIk4oopt97BQaq',
  maximumPhotos: 5,
  maximumUploadBytes: 10 * 1024 * 1024,
  maximumPhotoBytes: 1024 * 1024,
  maximumPhotoEdge: 1600,
  headers: ['Mã bản gửi', 'Đường dẫn bài', 'Tiêu đề', 'Tóm tắt', 'Nội dung đăng',
    'Trạng thái', 'Giờ đăng (ISO)', 'SHA tệp', 'Commit GitHub', 'Kết quả', 'Ảnh từ Form', 'Chuyên mục', 'Nguồn tin đã xác minh (HTTPS)'],
  category: 'Hoạt động khu dân cư',
  newsCategory: 'Tin tức'
};

function addTdp4EditorialMenu_() {
  SpreadsheetApp.getUi().createMenu('TDP4')
    .addItem('Khởi tạo tab Duyệt bài', 'setupTdp4Editorial')
    .addItem('Đưa bản gửi vào duyệt', 'importTdp4EditorialResponse')
    .addItem('Kiểm tra lại bản gửi', 'tdp4RetryEditorialIntake')
    .addSeparator()
    .addItem('Duyệt và đăng', 'publishTdp4Activity')
    .addItem('Xem trước bài và ảnh', 'previewTdp4Activity')
    .addItem('Gỡ bài khỏi website', 'archiveTdp4Activity')
    .addToUi();
}

function onOpen(event) {
  if (!event || !event.source || typeof event.source.getId !== 'function') return;
  addTdp4EditorialMenu_();
}

function setupTdp4Editorial() {
  tdp4EditorialAction_(() => {
    ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL);
    const book = SpreadsheetApp.getActiveSpreadsheet();
    tdp4WithEditorialLock_(() => {
      tdp4ResponseColumns_(tdp4ResponseSheet_(book));
      const sheet = tdp4ReviewSheet_(book, true);
      tdp4BackfillPhotos_(tdp4ResponseSheet_(book), sheet);
      book.setActiveSheet(sheet);
    });
  });
}

function importTdp4EditorialResponse() {
  tdp4EditorialAction_(() => {
    const book = SpreadsheetApp.getActiveSpreadsheet();
    const source = tdp4ResponseSheet_(book);
    const row = tdp4SelectedEditorialRow_(source).getRow();
    const headers = source.getRange(1, 1, 1, source.getLastColumn()).getDisplayValues()[0];
    const category = headers.indexOf(TDP4_P1.categoryQuestion);
    const link = headers.indexOf(TDP4_P1.sourceQuestion);
    if ((category >= 0 && source.getRange(row, category + 1).getValue()) ||
        (link >= 0 && source.getRange(row, link + 1).getValue())) {
      const draft = tdp4P1Intake_(source, row);
      book.setActiveSheet(draft.sheet);
      draft.sheet.setActiveRange(draft.sheet.getRange(draft.row, 3));
      return;
    }
    tdp4ImportLegacyEditorialResponse_();
  });
}

function tdp4ImportLegacyEditorialResponse_() {
  tdp4WithEditorialLock_(() => {
    const book = SpreadsheetApp.getActiveSpreadsheet();
    const source = tdp4ResponseSheet_(book);
    const range = tdp4SelectedEditorialRow_(source);
    const columns = tdp4ResponseColumns_(source);
    const width = Math.max(...Object.values(columns)) + 1;
    const values = source.getRange(range.getRow(), 1, 1, width).getValues()[0];
    const [stamp, title, body] = tdp4ResponseText_(values, columns);
    if (!stamp || !title || !body) throw Error('Dòng đã chọn thiếu thời điểm gửi, tiêu đề hoặc nội dung.');
    const key = tdp4Hash_(JSON.stringify([stamp, title, body]));
    const photos = tdp4PhotoLinks_(source.getRange(range.getRow(), columns.photos + 1),
      values[columns.photos]);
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
    tdp4SetPhotoCell_(review, row, photos);
    book.setActiveSheet(review);
    review.setActiveRange(review.getRange(row, 3));
  });
}

function publishTdp4Activity() {
  tdp4EditorialAction_(() => {
    const book = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = tdp4ReviewSheet_(book, false);
    const row = tdp4SelectedEditorialRow_(sheet).getRow();
    const record = tdp4ReadEditorialRow_(sheet, row);
    tdp4P1CheckReady_(record);
    const revision = tdp4Revision_(record);
    const article = tdp4EditorialArticle_(record, tdp4PublishedAt_(record));
    const ui = SpreadsheetApp.getUi();
    const writing = tdp4Writing_();
    const heading = writing ? 'Xác nhận đăng bài' : 'Chạy thử bài';
    const note = article.title + '\n' + article.category + ' · ' + record.photos.length + ' ảnh\n\n' + article.summary;
    let choices = [];
    if (record.photos.length) {
      const answer = ui.prompt(heading, note + '\n\nĐể trống và nhấn OK để dùng tất cả ảnh. Muốn chọn riêng, nhập số ảnh theo thứ tự, ví dụ 2,1. Ảnh đầu làm ảnh bìa.', ui.ButtonSet.OK_CANCEL);
      if (answer.getSelectedButton() !== ui.Button.OK) return;
      const input = answer.getResponseText().trim();
      choices = input ? input.split(/[,;]/).map(v => {
        const m = /^([1-5])(?:\s*[-:]\s*(.{1,300}))?$/.exec(v.trim());
        if (!m || +m[1] > record.photos.length) throw Error('Số ảnh không hợp lệ. Hãy chọn lại.');
        return {index: +m[1] - 1, alt: m[2] || ''};
      }) : record.photos.map((_, index) => ({index, alt:''}));
      if (new Set(choices.map(c => c.index)).size !== choices.length) throw Error('Mỗi ảnh chỉ chọn một lần.');
    } else if (ui.alert(heading, note, ui.ButtonSet.OK_CANCEL) !== ui.Button.OK) return;
    tdp4CheckReview_(sheet, row, revision, writing);
    book.toast('Đang xử lý bài và ảnh…', 'TDP4', 15);
    const items = choices.map(c => ({...c, data: record.note === TDP4_P1.ready ?
      tdp4P1Photo_(record.photos[c.index], c.index, record.key) :
      tdp4MenuPhoto_(record.photos[c.index], c.index)}));
    const result = tdp4SubmitEditorial_(row, revision, writing, items);
    book.toast(result.message, 'TDP4', 8);
  });
}

function tdp4MenuPhoto_(id, index) {
  const file = tdp4FormFile_(id, index);
  const max = TDP4_EDITORIAL.maximumPhotoBytes;
  function jpeg(blob) {
    if (!blob) return null;
    const bytes = (blob.getContentType() === 'image/jpeg' ? blob : blob.getAs('image/jpeg')).getBytes();
    if (bytes.length > max) return null;
    return Utilities.base64Encode(tdp4CleanJpeg_(bytes).bytes);
  }
  if (file.getSize() <= max) {
    try { const data = jpeg(file.getBlob()); if (data) return data; } catch (_) {}
  }
  try {
    const metadata = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(id) + '?fields=thumbnailLink', {
      headers: {Authorization: 'Bearer ' + ScriptApp.getOAuthToken()}, muteHttpExceptions:true, followRedirects:false
    });
    const url = JSON.parse(metadata.getContentText()).thumbnailLink;
    if (/^https:\/\/[a-z0-9.-]+\.googleusercontent\.com\//i.test(url) && /=s\d+$/.test(url)) {
      for (const size of [1600,1200,900]) {
        const response = UrlFetchApp.fetch(url.replace(/=s\d+$/, '=s' + size), {muteHttpExceptions:true, followRedirects:false});
        if (response.getResponseCode() !== 200) break;
        try { const data = jpeg(response.getBlob()); if (data) return data; } catch (_) {}
      }
    }
  } catch (_) {}
  throw Error('Ảnh ' + (index + 1) + ' chưa chuyển được sang JPEG. Hãy dùng JPEG tối đa 1600 px và 1 MB hoặc chọn ảnh khác.');
}

function previewTdp4Activity() {
  tdp4EditorialAction_(() => {
    const sheet = tdp4ReviewSheet_(SpreadsheetApp.getActiveSpreadsheet(), false);
    const row = tdp4SelectedEditorialRow_(sheet).getRow();
    const record = tdp4ReadEditorialRow_(sheet, row);
    const article = tdp4EditorialArticle_(record, tdp4PublishedAt_(record));
    const dialog = HtmlService.createTemplateFromFile('ReviewPhotos');
    const initialPhotos = record.photos.map((id, index) => {
      try {
        const jpeg = record.note === TDP4_P1.ready ?
          tdp4P1Photo_(id, index, record.key) : tdp4MenuPhoto_(id, index);
        const photo = {type:'image/jpeg', data:jpeg};
        return photo;
      } catch (error) {
        return {error: /^Ảnh /.test(error.message) ? error.message : 'Không đọc được tệp. Kiểm tra quyền Drive của tài khoản quản trị.'};
      }
    });
    dialog.data = {
      initialPhotos, article, collection: tdp4Collection_(record),
      row, revision: tdp4Revision_(record), title: record.title, summary: record.summary,
      category: record.category || TDP4_EDITORIAL.category, source: record.source,
      body: record.body, count: record.photos.length, maximumEdge: TDP4_EDITORIAL.maximumPhotoEdge,
      maximumBytes: TDP4_EDITORIAL.maximumPhotoBytes, writing: tdp4Writing_()
    };
    SpreadsheetApp.getUi().showModalDialog(dialog.evaluate().setWidth(720).setHeight(640), 'Xem trước bài và ảnh');
  });
}

function archiveTdp4Activity() {
  tdp4EditorialAction_(() => {
    const ui = SpreadsheetApp.getUi();
    const sheet = tdp4ReviewSheet_(SpreadsheetApp.getActiveSpreadsheet(), false);
    const row = tdp4SelectedEditorialRow_(sheet).getRow();
    const record = tdp4ReadEditorialRow_(sheet, row);
    if (!record.fileSha) throw Error('Dòng này chưa ghi bài lên GitHub.');
    const writing = tdp4Writing_();
    const choice = ui.alert(writing ? 'Xác nhận gỡ bài' : 'Chạy thử',
      'Gỡ bài ' + record.title + ' khỏi bản dựng kế tiếp.', ui.ButtonSet.OK_CANCEL);
    if (choice !== ui.Button.OK) return;
    tdp4WithEditorialLock_(() => {
      tdp4CheckReview_(sheet, row, tdp4Revision_(record), writing);
      tdp4SaveEditorial_(sheet, row, record, null, [], writing);
    });
  });
}

function tdp4EditorialAction_(action) {
  tdp4RequireAdmin_();
  try {
    action();
  } catch (error) {
    SpreadsheetApp.getUi().alert('TDP4', error.message, SpreadsheetApp.getUi().ButtonSet.OK);
  }
}

function tdp4WithEditorialLock_(action) {
  const lock = LockService.getScriptLock();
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
    body: headers.indexOf('Nội dung đăng tải'),
    photos: headers.indexOf('Hình ảnh hoạt động')
  };
  if (Object.values(columns).some(index => index < 0)) {
    throw Error('Tab phản hồi thiếu cột Timestamp, Tên hoạt động, Nội dung đăng tải hoặc Hình ảnh hoạt động.');
  }
  return columns;
}

function tdp4ReviewSheet_(book, create) {
  let sheet = book.getSheetByName(TDP4_EDITORIAL.reviewTab);
  const headers = TDP4_EDITORIAL.headers;
  if (!sheet && create) {
    sheet = book.insertSheet(TDP4_EDITORIAL.reviewTab);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers])
      .setFontWeight('bold').setBackground('#eceff1');
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(3, 240);
    sheet.setColumnWidths(4, 2, 320);
    sheet.setColumnWidths(6, 5, 180);
    sheet.setColumnWidth(11, 240);
  }
  if (!sheet || sheet.getRange(1, 1, 1, 10).getDisplayValues()[0]
    .some((value, index) => value !== headers[index])) {
    throw Error('Tab Duyệt bài chưa có hoặc tiêu đề cột đã thay đổi. Hãy kiểm tra cấu trúc tab.');
  }
  for (let index = 10; index < headers.length; index++) {
    const column = index + 1;
    if (sheet.getMaxColumns() < column && create) sheet.insertColumnAfter(index);
    const header = sheet.getMaxColumns() >= column ? sheet.getRange(1, column) : null;
    if (create && header && !header.getDisplayValue() && sheet.getLastColumn() === index) {
      header.setValue(headers[index]).setFontWeight('bold').setBackground('#eceff1');
      sheet.setColumnWidth(column, 240);
    }
    if (!header || header.getDisplayValue() !== headers[index]) {
      throw Error('Hãy chạy TDP4 → Khởi tạo tab Duyệt bài để cập nhật các cột.');
    }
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
  const [key, slug, title, summary, body, state, publishedAt, fileSha, commitUrl, note, , category, source] =
    range.getDisplayValues()[0];
  if (!/^[0-9a-f]{64}$/.test(key) || !/^hoat-dong-[0-9a-f-]{36}$/.test(slug) ||
      (fileSha && !/^[0-9a-f]{40}$/.test(fileSha))) {
    throw Error('Mã bài hoặc SHA không hợp lệ. Hãy dùng menu để nhập dòng từ tab phản hồi.');
  }
  const photos = tdp4PhotoLinks_(sheet.getRange(row, 11), range.getValues()[0][10]);
  return {key, slug, title, summary, body, state, publishedAt, fileSha, commitUrl, note, photos, category: category.trim(), source: source.trim()};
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
    category: tdp4Collection_(record) === 'news' ? TDP4_EDITORIAL.newsCategory : TDP4_EDITORIAL.category,
    title: record.title.trim(),
    summary: record.summary.trim(),
    body: record.body.trim(),
    ...(tdp4Collection_(record) === 'news' ? { sourceUrl: tdp4NewsSource_(record.source), sourceName: 'Nguồn tin đã xác minh' } : {})
  };
}

function tdp4Collection_(record) {
  if (record.category === TDP4_EDITORIAL.newsCategory) return 'news';
  if (!record.category || record.category === TDP4_EDITORIAL.category) return 'activities';
  throw Error('Chuyên mục phải là Hoạt động khu dân cư hoặc Tin tức.');
}

function tdp4NewsSource_(source) {
  if (!/^https:\/\/(?:[a-z0-9-]+\.)+[a-z0-9-]+(?::\d+)?(?:[/?#][^\s]*)?$/i.test(source || '')) {
    throw Error('Tin tức cần liên kết HTTPS tới nguồn công khai đã được người duyệt xác minh.');
  }
  return source;
}

function tdp4CheckReview_(sheet, row, revision, writing) {
  const record = tdp4ReadEditorialRow_(sheet, row);
  if (tdp4Revision_(record) !== revision || (writing !== undefined && writing !== tdp4Writing_())) {
    throw Error('Bài hoặc chế độ ghi vừa thay đổi. Hãy mở lại cửa sổ duyệt.');
  }
  return record;
}

function tdp4PublishedAt_(record) {
  return record.publishedAt || Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', "yyyy-MM-dd'T'HH:mm:ssXXX");
}

function tdp4Writing_() {
  return PropertiesService.getScriptProperties().getProperty('TDP4_EDITORIAL_MODE') === 'WRITE';
}

function tdp4Revision_(record) {
  return tdp4Hash_(JSON.stringify(record));
}

function tdp4Hash_(text) {
  return tdp4Hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text, Utilities.Charset.UTF_8));
}

function tdp4Hex_(bytes) {
  return bytes.map(byte => (byte & 255).toString(16).padStart(2, '0')).join('');
}

function tdp4SaveEditorial_(sheet, row, record, article, images, writing, guard, beforeChange) {
  if (!writing) {
    const result = 'Chạy thử đạt · ' + images.length + ' ảnh · chưa ghi GitHub.';
    sheet.getRange(row, 10).setValue(result);
    return result;
  }
  const token = PropertiesService.getScriptProperties().getProperty('TDP4_GITHUB_TOKEN');
  if (!token) throw Error('Thiếu TDP4_GITHUB_TOKEN trong Script properties.');
  const publishedAt = article ? article.publishedAt : record.publishedAt;
  if (!beforeChange && article && !record.publishedAt) {
    sheet.getRange(row, 7).setNumberFormat('@').setValue(publishedAt);
    SpreadsheetApp.flush();
  }
  try {
    const result = tdp4WriteEditorial_(record, article, token, images, beforeChange);
    if (guard && !guard(publishedAt)) {
      throw Error('Đã ghi GitHub. Dòng duyệt vừa thay đổi. Hãy đối chiếu trước khi thử lại.');
    }
    const state = article ? 'Đã ghi GitHub' : 'Đã ghi yêu cầu gỡ';
    const note = 'Chờ kiểm tra trên bản dựng website.';
    sheet.getRange(row, 6, 1, 5).setNumberFormat('@').setValues([[
      state, publishedAt, result.fileSha, result.commitUrl, note
    ]]);
    if (beforeChange) return {state, publishedAt, fileSha: result.fileSha, commitUrl: result.commitUrl, note};
    return state + '. ' + note;
  } catch (error) {
    if (!beforeChange && (!guard || guard(publishedAt))) sheet.getRange(row, 10).setValue(error.message);
    throw error;
  }
}

function tdp4WriteEditorial_(record, article, token, images, beforeChange) {
  const {repository, branch} = TDP4_EDITORIAL;
  const archive = !article;
  const base = '/repos/' + repository;
  const ref = '/git/refs/heads/' + branch;
  const head = tdp4GithubEditorial_('get', base + '/git/ref/heads/' + branch, token, null, [200]).body.object.sha;
  const path = 'content/' + tdp4Collection_(record) + '/' + record.slug + '.json';
  const existing = tdp4GithubEditorial_('get', base + '/contents/' + path + '?ref=' + head, token, null, [200, 404]);
  const current = existing.body;
  const currentText = current && Utilities.newBlob(Utilities.base64Decode(current.content.replace(/\s/g, '')))
    .getDataAsString('UTF-8');
  const previousArticle = current && JSON.parse(currentText);
  if (beforeChange && (archive ? current?.sha !== record.fileSha || previousArticle?.status !== 'published' : current)) {
    throw Error('Tệp trên GitHub đã thay đổi. Hãy đối chiếu trước khi ghi lại.');
  }
  if (archive) {
    if (!previousArticle || previousArticle.id !== record.slug) throw Error('Không tìm thấy bài cần gỡ trên GitHub.');
    article = Object.assign(previousArticle, {status: 'archived'});
  }
  const serialized = JSON.stringify(article, null, 2) + '\n';
  if (currentText === serialized) {
    return {fileSha: current.sha, commitUrl: record.fileSha === current.sha && record.commitUrl
      ? record.commitUrl : 'https://github.com/' + repository + '/commit/' + head};
  }
  if ((current ? current.sha : '') !== record.fileSha) {
    throw Error('Tệp trên GitHub đã thay đổi. Hãy đối chiếu trước khi ghi lại.');
  }

  const commit = tdp4GithubEditorial_('get', base + '/git/commits/' + head, token, null, [200]).body;
  const change = (method, path, payload, status) => {
    if (beforeChange) beforeChange();
    return tdp4GithubEditorial_(method, base + path, token, payload, [status]).body;
  };
  const blob = (content, encoding) => change('post', '/git/blobs', {content, encoding}, 201).sha;
  const fileSha = blob(serialized, 'utf-8');
  const entry = (entryPath, sha) => ({path: entryPath, mode: '100644', type: 'blob', sha});
  const changes = [entry(path, fileSha)];
  if (!archive) {
    const imagePaths = new Set(images.map(image => image.path));
    const managed = new RegExp('^media/' + record.slug + '-[a-f0-9]{64}\\.jpg$');
    const previousPaths = new Set((previousArticle?.gallery || []).map(image => image.path));
    for (const oldPath of previousPaths) {
      if (managed.test(oldPath) && !imagePaths.has(oldPath)) changes.push(entry(oldPath, null));
    }
    for (const image of new Map(images.map(item => [item.path, item])).values()) {
      changes.push(entry(image.path, blob(image.base64, 'base64')));
    }
  }
  const updatedTree = change('post', '/git/trees', {base_tree: commit.tree.sha, tree: changes}, 201);
  const updatedCommit = change('post', '/git/commits', {
    message: (archive ? 'Gỡ bài ' : 'Cập nhật bài ') + record.slug, tree: updatedTree.sha, parents: [head]
  }, 201);
  change('patch', ref, {sha: updatedCommit.sha, force: false}, 200);
  return {fileSha, commitUrl: updatedCommit.html_url};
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

function tdp4ResponseText_(values, columns) {
  return [values[columns.stamp], String(values[columns.title] || '').trim(),
    String(values[columns.body] || '').trim()];
}

function tdp4BackfillPhotos_(source, review) {
  const lastReview = review.getLastRow();
  const lastResponse = source.getLastRow();
  if (lastReview < 2 || lastResponse < 2) return;
  const pending = new Map(review.getRange(2, 1, lastReview - 1, 11).getDisplayValues()
    .map((values, index) => [values[0], {row: index + 2, photos: values[10]}])
    .filter(([key, value]) => key && !value.photos));
  if (!pending.size) return;
  const columns = tdp4ResponseColumns_(source);
  const values = source.getRange(2, 1, lastResponse - 1, Math.max(...Object.values(columns)) + 1).getValues();
  values.forEach((response, index) => {
    const [stamp, title, body] = tdp4ResponseText_(response, columns);
    if (!stamp || !title || !body) return;
    const draft = pending.get(tdp4Hash_(JSON.stringify([stamp, title, body])));
    if (!draft) return;
    const cell = source.getRange(index + 2, columns.photos + 1);
    try {
      tdp4SetPhotoCell_(review, draft.row, tdp4PhotoLinks_(cell, response[columns.photos]));
    } catch (error) {
      review.getRange(draft.row, 11).setValue('Mở lại bản gửi từ Form để kiểm tra liên kết ảnh.');
    }
  });
}

function tdp4PhotoLinks_(cell, value) {
  const rich = cell.getRichTextValue();
  const richLinks = rich ? rich.getRuns().map(run => run.getLinkUrl()).filter(Boolean) : [];
  const text = String(value || '').trim();
  const candidates = richLinks.length ? richLinks : text ? text.split(/[\s,]+/) : [];
  const ids = [...new Set(candidates.map(url => {
    const result = /^https:\/\/drive\.google\.com\/(?:open\?id=([A-Za-z0-9_-]{10,})|file\/d\/([A-Za-z0-9_-]{10,})(?:\/(?:view|edit))?)(?:[?&#].*)?$/.exec(url);
    if (!result) throw Error('Cột ảnh chứa liên kết Drive không hợp lệ.');
    return result[1] || result[2];
  }))];
  if (ids.length > TDP4_EDITORIAL.maximumPhotos) throw Error('Mỗi bài chỉ nhận tối đa 5 ảnh.');
  return ids;
}

function tdp4SetPhotoCell_(sheet, row, photos) {
  sheet.getRange(row, 11).setNumberFormat('@').setValue(photos.map(id =>
    'https://drive.google.com/open?id=' + id).join('\n'));
}

function tdp4FormFile_(id, index) {
  const file = DriveApp.getFileById(id);
  const parents = file.getParents();
  let accepted = false;
  while (parents.hasNext()) {
    if (parents.next().getId() === TDP4_EDITORIAL.uploadFolder) accepted = true;
  }
  if (!accepted || file.isTrashed()) throw Error('Ảnh ' + (index + 1) + ' nằm ngoài thư mục nhận ảnh của Form.');
  const type = file.getMimeType();
  if (!/^image\/(?:jpeg|png|webp|gif|bmp|heic|heif|tiff|avif)$/.test(type) ||
      file.getSize() > TDP4_EDITORIAL.maximumUploadBytes) {
    throw Error('Ảnh ' + (index + 1) + ' sai định dạng hoặc vượt 10 MB.');
  }
  return file;
}

function tdp4SubmitEditorial_(row, revision, writing, selected) {
  return tdp4WithEditorialLock_(() => {
    const sheet = tdp4ReviewSheet_(SpreadsheetApp.getActiveSpreadsheet(), false);
    const record = tdp4CheckReview_(sheet, row, revision, writing);
    tdp4P1CheckReady_(record);
    if (!Array.isArray(selected) || selected.length > record.photos.length ||
        (record.photos.length && !selected.length)) {
      throw Error('Chọn ít nhất một ảnh hợp lệ trong bản gửi có ảnh.');
    }
    const indexes = new Set();
    const images = selected.map(item => {
      if (!Number.isInteger(item.index) || !record.photos[item.index] || indexes.has(item.index)) {
        throw Error('Ảnh đã chọn không khớp với bản gửi.');
      }
      indexes.add(item.index);
      return tdp4PrepareImage_(record.slug, item);
    });
    const article = tdp4ArticleWithImages_(record, images);
    const message = tdp4SaveEditorial_(sheet, row, record, article, images, writing);
    return {
      message,
      preview: writing ? null : {collection: tdp4Collection_(record), article, images}
    };
  });
}

function tdp4ArticleWithImages_(record, images) {
  const article = tdp4EditorialArticle_(record, tdp4PublishedAt_(record));
  if (images.length) {
    article.gallery = images.map((image, index) => ({
      path: image.path, alt: image.alt || article.title + ' · ảnh ' + (index + 1),
      width: image.width, height: image.height
    }));
  }
  return article;
}

function tdp4PrepareImage_(slug, item) {
  const max = TDP4_EDITORIAL.maximumPhotoBytes;
  if (typeof item.data !== 'string' || item.data.length > Math.ceil(max / 3) * 4 ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(item.data) || typeof item.alt !== 'string' || item.alt.length > 300) {
    throw Error('Dữ liệu JPEG hoặc mô tả ảnh vượt giới hạn.');
  }
  const bytes = Utilities.base64Decode(item.data);
  if (bytes.length > max) throw Error('Ảnh sau tối ưu vượt 1 MB.');
  const jpeg = tdp4CleanJpeg_(bytes);
  const digest = tdp4Hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, jpeg.bytes));
  return {path: 'media/' + slug + '-' + digest + '.jpg', base64: Utilities.base64Encode(jpeg.bytes),
    width: jpeg.width, height: jpeg.height, alt: item.alt.trim()};
}

function tdp4CleanJpeg_(bytes) {
  const at = index => bytes[index] & 255;
  const word = index => at(index) * 256 + at(index + 1);
  const invalid = () => Error('Ảnh JPEG sau tối ưu không hợp lệ.');
  if (bytes.length < 4 || word(0) !== 0xffd8 || word(bytes.length - 2) !== 0xffd9) throw invalid();
  const image = bytes.slice(0, 2);
  let offset = 2;
  let width = 0;
  let height = 0;
  while (offset + 4 <= bytes.length) {
    const marker = word(offset);
    const size = word(offset + 2);
    const end = offset + 2 + size;
    if ((marker >>> 8) !== 255 || size < 2 || end > bytes.length) throw invalid();
    if (marker === 0xffc0 || marker === 0xffc1 || marker === 0xffc2) {
      if (size < 8) throw invalid();
      height = word(offset + 5);
      width = word(offset + 7);
    }
    if (marker === 0xffda) {
      const max = TDP4_EDITORIAL.maximumPhotoEdge;
      if (!width || !height || width > max || height > max) throw invalid();
      return {bytes: image.concat(bytes.slice(offset)), width, height};
    }
    if (!(marker >= 0xffe1 && marker <= 0xffef) && marker !== 0xfffe) {
      for (let index = offset; index < end; index++) image.push(bytes[index]);
    }
    offset = end;
  }
  throw invalid();
}