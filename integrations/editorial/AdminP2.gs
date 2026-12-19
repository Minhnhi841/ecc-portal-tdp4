const TDP4_ADMIN = {
  qcSelection: 'TDP4_ADMIN_QC_SELECT',
  qcGrant: 'TDP4_ADMIN_QC_GRANT',
  qcTtlMs: 10 * 60 * 1000,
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
      const {record, grant} = current;
      const article = publishing ? tdp4ArticleWithImages_(record, images) : null;
      if (!grant) {
        if (!publishing) tdp4Collection_(record);
        return {status: 'dry-run', message: publishing
          ? 'Chạy thử đăng đạt. Đã kiểm tra nội dung và ảnh. Chưa ghi GitHub.'
          : 'Đã kiểm tra trạng thái trong Sheet. Chưa gửi yêu cầu gỡ tới GitHub.'};
      }
      const props = PropertiesService.getScriptProperties();
      if (props.getProperty(TDP4_ADMIN.qcGrant) !== JSON.stringify(grant) || !tdp4AdminQcEnabled_(grant)) {
        throw Error(TDP4_ADMIN.stale);
      }
      const busy = JSON.stringify({...grant, phase: 'busy'});
      props.setProperty(TDP4_ADMIN.qcGrant, busy);
      const sameDraft = () => {
        try {
          return tdp4AdminRecord_(sheet, row).contentRevision === current.contentRevision;
        } catch (_) {
          return false;
        }
      };
      const beforeChange = () => {
        if (props.getProperty(TDP4_ADMIN.qcGrant) !== busy || !tdp4AdminQcEnabled_(grant) || !sameDraft() ||
            !tdp4AdminQcEnabled_(grant) || props.getProperty(TDP4_ADMIN.qcGrant) !== busy) {
          throw Error(TDP4_ADMIN.stale);
        }
      };
      beforeChange();
      let saved;
      try {
        saved = tdp4SaveEditorial_(sheet, row, record, article, images, true, sameDraft, beforeChange);
      } catch (error) {
        if (String(error.message).startsWith('Không xác định được kết quả ghi GitHub')) {
          throw Error('Không xác định được kết quả ghi GitHub. Phạm vi QC đã khóa. Hãy đối chiếu GitHub và Sheet trước.');
        }
        throw error;
      }
      if (props.getProperty(TDP4_ADMIN.qcGrant) === busy) {
        if (publishing && tdp4AdminQcEnabled_(grant)) {
          SpreadsheetApp.flush();
          const posted = tdp4AdminRecord_(sheet, row);
          const expectedRow = {...record, ...saved};
          if (tdp4Revision_(posted.record) !== tdp4Revision_(expectedRow)) {
            throw Error('Đã ghi GitHub. Dòng duyệt vừa thay đổi. Hãy đối chiếu trước khi thử lại.');
          }
          if (props.getProperty(TDP4_ADMIN.qcGrant) === busy && tdp4AdminQcEnabled_(grant)) {
            props.setProperty(TDP4_ADMIN.qcGrant, JSON.stringify({
              ...grant, phase: 'archive', revision: posted.contentRevision
            }));
          }
        } else {
          props.deleteProperty(TDP4_ADMIN.qcGrant);
        }
      }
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
  const contentRevision = tdp4Hash_(JSON.stringify([record, photos]));
  const scope = tdp4AdminQcGrant_();
  const phase = state === 'pending' ? 'publish' : 'archive';
  const grant = scope && !issue && scope.phase === phase && scope.id === record.key && scope.row === row &&
    scope.revision === contentRevision && tdp4AdminQcEnabled_(scope) ? scope : null;
  const writing = Boolean(grant);
  const revision = tdp4Hash_(JSON.stringify([contentRevision, grant]));
  if (arguments.length > 2 && revision !== expected) throw Error(TDP4_ADMIN.stale);
  return {record, state, writing, revision, issue, contentRevision, grant};
}

function tdp4AdminQcGrant_() {
  const raw = PropertiesService.getScriptProperties().getProperty(TDP4_ADMIN.qcGrant);
  try {
    const grant = JSON.parse(raw);
    if (!grant || !/^[a-f0-9]{64}$/.test(grant.id) || !/^[a-f0-9]{64}$/.test(grant.revision) ||
        !['publish', 'archive', 'busy'].includes(grant.phase) || !Number.isSafeInteger(grant.issuedAt) ||
        !Number.isSafeInteger(grant.row) || grant.row < 2) return null;
    return grant;
  } catch (_) {
    return null;
  }
}

function tdp4AdminQcEnabled_(grant) {
  const now = Date.now();
  const props = PropertiesService.getScriptProperties();
  return now >= grant.issuedAt && now < grant.issuedAt + TDP4_ADMIN.qcTtlMs &&
    !props.getProperty('TDP4_ADMIN_WEB_WRITE') && tdp4Writing_();
}

// These editor entry points require the bound spreadsheet context, which the Web App lacks.
function tdp4ArmAdminQc() {
  tdp4AdminQcEditorOnly_(arguments.length);
  tdp4ArmAdminQc_();
}

function tdp4DisarmAdminQc() {
  tdp4AdminQcEditorOnly_(arguments.length);
  tdp4DisarmAdminQc_();
}

function tdp4AdminQcEditorOnly_(argumentCount) {
  tdp4RequireAdmin_();
  const book = SpreadsheetApp.getActiveSpreadsheet();
  const expected = PropertiesService.getScriptProperties().getProperty('TDP4_ADMIN_SHEET_ID');
  if (argumentCount || !book || !expected || book.getId() !== expected) throw Error(TDP4_ADMIN.forbidden);
}

function tdp4ArmAdminQc_() {
  tdp4WithEditorialLock_(() => {
    const props = PropertiesService.getScriptProperties();
    if (props.getProperty(TDP4_ADMIN.qcGrant)) throw Error('Hãy đối chiếu và xóa phạm vi QC trước.');
    const id = props.getProperty(TDP4_ADMIN.qcSelection);
    const sheet = tdp4AdminSheet_();
    if (!/^[a-f0-9]{64}$/.test(id || '') || sheet.getLastRow() < 2) throw Error('Mã bài QC không hợp lệ.');
    const matches = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1)
      .createTextFinder(id).matchEntireCell(true).matchCase(true).findAll();
    if (matches.length !== 1) throw Error('Mã bài QC phải khớp đúng một dòng.');
    const row = matches[0].getRow();
    const {record, state, issue, contentRevision} = tdp4AdminRecord_(sheet, row);
    if (state !== 'pending' || issue || record.key !== id || !/^\[QC-P2\]\s+\S/.test(record.title) ||
        !record.photos.length) throw Error('Bài QC phải là bản gửi tổng hợp mới có ảnh, ở trạng thái Chờ duyệt.');
    const grant = {id, row, revision: contentRevision, issuedAt: Date.now(), phase: 'publish'};
    if (!tdp4AdminQcEnabled_(grant)) throw Error('Cấu hình ghi QC không hợp lệ.');
    props.deleteProperty(TDP4_ADMIN.qcSelection);
    props.setProperty(TDP4_ADMIN.qcGrant, JSON.stringify(grant));
  });
}

function tdp4DisarmAdminQc_() {
  tdp4WithEditorialLock_(() => {
    const props = PropertiesService.getScriptProperties();
    props.deleteProperty(TDP4_ADMIN.qcGrant);
    props.deleteProperty(TDP4_ADMIN.qcSelection);
  });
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
