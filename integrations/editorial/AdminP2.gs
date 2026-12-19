const TDP4_ADMIN = {
  pending: 'Chờ duyệt',
  published: ['Đã ghi GitHub', 'Đã lên web'],
  forbidden: 'Phiên này không có quyền quản trị. Hãy mở lại bằng tài khoản Google quản trị.',
  stale: 'Bài, ảnh hoặc chế độ ghi vừa thay đổi. Hãy mở lại bài trước khi tiếp tục.'
};

function doGet() {
  try {
    tdp4RequireAdmin_();
    return HtmlService.createHtmlOutputFromFile('AdminP2View').setTitle('Quản trị bài TDP4')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1');
  } catch (_) {
    return HtmlService.createHtmlOutput('<!doctype html><html lang="vi"><title>Quản trị bài TDP4</title><p>' +
      TDP4_ADMIN.forbidden + '</p></html>').addMetaTag('viewport', 'width=device-width, initial-scale=1');
  }
}

function tdp4AdminList(view, before) {
  return tdp4AdminCall_(() => {
    if (!['pending', 'published'].includes(view) ||
        (before != null && (!Number.isSafeInteger(before) || before < 2))) {
      throw Error('Danh sách hoặc vị trí trang không hợp lệ.');
    }
    const sheet = tdp4AdminSheet_();
    const last = Math.min(sheet.getLastRow(), before == null ? Infinity : before - 1);
    const first = Math.max(2, last - 99);
    const items = [];
    if (last < first) return {items, next: null};
    const rows = sheet.getRange(first, 3, last - first + 1, 10).getDisplayValues();
    for (let row = last; row >= first; row--) {
      const [title, , , state, , sha, , , , category] = rows[row - first];
      if (!title || tdp4AdminState_(state, sha) !== view) continue;
      items.push({row, title, category: category || TDP4_EDITORIAL.category});
      if (items.length === 25) return {items, next: row > 2 ? row : null};
    }
    return {items, next: first > 2 ? first : null};
  });
}

function tdp4AdminOpen(row) {
  return tdp4AdminCall_(() => {
    const draft = tdp4AdminRecord_(tdp4AdminSheet_(), row);
    const {record, state, writing, revision, issue} = draft;
    return {
      row, state, revision, writing, issue, title: record.title, body: record.body,
      category: record.category || TDP4_EDITORIAL.category,
      source: record.category === TDP4_EDITORIAL.newsCategory ? tdp4AdminSource_(record.source) : '',
      photos: state === 'pending' ? record.photos.length : 0
    };
  });
}

function tdp4AdminPhoto(row, revision, index) {
  return tdp4AdminCall_(() => {
    const sheet = tdp4AdminSheet_();
    const draft = tdp4AdminRecord_(sheet, row, revision);
    if (draft.state !== 'pending' || !Number.isSafeInteger(index) || !draft.record.photos[index]) {
      throw Error('Không tìm thấy ảnh đã chọn.');
    }
    const data = tdp4P1Photo_(draft.record.photos[index], index, draft.record.key);
    tdp4AdminRecord_(sheet, row, revision);
    return data;
  });
}

function tdp4AdminAct(action, row, revision, confirmed) {
  return tdp4AdminCall_(() => {
    if (!['publish', 'archive'].includes(action) || confirmed !== true) {
      throw Error('Hãy xác nhận đúng thao tác trên bài đang mở.');
    }
    const sheet = tdp4AdminSheet_();
    const draft = tdp4AdminRecord_(sheet, row, revision);
    const publishing = action === 'publish';
    if (draft.state !== (publishing ? 'pending' : 'published')) {
      throw Error('Trạng thái hiện tại của bài không cho phép thao tác này.');
    }
    if (draft.issue) throw Error(draft.issue);
    const images = publishing ? draft.record.photos.map((id, index) => tdp4PrepareImage_(draft.record.slug, {
      data: tdp4P1Photo_(id, index, draft.record.key),
      alt: ''
    })) : [];

    return tdp4WithEditorialLock_(() => {
      tdp4RequireAdmin_();
      const current = tdp4AdminRecord_(sheet, row, revision);
      const {record, writing} = current;
      const article = publishing ? tdp4ArticleWithImages_(record, images) : null;
      if (!writing) {
        if (!publishing) tdp4Collection_(record);
        return {status: 'dry-run', message: publishing
          ? 'Chạy thử đăng đạt. Đã kiểm tra nội dung và ảnh. Chưa ghi GitHub.'
          : 'Đã kiểm tra trạng thái trong Sheet. Chưa gửi yêu cầu gỡ tới GitHub.'};
      }
      const guard = publishedAt => {
        try {
          const expectedRow = {...record, publishedAt};
          return tdp4Revision_(tdp4ReadEditorialRow_(sheet, row)) === tdp4Revision_(expectedRow);
        } catch (_) {
          return false;
        }
      };
      tdp4SaveEditorial_(sheet, row, record, article, images, true, guard);
      return {status: 'written', message: publishing
        ? 'Đã ghi bài vào GitHub. Chưa xác minh bài hiển thị trên website.'
        : 'Đã ghi yêu cầu gỡ vào GitHub. Chưa xác minh bài biến mất khỏi website.'};
    });
  });
}

