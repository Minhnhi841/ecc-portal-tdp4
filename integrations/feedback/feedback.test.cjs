const vm=require('node:vm'), fs=require('node:fs'), test=require('node:test'), assert=require('node:assert/strict');
const code=fs.readFileSync(__dirname+'/Feedback.gs','utf8');
function kit(opts={}) {
  const received=new Date('2026-12-17T13:00:00Z');
  const properties={FEEDBACK_SPREADSHEET_ID:'synthetic',FEEDBACK_RESPONSE_SHEET_ID:'111',FEEDBACK_MODE:opts.mode||'ENABLED',FEEDBACK_RECIPIENTS_VERIFIED:'YES',FEEDBACK_MINH_EMAIL:'a@example.invalid',FEEDBACK_LOAN_EMAIL:'b@example.invalid',FEEDBACK_HONG_EMAIL:'c@example.invalid',...opts.properties};
  const cases=[], sends=[]; let rawWrites=0;
  const ss={getId:()=> 'synthetic',getUrl:()=> 'https://docs.google.com/spreadsheets/d/synthetic/edit',getSheetByName:()=> sheet};
  function range(rows,r,c,n=1,m=1){
    return {
      getValues:()=> Array.from({length:n},(_,i)=>Array.from({length:m},(_,j)=> rows[r+i-1]?.[c+j-1]??'')),
      getValue:()=> rows[r-1]?.[c-1]??'', getDisplayValues:()=>[rows[r-1].slice(c-1,c-1+m)],
      setValues:v=> {if(rows!==cases) rawWrites++; for(let i=0;i<v.length;i++){const rec=rows[r+i-1]??=[]; v[i].forEach((val,j)=>rec[c+j-1]=val);}},
      createTextFinder:key=>({matchEntireCell:()=>({findNext:()=>{const index=rows.findIndex((rec,i)=>i>=r-1&&rec?.[c-1]===key);return index<0?null:{getRow:()=>index+1};}})})
    };
  }
  const sheet={getSheetId:()=>222,getLastRow:()=>cases.length,getRange:(...args)=>range(cases,...args)};
  const raw=[['Dấu thời gian','Loại nội dung','Nội dung'],[received,'Phản ánh','=private sample']];
  const input={getSheetId:()=>111,getParent:()=>ss,getRange:(...args)=>range(raw,...args)};
  const ctx=vm.createContext({Date,PropertiesService:{getScriptProperties:()=>({getProperty:k=>properties[k]})},
    SpreadsheetApp:{flush(){}},LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
    Utilities:{formatDate:(_,__,fmt)=>fmt==='yyyyMMdd'?'20261217':'17/12/2026 20:00',getUuid:()=> '00000000-0000-4000-8000-000000000001'},
    MailApp:{getRemainingDailyQuota:()=>opts.quota??100,sendEmail:x=>{sends.push(x);if(opts.sendError)throw Error('do not leak');}}});
  vm.runInContext(code,ctx);
  cases.push(Array.from(vm.runInContext('CASE_HEADERS',ctx)));
  const event={values:['Thu Dec 17','Phản ánh','=private sample'],range:{getNumRows:()=>1,getRow:()=>2,getColumn:()=>1,getSheet:()=>input}};
  return {event,cases,sends,run:e=>ctx.onTdp4FeedbackSubmit(e??event),rawWrites:()=>rawWrites};
}
test('minimal email, no raw rewrite or private copy, replay one notice',()=>{const k=kit();k.run();k.run();assert.equal(k.cases.length,2);assert.equal(k.cases[1][9],'SENT');assert.equal(k.sends.length,1);assert.equal(k.rawWrites(),0);assert.doesNotMatch(JSON.stringify([k.cases,k.sends]),/private sample/);});
test('dry run, no mail',()=>{const k=kit({mode:'DRY_RUN'});k.run();assert.equal(k.cases[1][9],'DRY_RUN');assert.equal(k.sends.length,0);});
test('quota exhaustion fails before send and is not retried',()=>{const k=kit({quota:2});k.run();k.run();assert.equal(k.cases[1][9],'FAILED');assert.equal(k.sends.length,0);});
test('ambiguous send is REVIEW without resend or raw error',()=>{const k=kit({sendError:true});k.run();k.run();assert.equal(k.cases[1][9],'REVIEW');assert.equal(k.sends.length,1);assert.doesNotMatch(JSON.stringify(k.cases),/do not leak/);});
test('stale SENDING becomes REVIEW upon replay',()=>{const k=kit();k.run();k.cases[1][9]='SENDING';k.run();assert.equal(k.cases[1][9],'REVIEW');assert.equal(k.sends.length,1);});
test('bad recipient configuration rejects both duplicates and unverified addresses',()=>{for (const properties of [{FEEDBACK_LOAN_EMAIL:'a@example.invalid'},{FEEDBACK_RECIPIENTS_VERIFIED:'NO'}]) {const k=kit({properties});assert.throws(()=>k.run(),/RECIPIENTS_INVALID/);assert.equal(k.sends.length,0);}});
test('oversized payload and wrong event sheet rejected',()=>{const k=kit();const e={...k.event,values:['','Phản ánh','x'.repeat(2001)]};assert.throws(()=>k.run(e),/RESPONSE_INVALID/);assert.throws(()=>k.run({}),/EVENT_INVALID/);assert.equal(k.cases.length,1);});
