import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const collectionMap={'tin-tuc':'news','hoat-dong':'activities'};
export async function findArticle(root,target,{allowedOrigin}={}){
  let value=target.trim();
  if(/^https?:/.test(value)){const url=new URL(value);if(!allowedOrigin||url.origin!==allowedOrigin||url.search||url.hash)throw Error('URL không thuộc portal được xác nhận');value=url.pathname;}
  const match=value.match(/^\/(tin-tuc|hoat-dong)\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/);
  const hits=[];
  for(const collection of Object.values(collectionMap)){
    if(match&&collection!==collectionMap[match[1]])continue;
    for(const name of await fs.readdir(path.join(root,'content',collection))){
      if(!name.endsWith('.json'))continue;
      const file=path.join(root,'content',collection,name);
      if(!(await fs.lstat(file)).isFile())continue;
      const post=JSON.parse(await fs.readFile(file,'utf8'));
      if((match&&post.slug===match[2])||(!match&&post.id===value)){
        if(name!==post.slug+'.json')throw Error('Slug không khớp đường dẫn');
        hits.push({post,file,route:'/'+Object.keys(collectionMap).find(k=>collectionMap[k]===collection)+'/'+post.slug+'/'});
      }
    }
  }
  if(hits.length!==1)throw Error('Cần URL hoặc mã xác định đúng một bài');
  return hits[0];
}
export function archivedVersion(post){
  if(post.status==='archived')return post;
  if(post.status!=='published')throw Error('Chỉ gỡ bài đã xuất bản');
  return {...post,status:'archived'};
}
async function main(){
  const [target,flag,expectedId]=process.argv.slice(2);
  if(!target)throw Error('Dùng: node integrations/v3/archive.mjs <ID hoặc /đường-dẫn/> [--apply ID]');
  const found=await findArticle(process.cwd(),target,{allowedOrigin:process.env.TDP4_PORTAL_ORIGIN});
  console.log(JSON.stringify({id:found.post.id,route:found.route,status:found.post.status,title:found.post.title},null,2));
  if(!flag)return;
  if(flag!=='--apply'||expectedId!==found.post.id)throw Error('ID xác nhận không khớp');
  const previous=await fs.readFile(found.file,'utf8');
  if(JSON.stringify(JSON.parse(previous))!==JSON.stringify(found.post))throw Error('Bài đã thay đổi; đọc lại trước khi gỡ');
  await fs.writeFile(found.file,JSON.stringify(archivedVersion(found.post),null,2)+'\n');
  console.log('Đã lưu trữ trong cây làm việc. Chưa commit/chưa triển khai; cần build và xác minh 404.');
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(e=>{console.error(e.message);process.exitCode=1});
