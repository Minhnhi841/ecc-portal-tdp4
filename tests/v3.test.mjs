import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {execFileSync,spawn} from 'node:child_process';
import {once} from 'node:events';
import {validateSubmission,parseDriveIds,validateDriveMetadata,validateCleanJpeg,buildPublication,publicationDecision} from '../integrations/v3/contract.mjs';
import {findArticle,archivedVersion} from '../integrations/v3/archive.mjs';
const fixture=Buffer.from((await fs.readFile('integrations/v3/fixture-jpeg.b64','utf8')).trim(),'base64');
const policy={editors:['editor@example.invalid'],uploadFolderIds:['folder_test'],sheetId:'sheet_test',tabId:123,cutoffRow:10,cutoffAt:'2026-12-20T09:00:00+07:00'};
const row={sheetId:'sheet_test',tabId:123,rowNumber:11,timestamp:'2026-12-20T09:15:00+07:00',email:'editor@example.invalid',verifiedEmail:true,title:'[QC-V3] Bài kiểm thử',body:'Tiếng Việt. <script>alert(1)</script>',category:'Hoạt động khu dân cư',images:''};
const p=(extra={})=>validateSubmission({...row,...extra},policy);
const liveDate='2026-12-20T09:20:00+07:00';
const ids=['image_000001','image_000002','image_000003','image_000004','image_000005'];
const imageLinks=ids.map(id=>'https://drive.google.com/open?id='+id).join(', ');
test('authorization is fail-closed, cutoff is exclusive and old events never accepted',()=>{
 for(const changes of [{verifiedEmail:false},{email:'unknown@example.invalid'},{rowNumber:10},{sheetId:'other'},{tabId:456},{timestamp:'2026-12-20T08:59:59+07:00'}])assert.throws(()=>p(changes));
});
test('strict category, sources and limits; normalize text and timestamp',()=>{
 assert.throws(()=>p({category:'../news'}));assert.throws(()=>p({title:'a'.repeat(161)}));assert.throws(()=>p({body:''}));
 assert.throws(()=>p({category:'Tin tức',sourceUrl:'https://daklak.gov.vn.evil.example/'}));
 assert.throws(()=>p({category:'Tin tức',sourceUrl:'https://daklak.gov.vn:444/'}));
 const post=p({category:'Tin tức',sourceUrl:'https://thanhnhat.daklak.gov.vn/tin.html'});
 assert.equal(post.collection,'news');assert.equal(post.sourceName,'UBND phường Thành Nhất');assert.match(post.receivedAt,/\+07:00$/);
});
test('same event stable, distinct rows with identical text get distinct IDs',()=>{
 assert.equal(p().id,p().id);assert.notEqual(p().id,p({rowNumber:12}).id);
 assert.equal(p().fingerprint,p({rowNumber:12}).fingerprint);
});
test('Drive folder, MIME and length are checked before download',()=>{
 const meta={id:ids[0],parents:['folder_test'],trashed:false,mimeType:'image/jpeg',size:1024};
 assert.doesNotThrow(()=>validateDriveMetadata(meta,ids[0],policy));
 for(const bad of [{parents:['other']},{trashed:true},{mimeType:'application/pdf'},{size:6*1024*1024}])assert.throws(()=>validateDriveMetadata({...meta,...bad},ids[0],policy));
 assert.equal(parseDriveIds(imageLinks).length,5);
 assert.throws(()=>parseDriveIds(imageLinks+', https://drive.google.com/open?id=image_000006'));
 assert.throws(()=>parseDriveIds('https://evil.example/open?id=image_000001'));
 assert.throws(()=>parseDriveIds('https://drive.google.com/open?id=image_000001,https://drive.google.com/open?id=image_000001'));
});
test('JPEG clean only; reject EXIF, damaged/oversized/invalid input',()=>{
 assert.deepEqual(validateCleanJpeg(fixture),{width:8,height:8});
 const exif=Buffer.from([255,225,0,8,69,120,105,102,0,0]);
 assert.throws(()=>validateCleanJpeg(Buffer.concat([fixture.subarray(0,2),exif,fixture.subarray(2)])),/JPEG_METADATA/);
 assert.throws(()=>validateCleanJpeg(Buffer.from('not jpeg')));
 assert.throws(()=>validateCleanJpeg(Buffer.alloc(1024*1024+1)));
});
test('atomic publication set 0/1/5 images, only first is cover; no private metadata',()=>{
 for(const n of [0,1,5]){
  const s=p({images:ids.slice(0,n).map(id=>'https://drive.google.com/open?id='+id).join(', ')});
  const out=buildPublication(s,ids.slice(0,n).map(id=>({id,bytes:fixture})),liveDate);
  assert.equal(out.files.length,n+1);assert.equal(out.article.gallery?.length??0,Math.max(0,n-1));
  assert.equal(Boolean(out.article.cover),!!n);assert.match(out.articlePath,/^content\/activities\/v3-[a-f0-9]{32}\.json$/);
  const contents=out.files[0].bytes.toString();assert.doesNotMatch(contents,/editor@example|image_000|sheet_test|fingerprint/);
 }
 assert.throws(()=>buildPublication(p({images:imageLinks}),[],liveDate),/IMAGE_COUNT_MISMATCH/);
});
test('replay cannot overwrite CMS edits or revive archived posts',()=>{
 const proposed=buildPublication(p(),[],liveDate).article;
 assert.equal(publicationDecision(null,proposed),'CREATE');
 assert.equal(publicationDecision(proposed,proposed),'VERIFY_EXISTING');
 assert.equal(publicationDecision({...proposed,title:'changed'},proposed),'CONFLICT');
 assert.equal(publicationDecision(archivedVersion(proposed),proposed),'ARCHIVED');
});
test('build and HTTP lifecycle: publish → page and image 200 → archive → 404 including image and listings',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'v3-lifecycle-'));
 let server;try{
  await fs.cp('src',path.join(dir,'src'),{recursive:true});
  for(const d of ['content/news','content/activities','content/services','media'])await fs.mkdir(path.join(dir,d),{recursive:true});
  const cfg=JSON.parse(await fs.readFile('content/site.json','utf8'));
  await fs.writeFile(path.join(dir,'content/site.json'),JSON.stringify({...cfg,heroImage:'',heroAlt:'',contactImage:'',contactAlt:'',feedbackFormUrl:''}));
  const s=p({images:'https://drive.google.com/open?id='+ids[0]});const out=buildPublication(s,[{id:ids[0],bytes:fixture}],'2020-01-01T00:00:00+07:00');
  for(const f of out.files)await fs.writeFile(path.join(dir,f.path),f.bytes);
  const build=()=>execFileSync(process.execPath,['src/build.mjs'],{cwd:dir,stdio:'pipe'});build();
  server=spawn(process.execPath,['src/preview.mjs'],{cwd:dir,env:{...process.env,PORT:'49281'}});
  await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('preview exited')})]);
  const base='http://127.0.0.1:49281';const image='/'+out.article.cover;
  assert.equal((await fetch(base+out.route)).status,200);assert.equal((await fetch(base+image)).status,200);
  for(const route of ['/','/hoat-dong/',out.route])assert.ok((await (await fetch(base+route)).text()).includes(row.title));
  assert.match(await(await fetch(base+out.route)).text(),/&lt;script&gt;alert/);
  const hit=await findArticle(dir,out.route);assert.equal(hit.post.id,s.id);
  await assert.rejects(findArticle(dir,'https://evil.example'+out.route,{allowedOrigin:'https://portal.example'}));
  await fs.writeFile(hit.file,JSON.stringify(archivedVersion(hit.post)));
  build();assert.equal((await fetch(base+out.route)).status,404);assert.equal((await fetch(base+image)).status,404);
  for(const route of ['/','/hoat-dong/'])assert.ok(!(await(await fetch(base+route)).text()).includes(row.title));
 }finally{server?.kill();await fs.rm(dir,{recursive:true,force:true});}
});
