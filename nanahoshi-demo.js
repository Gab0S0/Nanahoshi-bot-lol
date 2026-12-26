'use strict';
const data=[
{name:'Aster#DEMO',tier:'Diamante',rank:'II',lp:76,role:'TOP',main:'Camille',delta:118,available:true},
{name:'Nova#DEMO',tier:'Diamante',rank:'III',lp:54,role:'JGL',main:'Viego',delta:52,available:false},
{name:'Luna#DEMO',tier:'Esmeralda',rank:'I',lp:92,role:'MID',main:'Ahri',delta:164,available:true},
{name:'Kitsune#DEMO',tier:'Oro',rank:'II',lp:45,role:'SUP',main:'Nami',delta:91,available:true},
];
const view=document.getElementById('demo-view');
const title=document.getElementById('demo-title');
const tabs=[...document.querySelectorAll('.tab')];
const titles={ranking:'Clasificación del servidor',weekly:'Progreso semanal',profile:'Tu card personal',coach:'Análisis postpartida',team:'Compañeros disponibles'};
function row(p,index,weekly=false){return '<div class="row"><span class="rank-no">#'+(index+1)+'</span><strong>'+p.name+'</strong><span class="role-col muted">'+p.role+' · '+p.main+'</span><span class="tag'+(weekly?' up':'')+'">'+(weekly?'+'+p.delta+' puntos':p.tier+' '+p.rank+' · '+p.lp+' LP')+'</span></div>';}
function render(tab){
 title.textContent=titles[tab];view.setAttribute('aria-labelledby','t-'+tab);
 for(const button of tabs){const active=button.dataset.tab===tab;button.classList.toggle('is-active',active);button.setAttribute('aria-selected',String(active));}
 if(tab==='ranking'){
   view.innerHTML='<div class="filter"><span>SoloQ · cuenta registrada</span><label>Elo &nbsp; <select id="rank-filter"><option value="">Todos</option><option>Diamante</option><option>Esmeralda</option><option>Oro</option></select></label></div><div id="rank-rows"></div>';
   const update=()=>{const tier=document.getElementById('rank-filter').value;document.getElementById('rank-rows').innerHTML=data.filter(p=>!tier||p.tier===tier).map((p,i)=>row(p,i)).join('');};
   document.getElementById('rank-filter').addEventListener('change',update);update();
 }else if(tab==='weekly'){
   view.innerHTML='<p class="muted">La mejora se celebra en todos los elos, según mediciones de la semana.</p>'+[...data].sort((a,b)=>b.delta-a.delta).map((p,i)=>row(p,i,true)).join('');
 }else if(tab==='profile'){
   view.innerHTML='<div class="profile-grid"><div class="metric"><small>SoloQ</small><strong>Diamante II</strong></div><div class="metric"><small>LP</small><strong>76</strong></div><div class="metric"><small>Main</small><strong>Camille</strong></div></div><p><strong>Aster#DEMO</strong> · LAS · TOP</p><p class="muted">Cuenta autodeclarada. Registro editable y eliminable. Roles cosméticos y automatización únicamente por elección del usuario.</p>';
 }else if(tab==='coach'){
   view.innerHTML='<div class="profile-grid"><div class="metric"><small>Resultado</small><strong>Derrota</strong></div><div class="metric"><small>KDA</small><strong>6 / 5 / 8</strong></div><div class="metric"><small>CS al 14</small><strong>85 vs 104</strong></div></div><div class="coach-tip"><strong>Lo que podés trabajar</strong><br>Revisá tus recalls y oleadas: al minuto 14 acumulaste 19 CS menos que el rival directo. Una derrota no define tu nivel.</div><p class="muted">Ejemplo de recomendaciones orientativas basadas en datos después de finalizar la partida.</p>';
 }else if(tab==='team'){
   view.innerHTML='<p class="muted">Solo personas que eligieron aparecer en la búsqueda.</p>'+data.filter(p=>p.available).map((p,i)=>row(p,i)).join('');
 }
}
tabs.forEach(b=>b.addEventListener('click',()=>render(b.dataset.tab)));
render('ranking');