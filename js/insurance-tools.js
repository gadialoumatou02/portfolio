import {seq,sum,pct,pv,acc,annuity,bond,chainLadder,treaty,economicCapital,ifrsInitial,monteCarlo,poissonFit} from './insurance-models.js';
export const cash=(id,label,value,min=0,max=1e9)=>({id,label,value,min,max,step:.01});
export const rate=(id,label,value,min=0,max=100)=>cash(id,label,value,min,max);
export const int=(id,label,value,min=1,max=50)=>({id,label,value,min,max,step:1});
export const choices=(id,label,value,options)=>({id,label,value,options});
const area=(id,label,value)=>({id,label,value,area:true});
const term=int('term','Horizon (années)',10);
const discount=rate('rate','Taux annuel (%)',3,-25,100);
const money=(label,value)=>[label,value,'€'];
const ratio=(label,value)=>[label,value,'%'];
const metric=(label,value)=>[label,value,''];
const curve=(labels,...series)=>({labels,series});
const table=(header,rows)=>({header,rows});
const result=(metrics,chart=null,details=null)=>({metrics,chart,details});
const years=n=>seq(n).map(t=>'A'+t);
const rows=text=>text.trim().split(/\r?\n/).map(line=>line.trim().split(/[;\s]+/).map(x=>Number(x.replace(',','.'))));
const moneySeries=(name,values)=>({name,values,unit:'€'});

