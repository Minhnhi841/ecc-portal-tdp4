import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {execFileSync,spawn} from 'node:child_process';
import {once} from 'node:events';
const root=process.cwd();
const routes=['/','/tin-tuc/','/hoat-dong/','/dich-vu/','/gop-y/','/lien-he/','/chinh-sach-rieng-tu/'];
const credit='Phát triển bởi Trần Đăng Minh - Phó Bí Thư Đoàn thanh niên TDP4';
const builder=()=>execFileSync(process.execPath,['src/build.mjs'],{cwd:root});
test('all routes, navigation, persistent dialog and safe preview over HTTP',async()=>{
 builder();
 const port=49219;
 const server=spawn(process.execPath,['src/preview.mjs'],{env:{...process.env,PORT:String(port)}});
 try{
  await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('Preview exited');})]);
  const prefix='http://127.0.0.1:'+port;
  for(const route of routes){
   const response=await fetch(prefix+route);assert.equal(response.status,200);
   const page=await response.text();
   assert.match(page,/<html lang="vi">/);
   assert.match(page,/noindex,nofollow/);
   assert.ok(page.includes(credit));assert.match(page,/class="float" data-chat/);
   assert.match(page,/href="\/lien-he\/">Liên hệ/);
   assert.equal((page.match(/<nav[^>]*>(.*?)<\/nav>/s)[1].match(/<a /g)).length,5);
   assert.doesNotMatch(page,/fetch\(|forms\.gle|docs\.google\.com/);
  }
  assert.equal((await fetch(prefix+'/khong-co/')).status,404);
  assert.equal((await fetch(prefix+'/api/chat',{method:'POST'})).status,405);
  assert.equal((await fetch(prefix+'/portal.css')).status,200);
 } finally {server.kill();}
});
test('fixture: draft never exported, raw body escaped, invalid source rejected',async()=>{
 const p=await fs.mkdtemp(path.join(os.tmpdir(),'portal-test-'));
 try{
  for(const f of ['src','content'])await fs.cp(path.join(root,f),path.join(p,f),{recursive:true});
  const build=()=>execFileSync(process.execPath,['src/build.mjs'],{cwd:p,stdio:'pipe'});
  const article={id:'fixture',slug:'fixture',title:'Synthetic only',summary:'Fixture only',body:'<script>bad()</script>',category:'Fixture',publishedAt:'2020-01-01T00:00:00+07:00',status:'draft',sourceName:'Example',sourceUrl:'https://example.com/'};
  const target=path.join(p,'content/news/fixture.json');
  const put=()=>fs.writeFile(target,JSON.stringify(article));
  await put();build();
  await assert.rejects(fs.stat(path.join(p,'dist/tin-tuc/fixture/index.html')));
  article.status='published';await put();build();
  const result=await fs.readFile(path.join(p,'dist/tin-tuc/fixture/index.html'),'utf8');
  assert.match(result,/&lt;script&gt;bad\(\)&lt;\/script&gt;/);
  article.sourceUrl='javascript:alert(1)';await put();assert.throws(build);
 }finally{await fs.rm(p,{recursive:true,force:true});}
});
test('cached-page service visibility honors inclusive start and exclusive end',async()=>{
 const vm=await import('node:vm');
 const service={dataset:{start:'2026-12-17T20:00:00+07:00',end:'2026-12-18T20:00:00+07:00'}};
 const D=Date;let now=Date.parse(service.dataset.start)-1;let cb;const events={};const empty={};
 class Time extends D{static now(){return now;}}
 vm.runInNewContext(await fs.readFile('src/portal.js','utf8'),{Date:Time,clearTimeout(){},setTimeout(f){cb=f;},document:{querySelector(s){return s==='dialog'?{addEventListener(){}}:empty;},querySelectorAll(s){return s==='[data-service]'?[service]:[];},addEventListener(s,f){events[s]=f;}},window:{addEventListener(s,f){events[s]=f;}}});
 assert.equal(service.hidden,true);now++;cb();assert.equal(service.hidden,false);assert.equal(empty.hidden,true);
 now=Date.parse(service.dataset.end);events.pageshow();assert.equal(service.hidden,true);assert.equal(empty.hidden,false);
});
