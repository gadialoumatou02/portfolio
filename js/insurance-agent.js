import {caseStudy} from './insurance-models.js';
import {escape as e} from './ui.js';

export const shocks={
 taux_hausse:{name:'Taux +150 pb',changes:{bp:150}},
 taux_baisse:{name:'Taux −100 pb',changes:{bp:-100}},
 spread:{name:'Spread +100 pb',changes:{spread:100}},
 actions:{name:'Actions −25 %',changes:{equityShock:-25,capitalShock:15}},
 prestations:{name:'Prestations +20 %',changes:{claimShock:20}},
 mortalite:{name:'Mortalité +35 %',changes:{mortalityShock:35}},
 longevite:{name:'Mortalité −25 %',changes:{mortalityShock:-25}},
 rachats:{name:'Sorties +80 %',changes:{lapseShock:80}}
};
const zero={bp:0,spread:0,equityShock:0,claimShock:0,capitalShock:0,mortalityShock:0,lapseShock:0};
const fmt=new Intl.NumberFormat('fr-FR',{maximumFractionDigits:1});
const f=(x,unit='')=>x==null?'Non calculable':fmt.format(x)+unit;
const ratio=x=>f(x==null?null:100*x,' %');
export function diagnose(p,goal,target,budget){
  const base={...p,...zero}, central=caseStudy(base);
  if(!Number.isFinite(central.ratio)) throw Error('Le SCR central doit être strictement positif.');
  const report={goal,target,budget,assumptions:base,central:{ratio:central.ratio,own:central.own,be:central.be,scr:central.capital.scr,liquidity:central.liquidityGap},steps:[],tests:[],recommendations:[]};
  const trace=(agent,action,detail)=>report.steps.push({agent,action,detail});
  trace('Orchestrateur','Analyse de la mission', 'Budget : '+budget+' stress. Objectif : '+(goal==='liquidity'?'liquidité':goal==='alm'?'sensibilité actif-passif':'couverture du SCR')+'.');
  trace('Contrôle','Validation des hypothèses','Moteur du cas fil rouge exécuté. SCR central : '+f(central.capital.scr,' €')+'.');
  const relevant=['taux_hausse','taux_baisse','spread','actions','prestations'];
  if(p.branch==='protection')relevant.push('mortalite');
  if(p.branch==='retirement')relevant.push('longevite');
  if(p.lapse>0)relevant.push('rachats');
  const priority=goal==='liquidity'?['rachats','prestations','mortalite','longevite','taux_hausse','actions','spread','taux_baisse']:goal==='alm'?['taux_hausse','taux_baisse','spread','actions','prestations','rachats','longevite','mortalite']:['prestations','actions','taux_hausse','spread','taux_baisse','mortalite','longevite','rachats'];
  const queue=priority.filter(x=>relevant.includes(x));
  const score=t=>goal==='liquidity'?(t.liquidity-central.liquidityGap):goal==='alm'?Math.abs(t.own-central.own):(central.ratio-t.ratio);
  function run(id,name,changes){
    const value=caseStudy({...base,...changes});
    if(!Number.isFinite(value.stressRatio)||!Number.isFinite(value.liquidityGap))throw Error('Stress non calculable : '+name);
    const t={id,name,changes,ratio:value.stressRatio,own:value.ownStress,be:value.beStress,assets:value.assetsStress,scr:value.capitalStress.scr,liquidity:value.liquidityGap};
    t.score=score(t);report.tests.push(t);
    trace('Agent Risques',name,'Couverture : '+ratio(t.ratio)+' ; besoin de liquidité : '+f(t.liquidity,' €')+'.');
    return t;
  }
  while(report.tests.length<Math.min(budget-1,queue.length)) {
    const id=queue[report.tests.length];run(id,shocks[id].name,shocks[id].changes);
  }
  const ranked=[...report.tests].sort((a,b)=>b.score-a.score);
  const breach=ranked.some(t=>t.ratio*100<target||t.liquidity>0);
  if(ranked.length>=2&&report.tests.length<budget){
    const a=ranked[0], b=ranked.find(t=>t!==a&&!Object.keys(t.changes).some(k=>k in a.changes));
    if(b&&(breach||a.score>0)){
      trace('Orchestrateur','Adaptation du plan','Combinaison des deux stress les plus sensibles selon la mission, pour examiner leur interaction.');
      run('combined',a.name+' + '+b.name,{...a.changes,...b.changes});
    }else if(queue[report.tests.length]) {
      const id=queue[report.tests.length];
      trace('Orchestrateur','Adaptation du plan','Pas d’alerte sur les premiers tests : exploration d’un facteur supplémentaire.');
      run(id,shocks[id].name,shocks[id].changes);
    }else trace('Orchestrateur','Arrêt','Aucun stress supplémentaire pertinent dans le catalogue.');
  }
  const worst=[...report.tests].sort((a,b)=>b.score-a.score)[0];
  const below=report.tests.filter(t=>t.ratio*100<target);
  const illiquid=report.tests.filter(t=>t.liquidity>0);
  trace('Agent Contrôle','Vérification',report.tests.length+' stress calculés ; '+below.length+' sous le seuil choisi ; '+illiquid.length+' avec besoin de liquidité indicatif. Comparaison effectuée sur les valeurs non arrondies.');
  if(central.ratio*100<target)report.recommendations.push('Le scénario central est sous le seuil d’alerte choisi : examiner les hypothèses, les fonds propres et le capital.');
  if(below.length)report.recommendations.push('Examiner en priorité les scénarios sous le seuil : '+below.map(t=>t.name).join(' ; ')+'.');
  if(illiquid.length)report.recommendations.push('Examiner les flux à un an, la trésorerie et la capacité de mobilisation des actifs. Aucun arbitrage automatique.');
  if(worst)report.recommendations.push('Approfondir le facteur dominant selon la mission : '+worst.name+'. Le résultat dépend du catalogue et du modèle simplifié.');
  if(!below.length&&!illiquid.length)report.recommendations.push('Aucune alerte dans les stress testés. Cela ne démontre pas la conformité ni l’absence de risques.');
  trace('Agent Rapport','Synthèse','Rapport préparé pour validation humaine. Aucune décision appliquée au portefeuille.');
  return report;
}
const goals=[['solvency','Diagnostiquer la couverture du SCR'],['alm','Identifier les sensibilités actif-passif'],['liquidity','Examiner le besoin de liquidité']];
const table=(heads,rows)=>'<div class="lab-table"><table><thead><tr>'+heads.map(h=>'<th scope="col">'+e(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map((v,i)=>i===0?'<th scope="row">'+e(v)+'</th>':'<td>'+e(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
function save(report){const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='diagnostic-agent-insurance-lab.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
export function agentPage(node,state,defaults,products){
  node.innerHTML='<div class="lab-heading"><div><h2>Agentic AI Lab</h2><p>Un objectif, des outils actuariels, une boucle de décision et une piste d’audit.</p></div></div><p class="lab-note">Prototype autonome à règles explicites (sans LLM ni API). Les agents sont des modules logiciels spécialisés, pas des modèles d’IA indépendants. Données fictives et résultats pédagogiques.</p><div class="lab-desk"><aside class="panel"><h3>Mission</h3><form id="agent-form"><div class="fields"><label>Portefeuille<select name="branch">'+products.map(([id,n])=>'<option value="'+id+'">'+e(n)+'</option>').join('')+(state.assumptions?'<option value="current" selected>Hypothèses du cas fil rouge</option>':'')+'</select></label><label>Objectif<select name="goal">'+goals.map(([id,n])=>'<option value="'+id+'">'+e(n)+'</option>').join('')+'</select></label><label>Seuil d’alerte SCR (%)<input type="number" name="target" min="0" max="1000" required value="150"></label><label>Budget de stress<select name="budget"><option>3</option><option selected>5</option><option>8</option></select></label></div><p class="muted">Le seuil est un paramètre pédagogique choisi par vous, et non une exigence réglementaire.</p><button class="button" type="submit">Lancer le diagnostic</button><p class="lab-error" role="status"></p></form><hr><h3>Architecture</h3><ol class="agent-architecture"><li>Orchestrateur : choisit les tests</li><li>Agent Risques : appelle le moteur</li><li>Agent Contrôle : vérifie les résultats</li><li>Agent Rapport : prépare la synthèse</li></ol><a href="#section=case">Modifier les hypothèses du cas fil rouge</a></aside><section class="panel lab-output" id="agent-output" aria-live="polite"><h3>Rapport de diagnostic</h3><p class="muted">Choisissez une mission et lancez son exécution.</p></section></div><section class="panel lab-method"><h3>Vers un agent LLM</h3><p>Le prototype navigateur est reproductible et indépendant d’un fournisseur. Le script Python complémentaire permet à un LLM de sélectionner les calculs via des appels d’outils bornés, avec validation humaine. Il s’exécute localement avec une clé API personnelle, jamais dans le navigateur.</p><div class="buttons"><a class="button secondary" href="./assets/documents/insurance-lab/insurance_agent.py" download>Script agent LLM</a><a class="button secondary" href="./assets/documents/insurance-lab/insurance_lab.py" download>Moteur Python</a><a class="button secondary" href="./assets/documents/insurance-lab/scenario-exemple.json" download>Scénario fictif</a></div><pre><code>pip install openai\npython insurance_agent.py scenario-exemple.json --model VOTRE_MODELE</code></pre><p class="footnote">Configurer OPENAI_API_KEY dans l’environnement local. L’API peut engendrer des coûts ; le script est optionnel et ne doit recevoir que des données fictives ou autorisées.</p></section>';
  const form=node.querySelector('form'),out=node.querySelector('#agent-output'),error=node.querySelector('.lab-error');
  form.addEventListener('submit',ev=>{
    ev.preventDefault();error.textContent='';
    try{
      const data=new FormData(form),branch=data.get('branch'),p=branch==='current'?state.assumptions:defaults(branch);
      const r=diagnose(p,data.get('goal'),Number(data.get('target')),Number(data.get('budget')));
      const c=r.central, worst=[...r.tests].sort((a,b)=>a.ratio-b.ratio)[0];
      out.innerHTML='<h3>Diagnostic · '+e(goals.find(g=>g[0]===r.goal)[1])+'</h3><dl class="lab-metrics">'+[['SCR central',f(c.scr,' €')],['Couverture centrale',ratio(c.ratio)],['Couverture minimale testée',ratio(worst.ratio)],['Stress réalisés',r.tests.length+' / '+r.budget]].map(([k,v])=>'<div><dt>'+e(k)+'</dt><dd>'+e(v)+'</dd></div>').join('')+'</dl><h3>Comparaison des stress</h3>'+table(['Scénario','Couverture SCR','Écart (pts)','Fonds propres','Besoin de liquidité','Alerte seuil'],r.tests.map(t=>[t.name,ratio(t.ratio),f((t.ratio-c.ratio)*100),f(t.own,' €'),f(t.liquidity,' €'),t.ratio*100<r.target?'Sous le seuil':'Non']))+'<h3>Points à examiner</h3><ul>'+r.recommendations.map(t=>'<li>'+e(t)+'</li>').join('')+'</ul><details open><summary>Journal des actions et décisions</summary><ol class="agent-log">'+r.steps.map(s=>'<li><strong>'+e(s.agent)+' · '+e(s.action)+'</strong><p>'+e(s.detail)+'</p></li>').join('')+'</ol></details><div class="buttons"><button class="button secondary" type="button" id="agent-export">Exporter le rapport JSON</button></div><p class="footnote">À valider par un actuaire. Les chocs ne sont ni exhaustifs ni calibrés réglementairement.</p>';
      out.querySelector('#agent-export').addEventListener('click',()=>save(r));
    }catch(err){error.textContent=err.message;out.innerHTML='<h3>Rapport de diagnostic</h3><p>Corrigez les hypothèses avant de relancer.</p>';}
  });
}
