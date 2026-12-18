const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');

function editor() {
  let remote = null;
  let puts = 0;
  let loseReply = false;
  let payload;
  const utilities = {
    Charset: {UTF_8: 'UTF-8'},
    base64Encode: text => Buffer.from(text).toString('base64'),
    base64Decode: text => Buffer.from(text, 'base64'),
    newBlob: bytes => ({getDataAsString: () => bytes.toString()})
  };
  const response = (code, body) => ({
    getResponseCode: () => code,
    getContentText: () => JSON.stringify(body)
  });
  const urlFetch = {
    fetch(url, options) {
      assert.match(url, /^https:\/\/api\.github\.com\/repos\/Minhnhi841\/ecc-portal-tdp4\/contents\/content\/activities\//);
      if (options.method === 'get') {
        assert.ok(url.endsWith('?ref=v2'));
        return response(remote ? 200 : 404, remote);
      }
      payload = JSON.parse(options.payload);
      assert.equal(payload.branch, 'v2');
      assert.equal(payload.sha || '', remote?.sha || '');
      remote = {content: payload.content, sha: String(++puts).repeat(40)};
      if (loseReply) {
        loseReply = false;
        throw Error('simulated timeout');
      }
      return response(puts === 1 ? 201 : 200, {content: remote, commit: {html_url: 'https://github.com/test'}});
    }
  };
  const context = vm.createContext({Utilities: utilities, UrlFetchApp: urlFetch});
  vm.runInContext(fs.readFileSync(__dirname + '/Editorial.gs', 'utf8'), context);
  const slug = 'hoat-dong-4ad77d2b-e26a-4b82-9e4a-355984e67d3f';
  const row = {slug, title: 'Bài thử TDP4', summary: 'Tóm tắt thử', body: 'Nội dung thử', fileSha: '',
    privateId: 'internal', image: 'https://drive.google.com/private'};
  const article = context.tdp4EditorialArticle_(row, '2020-01-01T12:00:00+07:00');
  return {
    context, row, article,
    write(articleToWrite) { return context.tdp4WriteEditorial_(row, articleToWrite, 'test-only'); },
    setLoseReply() { loseReply = true; },
    editRemote() { remote.sha = 'f'.repeat(40); },
    puts: () => puts,
    lastArticle: () => JSON.parse(Buffer.from(payload.content, 'base64'))
  };
}

test('publishes only reviewed text, retries without duplicate writes, updates and archives the same article', () => {
  const e = editor();
  const created = e.write(e.article);
  Object.assign(e.row, created);
  assert.equal(e.lastArticle().title, 'Bài thử TDP4');
  assert.equal(e.lastArticle().privateId, undefined);
  assert.equal(e.lastArticle().image, undefined);
  assert.equal(e.write(e.article).fileSha, created.fileSha);
  assert.equal(e.puts(), 1);
  const revised = e.write({...e.article, title: 'Sửa bài thử'});
  Object.assign(e.row, revised);
  assert.equal(e.lastArticle().title, 'Sửa bài thử');
  const removed = e.write(null);
  assert.equal(e.lastArticle().status, 'archived');
  assert.equal(e.lastArticle().slug, e.row.slug);
  assert.equal(e.write(null).fileSha, removed.fileSha);
  assert.equal(e.puts(), 3);
});

test('reconciles a lost response and rejects a concurrent change', () => {
  const e = editor();
  e.setLoseReply();
  assert.throws(() => e.write(e.article), /Không xác định/);
  Object.assign(e.row, e.write(e.article));
  assert.equal(e.puts(), 1);
  e.editRemote();
  assert.throws(() => e.write({...e.article, title: 'Nội dung mới'}), /đã thay đổi/);
  assert.equal(e.puts(), 1);
});

test('rejects data that would fail the V2 content build', () => {
  const {context, row} = editor();
  assert.throws(() => context.tdp4EditorialArticle_({...row, body: ''}, '2020-01-01T12:00:00+07:00'));
  assert.throws(() => context.tdp4EditorialArticle_(row, '2020-01-01'));
});
