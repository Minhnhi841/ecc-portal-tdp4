const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');

function editor() {
  const blobs = new Map();
  const trees = new Map([['initial-tree', new Map()]]);
  const commits = new Map([['initial', {tree: {sha: 'initial-tree'}}]]);
  let head = 'initial';
  let refWrites = 0;
  let fault = '';
  const currentTree = () => trees.get(commits.get(head).tree.sha);
  const utilities = {
    Charset: {UTF_8: 'UTF-8'}, DigestAlgorithm: {SHA_256: 'sha256'},
    base64Encode: bytes => Buffer.from(bytes).toString('base64'),
    base64Decode: text => [...Buffer.from(text, 'base64')],
    computeDigest: (algorithm, bytes) => [...createHash(algorithm).update(Buffer.from(bytes)).digest()],
    newBlob: bytes => ({getDataAsString: () => Buffer.from(bytes).toString()})
  };
  const response = (code, body) => ({
    getResponseCode: () => code, getContentText: () => JSON.stringify(body)
  });
  const urlFetch = {
    fetch(url, options) {
      const endpoint = url.replace(/^https:\/\/api\.github\.com\/repos\/Minhnhi841\/ecc-portal-tdp4/, '');
      const payload = options.payload && JSON.parse(options.payload);
      if (endpoint === '/git/ref/heads/v2') return response(200, {object: {sha: head}});
      if (endpoint.startsWith('/contents/')) {
        const [path, ref] = endpoint.slice(10).split('?ref=');
        const sha = trees.get(commits.get(ref).tree.sha).get(path);
        return sha ? response(200, {sha, content: blobs.get(sha).toString('base64')}) : response(404, {});
      }
      if (endpoint.startsWith('/git/commits/')) return response(200, commits.get(endpoint.split('/').pop()));
      if (endpoint === '/git/blobs') {
        const bytes = Buffer.from(payload.content, payload.encoding);
        const sha = createHash('sha1').update(bytes).digest('hex');
        blobs.set(sha, bytes);
        return response(201, {sha});
      }
      if (endpoint === '/git/trees') {
        const tree = new Map(trees.get(payload.base_tree));
        for (const {path, sha} of payload.tree) {
          if (sha) tree.set(path, sha);
          else assert.ok(tree.delete(path));
        }
        const sha = 'tree-' + trees.size;
        trees.set(sha, tree);
        return response(201, {sha});
      }
      if (endpoint === '/git/commits') {
        const sha = 'commit-' + commits.size;
        commits.set(sha, {tree: {sha: payload.tree}, parent: payload.parents[0]});
        return response(201, {sha, html_url: 'https://github.com/test/' + sha});
      }
      assert.equal(endpoint, '/git/refs/heads/v2');
      assert.equal(payload.force, false);
      assert.equal(commits.get(payload.sha).parent, head);
      if (fault === 'conflict') return response(422, {});
      head = payload.sha;
      refWrites++;
      if (fault === 'timeout') throw Error('simulated timeout');
      return response(200, {});
    }
  };
  const context = vm.createContext({Utilities: utilities, UrlFetchApp: urlFetch});
  vm.runInContext(fs.readFileSync(__dirname + '/Editorial.gs', 'utf8'), context);
  const slug = 'hoat-dong-4ad77d2b-e26a-4b82-9e4a-355984e67d3f';
  const row = {slug, title: 'Bài thử TDP4', summary: 'Tóm tắt thử', body: 'Nội dung thử', fileSha: '',
    privateId: 'internal', image: 'https://drive.google.com/private'};
  const article = context.tdp4EditorialArticle_(row, '2020-01-01T12:00:00+07:00');
  const file = 'content/activities/' + slug + '.json';
  return {context, row, article, file,
    write(articleToWrite, images = []) { return context.tdp4WriteEditorial_(row, articleToWrite, 'test-only', images); },
    fail(value) { fault = value; },
    editRemote() { currentTree().set(file, 'f'.repeat(40)); blobs.set('f'.repeat(40), Buffer.from('{}')); },
    refWrites: () => refWrites,
    paths: () => [...currentTree().keys()],
    lastArticle: () => JSON.parse(blobs.get(currentTree().get(file)))
  };
}

test('publishes text and approved photos in one branch update, replaces photos and archives', () => {
  const e = editor();
  const path = 'media/' + e.row.slug + '-' + 'a'.repeat(64) + '.jpg';
  const withPhoto = {...e.article, gallery: [{path, alt: 'Ảnh thử'}]};
  const images = [{path, base64: 'YWJj'}];
  const created = e.write(withPhoto, images);
  Object.assign(e.row, created);
  assert.deepEqual(e.paths(), [e.file, path]);
  assert.equal(e.refWrites(), 1);
  assert.equal(e.lastArticle().privateId, undefined);
  assert.equal(e.lastArticle().image, undefined);
  assert.equal(e.write(withPhoto, images).fileSha, created.fileSha);
  assert.equal(e.refWrites(), 1);
  Object.assign(e.row, e.write(e.article));
  assert.deepEqual(e.paths(), [e.file]);
  const archived = e.write(null);
  assert.equal(e.lastArticle().status, 'archived');
  assert.equal(e.write(null).fileSha, archived.fileSha);
  assert.equal(e.refWrites(), 3);
});

test('branch conflict leaves no partial article and a lost response stays retryable', () => {
  const e = editor();
  e.fail('conflict');
  assert.throws(() => e.write(e.article), /HTTP 422/);
  assert.deepEqual(e.paths(), []);
  e.fail('timeout');
  assert.throws(() => e.write(e.article), /Không xác định/);
  Object.assign(e.row, e.write(e.article));
  assert.equal(e.refWrites(), 1);
  e.editRemote();
  assert.throws(() => e.write({...e.article, title: 'Nội dung mới'}), /đã thay đổi/);
});

test('accepts Drive response links, has no photo requirement for older text-only submissions', () => {
  const {context} = editor();
  const cell = {getRichTextValue: () => null};
  assert.deepEqual([...context.tdp4PhotoLinks_(cell, '')], []);
  assert.deepEqual([...context.tdp4PhotoLinks_(cell,
    'https://drive.google.com/open?id=fake_photo_1, https://drive.google.com/file/d/fake_photo_2/view')],
  ['fake_photo_1', 'fake_photo_2']);
  assert.throws(() => context.tdp4PhotoLinks_(cell, 'https://example.org/photo'), /không hợp lệ/);
});

test('JPEG preparation drops EXIF and adds verified dimensions to the image path', () => {
  const {context, row} = editor();
  const jpeg = Buffer.from('ffd8ffe10008457869660000ffc0000b080010002001011100ffda0008010100003f0000ffd9', 'hex');
  const image = context.tdp4PrepareImage_(row.slug, {data: jpeg.toString('base64'), alt: 'Ảnh thử'});
  assert.equal(image.width, 32);
  assert.equal(image.height, 16);
  assert.equal(Buffer.from(image.base64, 'base64').includes('Exif'), false);
  assert.match(image.path, /^media\/hoat-dong-.*-[a-f0-9]{64}\.jpg$/);
  assert.throws(() => context.tdp4PrepareImage_(row.slug, {data: 'YWJj', alt: ''}), /không hợp lệ/);
});

test('rejects data that would fail the V2 content build', () => {
  const {context, row} = editor();
  assert.throws(() => context.tdp4EditorialArticle_({...row, body: ''}, '2020-01-01T12:00:00+07:00'));
  assert.throws(() => context.tdp4EditorialArticle_(row, '2020-01-01'));
});
