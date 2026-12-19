export const seq = n => Array.from({length:n}, (_, i) => i + 1);
export const sum = values => values.reduce((total, x) => total + x, 0);
export const pct = x => x / 100;
export const pv = (flows, rate) => sum(flows.map((x, i) => x / (1 + rate) ** (i + 1)));
export const acc = (capital, payment, rate, years) => {
  const values = [capital];
  for (const i of seq(years)) values.push(values[i - 1] * (1 + rate) + payment);
  return values;
};
export function annuity(rate, mortality, years) {
  return seq(years).map(t => (1 - mortality) ** t / (1 + rate) ** t);
}
export function bond(face, coupon, rate, years) {
  const flows = seq(years).map(t => face * coupon + (t === years ? face : 0));
  const price = pv(flows, rate);
  const duration = pv(flows.map((x, i) => x * (i + 1)), rate) / price;
  const convexity = pv(flows.map((x, i) => x * (i + 1) * (i + 2)), rate) / price / (1 + rate) ** 2;
  return {price, duration, modified:duration / (1 + rate), convexity};
}
export function chainLadder(triangle) {
  const n=triangle.length;
  if(n<2||n>12||triangle.some((row,i)=>row.length!==n-i||row.some((v,j)=>!Number.isFinite(v)||v<0||(j>0&&v<row[j-1])))){
    throw Error('Saisissez 2 à 12 lignes de paiements cumulés croissants, de longueurs n, n−1, …, 1.');
  }
  const factors=seq(n-1).map(j=>{
    const comparable=triangle.filter(row=>row.length>j);
    const previous=sum(comparable.map(row=>row[j-1]));
    if(previous<=0) throw Error('Chaque facteur doit avoir un total antérieur strictement positif.');
    return sum(comparable.map(row=>row[j]))/previous;
  });
  const latest=triangle.map(row=>row.at(-1));
  const ultimate=triangle.map((row,i)=>latest[i]*factors.slice(row.length-1).reduce((a,b)=>a*b,1));
  return {factors,latest,ultimate,reserve:sum(ultimate)-sum(latest)};
}
export function treaty(loss, mode, share, retention, limit) {
  const ceded=mode==='Proportionnelle'?loss*share:Math.min(Math.max(0,loss-retention),limit);
  return {ceded,retained:loss-ceded};
}
export function economicCapital(market, underwriting, counterparty, operational, correlation) {
  const diversified=Math.sqrt(market**2+underwriting**2+counterparty**2+2*correlation*(market*underwriting+market*counterparty+underwriting*counterparty));
  return {diversified,scr:diversified+operational,benefit:market+underwriting+counterparty-diversified};
}
export function ifrsInitial(inflows,outflows,adjustment) {
  const fcf=outflows-inflows+adjustment;
  const csm=Math.max(0,-fcf);
  return {fcf,csm,loss:Math.max(0,fcf),liability:fcf+csm};
}
export function randomGenerator(seed) {
  let state=seed>>>0;
  return ()=>{
    state=(Math.imul(1664525,state)+1013904223)>>>0;
    return (state+.5)/4294967296;
  };
}
export function monteCarlo(meanCount, severity, simulations, seed) {
  const random=randomGenerator(seed);
  const threshold=Math.exp(-meanCount);
  return seq(simulations).map(()=>{
    let count=0, product=random();
    while(product>threshold){count++;product*=random();}
    return sum(seq(count).map(()=>-severity*Math.log(random())));
  }).sort((a,b)=>a-b);
}
export function poissonFit(rows) {
  if(rows.length<4||rows.some(r=>r.length!==3||!r.every(Number.isFinite)||r[1]<=0||!Number.isInteger(r[2])||r[2]<0)) {
    throw Error('Indiquez au moins quatre lignes score, exposition positive, nombre entier de sinistres.');
  }
  const train=rows.slice(0,-2), test=rows.slice(-2);
  if(new Set(train.map(r=>r[0])).size<2||sum(train.map(r=>r[2]))<=0) throw Error('L’apprentissage requiert deux scores distincts et au moins un sinistre.');
  const center=sum(train.map(r=>r[0]))/train.length;
  const scale=Math.max(...train.map(r=>Math.abs(r[0]-center)));
  const feature=x=>(x-center)/scale;
  const rate=sum(train.map(r=>r[2]))/sum(train.map(r=>r[1]));
  let intercept=Math.log(rate), slope=0, converged=false;
  for(let i=0;i<60;i++){
    let g0=0,g1=0,h00=0,h01=0,h11=0;
    for(const [x,exposure,count] of train){
      const f=feature(x),mu=exposure*Math.exp(intercept+slope*f);
      g0+=count-mu; g1+=f*(count-mu);
      h00+=mu; h01+=mu*f; h11+=mu*f*f;
    }
    const det=h00*h11-h01*h01;
    if(!(det>1e-14)) break;
    const a=(h11*g0-h01*g1)/det,b=(h00*g1-h01*g0)/det;
    const step=Math.max(1,Math.abs(a),Math.abs(b));
    intercept+=a/step;slope+=b/step;
    if(Math.max(Math.abs(a),Math.abs(b))<1e-8){converged=true;break;}
  }
  if(!converged) throw Error('L’ajustement ne converge pas pour ces données.');
  const observed=test.map(r=>r[2]);
  const expected=test.map(([x,exposure])=>exposure*Math.exp(intercept+slope*feature(x)));
  if(!expected.every(Number.isFinite)) throw Error('Les scores de test sont trop éloignés de l’échantillon d’apprentissage.');
  return {observed,expected,mae:sum(expected.map((x,i)=>Math.abs(x-observed[i])))/test.length,baseline:sum(test.map((r,i)=>Math.abs(r[1]*rate-observed[i])))/test.length,slope:slope/scale};
}
export function caseStudy(p) {
  const rate=pct(p.rate), stressedRate=rate+p.bp/10000;
  const copay=pct(p.cover), q=pct(p.mortality), lapse=pct(p.lapse);
  const shares=pct(p.equity), cashShare=pct(p.cash), bondShare=1-pct(p.equity+p.cash);
  if(bondShare<0) throw Error('Les parts actions et trésorerie ne peuvent pas dépasser 100 %.');
  const frequency=pct(p.frequency);
  const premium=p.contracts*p.premium;
  const expected=p.contracts*frequency*p.severity*copay;
  const ceded=treaty(expected,'Proportionnelle',pct(p.reinsurance),0,0).ceded;
  const cededPremium=premium*pct(p.reinsurance);
  const costs=p.contracts*p.cost;
  const inflation=pct(p.inflation), receivesPremium=['iard','health','protection'].includes(p.branch);
  const longTerm=['savings','retirement'].includes(p.branch);
  const biometric=['protection','retirement'].includes(p.branch);
  const buildFlows=(exit,death,claimFactor)=>{
    const frequencyFactor=p.branch==='protection'&&q>0?death/q:1;
    return seq(p.years).map(t=>{
      const inForce=((1-exit)*(biometric?1-death:1))**(t-1);
      const benefits=expected*inForce*claimFactor*frequencyFactor*(longTerm?1:(1+inflation)**(t-1));
      const surrenders=longTerm?p.surrenderBase*exit*p.contracts*inForce:0;
      return {t,inForce,outgo:benefits+surrenders,expenses:costs*inForce,income:receivesPremium?premium*inForce:0};
    });
  };
  const flowNet=f=>f.outgo+f.expenses-f.income;
  const flows=buildFlows(lapse,q,1);
  const netFlows=flows.map(flowNet);
  const be=pv(netFlows,rate);
  const shockedClaims=buildFlows(Math.min(.99,lapse*(1+pct(p.lapseShock))),Math.min(.99,q*(1+pct(p.mortalityShock))),1+pct(p.claimShock)).map(flowNet);
  const beStress=pv(shockedClaims,stressedRate);
  const allocation=[p.assets*bondShare,p.assets*shares,p.assets*cashShare];
  const yields=[rate,pct(p.equityReturn),pct(p.cashRate)];
  const financeResult=sum(allocation.map((a,i)=>a*yields[i]));
  const technical=premium-cededPremium-(expected-ceded)-costs-p.reserveChange;
  const own=p.assets-be-p.riskMargin-p.otherLiabilities;
  const bondPriceRatio=bond(100,rate,stressedRate+p.spread/10000,p.duration).price/100;
  const assetsStress=allocation[0]*bondPriceRatio+allocation[1]*(1+pct(p.equityShock))+allocation[2];
  const ownStress=assetsStress-beStress-p.riskMargin-p.otherLiabilities;
  const capital=economicCapital(p.market,p.underwriting,p.counterparty,p.operational,.25);
  const capitalStress=economicCapital(p.market*(1+pct(p.capitalShock)),p.underwriting*(1+pct(p.claimShock)),p.counterparty,p.operational,.25);
  const assetPath=[p.assets],stressPath=[assetsStress], liabilityPath=[be], stressedLiabilityPath=[beStress];
  const portfolioReturn=sum(yields.map((y,i)=>p.assets?allocation[i]*y/p.assets:0));
  for (const [i,f] of flows.entries()){
    assetPath.push(assetPath[i]*(1+portfolioReturn)-netFlows[i]);
    stressPath.push(stressPath[i]*(1+portfolioReturn+p.bp/10000*bondShare)-shockedClaims[i]);
    liabilityPath.push(pv(netFlows.slice(i+1),rate));
    stressedLiabilityPath.push(pv(shockedClaims.slice(i+1),stressedRate));
  }
  return {premium,expected,ceded,costs,technical,financeResult,be,beStress,own,ownStress,capital,capitalStress,
    ratio:capital.scr?own/capital.scr:null,stressRatio:capitalStress.scr?ownStress/capitalStress.scr:null,
    mcrRatio:p.mcr?own/p.mcr:null,liquidityGap:Math.max(0,shockedClaims[0]-allocation[2]),assetsStress,allocation,assetPath,stressPath,liabilityPath,stressedLiabilityPath,flows};
}
