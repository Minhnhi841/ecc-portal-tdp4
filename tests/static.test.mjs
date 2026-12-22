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
async function prepareFixture(destination){
 await fs.cp(path.join(root,'src'),path.join(destination,'src'),{recursive:true});
 const content=path.join(destination,'content');
 await fs.mkdir(content);
 await fs.copyFile(path.join(root,'content','site.json'),path.join(content,'site.json'));
 for(const collection of ['news','activities','services'])await fs.mkdir(path.join(content,collection));
}
test('all routes, navigation, persistent dialog and safe preview over HTTP',async()=>{
 builder();
 const {feedbackFormUrl}=JSON.parse(await fs.readFile('content/site.json','utf8'));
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
   assert.ok(page.includes('href="/favicon.svg"'));
   assert.ok(page.includes(credit));assert.match(page,/class="float" data-chat/);
   assert.match(page,/href="\/lien-he\/">Liên hệ/);
   assert.equal((page.match(/<nav[^>]*>(.*?)<\/nav>/s)[1].match(/<a /g)).length,5);
   assert.doesNotMatch(page,/fetch\(|forms\.gle/);
   if(route==='/gop-y/'&&feedbackFormUrl){
    assert.ok(page.includes(`src="${feedbackFormUrl}?embedded=true"`));
    assert.ok(page.includes(`href="${feedbackFormUrl}"`));
   }else{
    assert.doesNotMatch(page,/docs\.google\.com/);
   }
  }
  assert.equal((await fetch(prefix+'/khong-co/')).status,404);
  assert.equal((await fetch(prefix+'/api/chat',{method:'POST'})).status,405);
  assert.equal((await fetch(prefix+'/portal.css')).status,200);
  const favicon=await fetch(prefix+'/favicon.svg');
  assert.equal(favicon.status,200);
  assert.equal(favicon.headers.get('content-type'),'image/svg+xml');
  assert.equal(await favicon.text(),await fs.readFile('src/favicon.svg','utf8'));
 } finally {server.kill();}
});
test('fixture: draft never exported, raw body escaped, invalid source rejected',async()=>{
 const p=await fs.mkdtemp(path.join(os.tmpdir(),'portal-test-'));
 try{
  await prepareFixture(p);
  // The article fixture has its own temporary content tree without site media.
  const settings=path.join(p,'content/site.json');
  const site=JSON.parse(await fs.readFile(settings,'utf8'));
  await fs.writeFile(settings,JSON.stringify({...site,heroImage:'',heroAlt:'',contactImage:'',contactAlt:''}));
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

test('home and contact photos are optional, independent and require descriptions', async()=>{
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'portal-media-'));
 try{
  await prepareFixture(temp);
  const setup=path.join(temp,'content/site.json');
  const config=JSON.parse(await fs.readFile(setup,'utf8'));
  const build=()=>execFileSync(process.execPath,['src/build.mjs'],{cwd:temp,stdio:'pipe'});
  const save=()=>fs.writeFile(setup,JSON.stringify(config));
  const read=route=>fs.readFile(path.join(temp,'dist',route,'index.html'),'utf8');
  Object.assign(config,{heroImage:'',heroAlt:'',contactImage:'',contactAlt:''});
  await save();build();
  assert.match(await read(''),/class="hills"/);
  assert.doesNotMatch(await read('lien-he'),/class="contact-photo"/);
  await fs.mkdir(path.join(temp,'media'));
  // Check the HTML and file wiring only. No real images are used or served.
  for(const name of ['cover','contact']) await fs.writeFile(path.join(temp,'media',name+'.webp'),'');
  config.contactImage='media/contact.webp';
  await save();assert.throws(build);
  config.contactAlt='TEST & TEST';
  await save();build();
  assert.match(await read('lien-he'),/src="\/media\/contact.webp" alt="TEST &amp; TEST"/);
  assert.match(await read(''),/class="hills"/);
  config.heroImage='media/cover.webp';
  await save();assert.throws(build);
  config.heroAlt='TEST';
  await save();build();
  assert.match(await read(''),/src="\/media\/cover.webp" alt="TEST"/);
  assert.doesNotMatch(await read(''),/class="hills"|contact.webp/);
  assert.doesNotMatch(await read('lien-he'),/cover.webp/);
  config.contactImage='../contact.webp';
  await save();assert.throws(build);
 }finally{await fs.rm(temp,{recursive:true,force:true});}
});

test('configured homepage and contact images match the assets served in the preview', async()=>{
 builder();
 const config=JSON.parse(await fs.readFile('content/site.json','utf8'));
 for(const [route,key] of [['','hero'],['lien-he','contact']]){
  const file=config[key+'Image']?.replace(/^\//,'');
  if(!file)continue;
  const page=await fs.readFile(path.join('dist',route,'index.html'),'utf8');
  assert.ok(page.includes('src="/'+file+'"'));
  assert.ok(config[key+'Alt']?.trim());
  const original=await fs.readFile(file);
  assert.ok(original.length>0 && original.length<=1024*1024);
  assert.deepEqual(await fs.readFile(path.join('dist',file)),original);
 }
});

test('preview thumbnails preserve albums and news documents are rendered with source links',async()=>{
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'portal-attachments-'));
 try{
  await prepareFixture(temp);
  const site=JSON.parse(await fs.readFile(path.join(temp,'content/site.json'),'utf8'));
  await fs.writeFile(path.join(temp,'content/site.json'),JSON.stringify({...site,heroImage:'',contactImage:''}));
  await fs.mkdir(path.join(temp,'media'));
  const files=['album.webp','rules-1.jpg','rules-2.jpg'];
  for(const file of files)await fs.writeFile(path.join(temp,'media',file),'synthetic media');
  const entry={category:'Fixture',summary:'Fixture summary',body:'Fixture body',publishedAt:'2020-01-01T00:00:00+07:00',status:'published'};
  const put=(collection,slug,extra)=>fs.writeFile(path.join(temp,'content',collection,slug+'.json'),JSON.stringify({...entry,id:slug,slug,title:slug,...extra}));
  await put('activities','album',{gallery:[{path:'media/album.webp',alt:'Fixture album'}]});
  await put('activities','no-image',{});
  const doc={title:'Rules',pages:['media/rules-1.jpg','media/rules-2.jpg'],sourceUrl:'https://example.com/rules.pdf'};
  const news={sourceName:'Example',sourceUrl:'https://example.com/',documents:[doc]};
  await put('news','documents',news);
  const build=()=>execFileSync(process.execPath,['src/build.mjs'],{cwd:temp,stdio:'pipe'});
  const read=(...route)=>fs.readFile(path.join(temp,'dist',...route,'index.html'),'utf8');
  build();
  const home=await read();
  assert.equal((home.match(/class="brief"/g)??[]).length,3);
  for(const thumbnail of ['/portal-default.jpg','/media/album.webp','/media/rules-1.jpg']){
   assert.ok(home.includes(`src="${thumbnail}" alt=""`));
  }
  assert.match(await read('hoat-dong','album'),/<figure><img src="\/media\/album.webp" alt="Fixture album"/);
  const article=await read('tin-tuc','documents');
  assert.match(article,/<summary>Rules \(2 trang\)<\/summary>/);
  assert.match(article,/<option>1<\/option><option>2<\/option>/);
  assert.ok(article.indexOf('/media/rules-1.jpg')<article.indexOf('/media/rules-2.jpg'));
  assert.ok(article.includes('href="https://example.com/rules.pdf"'));
  assert.equal(await fs.readFile(path.join(temp,'dist','media','rules-2.jpg'),'utf8'),'synthetic media');

  doc.sourceUrl='javascript:alert(1)';
  await put('news','documents',news);
  assert.throws(build);
 }finally{await fs.rm(temp,{recursive:true,force:true});}
});
