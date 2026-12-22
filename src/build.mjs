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
const ids=new Set();
const slug=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const config=await json('content/site.json');
check(config.chatEnabled===false,'Bản xem trước không cho phép bật chat chưa nghiệm thu');
const feedbackFormUrl=config.feedbackFormUrl;
if(feedbackFormUrl){
 check(typeof feedbackFormUrl==='string'&&/^https:\/\/docs\.google\.com\/forms\/d\/e\/[A-Za-z0-9_-]+\/viewform$/.test(feedbackFormUrl),
  'Chỉ dùng liên kết trả lời Google Forms có dạng /forms/d/e/…/viewform');
}
check(config.publicServiceUrl==='https://dichvucong.gov.vn/','Chưa phê duyệt thay đổi địa chỉ dịch vụ công');
str(config.siteName,80);str(config.intro,300);
// GitHub Pages project sites live beneath /<repository>/; local previews stay at /.
const basePath=process.env.PORTAL_BASE_PATH??'';
check(basePath===''||(/^\/[A-Za-z0-9._-]+$/.test(basePath)&&!['/.','/..'].includes(basePath)),'PORTAL_BASE_PATH phải rỗng hoặc /tên-repo');
const applyBasePath=html=>basePath?html.replace(/\b(href|src)="\/(?!\/)/g,(_match,attribute)=>attribute+'="'+basePath+'/'):html;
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
function pic(src,alt,loading='lazy',width=1200,height=675){return src?'<img src="/'+esc(src.replace(/^\//,''))+'" alt="'+esc(alt)+'" loading="'+loading+'" decoding="async" width="'+width+'" height="'+height+'"'+(loading==='eager'?' fetchpriority="high"':'')+'>':'';}
await register(config.heroImage,config.heroAlt);
await register(config.contactImage,config.contactAlt);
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
  if(p.additionalSources !== undefined){
   check(Array.isArray(p.additionalSources),'Danh sách nguồn bổ sung không hợp lệ');
   p.additionalSources = p.additionalSources.map(({name,url})=>({name:str(name,140),url:https(url)}));
  }
  if(p.status!=='published'||date(p.publishedAt)>Date.now())continue;
  check(name!=='news'||Boolean(p.sourceUrl),'Tin tức cần nguồn công khai');
  await register(p.cover,p.coverAlt);
  check(!p.gallery||Array.isArray(p.gallery),'Album không hợp lệ');
  for(const g of p.gallery??[]){
   check(g.path,'Album thiếu ảnh');
   if(g.width!==undefined||g.height!==undefined){
    check([g.width,g.height].every(n=>Number.isInteger(n)&&n>0&&n<=10000),'Kích thước ảnh album không hợp lệ');
   }
   await register(g.path,g.alt);
  }
  if(p.documents!==undefined){
   check(Array.isArray(p.documents)&&name==='news','Văn bản chỉ dành cho tin tức');
   for(const doc of p.documents){
    check(doc && typeof doc==='object','Văn bản không hợp lệ');
    str(doc.title,160);
    if(doc.sourceUrl)doc.sourceUrl=https(doc.sourceUrl);
    check(Array.isArray(doc.pages)&&doc.pages.length>0,'Văn bản thiếu trang');
    for(const file of doc.pages){str(file,220);await register(file,doc.title);}
   }
  }
  p.route=(name==='news'?'/tin-tuc/':'/hoat-dong/')+p.slug+'/';list.push(p);
 }
 return list.sort((a,b)=>Date.parse(b.publishedAt)-Date.parse(a.publishedAt));
}
const [news,activities,services]=await Promise.all(['news','activities','services'].map(collection));
const fmt=new Intl.DateTimeFormat('vi-VN',{dateStyle:'medium',timeZone:'Asia/Ho_Chi_Minh'});
const dateText=p=>'<time datetime="'+esc(p.publishedAt)+'">'+fmt.format(new Date(p.publishedAt))+'</time>';
const icons={
 menu:'M3 5h18M3 12h18M3 19h18',
 search:'M17 10a7 7 0 1 1-14 0a7 7 0 1 1 14 0ZM15 15l6 6',
 external:'M6 18 18 6M7 6h11v11',
 next:'m9 5 7 7-7 7',
 back:'M20 12H4m7-7-7 7 7 7',
 chat:'M6 18H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3h14a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-7l-6 4zM7 9h10M7 13h6',
 news:'M3 9v6h5l12 5V4L8 9H3ZM8 9v6m-3 0 1 6h4l-1-5',
 people:'M14 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM2 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1M17 5a4 4 0 0 1 0 7m2 3q3 1 3 6',
};
const icon=name=>`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
const dvc=`<a class="lookup" href="${esc(config.publicServiceUrl)}">${icon('search')}Tra cứu thủ tục${icon('external')}</a>`;
const channels=[
 {url:'/tin-tuc/', label:'Tin tức', symbol:'news', items:news, blank:'Chưa có thông báo mới từ phường và tỉnh.'},
 {url:'/hoat-dong/', label:'Hoạt động khu dân cư', symbol:'people', items:activities, blank:'Chưa có bài viết về hoạt động của tổ.'}
];
function listing(channel, home=false){
 const posts=home ? latest(channel.items) : channel.items;
 const heading=home?'h3':'h2';
 if(!posts.length)return empty(channel.blank);
 return posts.map(p=>{
   const image=p.cover||p.gallery?.[0]?.path||p.documents?.[0]?.pages[0]||config.heroImage||'portal-default.jpg';
   return `<article class="brief">
   ${pic(image,'')}
   <div class="brief-info"><div class="meta">${esc(p.category)} · ${dateText(p)}</div>
   <${heading}><a href="${p.route}">${esc(p.title)}</a></${heading}></div>
   <p>${esc(p.summary)}</p>
 </article>`;
 }).join('');
}
function reader({title,pages,sourceUrl}){
 return `<details class="reader" open>
 <summary>${esc(title)} (${pages.length} trang)</summary>
 <div class="reader-tools" hidden>
 ${pages.length>1?`<button type="button" data-step="-1" aria-label="Trang trước">‹</button>
 <label>Trang <select>${pages.map((_,i)=>`<option>${i+1}</option>`).join('')}</select> / ${pages.length}</label>
 <button type="button" data-step="1" aria-label="Trang sau">›</button>`:''}
 <button type="button" data-zoom aria-pressed="false">Phóng to</button></div>
 <div class="paper" tabindex="0" role="region" aria-label="${esc(title)}">
 ${pages.map((file,i)=>pic(file,title+' – trang '+(i+1),'lazy',1406,1988)).join('')}
 </div>
 ${sourceUrl ? `<p class="reader-source"><a href="${esc(sourceUrl)}">Mở PDF gốc: ${esc(title)}</a></p>` : ''}
 </details>`;
}
function activityListing(channel){
 if(!channel.items.length)return empty(channel.blank);
 const cards=channel.items.map(p=>{
   const preview=p.cover ? {path:p.cover,alt:p.coverAlt} : p.gallery?.[0];
   return `<article class="activity-card">
     ${preview ? `<div class="activity-card-media">${pic(preview.path,preview.alt,'lazy',preview.width,preview.height)}</div>` : ''}
     <div class="activity-card-body">
       <p class="activity-card-meta"><span>${esc(p.category)}</span>${dateText(p)}</p>
       <h2><a href="${p.route}">${esc(p.title)}</a></h2>
       <p class="activity-card-summary">${esc(p.summary)}</p>
       <span class="activity-card-action" aria-hidden="true">Xem chi tiết${icon('next')}</span>
     </div>
   </article>`;
 }).join('');
 return `<div class="activity-grid">${cards}</div>`;
}
function section(channel){
 return `<section class="channel">
   <h2><a href="${channel.url}">${icon(channel.symbol)}${channel.label}${icon('next')}</a></h2>
   ${listing(channel,true)}
 </section>`;
}
function frame(route,label,body){
 const brand=route==='/' ? `${config.siteName} - phường Thành Nhất` : config.siteName;
 const navlinks=nav.map(([url,h])=>'<a href="'+url+'"'+((url==='/'?route==='/':route.startsWith(url))?' aria-current="page"':'')+'>'+esc(h)+'</a>').join('');
 return `<!doctype html>
<html lang="vi"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#ffffff">
<title>${esc(label)} | TDP4</title>
<link rel="icon" type="image/svg+xml" sizes="any" href="/favicon.svg">
<link rel="stylesheet" href="/portal.css"><script defer src="/portal.js"></script>
</head><body>
<a class="skip" href="#main">Bỏ qua điều hướng</a>
<div class="page-scroll" tabindex="-1">
<header><div class="wrap bar">
 <a class="brand${route==='/'?' brand-home':''}" href="/">${esc(brand)}</a>
 <a class="contact" href="/lien-he/">Liên hệ</a>
 <button hidden class="menu" type="button" aria-controls="navigation" aria-expanded="false" aria-label="Trình đơn">${icon('menu')}</button>
 <nav id="navigation" aria-label="Điều hướng chính">${navlinks}</nav>
</div></header>
<main id="main" tabindex="-1">${body}</main>
<footer><div class="wrap">
 <div class="foot-links"><strong>${esc(config.siteName)}</strong><a href="/chinh-sach-rieng-tu/">Quyền riêng tư</a></div>
 <p>${credit}</p>
</div></footer>
</div>
<div class="bot-dock">
<button type="button" class="float" data-chat aria-haspopup="dialog">${icon('chat')}Hỏi Community Bot</button>
</div>
<dialog aria-labelledby="bot-title">
 <div class="dialog-head"><h2 id="bot-title">Hỏi Community Bot</h2><form method="dialog"><button aria-label="Đóng Community Bot">Đóng</button></form></div>
 <p role="status">Chat trên website chưa hoạt động. Bản xem trước không gửi hoặc lưu câu hỏi.</p>
 <p>Trợ lý AI hỗ trợ tham khảo, vui lòng kiểm tra nguồn chính thức; không nhập CCCD, OTP, mật khẩu hoặc thông tin nhạy cảm.</p>
 ${dvc}
</dialog>
</body></html>`;
}
async function write(route,label,body){const file=route==='/404.html'?'404.html':path.join(route.slice(1),'index.html');await fs.mkdir(path.dirname(path.join(next,file)),{recursive:true});await fs.writeFile(path.join(next,file),applyBasePath(frame(route,label,body)));}
const latest=a=>[...a].sort((a,b)=>Number((config.pinnedPostIds??[]).includes(b.id))-Number((config.pinnedPostIds??[]).includes(a.id))).slice(0,3);
const cover=config.heroImage
 ? pic(config.heroImage,config.heroAlt,'eager',1600,900)
 : `<div class="hills" aria-hidden="true">${await fs.readFile('src/cover.svg','utf8')}</div>`;
await write('/','Trang chủ',`
 <section class="cover${config.heroImage?' photo':''}">
   <div class="wrap">
     <div class="lead">
       <h1>${esc(config.siteName)}</h1>
       <p class="lead-location">Phường Thành Nhất · Đắk Lắk</p>
       <p class="lead-intro">${esc(config.intro)}</p>
       ${dvc}
     </div>
     ${cover}
   </div>
 </section>
 <div class="wrap channels">${channels.map(section).join('')}</div>`);
function page(label,body,parent='Trang chủ',url='/',className=''){
 return `<div class="wrap inner ${className}">
   <a class="back" href="${url}">${icon('back')}${esc(parent)}</a>
   <h1>${esc(label)}</h1>${body}
 </div>`;
}
for(const channel of channels){
 const {url,label,items}=channel;
 const activityPage=url==='/hoat-dong/';
 await write(url,label,page(label,activityPage?activityListing(channel):listing(channel),'Trang chủ','/',activityPage?'activity-index':''));
 for(const p of items){
   const gallery=(p.gallery??[]).map(g=>`<figure>${pic(g.path,g.alt,'lazy',g.width,g.height)}${g.caption?`<figcaption>${esc(g.caption)}</figcaption>`:''}</figure>`).join('');
   const sources = p.sourceUrl ? [{name:p.sourceName,url:p.sourceUrl}, ...(p.additionalSources ?? [])] : [];
   const source = sources.length
     ? `<p>Nguồn: ${sources.map(({name,url})=>`<a href="${esc(url)}">${esc(name)}</a>`).join(' · ')}</p>`
     : '';
   await write(p.route,p.title,page(p.title,`<article class="prose">
    <div class="meta">${esc(p.category)} · ${dateText(p)}</div>
    <p><strong>${esc(p.summary)}</strong></p>
    ${pic(p.cover,p.coverAlt,'eager')}${plain(p.body)}${gallery}
    ${(p.documents??[]).map(reader).join('')}${source}
   </article>`,label,url));
 }
}
const serviceCards=services.map(p=>`
 <article class="post" hidden data-service data-start="${esc(p.startAt??'')}" data-end="${esc(p.endAt??'')}">
   <h2>${esc(p.title)}</h2><p>${esc(p.summary)}</p>
   ${['eligibility','instructions','contactRole','dataNotice'].map((k,i)=>p[k]?'<p><strong>'+['Đối tượng','Cách thực hiện','Liên hệ','Lưu ý'][i]+':</strong> '+esc(p[k])+'</p>':'').join('')}
   <a href="${esc(p.url)}">Mở dịch vụ</a>
 </article>`).join('');
await write('/dich-vu/','Dịch vụ trực tuyến',page('Dịch vụ trực tuyến',`
 <p>Tìm hướng dẫn trên Cổng Dịch vụ công quốc gia.</p>${dvc}
 <p data-service-empty role="status">Chưa có dịch vụ bổ sung đang mở.</p>${serviceCards}`));
const feedback=feedbackFormUrl
 ? `<p>Nếu biểu mẫu không hiển thị, bà con có thể <a href="${esc(feedbackFormUrl)}" target="_blank" rel="noopener noreferrer">mở biểu mẫu trên Google Forms</a>.</p>
 <iframe class="feedback-form" title="Tiếp nhận góp ý người dân" src="${esc(feedbackFormUrl)}?embedded=true" width="640" height="1059"></iframe>`
 : '<p>Bản xem trước chưa nhận góp ý trực tuyến.</p>'+empty('Biểu mẫu đang tắt. Vui lòng không gửi thông tin cá nhân hoặc nội dung khẩn cấp qua website.');
await write('/gop-y/','Góp ý – Phản ánh',page('Góp ý – Phản ánh',feedback));
const contactImage = config.contactImage
  ? `<figure class="contact-photo">${pic(config.contactImage,config.contactAlt,'eager',1280,960)}</figure>`
  : '';
await write('/lien-he/','Liên hệ',page('Liên hệ',
  contactImage + empty('Thông tin liên hệ sẽ được bổ sung sau khi có xác nhận.')));
await write('/chinh-sach-rieng-tu/','Quyền riêng tư',page('Quyền riêng tư',
 feedbackFormUrl
  ? '<p>Biểu mẫu ở mục Góp ý – Phản ánh do Google Forms cung cấp. Khi gửi biểu mẫu, thông tin được chuyển trực tiếp đến Google Forms. Website không lưu câu trả lời.</p><p>Website không gửi tin nhắn đến bot.</p>'
  : '<p>Bản xem trước không nhận góp ý, không gửi tin nhắn đến bot và không sử dụng công cụ theo dõi.</p>'));
await write('/404.html','Không tìm thấy trang',page('Không tìm thấy trang','<p>Địa chỉ có thể đã thay đổi.</p>','Về trang chủ'));
await fs.copyFile('src/portal-default.jpg',path.join(next,'portal-default.jpg'));
for(const f of ['portal.css','portal.js','favicon.svg'])await fs.copyFile('src/'+f,path.join(next,f));
for(const f of media){await fs.mkdir(path.join(next,'media'),{recursive:true});await fs.copyFile(f,path.join(next,f));}
await fs.rm('dist',{recursive:true,force:true});await fs.rename(next,'dist');
