import {createHash} from 'node:crypto';
const fail=(code)=>{throw Object.assign(new Error(code),{code});};
const need=(condition,code)=>{if(!condition)fail(code)};
const hash=(v)=>createHash('sha256').update(v).digest('hex');
const TEXT_LIMIT=40000;
const DEFAULT_SOURCES=Object.freeze({'thanhnhat.daklak.gov.vn':'UBND phường Thành Nhất','daklak.gov.vn':'Cổng thông tin điện tử tỉnh Đắk Lắk'});
const slugPattern=/^v3-[a-f0-9]{32}$/;
function plain(value,max,code){
  need(typeof value==='string' && value.trim() && value.trim().length<=max && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value),code);
  return value.trim().replace(/\r\n?/g,'\n');
}
function isoDate(value){
  need(typeof value==='string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?(?:Z|[+-]\d\d:\d\d)$/.test(value) && Number.isFinite(Date.parse(value)),'INVALID_TIMESTAMP');
  return new Date(Date.parse(value)+7*3600000).toISOString().replace(/\.\d{3}Z$/,'+07:00');
}
export function parseDriveIds(value=''){
  if(value===null||value==='')return [];
  need(typeof value==='string','INVALID_IMAGES');
  const entries=value.split(/[,\n]/).map(v=>v.trim()).filter(Boolean);
  need(entries.length<=5,'TOO_MANY_IMAGES');
  const ids=entries.map(v=>{
    let u;try{u=new URL(v)}catch{fail('INVALID_DRIVE_URL')}
    need(u.protocol==='https:'&&u.hostname==='drive.google.com'&&!u.username&&!u.password&&!u.port,'INVALID_DRIVE_URL');
    const id=u.pathname==='/open'?u.searchParams.get('id'):u.pathname.match(/^\/file\/d\/([\w-]+)\/(?:view|preview)$/)?.[1];
    need(id&&/^[\w-]{10,128}$/.test(id),'INVALID_DRIVE_ID');return id;
  });
  need(new Set(ids).size===ids.length,'DUPLICATE_IMAGE');return ids;
}
export function validateSubmission(row,policy){
  need(policy&&Array.isArray(policy.editors)&&Array.isArray(policy.uploadFolderIds),'MISSING_POLICY');
  need(row&&row.verifiedEmail===true&&typeof row.email==='string'&&policy.editors.some(email=>email.toLowerCase()===row.email.toLowerCase().trim()),'UNAUTHORIZED_EDITOR');
  need(typeof row.sheetId==='string'&&row.sheetId===policy.sheetId&&Number.isInteger(row.tabId)&&row.tabId===policy.tabId&&Number.isInteger(row.rowNumber)&&row.rowNumber>policy.cutoffRow,'OUTSIDE_CUTOVER');
  const receivedAt=isoDate(row.timestamp);
  need(Date.parse(receivedAt)>=Date.parse(policy.cutoffAt),'OUTSIDE_CUTOVER');
  const title=plain(row.title,160,'INVALID_TITLE'),body=plain(row.body,TEXT_LIMIT,'INVALID_BODY');
  const category=row.category;
  need(['Tin tức','Hoạt động khu dân cư'].includes(category),'INVALID_CATEGORY');
  const collection=category==='Tin tức'?'news':'activities';
  let source={};
  if(collection==='news'){
    let u;try{u=new URL(row.sourceUrl)}catch{fail('INVALID_SOURCE')}
    const domains=policy.sources??DEFAULT_SOURCES;
    need(u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&Object.hasOwn(domains,u.hostname),'INVALID_SOURCE');
    source={sourceUrl:u.href,sourceName:plain(domains[u.hostname],140,'INVALID_SOURCE_NAME')};
  }
  const imageIds=parseDriveIds(row.images);
  const key=hash(JSON.stringify([row.sheetId,row.tabId,row.rowNumber,receivedAt]));
  const id='v3-'+key.slice(0,32);
  const sentence=body.split(/(?<=[.!?])\s|\n/)[0].trim();
  const summary=Array.from(sentence.length>=80?sentence:body.replace(/\s+/g,' ')).slice(0,220).join('').trim();
  const fingerprint=hash(JSON.stringify([row.email.toLowerCase().trim(),category,title,body,source.sourceUrl??'',imageIds]));
  return {submissionKey:key,fingerprint,receivedAt,id,slug:id,collection,route:(collection==='news'?'/tin-tuc/':'/hoat-dong/')+id+'/',imageIds,title,body,summary,category,...source};
}
export function validateDriveMetadata(meta,id,policy){
  need(meta?.id===id && meta.trashed===false && Array.isArray(meta.parents) && meta.parents.some(p=>policy.uploadFolderIds.includes(p)),'IMAGE_OUTSIDE_FORM_FOLDER');
  need(['image/jpeg','image/png','image/webp'].includes(meta.mimeType),'INVALID_IMAGE_MIME');
  need(Number.isFinite(Number(meta.size))&&Number(meta.size)>0&&Number(meta.size)<=Math.min(policy.maxInputBytes??5*1024*1024,10*1024*1024),'IMAGE_TOO_LARGE');
}
// Validate the processed JPEG, not the original. Reject all metadata APP markers
// except a minimal JFIF APP0. The actual decoder/encoder remains a required step.
export function validateCleanJpeg(bytes){
  const b=Buffer.from(bytes);need(b.length>=20&&b.length<=1024*1024&&b[0]===255&&b[1]===216&&b.at(-2)===255&&b.at(-1)===217,'INVALID_JPEG');
  let i=2,width=0,height=0,sawScan=false;
  while(i<b.length-2){
    need(b[i++]===255,'INVALID_JPEG');while(b[i]===255)i++;
    const m=b[i++];need(m!==216&&m!==217&&m!==0,'INVALID_JPEG');
    need(i+2<=b.length,'INVALID_JPEG');const n=b.readUInt16BE(i);need(n>=2&&i+n<=b.length,'INVALID_JPEG');
    if(m>=224&&m<=239)need(m===224&&n===16&&b.subarray(i+2,i+7).toString('ascii')==='JFIF\0'&&b[i+14]===0&&b[i+15]===0,'JPEG_METADATA');
    if(m===254)fail('JPEG_METADATA');
    if([192,193,194].includes(m)){need(n>=8,'INVALID_JPEG');height=b.readUInt16BE(i+3);width=b.readUInt16BE(i+5);}
    if(m===218){sawScan=true;i+=n;while(i<b.length-2){if(b[i]!==255){i++;continue;}const next=b[i+1];if(next===0||(next>=208&&next<=215)){i+=2;continue;}break;}if(i===b.length-2)break;continue;}
    i+=n;
  }
  need(sawScan&&width>0&&height>0&&Math.max(width,height)<=1600,'JPEG_DIMENSIONS_OR_SCAN');
  return {width,height};
}
export function buildPublication(submission,images,publishedAt){
  need(Array.isArray(images)&&images.length===submission.imageIds.length&&images.length<=5&&slugPattern.test(submission.id),'IMAGE_COUNT_MISMATCH');
  const isNews=submission.collection==='news';
  need(isNews||submission.collection==='activities','INVALID_CATEGORY');
  const article={id:submission.id,slug:submission.id,title:submission.title,body:submission.body,summary:submission.summary,category:submission.category,status:'published',publishedAt:isoDate(publishedAt)};
  if(isNews){article.sourceName=submission.sourceName;article.sourceUrl=submission.sourceUrl;}
  const files=[];
  for(let i=0;i<images.length;i++){
    need(images[i].id===submission.imageIds[i],'IMAGE_ORDER_MISMATCH');
    const data=Buffer.from(images[i].bytes);const dims=validateCleanJpeg(data);
    const file='media/'+submission.id+'-'+(i+1)+'.jpg';
    const alt='Ảnh '+(i+1)+' – '+submission.title;
    if(i===0){article.cover=file;article.coverAlt=alt;}else{(article.gallery??=[]).push({path:file,alt,...dims});}
    files.push({path:file,bytes:data});
  }
  const articlePath='content/'+submission.collection+'/'+submission.id+'.json';
  files.unshift({path:articlePath,bytes:Buffer.from(JSON.stringify(article,null,2)+'\n')});
  return {article,articlePath,route:submission.route,files};
}
export function publicationDecision(existing,proposed){
  if(!existing)return 'CREATE';
  if(existing.status==='archived')return 'ARCHIVED';
  // A present id is never overwritten by replay. Compare immutable article content.
  if(existing.id===proposed.id&&['title','body','summary','category','sourceUrl','sourceName','cover','coverAlt'].every(k=>existing[k]===proposed[k])&&JSON.stringify(existing.gallery??[])===JSON.stringify(proposed.gallery??[]))return 'VERIFY_EXISTING';
  return 'CONFLICT';
}
