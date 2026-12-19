import {agentPage} from './insurance-agent.js';
import {prudentialPage} from './insurance-prudential.js';
import {beginnerPage,statementsPage} from './insurance-learning.js';
import {escape as e,get,canvasContext} from './ui.js';
import {tools,cash,rate,int,choices} from './insurance-tools.js';
import {caseStudy,seq} from './insurance-models.js';
const number=new Intl.NumberFormat('fr-FR',{maximumFractionDigits:2});
const compact=new Intl.NumberFormat('fr-FR',{notation:'compact',maximumFractionDigits:1});
const format=(value,unit='')=>value===null||!Number.isFinite(value)?'—':number.format(value)+(unit?' '+unit:'');
const eur=value=>format(value,'€');
const colors=['#3168d8','#008272','#b66a15','#985ac6'];
const sections=[['debut','Débuter'],['statements','États financiers'],['prudential','Solvabilité et chocs'],['case','Cas fil rouge'],['tools','Ateliers'],['agent','IA agentique'],['guide','Référentiel'],['python','Code Python']];
const products=[['iard','Dommages'],['health','Santé'],['protection','Prévoyance'],['savings','Épargne'],['retirement','Retraite']];
const profiles={
 iard:{frequency:8,severity:1800,cover:90,premium:210,cost:30,years:4,lapse:4,mortality:0,surrenderBase:0,assets:650000,riskMargin:95000,otherLiabilities:170000},
 health:{frequency:300,severity:75,cover:80,premium:230,cost:22,years:5,lapse:6,mortality:0,surrenderBase:0,assets:500000,riskMargin:35000,otherLiabilities:150000},
 protection:{frequency:1,severity:25000,cover:100,premium:300,cost:35,years:8,lapse:3,mortality:1,surrenderBase:0,assets:800000,riskMargin:65000,otherLiabilities:150000},
 savings:{frequency:100,severity:100,cover:100,premium:0,cost:15,years:8,lapse:4,mortality:0,surrenderBase:1800,assets:950000,riskMargin:40000,otherLiabilities:110000},
 retirement:{frequency:100,severity:125,cover:100,premium:0,cost:12,years:12,lapse:0,mortality:2,surrenderBase:0,assets:1250000,riskMargin:45000,otherLiabilities:95000}
};
const noBiometric={mortalityShock:0,lapseShock:0};
const scenarios={
 'Central':{bp:0,spread:0,equityShock:0,claimShock:0,capitalShock:0},
 'Hausse des taux':{bp:150,spread:0,equityShock:0,claimShock:0,capitalShock:5},
 'Marchés défavorables':{bp:-50,spread:100,equityShock:-25,claimShock:0,capitalShock:20},
 'Prestations en hausse':{bp:0,spread:0,equityShock:0,claimShock:20,capitalShock:0},
 'Mortalité en hausse':{...noBiometric,bp:0,spread:0,equityShock:0,claimShock:0,capitalShock:0,mortalityShock:35},
 'Longévité accrue':{...noBiometric,bp:0,spread:0,equityShock:0,claimShock:0,capitalShock:0,mortalityShock:-25},
 'Rachats en hausse':{...noBiometric,bp:0,spread:0,equityShock:0,claimShock:0,capitalShock:0,lapseShock:80},
 'Choc combiné':{bp:100,spread:75,equityShock:-20,claimShock:18,capitalShock:15,mortalityShock:0,lapseShock:30}
};
const baseFields=[
 int('contracts','Contrats exposés',1000,1,1e6),cash('premium','Prime acquise annuelle / contrat (€)',210),rate('frequency','Événements pour 100 contrats-années',8,0,1000),cash('severity','Montant moyen avant couverture (€)',1800),rate('cover','Part indemnisée (%)',90),cash('cost','Frais annuels par contrat (€)',30),
 rate('inflation','Inflation annuelle des prestations (%)',3,-20,50),rate('lapse','Sorties / rachats annuels (%)',4,0,99),rate('mortality','Mortalité annuelle (%)',0,0,99),cash('surrenderBase','Valeur de rachat moyenne (€)',0),int('years','Années à projeter',4,1,30),rate('reinsurance','Quote-part sur le compte technique (%)',10),cash('reserveChange','Variation des provisions de l’exercice (€)',15000,-1e9)
];
const investmentFields=[cash('assets','Actifs économiques initiaux (€)',650000),rate('equity','Actions (%)',20),rate('cash','Trésorerie (%)',10),rate('rate','Taux zéro-coupon plat (%)',3,-15,30),rate('equityReturn','Rendement actions (%)',6,-100,100),rate('cashRate','Rendement trésorerie (%)',2,-50,50),int('duration','Maturité de l’obligation au pair',6),cash('riskMargin','Marge de risque saisie (€)',95000),cash('otherLiabilities','Autres passifs (€)',170000),cash('market','Capital de marché (€)',55000),cash('underwriting','Capital de souscription (€)',65000),cash('counterparty','Capital de défaut (€)',12000),cash('operational','Capital opérationnel (€)',12000),cash('mcr','MCR du scénario (€)',39000,.01)];
const stressFields=[int('bp','Choc de taux (pb)',100,-1500,1500),int('spread','Choc de spread (pb)',75,-1000,1500),rate('equityShock','Choc actions (%)',-20,-100,100),rate('claimShock','Choc sur les prestations (%)',18,-100,200),rate('capitalShock','Choc sur le capital de marché (%)',15,-100,200),rate('mortalityShock','Variation relative de mortalité (%)',0,-100,200),rate('lapseShock','Variation relative des sorties (%)',0,-100,200)];
const fields=[...baseFields,...investmentFields,...stressFields];

