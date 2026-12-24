const $=id=>document.getElementById(id);
const today=()=>new Date().toISOString().slice(0,10);
const translations={
 ur:{
  install:"انسٹال کریں",dashboard:"ڈیش بورڈ",committeeManagement:"کمیٹی مینجمنٹ",
  subtitle:"روزانہ وصولی، ممبرز اور ادائیگیوں کا ریکارڈ",totalMembers:"کل ممبرز",
  todayCollection:"آج کی وصولی",dailyInstallment:"موجودہ روزانہ قسط",members:"ممبرز",
  collectInstallment:"قسط جمع کریں",settings:"سیٹنگز",newMember:"+ نیا ممبر",
  memberName:"ممبر کا نام",phoneOptional:"موبائل نمبر (اختیاری)",save:"محفوظ کریں",
  cancel:"منسوخ",emptyMembers:"ابھی کوئی ممبر شامل نہیں۔",dailyCollection:"روزانہ قسط جمع کریں",
  member:"ممبر",selectMember:"ممبر منتخب کریں",amountRupees:"رقم (روپے)",date:"تاریخ",
  saveInstallment:"قسط محفوظ کریں",recentCollections:"حالیہ وصولیاں",noCollections:"ابھی کوئی وصولی نہیں۔",
  committeeSettings:"کمیٹی سیٹنگز",newDailyFixed:"نئی روزانہ فکس قسط (روپے)",
  effectiveDate:"نئی رقم لاگو ہونے کی تاریخ",changeAmount:"رقم تبدیل کریں",
  amountNote:"نئی رقم منتخب تاریخ سے لاگو ہوگی۔ پہلے سے محفوظ شدہ وصولیوں کا ریکارڈ تبدیل نہیں ہوگا۔",
  amountHistory:"قسط کی تبدیلیوں کی تاریخ",daily:"روزانہ",from:"سے",delete:"حذف",
  deleteConfirm:"کیا یہ ممبر حذف کرنا ہے؟ اس کے پرانے ریکارڈ محفوظ رہیں گے؟",
  savedPayment:"قسط اس ڈیوائس میں محفوظ ہو گئی ہے۔",savedAmount:"نئی روزانہ قسط محفوظ ہو گئی۔",
  online:"انٹرنیٹ دستیاب ہے",offline:"آف لائن — ڈیٹا اسی ڈیوائس پر محفوظ ہوگا",
  deletedMember:"حذف شدہ ممبر"
 },
 en:{
  install:"Install",dashboard:"Dashboard",committeeManagement:"Committee Management",
  subtitle:"Daily collections, members and payment records",totalMembers:"Total Members",
  todayCollection:"Today's Collection",dailyInstallment:"Current Daily Installment",members:"Members",
  collectInstallment:"Collect Installment",settings:"Settings",newMember:"+ New Member",
  memberName:"Member name",phoneOptional:"Mobile number (optional)",save:"Save",
  cancel:"Cancel",emptyMembers:"No members added yet.",dailyCollection:"Collect Daily Installment",
  member:"Member",selectMember:"Select member",amountRupees:"Amount (PKR)",date:"Date",
  saveInstallment:"Save Installment",recentCollections:"Recent Collections",noCollections:"No collections yet.",
  committeeSettings:"Committee Settings",newDailyFixed:"New fixed daily installment (PKR)",
  effectiveDate:"Effective date",changeAmount:"Change Amount",
  amountNote:"The new amount applies from the selected date. Previously saved collections will not change.",
  amountHistory:"Installment Change History",daily:"daily",from:"From",delete:"Delete",
  deleteConfirm:"Delete this member? Their previous records will remain saved?",
  savedPayment:"Installment saved on this device.",savedAmount:"New daily installment saved.",
  online:"Internet connection available",offline:"Offline — data is saved on this device",
  deletedMember:"Deleted member"
 }
};
let lang=localStorage.getItem("apexLanguage")||"ur";
const t=k=>translations[lang][k]||k;
const load=()=>JSON.parse(localStorage.getItem('apexData')||'null')||{members:[],payments:[],amounts:[{amount:1000,date:today()}]};
let data=load(); let deferredPrompt=null;
const save=()=>{localStorage.setItem('apexData',JSON.stringify(data));render()};
const money=n=>'Rs '+Number(n||0).toLocaleString('en-PK');
const currentAmount=(date=today())=>data.amounts.filter(x=>x.date<=date).sort((a,b)=>a.date.localeCompare(b.date)).at(-1)?.amount??1000;
function applyLanguage(){
 document.documentElement.lang=lang;document.documentElement.dir=lang==="ur"?"rtl":"ltr";
 document.querySelectorAll("[data-i18n]").forEach(el=>{const k=el.dataset.i18n;el.textContent=t(k)});
 document.querySelectorAll("[data-i18n-placeholder]").forEach(el=>{el.placeholder=t(el.dataset.i18nPlaceholder)});
 $("languageSelect").value=lang;status();render();
}
function render(){
 $('memberCount').textContent=data.members.length;
 $('dailyAmount').textContent=money(currentAmount());
 $('todayTotal').textContent=money(data.payments.filter(p=>p.date===today()).reduce((s,p)=>s+p.amount,0));
 $('memberList').innerHTML=data.members.length?data.members.map(m=>`<div class="member"><div><b>${esc(m.name)}</b><small>${esc(m.phone||'')}</small></div><button data-remove="${m.id}">${t('delete')}</button></div>`).join():`<p class="muted">${t('emptyMembers')}</p>`;
 $('paymentMember').innerHTML=`<option value="">${t('selectMember')}</option>`+data.members.map(m=>`<option value="${m.id}">${esc(m.name)}</option>`).join('');
 $('paymentAmount').value=currentAmount();
 $('paymentList').innerHTML=data.payments.slice().reverse().slice(0,30).map(p=>{const m=data.members.find(x=>x.id===p.memberId);return `<div class="entry"><div><b>${esc(m?.name||t('deletedMember'))}</b><small>${p.date}</small></div><strong>${money(p.amount)}</strong></div>`}).join('')||`<p class="muted">${t('noCollections')}</p>`;
 $('amountHistory').innerHTML=data.amounts.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(a=>`<div class="entry"><span>${t('from')} ${a.date}</span><b>${money(a.amount)} ${t('daily')}</b></div>`).join('');
}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
document.querySelectorAll('.tab').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('active',x===b));['members','collection','settings'].forEach(id=>$(id).classList.toggle('hidden',id!==b.dataset.tab))}));
$('languageSelect').addEventListener('change',e=>{lang=e.target.value;localStorage.setItem("apexLanguage",lang);applyLanguage()});
$('addMemberBtn').onclick=()=>$('memberForm').classList.remove('hidden');
$('cancelMember').onclick=()=>$('memberForm').classList.add('hidden');
$('memberForm').onsubmit=e=>{e.preventDefault();data.members.push({id:crypto.randomUUID(),name:$('memberName').value.trim(),phone:$('memberPhone').value.trim()});e.target.reset();e.target.classList.add('hidden');save()};
$('memberList').onclick=e=>{const id=e.target.dataset.remove;if(id&&confirm(t('deleteConfirm'))){data.members=data.members.filter(m=>m.id!==id);save()}};
$('paymentDate').value=today();
$('paymentForm').onsubmit=e=>{e.preventDefault();data.payments.push({id:crypto.randomUUID(),memberId:$('paymentMember').value,amount:Number($('paymentAmount').value),date:$('paymentDate').value});save();alert(t('savedPayment'));};
$('amountForm').onsubmit=e=>{e.preventDefault();const amount=Number($('newDailyAmount').value),date=$('effectiveDate').value;if(!amount||!date)return;data.amounts=data.amounts.filter(x=>x.date!==date);data.amounts.push({amount,date});save();alert(t('savedAmount'));};
$('effectiveDate').value=today();
window.addEventListener('online',()=>status());window.addEventListener('offline',()=>status());
function status(){$('connectionStatus').textContent=navigator.onLine?t('online'):t('offline')}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;$('installBtn').classList.remove('hidden')});
$('installBtn').onclick=async()=>{if(!deferredPrompt)return;deferredPrompt.prompt();await deferredPrompt.userChoice;deferredPrompt=null;$('installBtn').classList.add('hidden')};
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
applyLanguage();
