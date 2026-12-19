import {escape as e,get,head,tag,button,empty} from './ui.js';
import {video} from './media.js';
export async function associations(root){
  const entries=await get('associations');
  const cards=entries.map(a=>'<article class="panel">'+tag(a.category)+'<h2>'+e(a.title)+'</h2><p>'+e(a.description)+'</p><details><summary>Voir ma contribution</summary><dl>'+[['Rôle','role'],['Objectifs','objectives'],['Actions','actions'],['Compétences','skills'],['Résultats','results'],['Perspectives','next']].filter(([,key])=>a[key]).map(([title,key])=>'<dt><strong>'+title+'</strong></dt><dd>'+e(a[key])+'</dd>').join('')+'</dl>'+a.images.map(i=>'<img loading="lazy" src="'+e(i.url)+'" alt="'+e(i.alt)+'">').join('')+a.videos.map(video).join('')+a.documents.map(doc=>button(doc.title,doc.url,true)).join('')+'</details></article>');
  const columns=[0,1].map(column=>'<div class="contribution-column">'+cards.filter((_,index)=>index%2===column).join('')+'</div>').join('');
  root.innerHTML=head('Engagement associatif','Mes contributions à la gouvernance, à la transformation numérique et à la transmission des connaissances.')+'<div class="shell twocol contribution-grid">'+columns+'</div>';
}