function inputMarkup(f){
  if(f.options) return '<label>'+e(f.label)+'<select name="'+f.id+'">'+f.options.map(option=>{
    const [value,label]=Array.isArray(option)?option:[option,option];
    return '<option value="'+e(value)+'"'+(value===f.value?' selected':'')+'>'+e(label)+'</option>';
  }).join('')+'</select></label>';
  if(f.area) return '<label class="lab-wide">'+e(f.label)+'<textarea required name="'+f.id+'" rows="5" spellcheck="false">'+e(f.value)+'</textarea></label>';
  return '<label>'+e(f.label)+'<input required type="number" step="'+f.step+'" min="'+f.min+'" max="'+f.max+'" name="'+f.id+'" value="'+f.value+'"></label>';
}
function readFields(form,items){
  return Object.fromEntries(items.map(f=>{
    const field=form.elements.namedItem(f.id);
    if(!field.validity.valid)throw Error('Vérifiez le champ « '+f.label+' » et ses bornes.');
    return [f.id,f.area||f.options?field.value:field.valueAsNumber];
  }));
}
function table(header, rows){
  return '<div class="lab-table"><table><thead><tr>'+header.map(x=>'<th scope="col">'+e(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map((x,i)=>i===0?'<th scope="row">'+e(x)+'</th>':'<td>'+e(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
const metrics = items => '<dl class="lab-metrics">'+items.map(([name,value,unit])=>'<div><dt>'+e(name)+'</dt><dd>'+e(format(value,unit))+'</dd></div>').join('')+'</dl>';

function draw(canvas,chart){
  const [ctx,w,h]=canvasContext(canvas);
  if(!w||!h||!chart)return;
  const {labels,series}=chart;
  const all=series.flatMap(s=>s.values).filter(Number.isFinite);
  const min=Math.min(0,...all), max=Math.max(0,...all), range=max-min||1;
  const l=64,r=w-20,t=18,b=h-34;
  const x=i=>labels.length===1?(l+r)/2:l+(r-l)*i/(labels.length-1);
  const y=v=>b-(b-t)*(v-min)/range;
  const css=getComputedStyle(canvas);
  ctx.strokeStyle=css.getPropertyValue('--edge').trim();
  ctx.fillStyle=css.getPropertyValue('--muted').trim();
  ctx.font='12px system-ui';
  for(let i=0;i<5;i++){
    const value=min+range*i/4;
    ctx.fillText(compact.format(value),4,y(value)+4);
    ctx.beginPath();ctx.moveTo(l,y(value));ctx.lineTo(r,y(value));ctx.stroke();
  }
  ctx.textAlign='center';
  [...new Set([0,Math.floor((labels.length-1)/2),labels.length-1])].forEach(i=>{
    const half=ctx.measureText(labels[i]).width/2;
    ctx.fillText(labels[i],Math.max(half,Math.min(w-half,x(i))),h-9);
  });
  for(const [j,s] of series.entries()){
    ctx.strokeStyle=colors[j];ctx.lineWidth=2.5;
    ctx.setLineDash(j%2?[6,4]:[]);
    ctx.beginPath();
    s.values.forEach((v,i)=>i?ctx.lineTo(x(i),y(v)):ctx.moveTo(x(i),y(v)));
    ctx.stroke();
    ctx.fillStyle=colors[j];
    if(labels.length<15) s.values.forEach((v,i)=>{ctx.beginPath();ctx.arc(x(i),y(v),3,0,Math.PI*2);ctx.fill();});
  }
}
function chartMarkup(chart){
  if(!chart)return '';
  return '<canvas class="lab-plot" aria-hidden="true"></canvas><ul class="lab-legend">'+chart.series.map((s,i)=>'<li><span style="--series:'+colors[i]+'" aria-hidden="true"></span>'+e(s.name)+(s.unit?' ('+s.unit+')':'')+'</li>').join('')+'</ul><details><summary>Données du graphique</summary>'+table(['Période / catégorie',...chart.series.map(s=>s.name)],chart.labels.map((label,i)=>[label,...chart.series.map(s=>format(s.values[i],s.unit))]))+'</details>';
}
function paint(output,chart){
  if(!chart)return;
  const canvas=output.querySelector('canvas');
  draw(canvas,chart);
}
function download(name, text, type){
  const url=URL.createObjectURL(new Blob([text],{type}));
  const link=document.createElement('a');link.href=url;link.download=name;
  document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
}

function casePage(node, state){
  node.innerHTML='<section class="lab-heading"><div><h2>De la prime à la solvabilité</h2><p>Choisissez un portefeuille fictif. Retrouvez les résultats de l’exercice et comparez la projection centrale à un scénario adverse.</p></div></section><div class="lab-desk"><aside class="panel lab-assumptions"><h3>Hypothèses</h3><form id="lab-form"><div class="fields">'+inputMarkup(choices('branch','Portefeuille','iard',products))+inputMarkup(choices('scenario','Scénario','Choc combiné',[...Object.keys(scenarios),'Personnalisé']))+'</div>'+[['Contrats et tarification',baseFields],['Actifs et capital',investmentFields],['Chocs',stressFields]].map(([title,items])=>'<details><summary>'+title+'</summary><div class="fields">'+items.map(inputMarkup).join('')+'</div></details>').join('')+'<div class="buttons"><button class="button" type="submit">Recalculer</button><button class="button secondary" type="button" id="reset-lab">Réinitialiser</button></div><p class="lab-error" role="status"></p></form></aside><section class="panel lab-output" aria-label="Résultats du cas fil rouge"><div id="case-results"></div><div class="buttons"><button class="button secondary" id="lab-csv" type="button">Exporter les flux CSV</button><button class="button secondary" id="lab-json" type="button">Exporter le scénario JSON</button></div></section></div><details class="panel lab-method"><summary>Hypothèses et mode de calcul</summary><p>Portefeuille fermé et déterministe. Les résultats annuels partent des primes acquises, des prestations attendues, des frais et de la variation des provisions. La quote-part est illustrée dans le compte technique de l’exercice. Les flux prospectifs de l’ALM et le Best Estimate sont exprimés bruts de réassurance.</p><p>Pour l’épargne et la retraite, le portefeuille représente un stock de contrats en service : les versements futurs sont exclus et les prestations sont saisies comme flux annuels moyens. Renseignez la valeur de rachat le cas échéant. Les ateliers détaillent la phase de constitution et la conversion en rente.</p><p>Les fonds propres sont approchés par l’actif économique moins Best Estimate, marge de risque et autres passifs. Les chocs sont instantanés au départ et la projection suit ensuite les flux stressés. Le MCR et la marge de risque sont des hypothèses saisies. La corrélation commune de 25 % est illustrative. Les ratios utilisent les fonds propres économiques comme proxy, sans test de qualité ni d’éligibilité des fonds propres. Le besoin de liquidité compare le flux net sortant stressé de la première année à la trésorerie initiale, avant cession d’actifs. Une valeur négative de l’actif projeté signale un besoin de financement dans ce modèle fermé.</p></details>';
  const form=node.querySelector('form'), output=node.querySelector('#case-results'), error=node.querySelector('.lab-error');
  let chart, current;
  const set=object=>Object.entries(object).forEach(([key,value])=>{form.elements.namedItem(key).value=value;});
  const getField=name=>form.elements.namedItem(name);
  function run(){
    try{
      const p={branch:getField('branch').value,...readFields(form,fields)};
      state.assumptions={...p,scenario:getField('scenario').value};
      const value=caseStudy(p);
      const ratio=x=>x===null?'—':format(100*x,'%');
      const labels=['A0',...seq(p.years).map(i=>'A'+i)];
      chart={labels,series:[['Actif central',value.assetPath],['Actif stressé',value.stressPath],['Passif central',value.liabilityPath],['Passif stressé',value.stressedLiabilityPath]].map(([name,values])=>({name,values,unit:'€'}))};
      const items=[
        ['Primes acquises',value.premium,'€'],['Charge attendue brute',value.expected,'€'],['Résultat technique net illustratif',value.technical,'€'],['Résultat financier attendu',value.financeResult,'€'],
        ['Best Estimate brut',value.be,'€'],['Couverture du SCR central',value.ratio===null?null:100*value.ratio,'%'],['Couverture après stress',value.stressRatio===null?null:100*value.stressRatio,'%'],['Couverture du MCR central',value.mcrRatio===null?null:100*value.mcrRatio,'%']
      ];
      const breakdown=[
        ['Actifs économiques',eur(p.assets),eur(value.assetsStress),eur(value.assetsStress-p.assets)],
        ['Best Estimate brut',eur(value.be),eur(value.beStress),eur(value.beStress-value.be)],
        ['Fonds propres économiques',eur(value.own),eur(value.ownStress),eur(value.ownStress-value.own)],
        ['SCR illustratif',eur(value.capital.scr),eur(value.capitalStress.scr),eur(value.capitalStress.scr-value.capital.scr)],
        ['Ratio de couverture',ratio(value.ratio),ratio(value.stressRatio),value.ratio===null||value.stressRatio===null?'—':format(100*(value.stressRatio-value.ratio),'pts')]
      ];
      output.innerHTML='<h3>Tableau de bord</h3>'+metrics(items)+'<h3>Projection actif-passif</h3>'+chartMarkup(chart)+'<h3 class="lab-spaced">Décomposition du stress</h3>'+table(['Indicateur','Central','Stress','Écart'],breakdown)+'<p class="footnote">Variation des fonds propres · variation des actifs ('+eur(value.assetsStress-p.assets)+') moins variation du Best Estimate ('+eur(value.beStress-value.be)+').</p>'+ '<details><summary>Portefeuille et compte technique</summary>'+table(['Indicateur','Valeur'],[['Contrats',format(p.contracts)],['Exposition',format(p.contracts,'contrats-années')],['Fréquence',format(p.frequency,'pour 100')],['Coût moyen indemnisé',eur(p.severity*p.cover/100)],['Prime pure annuelle / contrat',eur(value.expected/p.contracts)],['Frais',eur(value.costs)],['Sinistres cédés',eur(value.ceded)],['Sinistralité brute',value.premium?format(100*value.expected/value.premium,'%'):'—'],['Ratio combiné avant mouvement de provision',value.premium?format(100*(value.expected+value.costs)/value.premium,'%'):'—'],['Obligations',eur(value.allocation[0])],['Actions',eur(value.allocation[1])],['Trésorerie',eur(value.allocation[2])],['Besoin de liquidité indicatif à un an sous stress',eur(value.liquidityGap)]])+'</details>';
      current={p,value};error.textContent='';
      paint(output,chart);
    }catch(err){
      chart=null; current=null;output.innerHTML='<p class="muted">Les résultats apparaissent après validation des hypothèses.</p>';error.textContent=err.message;
    }
    node.querySelectorAll('#lab-csv,#lab-json').forEach(button=>button.disabled=!current);
  }
  const reset=()=>{
    set(Object.fromEntries(fields.map(f=>[f.id,f.value])));
    set({branch:'iard',scenario:'Choc combiné'});
    set(profiles.iard);set(scenarios['Choc combiné']);run();
  };
  form.addEventListener('submit',event=>{event.preventDefault();run();});
  form.addEventListener('change',event=>{
    if(event.target.name==='branch')set(profiles[event.target.value]);
    if(event.target.name==='scenario'&&scenarios[event.target.value])set({...noBiometric,...scenarios[event.target.value]});
    if(stressFields.some(field=>field.id===event.target.name))getField('scenario').value='Personnalisé';
    run();
  });
  node.querySelector('#reset-lab').addEventListener('click',reset);
  node.querySelector('#lab-json').addEventListener('click',()=>{if(current)download('scenario-insurance-lab.json',JSON.stringify(current.p,null,2),'application/json');});
  node.querySelector('#lab-csv').addEventListener('click',()=>{
    if(!current)return;
    const {value:v}=current;
    const round=n=>n.toFixed(2).replace('.',',');
    const flow=v.flows.map((f,i)=>[f.t,round(f.inForce*current.p.contracts),round(f.income),round(f.outgo),round(f.expenses),round(v.assetPath[i+1]),round(v.stressPath[i+1]),round(v.liabilityPath[i+1]),round(v.stressedLiabilityPath[i+1])].join(';'));
    download('flux-insurance-lab.csv','\uFEFFAnnée;Contrats en vigueur;Entrées;Prestations;Frais;Actif central;Actif stressé;Passif central;Passif stressé\r\n'+flow.join('\r\n'),'text/csv;charset=utf-8');
  });
  if(state.assumptions){set(state.assumptions);run();}
  else reset();
  return ()=>paint(output,chart);
}

function toolPage(node){
  const groups=[...new Set(tools.map(t=>t.group))];
  node.innerHTML='<div class="lab-heading"><div><h2>Ateliers de modélisation</h2><p>Modifiez un jeu d’hypothèses, puis examinez la méthode, les résultats et les données du graphique.</p></div><label>Atelier <select id="lab-tool">'+groups.map(group=>'<optgroup label="'+group+'">'+tools.filter(t=>t.group===group).map(t=>'<option value="'+t.id+'">'+e(t.title)+'</option>').join('')+'</optgroup>').join('')+'</select></label></div><div id="tool-content"></div>';
  const select=node.querySelector('select'), content=node.querySelector('#tool-content');
  const hashTool=new URLSearchParams(location.hash.slice(1)).get('atelier');
  if(tools.some(t=>t.id===hashTool))select.value=hashTool;
  let chart,output;
  function show(){
    const t=tools.find(x=>x.id===select.value);
    content.innerHTML='<section class="panel"><div class="lab-overline">'+e(t.group)+'</div><h3>'+e(t.title)+'</h3><p>'+e(t.summary)+'</p><details class="lab-method-inline"><summary>Méthode et limites</summary><p>'+e(t.method)+'</p></details><div class="lab-desk lab-workshop"><form><div class="fields">'+t.fields.map(inputMarkup).join('')+'</div><div class="buttons"><button class="button" type="submit">Calculer</button><button class="button secondary" type="reset">Réinitialiser</button></div><p class="lab-error" role="status"></p></form><section class="lab-output" aria-label="Résultats de l’atelier"></section></div></section>';
    output=content.querySelector('.lab-output');
    const form=content.querySelector('form'), error=content.querySelector('.lab-error');
    function calculate(){
      try{
        const r=t.run(readFields(form,t.fields));
        if(r.metrics.some(([,value])=>value!==null&&!Number.isFinite(value)))throw Error('Ces hypothèses donnent un résultat hors de la plage de calcul.');
        output.innerHTML=metrics(r.metrics)+chartMarkup(r.chart)+(r.details?table(r.details.header,r.details.rows.map(row=>row.map(x=>typeof x==='number'?format(x):x))):'');
        chart=r.chart;error.textContent='';paint(output,chart);
      }catch(err){chart=null;output.innerHTML='';error.textContent=err.message;}
    }
    form.addEventListener('submit',event=>{event.preventDefault();calculate();});
    form.addEventListener('change',calculate);
    form.addEventListener('reset',()=>setTimeout(calculate,0));
    calculate();
  }
  select.addEventListener('change',()=>{
    history.replaceState(null,'','#section=tools&atelier='+encodeURIComponent(select.value));show();
  });
  show();
  return ()=>paint(output,chart);
}

function guidePage(node,guide){
  const cards=guide.topics.map(t=>'<details class="panel"><summary>'+e(t.title)+'</summary><p>'+e(t.body)+'</p><p><strong>À expérimenter</strong> · '+e(t.exercise)+'</p></details>');
  const readingColumns=[0,1].map(column=>'<div class="lab-reading-column">'+cards.filter((_,index)=>index%2===column).join('')+'</div>').join('');
  node.innerHTML='<h2>Référentiel actuariel et réglementaire</h2><p class="muted">Des fiches de lecture pour relier chaque modèle à une question métier.</p><h3>Comparer les branches</h3>'+table(['Branche','Produits','Hypothèses sensibles','Point à explorer'],guide.branches.map(b=>[b.name,b.products,b.driver,b.question]))+'<h3 class="lab-spaced">Fiches de lecture</h3><div class="twocol lab-reading">'+readingColumns+'</div><h3 class="lab-spaced">Sources officielles</h3><p class="muted">Choisissez d’abord le produit, le risque et le statut de l’organisme. Vérifiez ensuite son agrément, le référentiel applicable et la date d’effet du texte.</p><ul class="lab-sources">'+guide.sources.map(x=>'<li class="panel"><strong>'+e(x.title)+'</strong><p>'+e(x.body)+'</p><a href="'+e(x.url)+'">Consulter le texte</a></li>').join('')+'</ul>';
}

function pythonPage(node,guide){
  node.innerHTML='<div class="twocol"><section class="panel"><h2>Reproduire les calculs en Python</h2><p>Le moteur Python est téléchargeable et fonctionne avec Python 3, sans dépendance ni environnement virtuel. Exportez un scénario JSON depuis le tableau de bord et passez-le au script pour retrouver les résultats.</p><pre><code>python insurance_lab.py scenario-insurance-lab.json</code></pre><div class="buttons"><a class="button" href="./assets/documents/insurance-lab/insurance_lab.py" download>Télécharger le moteur</a><a class="button secondary" href="./assets/documents/insurance-lab/exploration.ipynb" download>Notebook d’exploration</a><a class="button secondary" href="./assets/documents/insurance-lab/scenario-exemple.json" download>Scénario d’exemple</a></div></section><section class="panel"><h2>Parcours de formation</h2><p>Le laboratoire relie les notions étudiées au CNAM à des calculs reproductibles et à leur interprétation métier.</p>'+table(['UE','Notions explorées'],guide.cnam)+'</section></div>';
}

export async function lab(root){
  const guide=await get('insurance-lab/guide');
  root.innerHTML='<section class="lab-hero"><div class="shell lab-hero-inner"><div><div class="lab-overline">ACTUARIAT · FINANCE · DATA</div><h1>Insurance Lab</h1><p>Suivre le cycle d’un assureur, du contrat et du tarif jusqu’au bilan et à la solvabilité.</p></div><div class="lab-cycle" aria-label="Cycle de l’assurance"><span>Contrat et risque</span><span>Primes et prestations</span><span>Provisions et placements</span><span>Capital et solvabilité</span></div></div></section><div class="shell lab-main"><nav class="lab-sections" aria-label="Navigation Insurance Lab">'+sections.map(([key,title])=>'<a href="#section='+key+'" data-section="'+key+'">'+title+'</a>').join('')+'</nav><p class="lab-note">Modèles pédagogiques sur données fictives. Les résultats illustrent les mécanismes et ne constituent pas des calculs réglementaires.</p><div id="lab-panel"></div></div>';
  const panel=root.querySelector('#lab-panel');
  let redraw=()=>{}, active;
  const state={assumptions:null};
  function route(){
    const hash=new URLSearchParams(location.hash.slice(1));
    const key=sections.some(([id])=>id===hash.get('section'))?hash.get('section'):'debut';
    if(key===active&&key!=='tools')return;
    active=key;
    for(const nav of root.querySelectorAll('[data-section]')){
      if(nav.dataset.section===key)nav.setAttribute('aria-current','location');
      else nav.removeAttribute('aria-current');
    }
    if(key==='case') redraw=casePage(panel,state);
    else if(key==='tools') redraw=toolPage(panel);
    else if(key==='agent'){redraw=()=>{};agentPage(panel,state,branch=>({...Object.fromEntries(fields.map(f=>[f.id,f.value])),...profiles[branch],branch}),products);}
    else {
      redraw=()=>{};
      const pages={debut:beginnerPage,statements:statementsPage,prudential:prudentialPage,guide:guidePage,python:pythonPage};
      pages[key](panel,guide);
    }
  }
  window.addEventListener('hashchange',route);
  new ResizeObserver(()=>redraw()).observe(panel);
  new MutationObserver(()=>redraw()).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  route();
}
