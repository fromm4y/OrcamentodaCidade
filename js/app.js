{
const $=s=>document.querySelector(s);
const KEY='orcamento-cidade-v1';
const SAMPLE=[['Mobilidade','Aplicativo com horário real dos ônibus'],['Meio Ambiente','Mapa colaborativo de descarte de lixo'],['Saúde','Campanha nas redes sobre vacinação'],['Segurança','Iluminação nas ruas perto da escola'],['Educação','Biblioteca comunitária com Wi-Fi']];
let S={props:SAMPLE.map(([s,p])=>({s,p,v:0})),coins:10,done:[],cur:null,phase:'setup'};
try{const r=JSON.parse(localStorage.getItem(KEY));if(r&&r.props)S=r}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const el=(t,c,txt)=>{const e=document.createElement(t);if(c)e.className=c;if(txt!=null)e.textContent=txt;return e};

function renderSetup(){const R=$('#rows');R.innerHTML='';S.props.forEach((p,i)=>{const row=el('div','row');const a=el('input');a.value=p.s;a.placeholder='Secretaria';a.oninput=()=>{p.s=a.value;save()};const b=el('input');b.value=p.p;b.placeholder='Projeto proposto';b.oninput=()=>{p.p=b.value;save()};const x=el('button','x','×');x.title='Remover';x.onclick=()=>{if(S.props.length>2){S.props.splice(i,1);save();renderSetup()}};row.append(a,b,x);R.append(row)});$('#coins').value=S.coins}
$('#add').onclick=()=>{S.props.push({s:'',p:'',v:0});save();renderSetup()};
$('#coins').oninput=()=>{S.coins=Math.max(3,Math.min(30,+$('#coins').value||10));save()};
$('#start').onclick=()=>{S.props=S.props.filter(p=>p.s.trim());if(S.props.length<2)return;S.phase='vote';save();show()};

function renderBars(){const max=Math.max(1,...S.props.map(p=>p.v));const top=Math.max(...S.props.map(p=>p.v));const B=$('#bars');B.innerHTML='';
 [...S.props].map((p,i)=>({...p,i})).sort((a,b)=>b.v-a.v).forEach(p=>{const d=el('div','bar'+(p.v===top&&top>0?' lead':''));const nm=el('div','nm',p.s);nm.append(el('small',null,p.p));const v=el('div','val',p.v+' moedas');const t=el('div','track');const f=el('div','fill');t.append(f);d.append(nm,v,t);B.append(d);requestAnimationFrame(()=>f.style.width=(p.v/max*100)+'%')})}
function renderWho(){const W=$('#who');W.innerHTML='';S.props.forEach((p,i)=>{const b=el('button','btn'+(S.done.includes(i)?' done':'')+(S.cur===i?' cur':''),(S.done.includes(i)?'✓ ':'')+p.s);b.disabled=S.done.includes(i);b.onclick=()=>startTurn(i);W.append(b)})}
let alloc=[];
function startTurn(i){S.cur=i;alloc=S.props.map(()=>0);$('#give').classList.remove('hide');$('#curName').textContent=S.props[i].s;renderGive();renderWho()}
function left(){return S.coins-alloc.reduce((a,b)=>a+b,0)}
function renderGive(){const w=$('#wallet');w.innerHTML='';for(let k=0;k<S.coins;k++)w.append(el('span','c'+(k>=left()?' used':'')));
 const G=$('#giveRows');G.innerHTML='';S.props.forEach((p,i)=>{if(i===S.cur)return;const r=el('div','give');const minus=el('button','btn','−');const n=el('span','n',alloc[i]);const plus=el('button','btn','+');minus.onclick=()=>{if(alloc[i]>0){alloc[i]--;renderGive()}};plus.onclick=()=>{if(left()>0){alloc[i]++;renderGive()}};r.append(el('div',null,p.s),minus,n,plus);G.append(r)});
 $('#confirm').disabled=left()!==0}
$('#confirm').onclick=()=>{if(left()!==0)return;alloc.forEach((a,i)=>S.props[i].v+=a);S.done.push(S.cur);S.cur=null;save();$('#give').classList.add('hide');renderBars();renderWho()};
$('#cancel').onclick=()=>{S.cur=null;$('#give').classList.add('hide');renderWho()};
$('#finish').onclick=()=>{const w=[...S.props].sort((a,b)=>b.v-a.v)[0];$('#wName').textContent=w.s;$('#wProj').textContent=w.p;$('#wCoins').textContent=w.v+' moedas investidas';$('#win').classList.remove('hide');
 for(let k=0;k<60;k++){const c=el('div','confetti');c.style.left=Math.random()*100+'vw';c.style.background=['#f5b700','#1f9d63','#1f3fb4','#e63946'][k%4];c.style.animationDelay=Math.random()*.8+'s';document.body.append(c);setTimeout(()=>c.remove(),4000)}};
$('#closeWin').onclick=()=>$('#win').classList.add('hide');
$('#reset').onclick=()=>{S.props.forEach(p=>p.v=0);S.done=[];S.cur=null;S.phase='setup';save();show()};
function show(){const v=S.phase==='vote';$('#setup').classList.toggle('hide',v);$('#voting').classList.toggle('hide',!v);if(v){renderBars();renderWho();$('#give').classList.add('hide')}else renderSetup()}
show();
}
