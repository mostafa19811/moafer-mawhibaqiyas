(function(){
// ===== إعداد حفظ البيانات =====
// ضع هنا رابط Google Apps Script (ينتهي بـ /exec) ليصل التسجيل والنتائج إلى جدول Google Sheets.
// إذا تُرك فارغًا يُرسل الموقع البيانات إلى Netlify Forms (يعمل على Netlify فقط).
const SHEET_URL='https://script.google.com/macros/s/AKfycbzHiDRRla0YpQ_9OylkWUlV5QlwmQRz6iyugN-_nPaXpP0MUzEoYRJWhoX60lsNvF4/exec';
// Supabase: إرسال إضافي غير حاجب لبيانات الطالب المحتمل (مفتاح نشر عام، بلا أسرار)
const SB_URL='https://utvfrsmyilijkkdrjeop.supabase.co/rest/v1/rpc/upsert_prospective_student';
const SB_KEY='sb_publishable_vWm2f3BpOJkA2bbEAdVMHQ_Qo-4zlFN';
function prospectPayload(p){return{name:p.name||'',phone:p.phone||'',grade:p.grade==null?null:+p.grade,grade_label:p.gradeLabel||p.grade_label||'',lang:p.lang||'',source:'exams.moaferacademy.com',consent:true,event:p.type==='register'?'register':'result',level:p.level==null?(LV[p.grade]||null):p.level,exam:p.exam==null?null:p.exam,score:p.score==null?null:p.score,total:p.total==null?null:p.total,secs:p.secs==null?null:p.secs}}
function sendProspect(p){if(!p||p.consent!==true)return;try{
 var ctl=(typeof AbortController!=='undefined')?new AbortController():null,tm=ctl?setTimeout(function(){try{ctl.abort()}catch(e){}},2500):null;
 var opts={method:'POST',keepalive:true,headers:{'apikey':SB_KEY,'Authorization':'Bearer '+SB_KEY,'Content-Type':'application/json'},body:JSON.stringify({p_payload:prospectPayload(p)})};
 if(ctl)opts.signal=ctl.signal;
 fetch(SB_URL,opts).then(function(){if(tm)clearTimeout(tm)},function(){if(tm)clearTimeout(tm)});
}catch(e){}}
const src=document.currentScript.src,BASE=src.slice(0,src.lastIndexOf('/')+1),K='mawhiba_student';
const F={register:['name','phone','grade','gradeLabel','lang'],results:['name','phone','grade','gradeLabel','lang','level','exam','score','total','secs']};
// grade -> level: 3-5 = 1, 6-8 = 2, 9-10 = 3
const LV={3:1,4:1,5:1,6:2,7:2,8:2,9:3,10:3};
// الدخول بلا كلمة مرور مستوى (قرار 2026-12-29): البيانات والموافقة فقط.
const N={BASE,LV,SB:{base:'https://utvfrsmyilijkkdrjeop.supabase.co/rest/v1',key:SB_KEY},
 get(){try{return JSON.parse(localStorage.getItem(K))}catch(e){return null}},
 set(s){try{localStorage.setItem(K,JSON.stringify(s))}catch(e){}},
 payload:prospectPayload,
 send(p){sendProspect(p);const f=p.type==='register'?'register':'results',b=new URLSearchParams({'form-name':f});
  F[f].forEach(k=>b.append(k,p[k]==null?'':p[k]));
  if(SHEET_URL){try{return fetch(SHEET_URL,{method:'POST',mode:'no-cors',keepalive:true,body:b}).catch(function(){})}catch(e){return Promise.resolve()}}
  try{return fetch(BASE,{method:'POST',keepalive:true,headers:{'Content-Type':'application/x-www-form-urlencoded'},body:b.toString()}).catch(function(){})}catch(e){return Promise.resolve()}},
 path(s){return 'level'+LV[s.grade]+'/'+s.lang+'/'},
 level(){const m=location.pathname.match(/level(\d)\//);return m?+m[1]:0},
 lang(){const m=location.pathname.match(/level\d\/(ar|en)\//);return m?m[1]:'ar'},
 open(l){return true},
 unlock(l,p){return true},
 guard(x){let ok=true;try{localStorage.setItem('t','1');localStorage.removeItem('t')}catch(e){ok=false}if(!ok)return true;
  if(!N.get()){location.replace(BASE);return false}
  return true}
};
window.NSMO=N;
})();
