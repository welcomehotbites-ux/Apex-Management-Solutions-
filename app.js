const $=id=>document.getElementById(id);
const today=()=>new Date().toISOString().slice(0,10);
const load=()=>JSON.parse(localStorage.getItem('apexData')||'null')||{members:[],payments:[],amounts:[{amount:1000,date:today()}]};
let data=load(); let deferredPrompt=null;
const save=()=>{localStorage.setItem('apexData',JSON.stringify(data));render()};
const money=n=>'Rs '+Number(n||0).toLocaleString('en-PK');
const currentAmount=(date=today())=>data.amounts.filter(x=>x.date<=date).sort((a,b)=>a.date.localeCompare(b.date)).at(-1)?.amount??1000;
function render(){
 $('memberCount').textContent=data.members.length;
 $('dailyAmount').textContent=money(currentAmount());
 $('todayTotal').textContent=money(data.payments.filter(p=>p.date===today()).reduce((s,p)=>s+p.amount,0));
 $('memberList').innerHTML=data.members.length?data.members.map(m=>`<div class="member"><div><b>${esc(m.name)}</b><small>${esc(m.phone||'')}</small></div><button data-remove="${m.id}" aria-label="حذف">حذف</button></div>`).join(''):'<p class="muted">ابھی کوئی ممبر شامل نہیں۔</p>';
 $('paymentMember').innerHTML='<option value="">ممبر منتخب کریں</option>'+data.members.map(m=>`<option value="${m.id}">${esc(m.name)}</option>`).join('');
 $('paymentAmount').value=currentAmount();
 $('paymentList').innerHTML=data.payments.slice().reverse().slice(0,30).map(p=>{const m=data.members.find(x=>x.id===p.memberId);return `<div class="entry"><div><b>${esc(m?.name||'حذف شدہ ممبر')}</b><small>${p.date}</small></div><strong>${money(p.amount)}</strong></div>`}).join('')||'<p class="muted">ابھی کوئی وصولی نہیں۔</p>';
 $('amountHistory').innerHTML=data.amounts.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(a=>`<div class="entry"><span>${a.date} سے</span><b>${money(a.amount)} روزانہ</b></div>`).join('');
}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
document.querySelectorAll('.tab').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('active',x===b));['members','collection','settings'].forEach(id=>$(id).classList.toggle('hidden',id!==b.dataset.tab))}));
$('addMemberBtn').onclick=()=>$('memberForm').classList.remove('hidden');
$('cancelMember').onclick=()=>$('memberForm').classList.add('hidden');
$('memberForm').onsubmit=e=>{e.preventDefault();data.members.push({id:crypto.randomUUID(),name:$('memberName').value.trim(),phone:$('memberPhone').value.trim()});e.target.reset();e.target.classList.add('hidden');save()};
$('memberList').onclick=e=>{const id=e.target.dataset.remove;if(id&&confirm('کیا یہ ممبر حذف کرنا ہے؟ اس کے پرانے ریکارڈ محفوظ رہیں گے۔')){data.members=data.members.filter(m=>m.id!==id);save()}};
$('paymentDate').value=today();
$('paymentForm').onsubmit=e=>{e.preventDefault();data.payments.push({id:crypto.randomUUID(),memberId:$('paymentMember').value,amount:Number($('paymentAmount').value),date:$('paymentDate').value});save();alert('قسط اس ڈیوائس میں محفوظ ہو گئی ہے۔');};
$('amountForm').onsubmit=e=>{e.preventDefault();const amount=Number($('newDailyAmount').value),date=$('effectiveDate').value;if(!amount||!date)return;data.amounts=data.amounts.filter(x=>x.date!==date);data.amounts.push({amount,date});save();alert('نئی روزانہ قسط محفوظ ہو گئی۔');};
$('effectiveDate').value=today();
window.addEventListener('online',()=>status());window.addEventListener('offline',()=>status());
function status(){$('connectionStatus').textContent=navigator.onLine?'انٹرنیٹ دستیاب ہے':'آف لائن — ڈیٹا اسی ڈیوائس پر محفوظ ہوگا'}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;$('installBtn').classList.remove('hidden')});
$('installBtn').onclick=async()=>{if(!deferredPrompt)return;deferredPrompt.prompt();await deferredPrompt.userChoice;deferredPrompt=null;$('installBtn').classList.add('hidden')};
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
status();render();
