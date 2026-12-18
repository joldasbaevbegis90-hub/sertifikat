const $=s=>document.querySelector(s);
function el(tag,props={},...kids){const n=Object.assign(document.createElement(tag),props);n.append(...kids);return n;}
function say(t){$('#msg').textContent=t||'';$('#msg').hidden=!t;}
const show=(...n)=>$('#view').replaceChildren(el('div',{style:'display:flex;flex-direction:column;gap:16px'},...n));

// O'rnatish (PWA)
if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(()=>{});
let prompt_;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt_=e;$('#install').hidden=false;});
$('#install').onclick=async()=>{await prompt_.prompt();$('#install').hidden=true;};
if(/iphone|ipad/i.test(navigator.userAgent)&&!navigator.standalone) $('#ios').hidden=false;

let db;
function authView(register){
  say('');
  const name=el('input',{required:true,autocomplete:'name',maxLength:100});
  const mail=el('input',{type:'email',required:true,autocomplete:'email'});
  const pass=el('input',{type:'password',required:true,minLength:8,autocomplete:register?'new-password':'current-password'});
  const go=el('button',{type:'submit',textContent:register?"Ro'yxatdan o'tish":'Kirish'});
  const form=el('form',{className:'card'},el('h2',{textContent:register?"Ro'yxatdan o'tish":'Kirish'}),
    ...(register?[el('label',{},'Ism va familiya',name)]:[]),
    el('label',{},'Email',mail),el('label',{},'Parol (kamida 8 belgi)',pass),go);
  form.onsubmit=async e=>{
    e.preventDefault();go.disabled=true;say('');
    const cred={email:mail.value.trim(),password:pass.value};
    const {data,error}=register
      ?await db.auth.signUp({...cred,options:{data:{full_name:name.value.trim()}}})
      :await db.auth.signInWithPassword(cred);
    go.disabled=false;
    if(error) return say('Xato: '+error.message);
    if(!data.session) return say('Emailingizga kelgan havolani bosing, keyin kiring.');
    home();
  };
  show(form,el('button',{className:'ghost',textContent:register?'Akkauntim bor':"Ro'yxatdan o'tish",onclick:()=>authView(!register)}));
}
const daysLeft=d=>d?Math.max(0,Math.ceil((new Date(d)-Date.now())/864e5)):0;
const logout=()=>el('button',{className:'ghost',textContent:'Chiqish',onclick:async()=>{await db.auth.signOut();authView(false);}});

async function home(){
  const {data:{session}}=await db.auth.getSession();
  if(!session) return authView(false);
  const {data:me,error}=await db.from('profiles').select('*').eq('id',session.user.id).single();
  if(error){say('Profil yuklanmadi: '+error.message);return show(logout());}
  say('');
  return me.role==='teacher'?teacher():student(me);
}
const CARD='background:#162238;color:#E6EDF7;border:1px solid #2A3B5C;border-radius:16px;min-height:0;padding:16px;text-align:left;font-weight:600;font-size:16px';
const ytId=u=>{u=(u||'').trim();if(!u)return '';if(/^[\w-]{11}$/.test(u))return u;
  try{const x=new URL(u);const h=x.hostname.replace(/^www\.|^m\./,'');let id='';
    if(h==='youtu.be')id=x.pathname.slice(1).split('/')[0];
    else if(h.endsWith('youtube.com'))id=x.searchParams.get('v')||((x.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/)||[])[1]||'');
    return /^[\w-]{11}$/.test(id)?id:null;}catch{return null;}};
