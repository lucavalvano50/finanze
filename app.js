const CATS_OUT=['Casa','Spesa','Trasporti','Svago','Salute','Ristoranti','Shopping','Altro'];
const CATS_IN=['Stipendio','Regalo','Rimborso','Altro'];
let S=JSON.parse(localStorage.getItem('fin')||'{"tx":[],"goals":[]}');
let tab='home',month=new Date().toISOString().slice(0,7);
const save=()=>localStorage.setItem('fin',JSON.stringify(S));
const $=s=>document.querySelector(s),view=$('#view'),dlg=$('#dlg');
const eur=n=>n.toLocaleString('it-IT',{style:'currency',currency:'EUR'});
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const sum=a=>a.reduce((t,x)=>t+x.amount,0);

document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;
  document.querySelectorAll('nav button').forEach(x=>x.classList.toggle('on',x===b));render()});
$('#fab').onclick=()=>txForm();

function render(){$('#fab').style.display=tab==='home'?'block':'none';
  ({home,stats,goals,settings})[tab]()}

function monthSel(){return `<input type="month" value="${month}" onchange="month=this.value||month;render()">`}
const inMonth=()=>S.tx.filter(t=>t.date.startsWith(month));

function home(){
  const m=inMonth(),inc=sum(m.filter(t=>t.type==='i')),out=sum(m.filter(t=>t.type==='e'));
  const tot=sum(S.tx.filter(t=>t.type==='i'))-sum(S.tx.filter(t=>t.type==='e'));
  view.innerHTML=`<h1>Finanze</h1>
  <div class="card"><div class="mut">Saldo totale</div><div class="bal">${eur(tot)}</div></div>
  ${monthSel()}
  <div class="row"><div class="card" style="flex:1"><div class="mut">Entrate</div><b class="in">${eur(inc)}</b></div>
  <div class="card" style="flex:1"><div class="mut">Uscite</div><b class="out">${eur(out)}</b></div></div>
  <h2>Movimenti</h2><div class="card">${m.sort((a,b)=>b.date.localeCompare(a.date)).map(t=>`
  <div class="tx row" onclick="txForm('${t.id}')"><div><div>${esc(t.note||t.cat)}</div><div class="mut">${esc(t.cat)} · ${t.date.split('-').reverse().join('/')}</div></div>
  <b class="${t.type==='i'?'in':'out'}">${t.type==='i'?'+':'−'}${eur(t.amount)}</b></div>`).join('')||'<div class="mut">Nessun movimento</div>'}</div>`}

function txForm(id){
  const t=S.tx.find(x=>x.id===id)||{type:'e',date:new Date().toISOString().slice(0,10),cat:'',amount:'',note:''};
  let type=t.type;
  const draw=()=>{const cats=type==='e'?CATS_OUT:CATS_IN;
  dlg.innerHTML=`<div class="seg"><button class="e ${type==='e'?'on':''}" id="te">Uscita</button><button class="i ${type==='i'?'on':''}" id="ti">Entrata</button></div>
  <input id="am" type="number" step="0.01" inputmode="decimal" placeholder="Importo €" value="${t.amount}">
  <select id="ct">${cats.map(c=>`<option ${c===t.cat?'selected':''}>${c}</option>`).join('')}</select>
  <input id="dt" type="date" value="${t.date}"><input id="nt" placeholder="Nota" value="${esc(t.note)}">
  <button class="btn" id="ok">Salva</button><button class="btn sec" id="no">Annulla</button>${id?'<button class="btn del" id="rm">Elimina</button>':''}`;
  $('#te').onclick=()=>{t.amount=$('#am').value;type='e';draw()};$('#ti').onclick=()=>{t.amount=$('#am').value;type='i';draw()};
  $('#no').onclick=()=>dlg.close();
  if(id)$('#rm').onclick=()=>{S.tx=S.tx.filter(x=>x.id!==id);save();dlg.close();render()};
  $('#ok').onclick=()=>{const a=parseFloat($('#am').value);if(!(a>0))return alert('Importo non valido');
    const n={id:id||uid(),type,amount:a,cat:$('#ct').value,date:$('#dt').value||t.date,note:$('#nt').value};
    S.tx=id?S.tx.map(x=>x.id===id?n:x):[...S.tx,n];save();dlg.close();render()}};
  draw();dlg.showModal()}

