import {escape as e,button} from './ui.js';

const lessons=[
  ['Le rôle de l’actuaire','L’actuaire utilise des données et des hypothèses pour estimer le coût de risques incertains. Ces estimations aident à fixer les prix, à anticiper les paiements futurs et à vérifier que l’assureur peut honorer ses engagements.','En assurance automobile, on peut estimer combien de sinistres surviendront et ce que chacun coûtera en moyenne.'],
  ['Du risque à la prime','Une prime est le prix payé pour être assuré. Un sinistre est un événement susceptible de déclencher une indemnisation. La fréquence indique combien de sinistres on attend par contrat et la sévérité indique leur coût moyen.','Pour 100 contrats, si on attend 8 sinistres à 1 800 € chacun, le coût attendu est de 14 400 €, soit une prime pure de 144 € par contrat. Le tarif final tient aussi compte des frais et de la marge.'],
  ['Du sinistre à la provision','Une provision pour sinistres est une estimation comptable de ce que l’assureur devra encore payer pour des sinistres déjà survenus. Certains sont connus, d’autres peuvent être déclarés plus tard.','Un sinistre a un coût final estimé de 5 000 €. Si 2 000 € sont déjà réglés, il reste 3 000 € à provisionner dans cet exemple.'],
  ['Des provisions aux placements','L’assureur place une partie de l’argent reçu. La gestion actif-passif (ALM) étudie si les placements et leurs flux sont adaptés aux montants et aux dates de paiement des engagements.','Si 100 000 € d’indemnités doivent être payés dans trois mois, un placement qui rapporte dans cinq ans peut être trop tardif pour couvrir ce besoin de trésorerie.'],
  ['Des engagements à la solvabilité','En Solvabilité II, le Best Estimate correspond à la valeur actuelle moyenne des flux futurs liés aux engagements d’assurance. Le capital de solvabilité requis (SCR) sert de référence pour mesurer la couverture des risques par les fonds propres éligibles.','Avec 150 de fonds propres éligibles et un SCR de 100, le ratio de couverture est de 150 %. Ce ratio se lit dans le cadre prudentiel. Le cas comptable ci-dessous utilise des conventions simplifiées et ne calcule pas le SCR.']
];
export function beginnerPage(node){
  node.innerHTML=`<section class="lab-heading"><div><h2>Débuter en actuariat</h2><p>Un parcours sans prérequis, de la prime payée par l’assuré jusqu’aux comptes de l’assureur.</p></div></section>
  <div class="lab-learning-stack">${lessons.map(([title,definition,example])=>`<article class="panel"><h3>${e(title)}</h3><p>${e(definition)}</p><p><strong>Exemple.</strong> ${e(example)}</p></article>`).join('')}</div>
  <section class="panel lab-spaced"><h3>Vérifiez votre compréhension</h3>
  <form><fieldset><legend>Un assureur a déjà payé 2 000 € pour un sinistre dont le coût final est estimé à 5 000 €. Quel montant reste à provisionner ?</legend>
  <div class="lab-learning-stack"><label><input type="radio" name="answer" value="2000" required> 2 000 €</label><label><input type="radio" name="answer" value="3000"> 3 000 €</label><label><input type="radio" name="answer" value="5000"> 5 000 €</label></div>
  </fieldset><div class="buttons"><button class="button" type="submit">Vérifier</button></div><p role="status" class="lab-spaced"></p></form>
  </section><div class="buttons">${button('Lire les états financiers fictifs','#section=statements')}${button('Comprendre les chocs et la solvabilité','#section=prudential',true)}${button('Essayer le cas fil rouge','#section=case',true)}</div>`;
  node.querySelector('form').addEventListener('submit',event=>{
    event.preventDefault();
    const correct=new FormData(event.currentTarget).get('answer')==='3000';
    node.querySelector('[role=status]').textContent=(correct?'Bonne réponse. ':'')+'Le montant restant est de 3 000 € : 5 000 € de coût final estimé moins 2 000 € déjà payés.';
  });
}

const opening={cash:250,investments:750,provisions:500,equity:500};
const inputs=[
  {premiums:1200,claimsPaid:660,expenses:260,financialIncome:45,reserveIncrease:120,tax:45,purchases:180,dividends:30},
  {premiums:1320,claimsPaid:780,expenses:290,financialIncome:50,reserveIncrease:100,tax:50,purchases:120,dividends:35}
];
export function closeYear(start, assumptions){
  const {premiums,claimsPaid,expenses,financialIncome,reserveIncrease,tax,purchases,dividends}=assumptions;
  const claimsCost=claimsPaid+reserveIncrease;
  const technicalResult=premiums-claimsCost-expenses;
  const netResult=technicalResult+financialIncome-tax;
  const operatingCash=premiums-claimsPaid-expenses+financialIncome-tax;
  const cashChange=operatingCash-purchases-dividends;
  return {...assumptions,claimsCost,technicalResult,netResult,operatingCash,cashChange,openingCash:start.cash,
    cash:start.cash+cashChange,investments:start.investments+purchases,provisions:start.provisions+reserveIncrease,equity:start.equity+netResult-dividends};
}