async function student(me){
  const {data:topics,error}=await db.from('topics').select('*').order('number');
  if(error) say('Xato: '+error.message);
  const days=daysLeft(me.paid_until);
  show(el('h2',{textContent:'Salom, '+me.full_name}),
    el('div',{className:days?'card':'warn',textContent:days?`Obuna: ${days} kun qoldi`:"Obuna faol emas. To'lov chekini ustozga Telegramdan yuboring."}),
    ...(topics||[]).map(t=>days
      ?el('button',{style:CARD,textContent:`${t.number}. ${t.title}`,onclick:()=>topicView(t)})
      :el('div',{className:'card locked',textContent:`🔒 ${t.number}. ${t.title}`})),
    logout());
}
async function topicView(t){
  const {data,error}=await db.from('videos').select('*').eq('topic_number',t.number).order('position');
  say(error?'Xato: '+error.message:'');
  const items=(data||[]).map(v=>{
    const holder=el('div');
    const b=el('button',{style:CARD,textContent:`▶ ${v.position}. ${v.title||'Video'}`});
    b.onclick=()=>{
      if(holder.firstChild){holder.replaceChildren();return;}
      holder.replaceChildren(el('iframe',{src:`https://www.youtube-nocookie.com/embed/${v.youtube_id}?rel=0`,
        allow:'fullscreen; picture-in-picture',allowFullscreen:true,referrerPolicy:'strict-origin-when-cross-origin',
        title:v.title||'Video',style:'width:100%;aspect-ratio:16/9;border:0;border-radius:12px;margin-top:8px'}));
    };
    return el('div',{},b,holder);
  });
  show(el('h2',{textContent:`${t.number}. ${t.title}`}),
    ...(items.length?items:[el('div',{className:'card muted',textContent:"Videolar tez orada qo'shiladi."})]),
    el('button',{className:'ghost',textContent:'Orqaga',onclick:home}));
}
async function videosEditor(t){
  const {data,error}=await db.from('videos').select('*').eq('topic_number',t.number);
  say(error?'Xato: '+error.message:'');
  const by={};(data||[]).forEach(v=>{by[v.position]=v;});
  const rows=[1,2,3,4].map(p=>({p,
    title:el('input',{placeholder:'Video nomi',maxLength:120,value:by[p]?by[p].title:''}),
    link:el('input',{placeholder:'YouTube havolasi',value:by[p]?'https://youtu.be/'+by[p].youtube_id:''})}));
  const save=el('button',{textContent:'Saqlash'});
  save.onclick=async()=>{
    const up=[],del=[];
    for(const r of rows){
      const id=ytId(r.link.value);
      if(id===null) return say(`Video ${r.p}: havola noto'g'ri.`);
      if(id) up.push({topic_number:t.number,position:r.p,title:r.title.value.trim(),youtube_id:id}); else del.push(r.p);
    }
    save.disabled=true;
    let e=null;
    if(up.length) e=(await db.from('videos').upsert(up,{onConflict:'topic_number,position'})).error;
    if(!e&&del.length) e=(await db.from('videos').delete().eq('topic_number',t.number).in('position',del)).error;
    save.disabled=false;
    say(e?'Xato: '+e.message:'Saqlandi.');
  };
  show(el('h2',{textContent:`${t.number}. ${t.title}`}),
    ...rows.map(r=>el('div',{className:'card'},el('strong',{textContent:'Video '+r.p}),r.title,r.link)),
    save,el('button',{className:'ghost',textContent:'Orqaga',onclick:()=>{say('');teacher();}}));
}
const fmt=d=>{const x=new Date(d);return String(x.getDate()).padStart(2,'0')+'.'+String(x.getMonth()+1).padStart(2,'0')+'.'+x.getFullYear();};
const csvCell=v=>{v=String(v??'');if(/^[=+\-@]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"';};
function downloadCsv(list){
  const rows=[["Ism","Email","Ro'yxatdan o'tgan","Obuna tugaydi","Holati","Qolgan kun"]];
  list.forEach(s=>{const d=daysLeft(s.paid_until);
    rows.push([s.full_name,s.email||'',fmt(s.created_at),s.paid_until?fmt(s.paid_until):'',d?'Faol':'Faol emas',d]);});
  const csv='\ufeff'+rows.map(r=>r.map(csvCell).join(';')).join('\r\n');
  const a=el('a',{href:URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),download:'oquvchilar-'+fmt(Date.now())+'.csv'});
  document.body.append(a);a.click();a.remove();
}
async function teacher(q=''){
  const [s,t]=await Promise.all([
    db.from('profiles').select('*').eq('role','student'),
    db.from('topics').select('*').order('number')]);
  if(s.error||t.error) say('Xato: '+(s.error||t.error).message);
  const rank=x=>daysLeft(x.paid_until)||1e9;
  const list=(s.data||[]).slice().sort((x,y)=>rank(x)-rank(y)||new Date(y.created_at)-new Date(x.created_at));
  const topics=t.data||[];
  const active=list.filter(x=>daysLeft(x.paid_until)>0).length;
  const soon=list.filter(x=>{const d=daysLeft(x.paid_until);return d>0&&d<=7;}).length;

  const search=el('input',{type:'search',placeholder:"Ism yoki email bo'yicha qidirish",value:q});
  const box=el('div',{style:'display:flex;flex-direction:column;gap:16px'});
  const act=async(b,fn,ask)=>{
    if(!confirm(ask)) return;
    b.disabled=true;
    const r=await fn();
    if(r.error){b.disabled=false;return say('Xato: '+r.error.message);}
    say('');teacher(search.value);
  };
  const draw=()=>{
    const w=search.value.trim().toLowerCase();
    const shown=list.filter(x=>!w||(x.full_name||'').toLowerCase().includes(w)||(x.email||'').toLowerCase().includes(w));
    box.replaceChildren(...(shown.length?shown:[el('div',{className:'muted',textContent:"Hech kim topilmadi."})]).map(x=>{
      if(!x.id) return x;
      const d=daysLeft(x.paid_until);
      const on=el('button',{textContent:'30 kunga faollashtirish'});
      on.onclick=()=>act(on,()=>db.rpc('activate_student',{student:x.id}),x.full_name+": obunani 30 kunga uzaytirasizmi?");
      const kids=[el('strong',{textContent:x.full_name||'(ismsiz)'})];
      if(x.email) kids.push(el('span',{className:'muted',textContent:x.email}));
      kids.push(el('span',{className:d&&d<=3?'warn':'muted',
        textContent:d?`Faol: ${d} kun qoldi (${fmt(x.paid_until)} gacha)`:(x.paid_until?`Faol emas (${fmt(x.paid_until)} da tugagan)`:'Faol emas (to\'lov qilinmagan)')}));
      kids.push(on);
      if(d){
        const off=el('button',{className:'ghost',textContent:'Yopish'});
        off.onclick=()=>act(off,()=>db.rpc('deactivate_student',{student:x.id}),x.full_name+": obunani hozir yopasizmi?");
        kids.push(off);
      }
      return el('div',{className:'card'},...kids);
    }));
  };
  search.oninput=draw;draw();

  const topicCards=topics.map(x=>{
    const b=el('button',{className:'ghost',textContent:x.hidden?"Ko'rsatish":'Yashirish'});
    b.onclick=async()=>{
      b.disabled=true;
      const r=await db.from('topics').update({hidden:!x.hidden}).eq('number',x.number).select();
      if(r.error||!(r.data||[]).length){b.disabled=false;return say('Xato: '+(r.error?r.error.message:"o'zgarmadi"));}
      say('');teacher(search.value);
    };
    return el('div',{className:x.hidden?'card locked':'card'},
      el('strong',{textContent:`${x.number}. ${x.title}`}),
      el('span',{className:'muted',textContent:x.hidden?"Yashirin: o'quvchilar ko'rmaydi":"Ko'rinadi"}),
      el('button',{textContent:'Videolar',onclick:()=>videosEditor(x)}),b);
  });

  const csv=el('button',{className:'ghost',textContent:'Excel (CSV) yuklab olish'});
  csv.onclick=()=>downloadCsv(list);
  show(el('h2',{textContent:`O'quvchilar (${list.length})`}),
    el('div',{className:'card'},
      el('span',{textContent:`Faol: ${active}`}),
      el('span',{textContent:`Faol emas: ${list.length-active}`}),
      el('span',{className:soon?'warn':'muted',textContent:`7 kun ichida tugaydi: ${soon}`})),
    search,box,csv,
    el('h2',{textContent:'Mavzular'}),...topicCards,
    logout());
}
if(!window.CONFIG.url||!window.CONFIG.key) say("Sozlanmagan: config.js fayliga Supabase manzili va kalitini kiriting.");
else if(!window.supabase) say("Internetni tekshirib, sahifani yangilang.");
else{db=window.supabase.createClient(CONFIG.url,CONFIG.key);home();}