function stats(){
  const m=inMonth().filter(t=>t.type==='e'),tot=sum(m),by={};
  m.forEach(t=>by[t.cat]=(by[t.cat]||0)+t.amount);
  const ent=Object.entries(by).sort((a,b)=>b[1]-a[1]),cols=['#6366f1','#10b981','#f59e0b','#ef4444','#06b6d4','#ec4899','#84cc16','#a78bfa'];
  let a=0,paths='';
  ent.forEach(([c,v],i)=>{const f=v/tot,x=Math.cos(2*Math.PI*a),y=Math.sin(2*Math.PI*a);a+=f;
    const x2=Math.cos(2*Math.PI*a),y2=Math.sin(2*Math.PI*a);
    paths+=f>=.999?`<circle r="1" fill="${cols[0]}"/>`:`<path d="M0 0L${x} ${y}A1 1 0 ${f>.5?1:0} 1 ${x2} ${y2}Z" fill="${cols[i%8]}"/>`});
  // ultimi 6 mesi
  const ms=[...Array(6)].map((_,i)=>{const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-5+i);return d.toISOString().slice(0,7)});
  const vals=ms.map(k=>[sum(S.tx.filter(t=>t.type==='i'&&t.date.startsWith(k))),sum(S.tx.filter(t=>t.type==='e'&&t.date.startsWith(k)))]);
  const mx=Math.max(1,...vals.flat());
  const bars=vals.map((v,i)=>`<rect x="${i*50+8}" y="${100-v[0]/mx*90}" width="16" height="${v[0]/mx*90}" fill="#10b981"/><rect x="${i*50+26}" y="${100-v[1]/mx*90}" width="16" height="${v[1]/mx*90}" fill="#ef4444"/><text x="${i*50+25}" y="114" fill="#94a3b8" font-size="9" text-anchor="middle">${ms[i].slice(5)}</text>`).join('');
  view.innerHTML=`<h1>Statistiche</h1>${monthSel()}
  <div class="card"><h2 style="margin-top:0">Spese per categoria</h2>${tot?`<svg viewBox="-1 -1 2 2" style="max-width:220px;display:block;margin:auto;transform:rotate(-90deg)">${paths}</svg>`:'<div class="mut">Nessuna spesa</div>'}
  ${ent.map(([c,v],i)=>`<div class="row" style="margin-top:8px"><span><span style="color:${cols[i%8]}">●</span> ${c}</span><span>${eur(v)} <span class="mut">${Math.round(v/tot*100)}%</span></span></div>`).join('')}</div>
  <div class="card"><h2 style="margin-top:0">Ultimi 6 mesi</h2><svg viewBox="0 0 300 120">${bars}</svg><div class="mut">Verde: entrate · Rosso: uscite</div></div>`}

function goals(){
  view.innerHTML=`<h1>Obiettivi</h1>${S.goals.map(g=>{const p=Math.min(100,g.saved/g.target*100);return `
  <div class="card"><div class="row"><b>${esc(g.name)}</b><span class="mut">${Math.round(p)}%</span></div>
  <div class="mut">${eur(g.saved)} / ${eur(g.target)}</div><div class="bar"><i style="width:${p}%"></i></div>
  <div style="margin-top:10px"><button class="btn" onclick="addSaved('${g.id}')">+ Versa</button><button class="btn del" onclick="delGoal('${g.id}')">Elimina</button></div></div>`}).join('')||'<div class="mut">Nessun obiettivo</div>'}
  <button class="btn" onclick="newGoal()">Nuovo obiettivo</button>`}
function newGoal(){dlg.innerHTML=`<input id="gn" placeholder="Nome (es. Vacanza)"><input id="gt" type="number" inputmode="decimal" placeholder="Importo da raggiungere €">
  <button class="btn" id="ok">Crea</button><button class="btn sec" id="no">Annulla</button>`;
  $('#no').onclick=()=>dlg.close();
  $('#ok').onclick=()=>{const t=parseFloat($('#gt').value);if(!$('#gn').value||!(t>0))return alert('Dati non validi');
    S.goals.push({id:uid(),name:$('#gn').value,target:t,saved:0});save();dlg.close();render()};dlg.showModal()}
function addSaved(id){const v=parseFloat(prompt('Importo da versare (€)'));if(v>0){S.goals.find(g=>g.id===id).saved+=v;save();render()}}
function delGoal(id){if(confirm('Eliminare obiettivo?')){S.goals=S.goals.filter(g=>g.id!==id);save();render()}}

function settings(){
  view.innerHTML=`<h1>Dati</h1><div class="card"><p class="mut">I dati restano solo su questo dispositivo. Fai backup regolari.</p>
  <button class="btn" onclick="exp('json')">Esporta JSON</button><button class="btn" onclick="exp('csv')">Esporta CSV</button>
  <h2>Importa</h2><input type="file" id="f" accept=".json,.csv"><button class="btn sec" onclick="imp()">Importa file</button>
  <h2>Zona pericolosa</h2><button class="btn del" onclick="if(confirm('Cancellare TUTTO?')){S={tx:[],goals:[]};save();render()}">Cancella tutto</button></div>`}
function dl(name,text,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click()}
function exp(k){if(k==='json')return dl('finanze.json',JSON.stringify(S),'application/json');
  dl('finanze.csv','data,tipo,categoria,importo,nota\n'+S.tx.map(t=>[t.date,t.type==='i'?'entrata':'uscita',t.cat,t.amount,'"'+(t.note||'').replace(/"/g,'""')+'"'].join(',')).join('\n'),'text/csv')}
function imp(){const f=$('#f').files[0];if(!f)return alert('Scegli un file');const r=new FileReader();
  r.onload=()=>{try{if(f.name.endsWith('.json')){const d=JSON.parse(r.result);if(!d.tx)throw 0;S={tx:d.tx,goals:d.goals||[]}}
    else{r.result.trim().split('\n').slice(1).forEach(l=>{const p=l.match(/("([^"]|"")*"|[^,]*)(,|$)/g).map(x=>x.replace(/,$/,'').replace(/^"|"$/g,'').replace(/""/g,'"'));
      if(p[0]&&parseFloat(p[3])>0)S.tx.push({id:uid(),date:p[0],type:p[1]==='entrata'?'i':'e',cat:p[2],amount:parseFloat(p[3]),note:p[4]||''})})}
    save();alert('Importato');render()}catch(e){alert('File non valido')}};r.readAsText(f)}

render();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
