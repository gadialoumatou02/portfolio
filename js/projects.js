import {escape as e, get, tag, button, head, options, empty, normalize, illustrations} from './ui.js';
const categories = ['Actuariat','Data Science','Intelligence artificielle','Finance','Développement informatique','Entrepreneuriat','Recherche','Projets associatifs'];
export function card(p, i) {
  const art = p.image ? '<img class="cardart" loading="lazy" src="'+e(p.image)+'" alt="'+e(p.imageAlt || p.title)+'">' : '<canvas class="cardart" data-art="'+i+'" aria-hidden="true"></canvas>';
  return '<article class="card">'+art+'<div class="cardbody"><div class="meta">'+tag(p.category)+'<span class="tag status">'+e(p.status)+'</span></div>'+(p.setting?'<p class="footnote">'+e(p.setting)+'</p>':'')+'<h3>'+e(p.title)+'</h3><p>'+e(p.description)+'</p><p class="footnote">'+e(p.tools)+'</p>'+button('Découvrir le projet','project-detail.html?id='+encodeURIComponent(p.id),true)+'</div></article>';
}
export async function projects(root) {
  const items = await get('projects');
  root.innerHTML = head('Projets','Des outils actuariels aux projets de développement et de transmission.')+'<section class="shell"><div class="filters"><label>Rechercher<input id="query" type="search" placeholder="Projet, sujet ou technologie"></label><label>Catégorie<select id="category">'+options([...categories,...items.map(x=>x.category)],'Toutes les catégories')+'</select></label><label>Statut<select id="status">'+options(['Terminé','En cours','À venir'],'Tous les statuts')+'</select></label></div><p id="count" aria-live="polite"></p><div id="results" class="grid"></div></section>';
  const query=root.querySelector('#query'), category=root.querySelector('#category'), status=root.querySelector('#status'), results=root.querySelector('#results');
  function render() {
    const matching=items.filter(p=>(!category.value||p.category===category.value)&&(!status.value||p.status===status.value)&&normalize([p.title,p.description,p.tools,p.category,p.setting].join(' ')).includes(normalize(query.value.trim())));
    root.querySelector('#count').textContent=matching.length+' projet'+(matching.length===1?'':'s');
    results.innerHTML=matching.map(p=>card(p,items.indexOf(p))).join('') || empty('Aucun projet ne correspond à ces critères.');
    illustrations(results);
  }
  [query,category,status].forEach(field=>field.addEventListener('input',render));
  render();
}
export async function detail(root) {
  const id = new URLSearchParams(location.search).get('id');
  const p = (await get('projects')).find(item=>item.id===id);
  if(!p) {root.innerHTML=head('Projet introuvable')+'<div class="shell">'+button('Voir les projets','projects.html')+'</div>';return;}
  document.title=p.title+' — NDEYE ALSSANE GADJE';
  const sections=[['Contexte','context'],['Problématique','problem'],['Objectifs','objectives'],['Méthodologie','methods'],['Technologies','tools'],['Fonctionnement','architecture'],['Résultats','results'],['Difficultés et enseignements','lessons'],['Perspectives','next']];
  root.innerHTML=head(p.title,p.description)+'<div class="shell detail"><a class="back" href="projects.html">Tous les projets</a><div class="meta">'+tag(p.category)+tag(p.status)+'</div>'+(p.setting?'<p class="muted">'+e(p.setting)+'</p>':'')+sections.map(([title,key])=>'<section class="panel"><h2>'+title+'</h2><p>'+e(p[key]||'À renseigner')+'</p></section>').join('')+'<section class="panel"><h2>Ressources</h2>'+((p.resources||[]).map(r=>button(r.title,r.url,true)).join(' ')||empty('Aucune ressource publique ajoutée.'))+'</section></div>';
}
