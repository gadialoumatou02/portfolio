import {escape as e,button} from './ui.js';

const indicators=[
 ['Actifs économiques','Valeur des actifs à la date d’évaluation selon les règles de valorisation prudentielle.','Somme des valeurs économiques des placements, de la trésorerie et des autres actifs.','Lors des arrêtés et pour mesurer la sensibilité du bilan aux marchés.'],
 ['Best Estimate (BE)','Valeur actuelle des flux futurs attendus au titre des engagements d’assurance. On comptabilise les flux dans le périmètre des contrats retenus et on pondère les scénarios par leur probabilité.','BE brut = Σₜ E[prestations + frais − primes futures]ₜ × facteur d’actualisationₜ. Les récupérables de réassurance sont évalués séparément.','À l’évaluation des engagements, notamment lors des arrêtés et des projections.'],
 ['Marge de risque (Risk Margin)','Complément au Best Estimate qui reflète le coût de mobilisation du capital nécessaire pour porter les engagements sur leur durée résiduelle.','Principe : somme actualisée des coûts futurs du capital. Dans un exemple simple à taux unique : Σₜ coût du capital × SCR de référenceₜ ÷ (1 + r)ᵗ⁺¹. Le capital de référence et les paramètres suivent les règles en vigueur.','Lors de la valorisation des provisions techniques et de leur projection.'],
 ['Provisions techniques prudentielles','Valeur des engagements d’assurance au passif du bilan prudentiel.','En calcul séparé : provisions techniques = Best Estimate + marge de risque. Des règles spécifiques existent pour les flux réplicables de manière fiable.','Lors des arrêtés, des projections et de l’analyse des mouvements du passif.'],
 ['Fonds propres et éligibilité','L’excédent économique constitue un point de départ. Le montant utilisable pour couvrir chaque exigence dépend du classement et des limites d’éligibilité.','Excédent = actifs économiques − ensemble des passifs économiques. Les fonds propres incluent des éléments et ajustements réglementaires. Les montants éligibles au SCR et au MCR peuvent différer.','Lors des arrêtés et des décisions sur les dividendes, les apports de capital ou la gestion des risques.'],
 ['BSCR (SCR de base)','Capital de base obtenu en regroupant les exigences des modules de risque. La diversification tient compte du fait que les risques n’évoluent pas tous de la même façon.','Pour la partie agrégée : √(ΣᵢΣⱼ ρᵢⱼ × SCRᵢ × SCRⱼ). Les modules et la matrice sont prescrits. Le risque lié aux actifs incorporels est ajouté le cas échéant dans la formule standard.','Lors du calcul du SCR en formule standard et quand on examine les contributions par risque.'],
 ['SCR (capital de solvabilité requis)','Exigence de capital sensible aux risques auxquels l’assureur est exposé. Elle est calibrée sur une valeur en risque à 99,5 % des fonds propres de base sur un an.','En formule standard : BSCR + capital pour risque opérationnel − capacité d’absorption des pertes (provisions techniques et impôts différés, lorsque applicable). Un modèle interne approuvé suit son propre calcul.','Au moins une fois par an, avec suivi continu et recalcul lorsque le profil de risque s’écarte sensiblement des hypothèses du dernier calcul.'],
 ['MCR (minimum de capital requis)','Seuil minimal de capital. Son franchissement appelle des mesures prudentielles plus urgentes que celui du SCR.','Principe : max(plancher absolu, min(max(MCR linéaire, 25 % × SCR), 45 % × SCR)). La composante linéaire repose sur des assiettes et coefficients réglementaires. Le plancher dépend de l’activité.','Calcul trimestriel et suivi du seuil minimal.'],
 ['Ratios de couverture du SCR et du MCR','Ils comparent les fonds propres admissibles à l’exigence correspondante. 100 % signifie que le montant éligible couvre exactement l’exigence.','Ratio SCR = 100 × fonds propres éligibles au SCR ÷ SCR. Ratio MCR = 100 × fonds propres éligibles au MCR ÷ MCR.','Aux arrêtés, dans le pilotage des seuils internes et pour apprécier les effets des scénarios futurs.']
];
const coverageLabels=[
 ['France / Europe · assurance vie, épargne ou retraite assurée','Solvabilité II, si l’organisme relève du régime','SCR, MCR et ratios de couverture. Les risques de souscription vie peuvent inclure mortalité, longévité et rachats.'],
 ['France / Europe · dommages (IARD)','Solvabilité II, si l’organisme relève du régime','Les mêmes indicateurs de couverture. En formule standard, le module non-vie inclut notamment les risques de primes et de réserves et le risque catastrophe.'],
 ['France / Europe · santé et prévoyance','Solvabilité II, si l’organisme relève du régime','Les indicateurs de couverture gardent les mêmes noms. Le module de souscription dépend des garanties et de leur base technique : santé assimilable à la vie, santé non assimilable à la vie, ou vie pour certaines garanties, par exemple un capital décès.'],
 ['France · mutuelle ou institution de prévoyance','Vérifier le régime de l’organisme','Sous Solvabilité II, les termes SCR et MCR restent les mêmes. En dehors de ce régime, lire les exigences du cadre sectoriel applicable.'],
 ['France · fonds de retraite professionnelle supplémentaire (FRPS)','Régime propre aux FRPS','Exigence minimale de marge de solvabilité selon le Code des assurances. Identifier le porteur du contrat avant de comparer avec un assureur vie soumis à Solvabilité II.'],
];