function tdp4RequireAdmin_() {
  const email = value => String(value || '').trim().toLowerCase();
  const allowed = email(PropertiesService.getScriptProperties().getProperty('TDP4_ADMIN_EMAIL'));
  if (!allowed || email(Session.getActiveUser().getEmail()) !== allowed ||
      email(Session.getEffectiveUser().getEmail()) !== allowed) throw Error(TDP4_ADMIN.forbidden);
}

function tdp4AdminSheet_() {
  const id = PropertiesService.getScriptProperties().getProperty('TDP4_ADMIN_SHEET_ID');
  if (!/^[A-Za-z0-9_-]+$/.test(id || '')) throw Error('Web App chưa được cấu hình bảng biên tập.');
  const book = SpreadsheetApp.openById(id);
  tdp4ResponseSheet_(book);
  return tdp4ReviewSheet_(book, false);
}

function tdp4AdminState_(state, sha) {
  if (state === TDP4_ADMIN.pending && !sha) return 'pending';
  if (TDP4_ADMIN.published.includes(state) && /^[a-f0-9]{40}$/.test(sha)) return 'published';
  return null;
}

function tdp4AdminRecord_(sheet, row, expected) {
  if (!Number.isSafeInteger(row) || row < 2 || row > sheet.getLastRow()) {
    throw Error('Không tìm thấy dòng bài. Hãy mở lại danh sách.');
  }
  if (arguments.length > 2 && !/^[a-f0-9]{64}$/.test(typeof expected === 'string' ? expected : '')) {
    throw Error(TDP4_ADMIN.stale);
  }
  const record = tdp4ReadEditorialRow_(sheet, row);
  const state = tdp4AdminState_(record.state, record.fileSha);
  if (!state) throw Error('Trạng thái hiện tại của bài không cho phép thao tác này.');
  const writing = tdp4Writing_() && PropertiesService.getScriptProperties().getProperty('TDP4_ADMIN_WEB_WRITE') === 'WRITE';
  let issue = '';
  const photos = state === 'pending' ? record.photos.map((id, index) => {
    try {
      const file = tdp4FormFile_(id, index);
      return [file.getLastUpdated().getTime(), file.getSize(), file.getMimeType()];
    } catch (_) {
      issue = 'Ảnh ' + (index + 1) + ' không hợp lệ hoặc không đọc được. Hãy kiểm tra bản gửi từ Sheet.';
      return null;
    }
  }) : [];
  if (state === 'pending') {
    try {
      tdp4P1CheckReady_(record);
      if (record.category === TDP4_EDITORIAL.newsCategory) tdp4AdminSource_(record.source, true);
      tdp4EditorialArticle_(record, tdp4PublishedAt_(record));
    } catch (error) {
      issue = tdp4AdminError_(error);
    }
  }
  const revision = tdp4Hash_(JSON.stringify([record, photos, writing]));
  if (arguments.length > 2 && revision !== expected) throw Error(TDP4_ADMIN.stale);
  return {record, state, writing, revision, issue};
}

function tdp4AdminSource_(source, required) {
  try {
    if (source.length > 2048 || /[\\<>"\u0000-\u0020\u007f]/.test(source)) throw Error();
    const port = /^https:\/\/[^:/?#]+:(\d+)/i.exec(source);
    if (port && (+port[1] < 1 || +port[1] > 65535)) throw Error();
    return tdp4NewsSource_(source);
  } catch (_) {
    if (required) throw Error('Tin tức cần liên kết HTTPS hợp lệ tới nguồn công khai đã được người duyệt đối chiếu.');
    return '';
  }
}

function tdp4AdminCall_(action) {
  try {
    tdp4RequireAdmin_();
    return action();
  } catch (error) {
    throw Error(tdp4AdminError_(error));
  }
}

function tdp4AdminError_(error) {
  const message = String(error && error.message || '');
  const known = /^(Phiên này |Bài, ảnh |Danh sách |Web App chưa |Không tìm thấy |Hãy xác nhận |Trạng thái hiện tại |Mã bài |Cột ảnh |Mỗi bài |Ảnh \d+ |Dòng duyệt |Tin tức |Tiêu đề, |Chuyên mục |Giờ đăng |P1 · |Tệp trên GitHub |GitHub trả HTTP |Đã ghi GitHub\. Dòng duyệt vừa thay đổi\. |Không xác định được kết quả ghi GitHub[. ]|Đang có thao tác khác)/;
  return known.test(message) && message.length <= 280
    ? message : 'Không thể hoàn tất thao tác. Hãy mở lại bài hoặc kiểm tra cấu hình quản trị.';
}