const n=new Intl.NumberFormat('fr-FR',{maximumFractionDigits:1});
function statement(title, introduction, rows){
  return `<section class="panel"><h3>${title}</h3><p>${introduction}</p><div class="lab-table"><table><thead><tr><th scope="col">Poste (k€)</th><th scope="col">N</th><th scope="col">N+1</th><th scope="col">Comment lire ce poste</th></tr></thead><tbody>${rows.map(([label,left,right,explanation,total])=>`<tr${total?' class="lab-statement-total"':''}><th scope="row">${e(label)}</th><td>${n.format(left)}</td><td>${n.format(right)}</td><td>${e(explanation)}</td></tr>`).join('')}</tbody></table></div></section>`;
}
export function statementsPage(node){
  const yearN=closeYear(opening,inputs[0]);
  node.innerHTML=`<section class="lab-heading"><div><h2>Lire les comptes d’un assureur fictif</h2><p>Agora Assurances est une société fictive qui couvre des risques de dommages. Suivez deux exercices et reliez les trois états financiers.</p></div></section>
  <section class="panel"><h3>Scénario de l’exercice N+1</h3>
  <p>Les montants sont en milliers d’euros. À l’ouverture de N, la société a 750 k€ de placements, 250 k€ de trésorerie, 500 k€ de provisions pour sinistres et 500 k€ de capitaux propres.</p>
  <label><input type="checkbox" id="reserve-shock"> Ajouter 80 k€ à l’estimation des sinistres restant à payer</label>
  <p class="lab-spaced muted" role="status"></p></section>
  <div class="lab-learning-stack lab-spaced" id="accounting-statements"></div>
  <details class="panel lab-spaced"><summary>Hypothèses du cas</summary><p>Les primes acquises sont encaissées dans l’année et les frais sont réglés au cours du même exercice. Les placements sont présentés au prix d’achat. Les impôts sont traités comme des montants fixes, y compris dans le scénario de renforcement. Le tableau classe les intérêts encaissés avec les flux d’exploitation par convention pédagogique. Le cas écarte notamment les créances, la réassurance et les variations de valeur des placements.</p></details>
  <div class="buttons">${button('Revenir aux notions','#section=debut',true)}${button('Ouvrir les ateliers','#section=tools',true)}</div>`;
  const shock=node.querySelector('#reserve-shock');
  function render(){
    const yearNext=closeYear(yearN,{...inputs[1],reserveIncrease:inputs[1].reserveIncrease+(shock.checked?80:0)});
    const row=(label,key,detail,total=false,sign=1)=>[label,sign*yearN[key],sign*yearNext[key],detail,total];
    const asset=x=>x.cash+x.investments;
    const funding=x=>x.provisions+x.equity;
    node.querySelector('[role=status]').textContent=shock.checked?'Les provisions de N+1 augmentent de 80 k€. Le résultat et les capitaux propres diminuent chacun de 80 k€. La trésorerie de clôture reste à 415 k€ car aucun paiement supplémentaire n’est effectué.':'En N+1, 150 k€ de bénéfice et 95 k€ de trésorerie supplémentaire mesurent deux effets différents de l’activité.';
    node.querySelector('#accounting-statements').innerHTML=
      statement('1. Compte de résultat','Il explique comment se forme le bénéfice sur l’année. Les charges et les sorties sont affichées avec un signe moins.',[
        row('Primes acquises','premiums','Revenus correspondant à la couverture fournie pendant l’exercice.'),
        row('Sinistres réglés','claimsPaid','Indemnités effectivement payées.',false,-1),
        row('Variation des provisions','reserveIncrease','Hausse de l’estimation des sinistres restant à payer.',false,-1),
        row('Charge totale des sinistres','claimsCost','Sinistres réglés + variation des provisions. Sous-total des deux lignes précédentes.',true,-1),
        row('Frais de gestion','expenses','Coûts de fonctionnement de l’assureur.',false,-1),
        row('Résultat technique','technicalResult','Primes acquises − charge totale des sinistres − frais.',true),
        row('Produits financiers','financialIncome','Revenus produits par les placements.'),
        row('Impôts','tax','Montant fictif payé pendant l’exercice.',false,-1),
        row('Résultat net','netResult','Résultat technique + produits financiers − impôts.',true)
      ])+
      statement('2. Bilan en fin d’exercice','Le bilan est une photographie à la clôture. L’actif montre les ressources détenues. Le passif et les capitaux propres indiquent les engagements et leur financement.',[
        row('Placements à l’actif','investments','Actifs achetés par l’assureur et conservés dans le cas fictif.'),
        row('Trésorerie à l’actif','cash','Argent disponible à la clôture.'),
        ['Total de l’actif',asset(yearN),asset(yearNext),'Placements + trésorerie.',true],
        row('Provisions pour sinistres au passif','provisions','Estimation des indemnités qui restent à payer.'),
        row('Capitaux propres','equity','Capitaux propres d’ouverture + résultat net − dividendes.'),
        ['Total du passif et des capitaux propres',funding(yearN),funding(yearNext),'Ce total correspond au total de l’actif.',true]
      ])+
      statement('3. Flux de trésorerie','Ce tableau explique ce qui est entré ou sorti du compte bancaire pendant l’exercice.',[
        row('Trésorerie d’ouverture','openingCash','Montant disponible au début de l’exercice.'),
        row('Flux d’exploitation','operatingCash','Primes et revenus financiers encaissés − sinistres, frais et impôts payés.'),
        row('Achats de placements','purchases','Sortie d’argent qui augmente les placements au bilan.',false,-1),
        row('Dividendes versés','dividends','Versements aux actionnaires qui réduisent la trésorerie et les capitaux propres.',false,-1),
        row('Variation de trésorerie','cashChange','Total des flux d’exploitation, d’investissement et de financement.',true),
        row('Trésorerie de clôture','cash','Trésorerie d’ouverture + variation de trésorerie. On retrouve cette somme au bilan.',true)
      ]);
  }
  shock.addEventListener('change',render);
  render();
}
