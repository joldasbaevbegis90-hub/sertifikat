// ===== Barcha jazıwlar usı jerde. Qátelik tapsańız, tek tırnaq ishindegi sózdi túzetiń. =====
const T={
  title:"Ustaz: Begis Joldasbaev",
  install:"Telefonǵa ornatıw",
  ios:"iPhone: Safari'de «Bólisiw» → «Bas ekranǵa qosıw» dı basıń.",
  noConfig:"Sozlanbaǵan: config.js faylına Supabase mánzili hám kilitin kiritiń.",
  noNet:"Internetti tekserip, betti jańalań.",
  err:"Qátelik: ",
  reg:"Dizimnen ótiw", login:"Kiriw", logout:"Shıǵıw", haveAcc:"Akkauntım bar",
  fullName:"Atı-familiyańız", pass:"Parol (keminde 8 belgi)",
  checkMail:"Emailińizge kelgen siltemeni basıń, soń kiriń.",
  profileFail:"Profil júklenbedi: ",
  hello:"Sálem, ",
  subLeft:n=>`Abuna: ${n} kún qaldı`,
  subOff:"Abuna aktiv emes. Tólem chegin ustazǵa Telegramnan jiberiń.",
  back:"Artqa",
  soon:"Videolar tez arada qosıladı.",
  vName:"Video atı", vLink:"YouTube siltemesi", vWord:"Video",
  save:"Saqlaw", saved:"Saqlandı.",
  badLink:p=>`Video ${p}: silteme qáte.`,
  students:"Oqıwshılar",
  active:"Aktiv", inactive:"Aktiv emes", ends7:"7 kún ishinde pitedi",
  search:"Atı yamasa email boyınsha izlew",
  none:"Hesh kim tabılmadı.",
  act30:"30 kúnge aktivlestiriw",
  ask30:n=>`${n}: abunanı 30 kúnge uzaytırasız ba?`,
  close:"Jabıw",
  askClose:n=>`${n}: abunanı házir jabasız ba?`,
  activeLeft:(d,x)=>`Aktiv: ${d} kún qaldı (${x} shekem)`,
  endedOn:x=>`Aktiv emes (${x} de pitken)`,
  unpaid:"Aktiv emes (tólem qılınbaǵan)",
  noName:"(atısız)",
  topics:"Temalar",
  hiddenTxt:"Jasırın: oqıwshılar kórmeydi", visibleTxt:"Kórinedi",
  hide:"Jasırıw", showT:"Kórsetiw", unchanged:"ózgermedi",
  videos:"Videolar",
  csvBtn:"Excel (CSV) júklep alıw",
  csvHead:["Atı-familiyası","Email","Dizimnen ótken","Abuna pitedi","Jaǵdayı","Qalǵan kún"],
  csvOn:"Aktiv", csvOff:"Aktiv emes",
  addTopic:"Jańa tema qosıw", tNum:"Tema nomeri (mısalı: 3)", tName:"Tema atı", add:"Qosıw",
  badTopic:"Tema nomeri (1-99) hám atın jazıń.",
  edit:"Ózgertiw", del:"Óshiriw",
  askDel:n=>`«${n}» temasın óshiresiz be? Usı temanıń videoları da óshedi.`
};
document.documentElement.lang='kaa';
document.querySelector('header small').textContent=T.title;
document.querySelector('#install').textContent=T.install;
document.querySelector('#ios').textContent=T.ios;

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
  const go=el('button',{type:'submit',textContent:register?T.reg:T.login});
  const form=el('form',{className:'card'},el('h2',{textContent:register?T.reg:T.login}),
    ...(register?[el('label',{},T.fullName,name)]:[]),
    el('label',{},'Email',mail),el('label',{},T.pass,pass),go);
  form.onsubmit=async e=>{
    e.preventDefault();go.disabled=true;say('');
    const cred={email:mail.value.trim(),password:pass.value};
    const {data,error}=register
      ?await db.auth.signUp({...cred,options:{data:{full_name:name.value.trim()}}})
      :await db.auth.signInWithPassword(cred);
    go.disabled=false;
    if(error) return say(T.err+error.message);
    if(!data.session) return say(T.checkMail);
    home();
  };
  show(form,el('button',{className:'ghost',textContent:register?T.haveAcc:T.reg,onclick:()=>authView(!register)}));
}
const daysLeft=d=>d?Math.max(0,Math.ceil((new Date(d)-Date.now())/864e5)):0;
const logout=()=>el('button',{className:'ghost',textContent:T.logout,onclick:async()=>{await db.auth.signOut();authView(false);}});

