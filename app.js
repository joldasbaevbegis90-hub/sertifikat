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
async function student(me){
  const {data:topics,error}=await db.from('topics').select('*').order('number');
  if(error) say('Xato: '+error.message);
  const days=daysLeft(me.paid_until);
  show(el('h2',{textContent:'Salom, '+me.full_name}),
    el('div',{className:days?'card':'warn',textContent:days?`Obuna: ${days} kun qoldi`:"Obuna faol emas. To'lov chekini ustozga Telegramdan yuboring."}),
    ...(topics||[]).map(t=>el('div',{className:days?'card':'card locked',textContent:`${days?'':'🔒 '}${t.number}. ${t.title}`})),
    logout());
}
async function teacher(){
  const {data:list,error}=await db.from('profiles').select('*').eq('role','student').order('created_at',{ascending:false});
  if(error) say('Xato: '+error.message);
  show(el('h2',{textContent:`O'quvchilar (${(list||[]).length})`}),
    ...(list||[]).map(s=>{
      const d=daysLeft(s.paid_until);
      const b=el('button',{textContent:'30 kunga faollashtirish'});
      b.onclick=async()=>{
        if(!confirm(s.full_name+": obunani 30 kunga uzaytirasizmi?")) return;
        b.disabled=true;
        const r=await db.rpc('activate_student',{student:s.id});
        if(r.error){b.disabled=false;return say('Xato: '+r.error.message);}
        teacher();
      };
      return el('div',{className:'card'},el('strong',{textContent:s.full_name||'(ismsiz)'}),
        el('span',{className:'muted',textContent:d?`${d} kun qoldi`:'Faol emas'}),b);
    }),
    logout());
}
if(!window.CONFIG.url||!window.CONFIG.key) say("Sozlanmagan: config.js fayliga Supabase manzili va kalitini kiriting.");
else if(!window.supabase) say("Internetni tekshirib, sahifani yangilang.");
else{db=window.supabase.createClient(CONFIG.url,CONFIG.key);home();}
