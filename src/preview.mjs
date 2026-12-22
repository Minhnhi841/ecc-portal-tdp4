import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
const m={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp'};
http.createServer(async(req,res)=>{
 try{
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{Allow:'GET, HEAD'});return res.end();}
  const route=new URL(req.url,'http://localhost').pathname;
  const f=path.join('dist',route,route.endsWith('/')?'index.html':'');
  const ext=path.extname(f);
  if(!m[ext]||!f.startsWith('dist/'))throw Error();
  const data=await fs.readFile(f);
  res.writeHead(200,{'Content-Type':m[ext],'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
  res.end(req.method==='HEAD'?undefined:data);
 }catch{res.writeHead(404,{'Content-Type':m['.html'],'Cache-Control':'no-store'});res.end(req.method==='HEAD'?undefined:await fs.readFile('dist/404.html').catch(()=>Buffer.from('Chưa build bản xem trước.')));}
}).listen(Number(process.env.PORT)||4173,'127.0.0.1',()=>console.log('Local preview: http://127.0.0.1:'+ (process.env.PORT||4173)));
