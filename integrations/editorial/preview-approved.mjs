import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const packages = process.argv.slice(2);
assert(packages.length, 'Cần đường dẫn tới gói JSON tải từ cửa sổ duyệt.');
const root = await mkdtemp(join(tmpdir(), 'tdp4-editorial-preview-'));
try {
  for (const directory of ['src', 'content', 'media']) {
    await cp(new URL('../../' + directory + '/', import.meta.url), join(root, directory), {recursive: true});
  }
  for (const filename of packages) {
    const {collection, article, images} = JSON.parse(await readFile(filename, 'utf8'));
    assert(['activities', 'news'].includes(collection), 'Chuyên mục không hợp lệ.');
    assert(/^hoat-dong-[a-f0-9-]{36}$/.test(article.slug) && article.id === article.slug, 'Mã bài không hợp lệ.');
    assert(article.status === 'published' && Date.parse(article.publishedAt) <= Date.now(), 'Bài chưa đến giờ hiển thị.');
    assert(Array.isArray(images) && images.length <= 5, 'Danh sách ảnh không hợp lệ.');
    const paths = new Set();
    for (const image of images) {
      const bytes = Buffer.from(image.base64, 'base64');
      const digest = createHash('sha256').update(bytes).digest('hex');
      const expected = 'media/' + article.slug + '-' + digest + '.jpg';
      assert(image.path === expected && bytes.length <= 1024 * 1024 &&
        bytes.length > 4 && bytes.readUInt16BE(0) === 0xffd8 && bytes.readUInt16BE(bytes.length - 2) === 0xffd9,
      'Gói có ảnh JPEG không hợp lệ.');
      await writeFile(join(root, expected), bytes);
      paths.add(expected);
    }
    const gallery = article.gallery || [];
    assert(gallery.every(image => paths.has(image.path)) && paths.size === new Set(gallery.map(image => image.path)).size,
      'Album và các tệp ảnh không khớp.');
    await writeFile(join(root, 'content', collection, article.slug + '.json'), JSON.stringify(article), {flag: 'wx'});
  }
  await run('src/build.mjs');
  await run('src/preview.mjs', {PORT: process.env.PORT || '4622'});
} finally {
  await rm(root, {recursive: true, force: true});
}

function run(script, env = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [script], {cwd: root, stdio: 'inherit', env: {...process.env, ...env}});
    const stop = () => child.kill();
    process.once('SIGINT', stop);
    process.once('SIGTERM', stop);
    child.once('error', reject);
    child.once('exit', (code, signal) => {
      process.off('SIGINT', stop);
      process.off('SIGTERM', stop);
      if (code === 0 || signal === 'SIGTERM' || signal === 'SIGINT') resolve();
      else reject(Error(script + ' dừng với mã ' + code));
    });
  });
}