function coverageTable(){
  return `<section class="panel lab-spaced"><h3>Comment les indicateurs s’appellent selon l’assureur</h3>
  <p>Identifiez d’abord le <strong>régime prudentiel</strong> du porteur du contrat, puis la <strong>nature des garanties</strong>. Sous Solvabilité II, les noms SCR et MCR sont communs. La nature des risques pris en compte varie avec l’activité.</p>
  <div class="lab-table"><table><thead><tr><th scope="col">Organisme ou activité</th><th scope="col">Régime à identifier</th><th scope="col">Termes à rechercher dans les états</th></tr></thead><tbody>${coverageLabels.map(([type,regime,terms])=>`<tr><th scope="row">${e(type)}</th><td>${e(regime)}</td><td>${e(terms)}</td></tr>`).join('')}</tbody></table></div>
  <p class="lab-spaced"><strong>Deux termes à distinguer.</strong> La marge de risque complète le Best Estimate au passif sous Solvabilité II. La marge de solvabilité, dans le régime applicable aux FRPS, désigne des ressources admises pour couvrir une exigence de solvabilité.</p>
  <p><a href="https://www.eiopa.europa.eu/rulebook/solvency-ii-single-rulebook/article-5974_en">EIOPA · modules de souscription</a> · <a href="https://www.legifrance.gouv.fr/codes/section_lc/LEGITEXT000006073984/LEGISCTA000035224130/">Code des assurances · exigence des FRPS</a></p></section>`;
}
const moments=[
 ['Avant une décision importante','Un nouveau produit, une allocation d’actifs, un traité de réassurance ou un dividende peuvent changer les risques, le bilan et la marge de solvabilité.'],
 ['Au fil de l’année','Les équipes surveillent le marché, les sinistres, les rachats et les niveaux de solvabilité. Un événement significatif peut déclencher une nouvelle évaluation.'],
 ['Lors des arrêtés','Les équipes arrêtent les données, réévaluent actifs et engagements, rapprochent les variations et alimentent les remises prudentielles applicables.'],
 ['Dans l’ORSA','L’évaluation interne des risques et de la solvabilité examine les besoins propres de l’assureur et sa capacité à rester solvable à l’avenir. Elle intervient régulièrement et après une modification significative du profil de risque.']
];
const shocks=[
 {id:'base',label:'Situation de référence',assets:1500,be:1170,explanation:'Le bilan de départ affiche 300 M€ de fonds propres dans cet exemple.'},
 {id:'rates',label:'Hausse des taux de 100 points de base',assets:1420,be:1120,explanation:'100 points de base correspondent à 1 point de pourcentage. Ici, les obligations perdent 80 M€ et la valeur actuelle des engagements diminue de 50 M€. Les fonds propres diminuent donc de 30 M€.'},
 {id:'claims',label:'Hausse du coût des sinistres',assets:1500,be:1250,explanation:'Les paiements futurs attendus augmentent. Le Best Estimate augmente de 80 M€ et les fonds propres diminuent d’autant. Aucun paiement immédiat n’est supposé.'},
 {id:'equity',label:'Baisse du marché actions',assets:1410,be:1170,explanation:'Dans ce portefeuille fictif, les actions perdent 90 M€. Les engagements restent constants par hypothèse, donc la baisse se traduit intégralement dans les fonds propres.'}
];
const fmt=new Intl.NumberFormat('fr-FR',{maximumFractionDigits:2});
export function stressImpact({assets,be}){
  const provisions=be+30;
  const equity=assets-provisions;
  return {assets,be,provisions,equity,ratio:100*equity/220};
}
export function prudentialPage(node){
  node.innerHTML=`<section class="lab-heading"><div><h2>Comprendre la solvabilité</h2><p>Suivez le calcul depuis le bilan économique jusqu’aux ratios de couverture, puis observez comment ils réagissent à un choc.</p></div></section>
  <section class="panel"><h3>Qu’est-ce que la solvabilité d’un assureur ?</h3>
  <p>La solvabilité est la capacité de l’assureur à honorer durablement ses engagements envers les assurés, y compris si les sinistres coûtent plus cher que prévu ou si ses placements perdent de la valeur.</p>
  <p>Pour l’évaluer, on compare les <strong>ressources de l’assureur</strong> à ses <strong>engagements</strong> et au <strong>capital exigé</strong> pour absorber des pertes imprévues. Dans un exemple simple, un assureur dispose de 150 M€ d’actifs et doit couvrir 120 M€ de passifs. Il lui reste 30 M€. En supposant que ces 30 M€ sont intégralement éligibles et que son SCR vaut 20 M€, son ratio de couverture est de 150 %.</p>
  <p><strong>Solvabilité et liquidité.</strong> Ce même assureur peut avoir du mal à verser une indemnité cette semaine s’il manque de trésorerie immédiate. La solvabilité porte sur la capacité globale à absorber les pertes et à faire face aux engagements. La liquidité porte sur la disponibilité des fonds au moment du paiement.</p></section>
  <section class="panel lab-spaced"><h3>Qu’est-ce qu’un choc ?</h3><p>Un choc est une variation imposée à une hypothèse : hausse des taux, baisse des actions, coût des sinistres plus élevé ou davantage de rachats. On compare la situation avant et après le choc pour savoir ce qui change et pourquoi.</p><p>Un <strong>stress test</strong> mesure les effets d’une situation défavorable. Un <strong>scénario</strong> peut combiner plusieurs évolutions, sur une date ou sur plusieurs années. Le calcul du SCR en formule standard suit des paramètres réglementaires. L’ORSA peut employer des scénarios propres à l’entreprise.</p>
  <label for="prudential-shock"><strong>Tester un choc isolé</strong></label><div class="lab-heading"><label><select id="prudential-shock" aria-label="Choc à tester">${shocks.map(s=>`<option value="${s.id}">${e(s.label)}</option>`).join('')}</select></label></div>
  <p>Exemple fictif, en millions d’euros. La marge de risque reste à 30 M€ et le SCR à 220 M€. Le ratio montre l’effet du choc sur les fonds propres à SCR constant.</p>
  <div id="prudential-impact" class="lab-table"></div><p role="status" class="lab-spaced"></p></section>
  <h3 class="lab-spaced">Indicateurs, formules et moments d’utilisation</h3>
  <div class="lab-learning-stack">${indicators.map(([title,meaning,formula,when])=>`<details class="panel"><summary>${e(title)}</summary><p>${e(meaning)}</p><p><strong>Calcul.</strong> ${e(formula)}</p><p><strong>Quand intervient-il ?</strong> ${e(when)}</p></details>`).join('')}</div>
  <section class="panel lab-spaced"><h3>Relier le BSCR, le SCR et le MCR</h3><p>Dans un exemple fictif avec deux modules non corrélés de 120 et 160 M€, le BSCR vaut √(120² + 160²) = 200 M€. En ajoutant 25 M€ de risque opérationnel et en retranchant 5 M€ d’absorption, le SCR vaut 220 M€. Avec 300 M€ de fonds propres éligibles, le ratio SCR est de 136,36 %.</p><p>Si le MCR linéaire est de 90 M€ et que le plancher absolu est inférieur à 55 M€, le MCR reste de 90 M€, entre 55 et 99 M€ (25 % et 45 % du SCR). Avec 280 M€ de fonds propres éligibles au MCR, le ratio MCR est de 311,11 %.</p></section>
  ${coverageTable()}
  <h3 class="lab-spaced">Quand l’assureur s’en sert</h3>
  <div class="twocol">${moments.map(([title,description])=>`<article class="panel"><h4>${e(title)}</h4><p>${e(description)}</p></article>`).join('')}</div>
  <p class="lab-spaced"><a href="https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX%3A32009L0138">Directive Solvabilité II · articles 45, 75 à 77, 100 à 104 et 128 à 129</a> · <a href="https://acpr.banque-france.fr/en/node/27027">Guide des remises ACPR</a></p>
  <div class="buttons">${button('Tester le cas fil rouge','#section=case')}${button('Lire les états financiers fictifs','#section=statements',true)}</div>`;
  const select=node.querySelector('select');
  const base=stressImpact(shocks[0]);
  function render(){
    const shock=shocks.find(s=>s.id===select.value)||shocks[0];
    const current=stressImpact(shock);
    const rows=[['Actifs économiques','assets','M€'],['Best Estimate','be','M€'],['Provisions techniques','provisions','M€'],['Fonds propres éligibles au SCR (hypothèse)','equity','M€'],['Ratio de couverture du SCR','ratio','%']];
    node.querySelector('#prudential-impact').innerHTML=`<table><thead><tr><th scope="col">Indicateur</th><th scope="col">Avant le choc</th><th scope="col">Après le choc</th><th scope="col">Écart</th></tr></thead><tbody>${rows.map(([label,key,unit])=>`<tr><th scope="row">${e(label)}</th><td>${fmt.format(base[key])} ${unit}</td><td>${fmt.format(current[key])} ${unit}</td><td>${fmt.format(current[key]-base[key])} ${unit==='%'?'points':unit}</td></tr>`).join('')}</tbody></table>`;
    node.querySelector('[role=status]').textContent=shock.explanation;
  }
  select.addEventListener('change',render);
  render();
}
