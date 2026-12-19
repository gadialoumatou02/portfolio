export const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
export async function get(name) {
  const response = await fetch('./data/' + name + '.json');
  if (!response.ok) throw new Error(name);
  return response.json();
}
export const tag = text => '<span class="tag">' + escape(text) + '</span>';
export const button = (text, href, secondary = false, extra = '') => '<a class="button' + (secondary ? ' secondary' : '') + '" href="' + escape(href) + '" ' + extra + '>' + escape(text) + '</a>';
export const head = (title, description = '') => '<div class="shell pagehead"><h1>' + escape(title) + '</h1><p>' + escape(description) + '</p></div>';
export const options = (values, first) => '<option value="">' + escape(first) + '</option>' + [...new Set(values)].map(value => '<option>' + escape(value) + '</option>').join('');
export const section = (title, contents) => '<section class="shell section"><h2>' + escape(title) + '</h2>' + contents + '</section>';
export const empty = text => '<p class="muted">' + escape(text) + '</p>';
export const normalize = value => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
export function canvasContext(canvas) {
  const box = canvas.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(box.width * ratio);
  canvas.height = Math.round(box.height * ratio);
  const ctx = canvas.getContext('2d');
  ctx.scale(ratio, ratio);
  return [ctx, box.width, box.height];
}
export function illustrations(root) {
  function draw(canvas) {
    const [ctx,w,h] = canvasContext(canvas);
    const kind = Number(canvas.dataset.art);
    ctx.strokeStyle = '#859dc83b';
    ctx.lineWidth = 1;
    for(let x=14;x<w;x+=26){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}
    for(let y=14;y<h;y+=26){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
    const colors = ['#7aa7ff','#f0c972','#68d7cb'];
    if(kind===1||kind===4) {
      for(let i=0;i<11;i++){
        const value = h*(.19 + ((i*11+kind*3)%17)*.025);
        ctx.fillStyle = colors[i%3];
        ctx.globalAlpha=.55+i*.035;
        ctx.fillRect(w*(.10+i*.075),h*.84-value,w*.043,value);
      }
    } else {
      colors.forEach((color, line)=>{
        ctx.globalAlpha=1-line*.25;
        ctx.strokeStyle=color;
        ctx.lineWidth=2;
        ctx.beginPath();
        for(let i=0;i<12;i++){
          const x=w*(.04+i*.084);
          const y=h*(.82-i*.039-line*.135 + Math.sin(i*1.52+line+kind)*.10);
          i ? ctx.lineTo(x,y) : ctx.moveTo(x,y);
        }
        ctx.stroke();
        for(let i=1;i<12;i+=2){
          ctx.beginPath();
          ctx.fillStyle=color;
          ctx.arc(w*(.04+i*.084),h*(.82-i*.039-line*.135 + Math.sin(i*1.52+line+kind)*.10),3,0,Math.PI*2);
          ctx.fill();
        }
      });
    }
  }
  root.querySelectorAll('canvas[data-art]').forEach(canvas => {
    const observer = new ResizeObserver(() => {
      if (!canvas.isConnected) { observer.disconnect(); return; }
      draw(canvas);
    });
    observer.observe(canvas);
  });
}
