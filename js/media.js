import {escape as e,get,head,section,button,empty,options,tag} from './ui.js';
export function video(v){
  if(!v.url) return empty('Vidéo à ajouter');
  if(!/^https?:/i.test(v.url)) return '<video class="mediafile" controls preload="none" src="'+e(v.url)+'"'+(v.thumbnail?' poster="'+e(v.thumbnail)+'"':'')+'>'+(v.captions?'<track kind="captions" src="'+e(v.captions)+'" srclang="fr" label="Français">':'')+'</video>';
  const u=new URL(v.url);
  let src='';
  if(['youtube.com','www.youtube.com','youtu.be'].includes(u.hostname)){
    const id=u.searchParams.get('v')||u.pathname.split('/').pop();
    if(/^[\w-]{11}$/.test(id))src='https://www.youtube-nocookie.com/embed/'+id;
  }
  if(['vimeo.com','www.vimeo.com','player.vimeo.com'].includes(u.hostname)){
    const id=u.pathname.split('/').filter(Boolean).pop();
    if(/^\d+$/.test(id))src='https://player.vimeo.com/video/'+id;
  }
  if(!src) return empty('Lien vidéo à vérifier');
  return '<iframe class="mediafile" title="'+e(v.title)+'" loading="lazy" src="'+e(src)+'" allowfullscreen></iframe>';
}
export async function media(root){
  const [m,publications]=await Promise.all([get('media'),get('publications')]);
  const cvs=m.cvs.map(c=>'<article class="panel"><h3>'+e(c.title)+'</h3><p>'+e(c.description)+'</p>'+(c.updated?'<p class="footnote">Mis à jour le '+e(c.updated)+'</p>':'<p class="footnote">Date de mise à jour à renseigner</p>')+(c.url?'<details><summary>Consulter le PDF</summary><object class="pdf" type="application/pdf" data="'+e(c.url)+'" aria-label="'+e(c.title)+'"><p>Vous pouvez télécharger le PDF ci-dessous.</p></object></details><div class="buttons">'+button('Télécharger le PDF',c.url,true,'download')+'</div>':empty('PDF à ajouter'))+'</article>').join('');
  const videos=m.videos.map(v=>'<article class="panel"><h3>'+e(v.title)+'</h3><p>'+e(v.description)+'</p>'+(v.duration?tag(v.duration):'')+(v.thumbnail&&/^https?:/i.test(v.url)?'<img loading="lazy" src="'+e(v.thumbnail)+'" alt="Miniature de '+e(v.title)+'">':'')+video(v)+(v.transcript?'<details><summary>Transcription</summary><p>'+e(v.transcript)+'</p></details>':'')+'</article>').join('');
  root.innerHTML=head('CV & Médias','Mes CV, présentations vidéo et travaux à consulter')+section('Mes CV','<div class="twocol">'+cvs+'</div>')+section('Mes CV vidéo','<div class="twocol">'+videos+'</div>')+section('Publications et travaux','<div id="publications"><div class="filters"><label>Thème<select id="topic">'+options(publications.map(p=>p.topic),'Tous les thèmes')+'</select></label><label>Type<select id="type">'+options(publications.map(p=>p.type),'Tous les types')+'</select></label></div><div id="publication-results" aria-live="polite"></div></div>');
  const topic=root.querySelector('#topic'),type=root.querySelector('#type');
  function render(){
    const items=publications.filter(p=>(!topic.value||p.topic===topic.value)&&(!type.value||p.type===type.value));
    root.querySelector('#publication-results').innerHTML=items.map(p=>'<article class="panel"><h3>'+e(p.title)+'</h3><p>'+e(p.description)+'</p>'+tag(p.topic)+' '+tag(p.type)+(p.url?'<div class="buttons">'+button('Consulter',p.url,true)+'</div>':'')+'</article>').join('')||empty(publications.length?'Aucun résultat pour ces filtres':'Aucune publication ajoutée');
  }
  [topic,type].forEach(field=>field.addEventListener('change',render));render();
}
