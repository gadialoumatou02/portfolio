import {escape as e,get,head,section,button,tag,empty,illustrations} from './ui.js';
import {card,projects,detail} from './projects.js';
import {associations} from './associations.js';
import {media} from './media.js';
import {lab} from './insurance-lab.js';

const root=document.querySelector('main');
const footer=document.querySelector('body > footer');
function reserveFooterSpace(){
  document.documentElement.style.setProperty('--footer-height',Math.ceil(footer.getBoundingClientRect().height)+'px');
}
reserveFooterSpace();
new ResizeObserver(reserveFooterSpace).observe(footer);
const theme=document.querySelector('#theme');
const menu=document.querySelector('#menu');
const nav=document.querySelector('#nav');
function themeLabel(){
  const dark=document.documentElement.dataset.theme==='dark';
  theme.setAttribute('aria-label',dark?'Activer le mode clair':'Activer le mode sombre');
  theme.textContent=dark?'☀':'◐';
}
themeLabel();
theme.addEventListener('click',()=>{
  const value=document.documentElement.dataset.theme==='dark'?'light':'dark';
  document.documentElement.dataset.theme=value;
  try { localStorage.setItem('theme',value); } catch {}
  themeLabel();
});
function menuState(open){
  nav.classList.toggle('open',open);
  menu.setAttribute('aria-expanded',String(open));
  menu.setAttribute('aria-label',open?'Fermer le menu':'Ouvrir le menu');
}
menu.addEventListener('click',()=>menuState(!nav.classList.contains('open')));
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&nav.classList.contains('open')){menuState(false);menu.focus();}
});
async function home(){
  const [p,items,publications]=await Promise.all([get('profile'),get('projects'),get('publications')]);
  const art=p.photo?'<img src="'+e(p.photo)+'" alt="Portrait de '+e(p.name)+'">':'<canvas data-art="9" aria-hidden="true"></canvas>';
  root.innerHTML='<section class="hero"><div class="shell heroinner"><div><p class="intro">'+e(p.intro)+'</p><div class="buttons">'+button('Découvrir mes projets','projects.html')+button('Consulter mes CV','media.html',true)+button('Me contacter','contact.html',true)+'</div></div><div class="heroart">'+art+'</div></div></section><div class="domainband"><div class="shell domains">'+[['◫','Modélisation actuarielle'],['∿','Analyse et data science'],['◇','Finance et gestion des risques'],['⌘','Développement et automatisation']].map(([icon,title])=>'<div class="domain"><b aria-hidden="true">'+icon+'</b>'+title+'</div>').join('')+'</div></div><section class="shell section"><div class="sectionhead"><h2>Projets sélectionnés</h2><a href="projects.html">Voir tous les projets</a></div><div class="grid">'+items.slice(0,3).map(card).join('')+'</div></section><section class="shell"><div class="strip"><div><h2>Insurance Lab</h2><p>Suivez un portefeuille d’assurance, de la tarification à la solvabilité, et comparez des scénarios de risque.</p></div>'+button('Ouvrir le laboratoire','insurance-lab.html')+'</div></section>'+section('Dernières publications',publications.slice(0,3).map(p=>'<article class="panel"><h3>'+e(p.title)+'</h3><p>'+e(p.description)+'</p>'+(p.url?button('Consulter',p.url,true):'')+'</article>').join('')||empty('Les publications seront accessibles ici dès leur mise en ligne.'));
  illustrations(root);
}
async function about(){
  const [p,exp,skills]=await Promise.all([get('profile'),get('experiences'),get('skills')]);
  const objectives=p.objectives.map(([title,text])=>'<article class="panel"><h3>'+e(title)+'</h3><p>'+e(text)+'</p></article>').join('');
  const softSkills=p.softSkills.map(({title,description,items})=>'<article class="panel"><h3>'+e(title)+'</h3><p>'+e(description)+'</p><div class="tags">'+items.map(tag).join('')+'</div></article>').join('');
  const education=p.education.map(([period,title,where])=>'<article class="panel"><span class="eyebrow">'+e(period)+'</span><h3>'+e(title)+'</h3>'+(where?'<p>'+e(where)+'</p>':'')+'</article>').join('');
  const experiences=exp.map(x=>'<article class="panel"><span class="eyebrow">'+e(x.period)+'</span><h3>'+e(x.title)+'</h3><p>'+e(x.company)+'</p><ul>'+x.missions.map(m=>'<li>'+e(m)+'</li>').join('')+'</ul><p><strong>Compétences</strong> · '+e(x.skills)+'</p><p><strong>Outils</strong> · '+e(x.tools)+'</p><p><strong>Réalisations</strong> · '+e(x.result)+'</p></article>').join('');
  root.innerHTML=head('À propos',p.aboutIntro)+section('Objectifs professionnels','<div class="twocol">'+objectives+'</div>')+'<div class="shell twocol"><section><h2>Formation</h2><div class="timeline">'+education+'</div></section><section><h2>Expériences professionnelles</h2><div class="timeline">'+experiences+'</div></section></div>'+section('Compétences','<div class="grid">'+skills.map(s=>'<article class="panel"><h3>'+e(s.title)+'</h3><div class="tags">'+s.items.map(tag).join('')+'</div></article>').join('')+'</div>') + section('Soft skills','<div class="grid">'+softSkills+'</div>');
}
async function contact(){
  const p=await get('profile');
  const gmail='https://mail.google.com/mail/?view=cm&fs=1&to='+encodeURIComponent(p.email);
  root.innerHTML=head('Contact','Échanger sur un poste, un projet ou une collaboration.')+'<div class="shell twocol"><section class="panel"><h2>Mes coordonnées</h2><p><a class="contactlink" id="email-address" href="mailto:'+e(p.email)+'">'+e(p.email)+'</a></p><p><a href="'+e(p.linkedin)+'">LinkedIn</a></p>'+(p.github?'<p><a href="'+e(p.github)+'">GitHub</a></p>':empty('Profil GitHub à renseigner.'))+'<div class="buttons">'+button('Écrire dans Gmail',gmail,false,'target="_blank" rel="noopener noreferrer"')+button('Ouvrir mon application mail','mailto:'+p.email,true)+'<button class="button secondary" id="copy-email" type="button">Copier l’adresse</button></div><p class="footnote" id="copy-status" role="status"></p>'+'</section><section class="panel"><h2>Domaines d’intérêt</h2><ul><li>Modélisation actuarielle et solvabilité</li><li>Data science et analyse prédictive</li><li>Finance, assurance et gestion des risques</li><li>Automatisation et développement de solutions</li></ul></section></div>';
  root.querySelector('#copy-email').addEventListener('click',async ()=>{
    const status=root.querySelector('#copy-status');
    try{
      await navigator.clipboard.writeText(p.email);
      status.textContent='Adresse e-mail copiée.';
    }catch{
      const address=root.querySelector('#email-address');
      address.focus();
      const range=document.createRange();
      range.selectNodeContents(address);
      const selection=window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent='Adresse sélectionnée. Utilisez Ctrl+C ou Commande+C pour la copier.';
    }
  });
}
const pages={index:home,about,projects,'project-detail':detail,associations,media,contact,'insurance-lab':lab};
const render=pages[document.body.dataset.page];
if(render) render(root).catch(error=>{
  console.error(error);
  root.innerHTML=head('Impossible de charger la page','Actualisez la page pour réessayer.')+'<div class="shell">'+button('Retour à l’accueil','index.html')+'</div>';
});