export const tools = [
 {id:'iard',group:'Produits',title:'Dommages et IARD',summary:'Comparer le coût des sinistres aux primes et mesurer l’effet d’une franchise.',method:'Charge attendue = exposition × fréquence × indemnité moyenne. Prime commerciale = (prime pure + frais + marge) × (1 + taxe fictive). La distribution est approchée par une sévérité unique pour illustrer la franchise et le plafond.',
 fields:[int('n','Contrats-années',1000,1,1e6),rate('f','Fréquence pour 100 contrats-années',8,0,500),cash('loss','Sévérité brute (€)',1800),cash('ded','Franchise (€)',150),cash('cap','Plafond indemnisé (€)',10000),cash('expense','Frais par contrat (€)',28),rate('margin','Marge sur prime pure (%)',10),rate('tax','Taxe fictive (%)',0),cash('premium','Prime acquise HT par contrat (€)',190,.01)],
 run:p=>{
   const net=Math.min(Math.max(0,p.loss-p.ded),p.cap), pure=pct(p.f)*net, target=(pure*(1+pct(p.margin))+p.expense)*(1+pct(p.tax));
   return result([money('Prime pure par contrat',pure),money('Prime commerciale TTC',target),money('Charge attendue',pure*p.n),ratio('Sinistralité',100*pure/p.premium),ratio('Ratio de frais',100*p.expense/p.premium),ratio('Ratio combiné',100*(pure+p.expense)/p.premium)],curve(['Prime pure','Frais','Prime HT'],moneySeries('Par contrat',[pure,p.expense,p.premium])));
 }},
 {id:'health',group:'Produits',title:'Santé',summary:'Ventiler les prestations par poste de soins et tester l’inflation médicale.',method:'Pour chaque poste, fréquence × coût × couverture = prestation annuelle moyenne. La couverture s’applique à la dépense saisie, après remboursement obligatoire si elle a été définie sur cette base.',
 fields:[area('care','Poste ; actes/an ; coût (€) ; couverture (%)','Consultations;4;25;40\nPharmacie;5;18;45\nHospitalisation;0.08;1400;50\nOptique;0.3;300;65\nDentaire;0.6;180;60\nAudiologie;0.03;950;55'),int('n','Personnes couvertes',1000,1,1e6),rate('inflation','Inflation annuelle (%)',4,-20,50),{...term,value:5}],
 run:p=>{
   const items=p.care.trim().split(/\r?\n/).map(line=>line.split(';'));
   if(!items.length||items.length>25||items.some(([name,...rest])=>!name.trim()||rest.length!==3||rest.some(x=>!x.trim()||!Number.isFinite(Number(x.replace(',','.')))||Number(x.replace(',','.'))<0)||Number(rest[2].replace(',','.'))>100))throw Error('Indiquez de 1 à 25 postes avec fréquence, coût et couverture de 0 à 100 %.');
   const per=items.map(([,a,b,c])=>Number(a.replace(',','.'))*Number(b.replace(',','.'))*pct(Number(c.replace(',','.'))));
   const values=seq(p.term).map(t=>sum(per)*p.n*(1+pct(p.inflation))**(t-1));
   return result([money('Prestation par personne',sum(per)),money('Charge de départ',values[0]),money('Charge au dernier exercice',values.at(-1))],curve(years(p.term),moneySeries('Prestations',values)),table(['Poste','€/personne'],items.map((row,i)=>[row[0],per[i]])));
 }},
 {id:'protection',group:'Produits',title:'Prévoyance et assurance-vie',summary:'Tarifer un capital décès, une rente de survie ou une prestation d’incapacité.',method:'Décès en fin d’année t avec probabilité (1−q)ᵗ⁻¹q. La rente de survie est pondérée par (1−q)ᵗ. L’incapacité annuelle est un modèle simplifié à incidence constante et durée moyenne fixe, sans transitions ni rechutes. Les primes nivelées sont versées à terme échu si le contrat reste en vigueur au début de l’année.',
 fields:[choices('mode','Garantie','Décès',['Décès','Rente de survie','Incapacité']),cash('benefit','Capital ou prestation annuelle (€)',25000),rate('q','Mortalité annuelle (%)',1),rate('inc','Incidence incapacité annuelle (%)',3),cash('duration','Durée moyenne d’indemnisation (années)',.4,0,10),cash('premium','Prime annuelle contractuelle (€)',450),discount,term],
 run:p=>{
   const q=pct(p.q),r=pct(p.rate);
   const probs=seq(p.term).map(t=>(1-q)**(t-1));
   const flows=probs.map(s=>s*p.benefit*(p.mode==='Décès'?q:p.mode==='Rente de survie'?1-q:pct(p.inc)*p.duration));
   const premiums=pv(probs,r), benefit=pv(flows,r);
   return result([money('Valeur actuelle des prestations',benefit),money('Prime annuelle pure',benefit/premiums),money('Engagement net prospectif',benefit-p.premium*premiums)],curve(years(p.term),moneySeries('Prestations attendues',flows)));
 }},
 {id:'savings',group:'Produits',title:'Épargne et assurance-vie',summary:'Comparer l’accumulation d’un fonds en euros et d’unités de compte.',method:'Les versements interviennent en fin d’année. Le taux servi et le rendement UC net de frais sont constants, avec choc ponctuel sur l’UC en première année. Le taux servi est une hypothèse illustrant la rémunération du fonds, sans calcul de participation aux bénéfices ; l’UC peut perdre de la valeur.',
 fields:[cash('initial','Épargne initiale (€)',10000),cash('payment','Versement annuel (€)',2000),rate('euro','Taux servi fonds euros (%)',2.5),rate('uc','Rendement brut UC (%)',5,-60),rate('fees','Frais annuels UC (%)',1,0,20),rate('shock','Choc UC initial (%)',-12,-100,100),term],
 run:p=>{
   const euro=acc(p.initial,p.payment,pct(p.euro),p.term);
   const growth=(1+pct(p.uc))*(1-pct(p.fees))-1;
   const uc=acc(p.initial*(1+pct(p.shock)),p.payment,growth,p.term);
   return result([money('Fonds euros à terme',euro.at(-1)),money('Unités de compte à terme',uc.at(-1)),money('Total versé',p.initial+p.payment*p.term)],curve(['A0',...years(p.term)],moneySeries('Fonds euros',euro),moneySeries('Unités de compte',uc)));
 }},
 {id:'retirement',group:'Produits',title:'Retraite',summary:'Projeter le capital à la liquidation et comparer des rentes sous choc de longévité.',method:'Capitalisation avec cotisations en fin d’année. Rente annuelle à terme échu = capital ÷ valeur actuelle d’une rente de 1 € pondérée par survie constante et limitée à la durée saisie.',
 fields:[cash('initial','Capital de départ (€)',10000),cash('payment','Cotisation annuelle (€)',2400),rate('growth','Rendement net (%)',3,-30),int('saving','Années avant liquidation',25,1,70),int('payout','Durée maximale de la rente',30,1,70),rate('q','Mortalité annuelle (%)',3,0,90),rate('longevity','Baisse relative de mortalité (%)',20),discount],
 run:p=>{
   const capital=acc(p.initial,p.payment,pct(p.growth),p.saving).at(-1);
   const base=annuity(pct(p.rate),pct(p.q),p.payout);
   const stress=annuity(pct(p.rate),pct(p.q)*(1-pct(p.longevity)),p.payout);
   const payment=capital/sum(base);
   return result([money('Capital à la liquidation',capital),money('Rente annuelle au tarif central',payment),money('Rente annuelle au tarif stressé',capital/sum(stress)),money('Surcoût de la rente déjà promise',payment*(sum(stress)-sum(base)))],curve(years(p.payout),moneySeries('VA par année · central',base.map(x=>x*payment)),moneySeries('VA par année · stress',stress.map(x=>x*payment))));
 }},
 {id:'reserving',group:'Actuariat',title:'Provisionnement non-vie · Chain Ladder',summary:'Développer un triangle de paiements et estimer les paiements futurs.',method:'Facteurs âge-à-âge calculés par ratios de sommes sur années comparables. L’ultime applique les facteurs manquants aux derniers cumuls. La réserve non actualisée est l’ultime moins le payé. Aucun facteur de queue.',
 fields:[area('triangle','Paiements cumulés (€), une année de survenance par ligne','85000;130000;145000;151000\n96000;141000;155000\n103000;158000\n118000')],
 run:p=>{
   const x=chainLadder(rows(p.triangle));
   const labels=x.latest.map((_,i)=>'Cohorte '+(i+1));
   return result([money('Paiements cumulés',sum(x.latest)),money('Charge ultime',sum(x.ultimate)),money('Réserve estimée',x.reserve)],curve(labels,moneySeries('Payé',x.latest),moneySeries('Ultime',x.ultimate)),table(['Développement','Facteur'],x.factors.map((f,i)=>[(i+1)+' → '+(i+2),f])));
 }},
 {id:'reinsurance',group:'Actuariat',title:'Réassurance',summary:'Comparer une cession proportionnelle et des couches par sinistre ou par année.',method:'Quote-part = taux × charge. Surplus : taux = part du capital assuré au-dessus du plein de conservation, plafonnée par la capacité, rapportée au capital assuré. Excédent par sinistre/catastrophe ou stop loss annuel : min(max(charge − priorité, 0), portée). Pour la catastrophe, chaque ligne est un événement agrégé. Les primes de réassurance sont des hypothèses.',
 fields:[choices('mode','Traité','Excédent par sinistre',['Quote-part','Surplus','Excédent par sinistre','Catastrophe par événement','Stop loss annuel']),area('losses','Charges brutes (€), séparées par espaces','25000 18000 115000 37000 95000'),cash('premium','Prime cédée (€)',15000),rate('share','Quote-part (%)',25),cash('capital','Capital assuré pour le surplus (€)',250000,.01),cash('retention','Priorité ou plein (€)',50000),cash('limit','Portée ou capacité (€)',70000)],
 run:p=>{
   const raw=rows(p.losses).flat();
   if(raw.length>100||raw.some(x=>!Number.isFinite(x)||x<0))throw Error('Indiquez au plus 100 charges positives ou nulles.');
   const proportional=['Quote-part','Surplus'].includes(p.mode);
   const share=p.mode==='Surplus'?Math.min(Math.max(0,p.capital-p.retention),p.limit)/p.capital:pct(p.share);
   const losses=p.mode==='Stop loss annuel'?[sum(raw)]:raw;
   const ceded=losses.map(x=>treaty(x,proportional?'Proportionnelle':'Couche',share,p.retention,p.limit).ceded);
   const retained=losses.map((x,i)=>x-ceded[i]);
   return result([money('Charge brute',sum(losses)),money('Charge cédée',sum(ceded)),money('Charge conservée',sum(retained)),money('Impact technique après prime',sum(ceded)-p.premium)],curve(losses.map((_,i)=>'Unité '+(i+1)),moneySeries('Brut',losses),moneySeries('Net',retained)));
 }},
 {id:'finance',group:'Finance',title:'Valeur temps, cours obligataire et sensibilité',summary:'Relier actualisation, taux actuariel, duration et chocs de courbe.',method:'Les coupons sont annuels et le nominal est remboursé in fine. La duration de Macaulay pondère la maturité des flux par leur valeur actuelle. Le prix stressé exact est comparé à l’approximation duration-convexité. Le nombre d’années est la maturité de l’obligation.',
 fields:[cash('face','Nominal (€)',10000,.01),rate('coupon','Coupon annuel (%)',4),discount,term,int('bp','Choc de rendement (pb)',100,-1500,1500)],
 run:p=>{
   const r=pct(p.rate),d=p.bp/10000;
   const base=bond(p.face,pct(p.coupon),r,p.term);
   const stress=bond(p.face,pct(p.coupon),r+d,p.term);
   const estimate=base.price*(1-base.modified*d+base.convexity*d*d/2);
   return result([money('Valeur actuelle du nominal',pv(seq(p.term).map(t=>t===p.term?p.face:0),r)),money('Nominal capitalisé',p.face*(1+r)**p.term),money('Prix central',base.price),metric('Duration modifiée',base.modified),metric('Convexité',base.convexity),money('Prix stressé exact',stress.price),money('Prix approché',estimate)],curve(['−200 pb','−100 pb','Central','+100 pb','+200 pb'],moneySeries('Prix',[-200,-100,0,100,200].map(bp=>bond(p.face,pct(p.coupon),r+bp/10000,p.term).price))));
 }},
 {id:'curve',group:'Finance',title:'Courbe zéro-coupon, taux forward et swap',summary:'Extraire un forward annuel et calculer un taux fixe au pair.',method:'Facteur d’actualisation D(t) = (1 + z(t))⁻ᵗ. Forward annuel = D(t−1)/D(t)−1. Le taux de swap au pair est (1−D(T)) / somme D(t), sous une courbe unique, sans risque de crédit ni collatéral différencié.',
 fields:[area('curve','Taux spots annuels (%), dans l’ordre des maturités','2.3 2.5 2.7 2.85 3.00 3.08 3.15 3.20 3.24 3.28')],
 run:p=>{
   const spots=rows(p.curve).flat();
   if(!p.curve.trim()||spots.length>50||spots.some(x=>!Number.isFinite(x)||x< -30||x>100))throw Error('Saisissez 1 à 50 taux spots entre −30 % et 100 %.');
   const d=spots.map((x,i)=>(1+pct(x))**-(i+1));
   const forwards=d.map((x,i)=>100*((d[i-1]??1)/x-1));
   return result([ratio('Swap fixe au pair',100*(1-d.at(-1))/sum(d)),ratio('Dernier forward annuel',forwards.at(-1))],curve(years(spots.length),{name:'Spot',values:spots,unit:'%'},{name:'Forward',values:forwards,unit:'%'}),table(['Année','Spot (%)','Forward (%)','D(t)'],d.map((x,i)=>[i+1,spots[i],forwards[i],x])));
 }},
 {id:'assets',group:'Finance',title:'Allocation et diversification',summary:'Mesurer le rendement et la volatilité d’un portefeuille obligations–actions–trésorerie.',method:'Le rendement est pondéré par les poids. La variance tient compte des volatilités et de la corrélation entre obligations et actions. La trésorerie est supposée sans volatilité sur la période.',
 fields:[cash('total','Valeur du portefeuille (€)',1000000,.01),rate('equity','Actions (%)',25),rate('cash','Trésorerie (%)',10),rate('rb','Rendement obligations (%)',3,-50),rate('re','Rendement actions (%)',7,-50),rate('rc','Rendement trésorerie (%)',2,-50),rate('vb','Volatilité obligataire (%)',5),rate('ve','Volatilité actions (%)',18),rate('corr','Corrélation (%)',25,-100,100)],
 run:p=>{
   const e=pct(p.equity),c=pct(p.cash),b=1-e-c;
   if(b< -1e-10)throw Error('Actions et trésorerie doivent totaliser au plus 100 %.');
   const expected=b*p.rb+e*p.re+c*p.rc, a=b*p.vb, z=e*p.ve;
   return result([ratio('Rendement espéré',expected),ratio('Volatilité du portefeuille',Math.sqrt(Math.max(0,a*a+z*z+2*a*z*pct(p.corr)))),money('Revenu financier espéré',p.total*pct(expected))],curve(['Obligations','Actions','Trésorerie'],moneySeries('Allocation',[Math.max(0,b)*p.total,e*p.total,c*p.total])));
 }},
 {id:'solvency',group:'Prudentiel',title:'Capital, Best Estimate et solvabilité',summary:'Comprendre la diversification, les fonds propres économiques et la couverture du SCR et du MCR.',method:'BSCR illustratif = √(somme des carrés + 2ρ × somme des produits croisés). Le modèle ne reprend ni les matrices officielles, ni les ajustements d’absorption des pertes ni les limites d’éligibilité. Le MCR est saisi. Le Best Estimate et la marge de risque sont séparés.',
 fields:[cash('a','Actifs économiques (€)',1000000),cash('be','Best Estimate (€)',740000,-1e9),cash('rm','Marge de risque (€)',25000),cash('other','Autres passifs (€)',35000),cash('market','Marché (€)',70000),cash('uw','Souscription (€)',65000),cash('default','Défaut (€)',20000),cash('op','Opérationnel (€)',15000),rate('rho','Corrélation illustrative (%)',25,0,100),cash('mcr','MCR de scénario (€)',55000,.01)],
 run:p=>{
   const c=economicCapital(p.market,p.uw,p.default,p.op,pct(p.rho));
   const own=p.a-p.be-p.rm-p.other;
   return result([money('Fonds propres économiques',own),money('BSCR illustratif',c.diversified),money('Diversification',c.benefit),money('SCR illustratif',c.scr),ratio('Couverture du SCR',c.scr?100*own/c.scr:null),ratio('Couverture du MCR',100*own/p.mcr)],curve(['Fonds propres','SCR','MCR'],moneySeries('Capital',[own,c.scr,p.mcr])));
 }},
 {id:'accounting',group:'Comptabilité',title:'Bilan et compte de résultat',summary:'Suivre un mini-journal et rapprocher résultat, trésorerie et bilan.',method:'L’exercice démarre avec trésorerie et fonds propres égaux. Les primes et revenus financiers sont encaissés, les sinistres et frais payés. L’achat de titres est un transfert d’actif. La provision de clôture complète les sinistres payés pour donner la charge de l’exercice.',
 fields:[cash('eq','Capital d’ouverture (€)',200000),cash('premium','Primes acquises et encaissées (€)',180000),cash('claims','Sinistres réglés (€)',95000),cash('reserve','Provision de clôture (€)',25000),cash('expenses','Frais décaissés (€)',30000),cash('invest','Acquisition de placements (€)',160000),cash('income','Revenus encaissés (€)',10000),cash('tax','Impôt payé (€)',5000)],
 run:p=>{
   const technical=p.premium-p.claims-p.reserve-p.expenses;
   const net=technical+p.income-p.tax;
   const balance=p.eq+p.premium-p.claims-p.expenses-p.invest+p.income-p.tax;
   const equity=p.eq+net;
   return result([money('Résultat technique',technical),money('Résultat financier',p.income),money('Résultat net',net),money('Total actif',balance+p.invest),money('Passif et fonds propres',p.reserve+equity)],curve(['Primes','Charge sinistres','Frais','Résultat net'],moneySeries('Flux et résultat',[p.premium,p.claims+p.reserve,p.expenses,net])),table(['Compte / mouvement','Valeur (€)'],[['Trésorerie nette',balance],['Placements au coût',p.invest],['Provisions techniques',p.reserve],['Fonds propres de clôture',equity],['Écart de bilan',balance+p.invest-p.reserve-equity]]));
 }},
 {id:'ifrs',group:'Comptabilité',title:'IFRS 17 et IFRS 9',summary:'Lire un groupe de contrats à l’origine et comprendre le classement d’un titre de dette.',method:'IFRS 17 : exemple du modèle général à la reconnaissance initiale, sans flux déjà encaissés ni coûts d’acquisition antérieurs. FCF = VA sorties − VA entrées + ajustement de risque non financier. Une CSM positive représente un profit futur non encore reconnu. IFRS 9 : cas simple d’un titre de dette, sans désignation optionnelle à la juste valeur.',
 fields:[cash('inflows','Valeur actuelle des flux entrants (€)',120000),cash('outflows','Valeur actuelle des sorties (€)',98000),cash('ra','Ajustement pour risque (€)',7000),choices('sppi','Flux uniquement principal et intérêts (SPPI)','Oui',['Oui','Non']),choices('model','Modèle économique','Collecte',['Collecte','Collecte et vente','Autre']),cash('ead','Exposition au défaut (€)',100000),rate('pd','Probabilité de défaut (%)',1),rate('lgd','Perte en cas de défaut (%)',45)],
 run:p=>{
   const x=ifrsInitial(p.inflows,p.outflows,p.ra);
   const category=p.sppi==='Non'||p.model==='Autre'?'Juste valeur par résultat':p.model==='Collecte'?'Coût amorti':'Juste valeur par autres éléments du résultat global';
   const ecl=category==='Juste valeur par résultat'?null:p.ead*pct(p.pd)*pct(p.lgd);
   return result([money('Flux d’exécution (FCF)',x.fcf),money('Marge sur services contractuels (CSM)',x.csm),money('Perte initiale',x.loss),money('Passif initial illustratif',x.liability),money('Perte de crédit simplifiée',ecl)],curve(['FCF','CSM','Perte initiale'],moneySeries('Montant',[x.fcf,x.csm,x.loss])),table(['Instrument de dette','Lecture'],[['Classement IFRS 9',category],['Perte de crédit','Approximation à horizon unique, sans actualisation ni scénarios probabilisés.']]));
 }},
 {id:'montecarlo',group:'Data',title:'Simulation de sinistralité · Monte-Carlo',summary:'Observer la distribution de la charge totale et l’écart entre moyenne et quantiles.',method:'Fréquence Poisson et sévérités exponentielles indépendantes, générateur pseudo-aléatoire reproductible. Écart-type théorique = sévérité moyenne × √(2λ). Le percentile empirique 99,5 % n’est pas un SCR réglementaire.',
 fields:[cash('freq','Nombre moyen de sinistres',15,.01,100),cash('severity','Sévérité moyenne (€)',1300,1),int('n','Nombre de simulations',4000,200,10000),int('seed','Graine reproductible',42,1,4294967295)],
 run:p=>{
   const samples=monteCarlo(p.freq,p.severity,p.n,p.seed);
   const mean=sum(samples)/p.n;
   const sd=Math.sqrt(sum(samples.map(x=>(x-mean)**2))/(p.n-1));
   const q=f=>samples[Math.ceil(p.n*f)-1];
   const maximum=samples.at(-1), buckets=Array(10).fill(0);
   samples.forEach(x=>buckets[Math.min(9,Math.floor(x/(maximum||1)*10))]++);
   return result([money('Moyenne simulée',mean),money('Espérance théorique',p.freq*p.severity),money('Écart-type simulé',sd),money('Écart-type théorique',p.severity*Math.sqrt(2*p.freq)),money('Quantile 95 %',q(.95)),money('Quantile 99,5 %',q(.995))],curve(buckets.map((_,i)=>'≤ '+Math.round(maximum*(i+1)/10)+' €'),{name:'Simulations par classe',values:buckets,unit:''}));
 }},
 {id:'statistics',group:'Data',title:'Statistiques descriptives et intervalle de confiance',summary:'Étudier un échantillon de sévérités et l’incertitude autour de sa moyenne.',method:'Variance corrigée à n−1. L’intervalle normal approximatif à 95 % est moyenne ± 1,96 × écart-type / √n. Il suppose des observations indépendantes et une approximation raisonnable de la moyenne ; les petites tailles et queues lourdes fragilisent sa lecture.',
 fields:[area('sample','Sévérités observées (€), séparées par espaces','350 430 470 510 650 620 780 820 925 1050 1260 1500 2600 3900 420 480 530 550 700 715 930 1000 1120 1750 1900 2400 560 590 740 810')],
 run:p=>{
   const values=rows(p.sample).flat().sort((a,b)=>a-b);
   if(values.length<2||values.length>1000||values.some(x=>!Number.isFinite(x)||x<0||x>1e9))throw Error('Saisissez 2 à 1 000 valeurs comprises entre 0 et un milliard.');
   const mean=sum(values)/values.length;
   const deviation=Math.sqrt(sum(values.map(x=>(x-mean)**2))/(values.length-1));
   const width=1.96*deviation/Math.sqrt(values.length);
   const quantile=q=>values[Math.ceil(q*values.length)-1];
   const median=(values[Math.floor((values.length-1)/2)]+values[Math.ceil((values.length-1)/2)])/2;
   return result([metric('Observations',values.length),money('Moyenne',mean),money('Médiane',median),money('Écart-type corrigé',deviation),money('Borne inférieure 95 %',mean-width),money('Borne supérieure 95 %',mean+width)],curve(['Min','Q1','Médiane','Q3','Max'],moneySeries('Distribution empirique',[values[0],quantile(.25),median,quantile(.75),values.at(-1)])));
 }},
 {id:'reconcile',group:'Comptabilité',title:'Rapprocher comptes sociaux, prudentiel et IFRS',summary:'Expliquer l’écart entre trois lectures des actifs, engagements et fonds propres.',method:'Exemple pédagogique avec autres passifs communs. Les comptes sociaux utilisent les montants comptables saisis, Solvabilité II utilise le Best Estimate et la marge de risque saisis, et IFRS illustre une valeur de passif à partir des FCF et de la marge sur services contractuels. Droits, fiscalité différée, réassurance, ajustements de consolidation et classement IFRS 9 sont hors de ce pont.',
 fields:[cash('assets','Actifs comptables (€)',1000000),cash('local','Provisions comptables (€)',760000),cash('s2Change','Écart de valeur des actifs prudentiels (€)',25000,-1e9),cash('be','Best Estimate (€)',740000,-1e9),cash('rm','Marge de risque (€)',25000),cash('ifrsChange','Écart de valeur des actifs IFRS (€)',15000,-1e9),cash('fcf','Flux d’exécution IFRS 17 (€)',735000,-1e9),cash('csm','CSM IFRS 17 (€)',30000),cash('other','Autres passifs communs (€)',35000)],
 run:p=>{
   const labels=['Comptes sociaux','Solvabilité II','IFRS'];
   const assets=[p.assets,p.assets+p.s2Change,p.assets+p.ifrsChange];
   const liabilities=[p.local,p.be+p.rm,p.fcf+p.csm];
   const equity=assets.map((a,i)=>a-liabilities[i]-p.other);
   return result([money('Fonds propres sociaux',equity[0]),money('Fonds propres économiques',equity[1]),money('Capitaux propres IFRS illustratifs',equity[2])],curve(labels,moneySeries('Actifs',assets),moneySeries('Passifs d’assurance',liabilities),moneySeries('Fonds propres',equity)),table(['Rapprochement','Variation d’actif','Variation des engagements','Écart de fonds propres'],labels.slice(1).map((label,i)=>[label,assets[i+1]-assets[0],liabilities[i+1]-liabilities[0],equity[i+1]-equity[0]])));
 }},
 {id:'glm',group:'Data',title:'GLM Poisson · fréquence et backtesting',summary:'Estimer l’effet d’un score avec une exposition variable et vérifier les prédictions.',method:'Le modèle relie log(fréquence) au score avec log(exposition) comme offset. Il utilise toutes les lignes sauf les deux dernières pour l’apprentissage. La MAE sur les deux lignes gardées est comparée à une fréquence constante ; cet échantillon fictif est trop petit pour conclure à une généralisation.',
 fields:[area('portfolio','Score ; exposition ; nombre de sinistres','10;120;8\n20;150;13\n30;160;18\n40;180;24\n50;100;17\n60;110;22\n35;140;17\n55;125;22')],
 run:p=>{
  const input=rows(p.portfolio);
  if(input.length>500)throw Error('Limitez l’échantillon à 500 lignes.');
  const x=poissonFit(input);
  return result([metric('Coefficient par point de score',x.slope),metric('MAE du GLM',x.mae),metric('MAE de la référence',x.baseline)],curve(['Test 1','Test 2'],{name:'Observé',values:x.observed,unit:''},{name:'Prédit',values:x.expected,unit:''}),table(['Jeu de test','Observé','Prédit'],x.observed.map((v,i)=>[i+1,v,x.expected[i]])));
 }}
];
