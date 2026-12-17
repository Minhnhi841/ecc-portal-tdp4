import fs from 'node:fs/promises';
import path from 'node:path';
const credit='Phát triển bởi Trần Đăng Minh - Phó Bí Thư Đoàn thanh niên TDP4';
const nav=[['/','Trang chủ'],['/tin-tuc/','Tin tức'],['/hoat-dong/','Hoạt động khu dân cư'],['/dich-vu/','Dịch vụ trực tuyến'],['/gop-y/','Góp ý – Phản ánh']];
export function esc(s=''){ return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]); }
const json=async p=> JSON.parse(await fs.readFile(p,'utf8'));
function check(v,msg){if(!v)throw Error(msg);}
function str(v,n){check(typeof v==='string'&&v.trim()&&v.length<=n,'Trường văn bản không hợp lệ'); return v;}
export function https(s){ const u=new URL(s); check(u.protocol==='https:'&&!u.username&&!u.password,'Chỉ liên kết HTTPS không chứa thông tin đăng nhập');return u.href; }
function date(s){check(typeof s==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d)?(?:Z|[+-]\d\d:\d\d)$/.test(s)&&Number.isFinite(Date.parse(s)),'Ngày giờ cần ISO có múi giờ');return Date.parse(s);}
const plain=t=>esc(t).split(/\n\s*\n/).map(p=>'<p>'+p.replaceAll('\n','<br>')+'</p>').join('');
const empty=s=>'<div class="empty">'+esc(s)+'</div>';
const title=(k,h,d)=>'<section class="intro"><span class="eyebrow">'+esc(k)+'</span><h1>'+esc(h)+'</h1><p>'+esc(d)+'</p></section>';
const ids=new Set();
const slug=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const config=await json('content/site.json');
check(config.chatEnabled===false&&!config.feedbackFormUrl,'Bản xem trước không cho phép bật tích hợp chưa nghiệm thu');
check(config.publicServiceUrl==='https://dichvucong.gov.vn/','Chưa phê duyệt thay đổi địa chỉ dịch vụ công');
str(config.siteName,80);str(config.intro,300);
const next='dist.next';
await fs.rm(next,{recursive:true,force:true});
await fs.mkdir(next,{recursive:true});
const media=new Set();
async function register(src,alt){
  if(!src)return;
  str(alt,300);
  check(/^\/?media\/[a-zA-Z0-9_-]+\.(?:jpg|jpeg|png|webp)$/.test(src),'Đường dẫn ảnh không hợp lệ');
  const file=src.replace(/^\//,'');const s=await fs.lstat(file);check(s.isFile()&&s.size<=1024*1024,'Ảnh vượt giới hạn hoặc không phải tệp thường');
  media.add(file);
}
function pic(src,alt,loading='lazy'){return src?'<img src="/'+esc(src.replace(/^\//,''))+'" alt="'+esc(alt)+'" loading="'+loading+'" decoding="async">':'';}
await register(config.heroImage,config.heroAlt);
async function collection(name){
 const list=[];
 for(const f of (await fs.readdir('content/'+name)).filter(x=>x.endsWith('.json')).sort()){
  const p=await json('content/'+name+'/'+f);
  str(p.id,120);check(!ids.has(p.id),'ID trùng');ids.add(p.id);
  str(p.title,160);str(p.summary,600);
  if(name==='services'){
   check(slug.test(p.id)&&typeof p.enabled==='boolean','Dịch vụ cần ID hợp lệ và trạng thái rõ');
   p.url=https(p.url);for(const k of ['eligibility','instructions','contactRole','dataNotice'])if(p[k])str(p[k],2000);
   if(p.startAt)date(p.startAt);if(p.endAt)date(p.endAt);
   check(!p.startAt||!p.endAt||date(p.startAt)<date(p.endAt),'Khoảng thời gian dịch vụ không hợp lệ');
   if(p.enabled)list.push(p);
   continue;
  }
  check(slug.test(p.slug)&&p.slug===f.slice(0,-5),'Slug phải khớp tên tệp');
  check(['draft','published','archived'].includes(p.status),'Trạng thái bài viết không hợp lệ');date(p.publishedAt);str(p.category,90);str(p.body,40000);
  if(p.sourceUrl){p.sourceUrl=https(p.sourceUrl);str(p.sourceName,140);}
  if(p.status!=='published'||date(p.publishedAt)>Date.now())continue;
  check(name!=='news'||Boolean(p.sourceUrl),'Tin tức cần nguồn công khai');
  await register(p.cover,p.coverAlt);
  check(!p.gallery||Array.isArray(p.gallery),'Album không hợp lệ');
  for(const g of p.gallery??[]){check(g.path,'Album thiếu ảnh');await register(g.path,g.alt);}
  p.route=(name==='news'?'/tin-tuc/':'/hoat-dong/')+p.slug+'/';list.push(p);
 }
 return list.sort((a,b)=>Date.parse(b.publishedAt)-Date.parse(a.publishedAt));
}
const [news,activities,services]=await Promise.all(['news','activities','services'].map(collection));
const fmt=new Intl.DateTimeFormat('vi-VN',{dateStyle:'medium',timeZone:'Asia/Ho_Chi_Minh'});
const dateText=p=>'<time datetime="'+esc(p.publishedAt)+'">'+fmt.format(new Date(p.publishedAt))+'</time>';
const cards=ps=>ps.length?'<div class="cards">'+ps.map(p=>'<article class="card">'+pic(p.cover,p.coverAlt)+'<div class="meta">'+esc(p.category)+' · '+dateText(p)+'</div><h3><a href="'+p.route+'">'+esc(p.title)+'</a></h3><p>'+esc(p.summary)+'</p></article>').join('')+'</div>':empty('Chưa có bài viết được công bố.');
const dvc='<a href="'+esc(config.publicServiceUrl)+'">Tra cứu thủ tục</a>';
const actions='<div class="quick">'+dvc+'<button type="button" data-chat>Hỏi Community Bot</button><a href="/dich-vu/">Dịch vụ trực tuyến</a><a href="/gop-y/">Góp ý – Phản ánh</a></div>';
const section=(h,s,body)=>'<section><div class="section-head"><h2>'+h+'</h2><a href="'+s+'">Xem tất cả</a></div>'+body+'</section>';
const brand='<a class="brand" href="/"><span class="mark" aria-hidden="true">04</span><span>'+esc(config.siteName)+'<small>Phường Thành Nhất · Đắk Lắk</small></span></a>';
function frame(route,label,body){
 const navlinks=nav.map(([url,h])=>'<a href="'+url+'"'+((url==='/'?route==='/':route.startsWith(url))?' aria-current="page"':'')+'>'+esc(h)+'</a>').join('');
 return '<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>'+esc(label)+' | TDP4</title><link rel="stylesheet" href="/portal.css"><script defer src="/portal.js"></script></head><body><a class="skip" href="#main">Bỏ qua điều hướng</a><header><div class="bar">'+brand+'<a class="contact" href="/lien-he/">Liên hệ</a></div><nav aria-label="Điều hướng chính">'+navlinks+'</nav></header><main id="main">'+body+'</main><footer><div><strong>'+esc(config.siteName)+'</strong><a href="/chinh-sach-rieng-tu/">Quyền riêng tư</a></div><p>'+credit+'</p></footer><button type="button" class="float" data-chat aria-haspopup="dialog">Hỏi Community Bot</button><dialog aria-labelledby="bot-title"><div class="dialog-head"><h2 id="bot-title">Hỏi Community Bot</h2><form method="dialog"><button aria-label="Đóng Community Bot">Đóng</button></form></div><p role="status">Chat trên website chưa hoạt động. Bản xem trước không gửi hoặc lưu câu hỏi.</p><p>Trợ lý AI hỗ trợ tham khảo, vui lòng kiểm tra nguồn chính thức; không nhập CCCD, OTP, mật khẩu hoặc thông tin nhạy cảm.</p>'+dvc+'</dialog></body></html>';
}
async function write(route,label,body){const file=route==='/404.html'?'404.html':path.join(route.slice(1),'index.html');await fs.mkdir(path.dirname(path.join(next,file)),{recursive:true});await fs.writeFile(path.join(next,file),frame(route,label,body));}
const latest=a=>[...a].sort((a,b)=>Number((config.pinnedPostIds??[]).includes(b.id))-Number((config.pinnedPostIds??[]).includes(a.id))).slice(0,3);
await write('/','Trang chủ',title('Cổng thông tin khu dân cư',config.siteName,config.intro)+pic(config.heroImage,config.heroAlt,'eager')+actions+section('Tin tức','/tin-tuc/',cards(latest(news)))+section('Hoạt động khu dân cư','/hoat-dong/',cards(latest(activities))));
for(const [url,label,ps] of [['/tin-tuc/','Tin tức',news],['/hoat-dong/','Hoạt động khu dân cư',activities]]){
 await write(url,label,title('Tổ dân phố 4',label,'Thông tin đã được duyệt sẽ xuất hiện tại đây.')+cards(ps));
 for(const p of ps)await write(p.route,p.title,title(p.category,p.title,p.summary)+'<article class="prose">'+dateText(p)+pic(p.cover,p.coverAlt)+plain(p.body)+(p.gallery??[]).map(g=>'<figure>'+pic(g.path,g.alt)+(g.caption?'<figcaption>'+esc(g.caption)+'</figcaption>':'')+'</figure>').join('')+(p.sourceUrl?'<p>Nguồn: <a href="'+esc(p.sourceUrl)+'">'+esc(p.sourceName)+'</a></p>':'')+'</article>');
}
await write('/dich-vu/','Dịch vụ trực tuyến',title('Tra cứu', 'Dịch vụ trực tuyến','Tìm thủ tục và các hướng dẫn đang có hiệu lực.')+'<p>'+dvc+'</p><div class="cards">'+services.map(p=>'<article class="card" hidden data-service data-start="'+esc(p.startAt??'')+'" data-end="'+esc(p.endAt??'')+'"><h2>'+esc(p.title)+'</h2><p>'+esc(p.summary)+'</p>'+['eligibility','instructions','contactRole','dataNotice'].map((k,i)=>p[k]?'<p><strong>'+['Đối tượng','Cách thực hiện','Liên hệ','Lưu ý'][i]+':</strong> '+esc(p[k])+'</p>':'').join('')+'<a href="'+esc(p.url)+'">Mở dịch vụ</a></article>').join('')+'</div><p data-service-empty>Chưa có dịch vụ bổ sung đang mở.</p>');
await write('/gop-y/','Góp ý – Phản ánh',title('Kênh góp ý','Góp ý – Phản ánh','Kênh góp ý trực tuyến chưa nhận phản ánh trong bản xem trước.')+empty('Biểu mẫu đang tắt. Vui lòng không gửi thông tin cá nhân hoặc nội dung khẩn cấp qua website.'));
await write('/lien-he/','Liên hệ',title('Tổ dân phố 4','Liên hệ','Thông tin liên hệ sẽ được bổ sung sau khi có xác nhận.'));
await write('/chinh-sach-rieng-tu/','Quyền riêng tư',title('Quyền riêng tư','Thông tin trong bản xem trước','Website chưa nhận dữ liệu góp ý, không có chức năng gửi chat và không dùng công cụ theo dõi do website cài đặt.'));
await write('/404.html','Không tìm thấy trang',title('404','Không tìm thấy trang','Địa chỉ có thể đã thay đổi.')+'<p><a href="/">Về trang chủ</a></p>');
for(const f of ['portal.css','portal.js'])await fs.copyFile('src/'+f,path.join(next,f));
for(const f of media){await fs.mkdir(path.join(next,'media'),{recursive:true});await fs.copyFile(f,path.join(next,f));}
await fs.rm('dist',{recursive:true,force:true});await fs.rename(next,'dist');
