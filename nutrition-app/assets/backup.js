// Backup & restore (v12): one file with all data (settings, plan, gym, GPS workouts, steps, reminders,
// location history). Save it to the phone or Google Drive, then restore it on any phone with the app.
// Native side: Backup.java (+ Android.backupExport / backupImport). In a normal browser it falls back to download / file input.
(function(){
const {NATIVE}=window.NA;
const $=id=>document.getElementById(id);
const LAST='nutri-lastbackup',WK='nutri-workouts';
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const msg=(t,ok)=>{const m=$('bkMsg');m.innerHTML=t;m.style.color=ok===false?'#d23':''};

function collect(){                 // every key of this app in localStorage
  const o={};
  for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.indexOf('nutri-')===0&&k!==LAST)o[k]=localStorage.getItem(k)}
  return JSON.stringify(o);
}
function restoreWeb(str){
  let o;try{o=JSON.parse(str||'{}')}catch(e){msg(T('⚠️ This file is damaged and could not be read.'),false);return}
  Object.keys(o).forEach(k=>{
    if(k.indexOf('nutri-')!==0||typeof o[k]!=='string')return;
    if(k===WK){                    // workouts: keep the ones on this phone and add the ones from the backup
      let a=[],b=[];try{a=JSON.parse(localStorage.getItem(WK)||'[]')}catch(e){}try{b=JSON.parse(o[k])}catch(e){}
      const seen=new Set(a.map(x=>String(x.id)));b.forEach(x=>{if(!seen.has(String(x.id)))a.push(x)});
      a.sort((x,y)=>(y.id||0)-(x.id||0));localStorage.setItem(WK,JSON.stringify(a.slice(0,500)));
    }else localStorage.setItem(k,o[k]);
  });
  msg(T('✅ Backup restored. The app restarts now.'),true);
  setTimeout(()=>location.reload(),1200);
}
window.onNativeRestore=restoreWeb;
window.onNativeBackup=(st,info)=>{
  if(st==='saved'){localStorage.setItem(LAST,String(Date.now()));msg(T('✅ Backup saved: <b>{0}</b>',info||''),true);last()}
  else if(st==='cancel')msg('');
  else if(st==='notbackup')msg(T('⚠️ This is not a Nutri backup file.'),false);
  else msg(T('⚠️ Something went wrong: {0}',info||''),false);
};
function last(){
  const t=+localStorage.getItem(LAST);
  $('bkLast').textContent=t?T('Last backup: {0}',new Date(t).toLocaleString(LOC,{day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'})):T('No backup yet.');
}

$('bkSave').addEventListener('click',()=>{
  const name='nutri-backup-'+iso(new Date())+'.json';
  if(NATIVE&&Android.backupExport){msg(T('Choose where to save the file (for example Google Drive)…'));Android.backupExport(collect(),name);return}
  const file=JSON.stringify({app:'nutri-backup',format:1,created:Date.now(),web:collect(),prefs:{},history:{}});
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([file],{type:'application/json'}));a.download=name;
  document.body.appendChild(a);a.click();a.remove();window.onNativeBackup('saved',name);
});
$('bkLoad').addEventListener('click',()=>{
  const b=$('bkLoad');
  if(!b.dataset.arm){b.dataset.arm=1;b.textContent=T('Tap again to choose the backup file');
    msg(T('Your settings, plan and gym progress are replaced by the ones in the file. Workouts, steps and location history are added to what is on this phone.'));
    setTimeout(()=>{delete b.dataset.arm;b.textContent=T('📂 Restore from a backup file')},6000);return}
  delete b.dataset.arm;b.textContent=T('📂 Restore from a backup file');
  if(NATIVE&&Android.backupImport){msg(T('Choose your Nutri backup file…'));Android.backupImport();return}
  $('bkFile').click();
});
$('bkFile').addEventListener('change',e=>{
  const f=e.target.files[0];if(!f)return;const rd=new FileReader();
  rd.onload=()=>{let o;try{o=JSON.parse(rd.result)}catch(x){}
    if(!o||o.app!=='nutri-backup'){window.onNativeBackup('notbackup');return}
    restoreWeb(o.web)};
  rd.readAsText(f);e.target.value='';
});
last();
})();