async function home(){
  const {data:{session}}=await db.auth.getSession();
  if(!session) return authView(false);
  const {data:me,error}=await db.from('profiles').select('*').eq('id',session.user.id).single();
  if(error){say(T.profileFail+error.message);return show(logout());}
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
  if(error) say(T.err+error.message);
  const days=daysLeft(me.paid_until);
  show(el('h2',{textContent:T.hello+me.full_name}),
    el('div',{className:days?'card':'warn',textContent:days?T.subLeft(days):T.subOff}),
    ...(topics||[]).map(t=>days
      ?el('button',{style:CARD,textContent:`${t.number}. ${t.title}`,onclick:()=>topicView(t)})
      :el('div',{className:'card locked',textContent:`🔒 ${t.number}. ${t.title}`})),
    logout());
}
async function topicView(t){
  const {data,error}=await db.from('videos').select('*').eq('topic_number',t.number).order('position');
  say(error?T.err+error.message:'');
  const items=(data||[]).map(v=>{
    const holder=el('div');
    const b=el('button',{style:CARD,textContent:`▶ ${v.position}. ${v.title||T.vWord}`});
    b.onclick=()=>{
      if(holder.firstChild){holder.replaceChildren();return;}
      holder.replaceChildren(el('iframe',{src:`https://www.youtube-nocookie.com/embed/${v.youtube_id}?rel=0`,
        allow:'fullscreen; picture-in-picture',allowFullscreen:true,referrerPolicy:'strict-origin-when-cross-origin',
        title:v.title||T.vWord,style:'width:100%;aspect-ratio:16/9;border:0;border-radius:12px;margin-top:8px'}));
    };
    return el('div',{},b,holder);
  });
  show(el('h2',{textContent:`${t.number}. ${t.title}`}),
    ...(items.length?items:[el('div',{className:'card muted',textContent:T.soon})]),
    el('button',{className:'ghost',textContent:T.back,onclick:home}));
}
async function topicEditor(x){
  say('');
  const nt=el('input',{maxLength:150,value:x.title});
  const save=el('button',{textContent:T.save});
  save.onclick=async()=>{
    const title=nt.value.trim();
    if(!title) return say(T.badTopic);
    save.disabled=true;
    const r=await db.from('topics').update({title}).eq('number',x.number).select();
    save.disabled=false;
    if(r.error||!(r.data||[]).length) return say(T.err+(r.error?r.error.message:T.unchanged));
    x.title=title;say(T.saved);
  };
  show(el('h2',{textContent:`${T.topics}: ${x.number}`}),el('div',{className:'card'},el('strong',{textContent:T.tName}),nt),
    save,el('button',{className:'ghost',textContent:T.back,onclick:()=>{say('');teacher();}}));
}
async function videosEditor(t){
  const {data,error}=await db.from('videos').select('*').eq('topic_number',t.number);
  say(error?T.err+error.message:'');
  const by={};(data||[]).forEach(v=>{by[v.position]=v;});
  const rows=[1,2,3,4].map(p=>({p,
    title:el('input',{placeholder:T.vName,maxLength:120,value:by[p]?by[p].title:''}),
    link:el('input',{placeholder:T.vLink,value:by[p]?'https://youtu.be/'+by[p].youtube_id:''})}));
  const save=el('button',{textContent:T.save});
  save.onclick=async()=>{
    const up=[],del=[];
    for(const r of rows){
      const id=ytId(r.link.value);
      if(id===null) return say(T.badLink(r.p));
      if(id) up.push({topic_number:t.number,position:r.p,title:r.title.value.trim(),youtube_id:id}); else del.push(r.p);
    }
    save.disabled=true;
    let e=null;
    if(up.length) e=(await db.from('videos').upsert(up,{onConflict:'topic_number,position'})).error;
    if(!e&&del.length) e=(await db.from('videos').delete().eq('topic_number',t.number).in('position',del)).error;
    save.disabled=false;
    say(e?T.err+e.message:T.saved);
  };
  show(el('h2',{textContent:`${t.number}. ${t.title}`}),
    ...rows.map(r=>el('div',{className:'card'},el('strong',{textContent:T.vWord+' '+r.p}),r.title,r.link)),
    save,el('button',{className:'ghost',textContent:T.back,onclick:()=>{say('');teacher();}}));
}
const fmt=d=>{const x=new Date(d);return String(x.getDate()).padStart(2,'0')+'.'+String(x.getMonth()+1).padStart(2,'0')+'.'+x.getFullYear();};
const csvCell=v=>{v=String(v??'');if(/^[=+\-@]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"';};
function downloadCsv(list){
  const rows=[T.csvHead];
  list.forEach(s=>{const d=daysLeft(s.paid_until);
    rows.push([s.full_name,s.email||'',fmt(s.created_at),s.paid_until?fmt(s.paid_until):'',d?T.csvOn:T.csvOff,d]);});
  const csv='\ufeff'+rows.map(r=>r.map(csvCell).join(';')).join('\r\n');
  const a=el('a',{href:URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),download:'oqiwshilar-'+fmt(Date.now())+'.csv'});
  document.body.append(a);a.click();a.remove();
}
async function teacher(q=''){
  const [s,t]=await Promise.all([
    db.from('profiles').select('*').eq('role','student'),
    db.from('topics').select('*').order('number')]);
  if(s.error||t.error) say(T.err+(s.error||t.error).message);
  const rank=x=>daysLeft(x.paid_until)||1e9;
  const list=(s.data||[]).slice().sort((x,y)=>rank(x)-rank(y)||new Date(y.created_at)-new Date(x.created_at));
  const topics=t.data||[];
  const active=list.filter(x=>daysLeft(x.paid_until)>0).length;
  const soon=list.filter(x=>{const d=daysLeft(x.paid_until);return d>0&&d<=7;}).length;

  const search=el('input',{type:'search',placeholder:T.search,value:q});
  const box=el('div',{style:'display:flex;flex-direction:column;gap:16px'});
  const act=async(b,fn,ask)=>{
    if(!confirm(ask)) return;
    b.disabled=true;
    const r=await fn();
    if(r.error){b.disabled=false;return say(T.err+r.error.message);}
    say('');teacher(search.value);
  };
  const draw=()=>{
    const w=search.value.trim().toLowerCase();
    const shown=list.filter(x=>!w||(x.full_name||'').toLowerCase().includes(w)||(x.email||'').toLowerCase().includes(w));
    box.replaceChildren(...(shown.length?shown:[el('div',{className:'muted',textContent:T.none})]).map(x=>{
      if(!x.id) return x;
      const d=daysLeft(x.paid_until);
      const on=el('button',{textContent:T.act30});
      on.onclick=()=>act(on,()=>db.rpc('activate_student',{student:x.id}),T.ask30(x.full_name));
      const kids=[el('strong',{textContent:x.full_name||T.noName})];
      if(x.email) kids.push(el('span',{className:'muted',textContent:x.email}));
      kids.push(el('span',{className:d&&d<=3?'warn':'muted',
        textContent:d?T.activeLeft(d,fmt(x.paid_until)):(x.paid_until?T.endedOn(fmt(x.paid_until)):T.unpaid)}));
      kids.push(on);
      if(d){
        const off=el('button',{className:'ghost',textContent:T.close});
        off.onclick=()=>act(off,()=>db.rpc('deactivate_student',{student:x.id}),T.askClose(x.full_name));
        kids.push(off);
      }
      return el('div',{className:'card'},...kids);
    }));
  };
  search.oninput=draw;draw();

  const topicCards=topics.map(x=>{
    const b=el('button',{className:'ghost',textContent:x.hidden?T.showT:T.hide});
    b.onclick=async()=>{
      b.disabled=true;
      const r=await db.from('topics').update({hidden:!x.hidden}).eq('number',x.number).select();
      if(r.error||!(r.data||[]).length){b.disabled=false;return say(T.err+(r.error?r.error.message:T.unchanged));}
      say('');teacher(search.value);
    };
    return el('div',{className:x.hidden?'card locked':'card'},
      el('strong',{textContent:`${x.number}. ${x.title}`}),
      el('span',{className:'muted',textContent:x.hidden?T.hiddenTxt:T.visibleTxt}),
      el('button',{textContent:T.videos,onclick:()=>videosEditor(x)}),
      el('button',{className:'ghost',textContent:T.edit,onclick:()=>topicEditor(x)}),b,
      el('button',{className:'ghost',style:'border-color:#F87171;color:#F87171',textContent:T.del,onclick:async e=>{
        if(!confirm(T.askDel(x.title))) return;
        e.target.disabled=true;
        const r=await db.from('topics').delete().eq('number',x.number).select();
        if(r.error||!(r.data||[]).length){e.target.disabled=false;return say(T.err+(r.error?r.error.message:T.unchanged));}
        say('');teacher(search.value);
      }}));
  });

  const nn=el('input',{type:'number',min:1,max:99,inputMode:'numeric',placeholder:T.tNum});
  const nt=el('input',{maxLength:150,placeholder:T.tName});
  const nb=el('button',{textContent:T.add});
  nb.onclick=async()=>{
    const n=parseInt(nn.value,10),title=nt.value.trim();
    if(!(n>=1&&n<=99)||!title) return say(T.badTopic);
    nb.disabled=true;
    const r=await db.from('topics').insert({number:n,title,hidden:true}).select();
    if(r.error||!(r.data||[]).length){nb.disabled=false;return say(T.err+(r.error?r.error.message:T.unchanged));}
    say('');teacher(search.value);
  };
  const addCard=el('div',{className:'card'},el('strong',{textContent:T.addTopic}),nn,nt,nb);
  const csv=el('button',{className:'ghost',textContent:T.csvBtn});
  csv.onclick=()=>downloadCsv(list);
  show(el('h2',{textContent:`${T.students} (${list.length})`}),
    el('div',{className:'card'},
      el('span',{textContent:`${T.active}: ${active}`}),
      el('span',{textContent:`${T.inactive}: ${list.length-active}`}),
      el('span',{className:soon?'warn':'muted',textContent:`${T.ends7}: ${soon}`})),
    search,box,csv,
    el('h2',{textContent:T.topics}),...topicCards,addCard,
    logout());
}
if(!window.CONFIG.url||!window.CONFIG.key) say(T.noConfig);
else if(!window.supabase) say(T.noNet);
else{db=window.supabase.createClient(CONFIG.url,CONFIG.key);home();}
