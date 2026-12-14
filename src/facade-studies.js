// Concept studies are intentionally independent of measured plans and the 3D reconstruction.
const section=document.querySelector('#fachada');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dateLabel=value=>value?new Intl.DateTimeFormat('pt-BR',{dateStyle:'medium',timeZone:'UTC'}).format(new Date(value+'T00:00:00Z')):'';
const safePath=p=>typeof p==='string'&&/^assets\/facade-studies\/[a-z0-9-]+\.webp$/.test(p);
export function validateStudies(data){if(!Array.isArray(data?.items)||!data.items.length)throw new Error('Catálogo vazio');const ids=new Set();for(const i of data.items){if(ids.has(i.id)||!safePath(i.image)||!safePath(i.thumbnail)||!i.title||!i.group)throw new Error('Estudo inválido');ids.add(i.id);}if(!ids.has(data.latest))throw new Error('Estudo recente ausente');return data;}
function evidence(i){return i.earlyWindows?'Estudo ilustrativo anterior: contém interpretações das janelas, não documentação do existente.':'Estudo visual de intenção; detalhes e proporções devem ser conferidos na fotografia original.';}
function card(i){return `<article class="facade-card"><button class="facade-image-button" data-study="${esc(i.id)}" aria-label="Ampliar ${esc(i.title)}"><img src="${i.thumbnail}" width="${i.width}" height="${i.height}" loading="lazy" decoding="async" alt="Simulação da fachada: ${esc(i.title)}"><span aria-hidden="true">Ampliar ↗</span></button><div class="facade-card-meta"><span>${esc(i.id.slice(0,2))} / ${esc(i.group)}${i.date?' · '+esc(dateLabel(i.date)):''}</span>${i.latest?'<span class="facade-badge">Referência principal</span>':''}</div><h3>${esc(i.title)}</h3><p>${esc(i.description)}</p><p class="facade-evidence">${evidence(i)}${i.roofGarden?' Vegetação no rooftop mantida aqui apenas como histórico.':''}</p><a class="facade-file" href="${i.image}" download="aquarius530-${i.id}.webp">Baixar imagem WebP ↓</a></article>`;}
async function init(){
 const res=await fetch('assets/facade-studies/catalog.json?v=facade-r03');if(!res.ok)throw new Error('Falha no catálogo');const data=validateStudies(await res.json()),items=data.items.filter(i=>i.group==='Neoclássico'),byId=new Map(items.map(i=>[i.id,i])),latest=byId.get(data.latest);
 section.querySelector('#facade-feature-image').src=latest.image;
 const grid=section.querySelector('#facade-grid'),count=section.querySelector('#facade-count');
 grid.innerHTML=items.map(card).join('');
 const groups=['Todas',...new Set(items.map(i=>i.group))];section.querySelector('#facade-filters').innerHTML=groups.map((g,n)=>`<button type="button" data-facade-group="${esc(g)}" aria-pressed="${n===0}">${esc(g)}</button>`).join('');
 const buttons=[...section.querySelectorAll('[data-facade-group]')];
 function applyFilter(g){
   for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.facadeGroup===g));
   let visible=0;
   [...grid.children].forEach((el,n)=>{el.hidden=g!=='Todas'&&items[n].group!==g;if(!el.hidden)visible++;});
   count.textContent=g==='Todas'?`${items.length} estudos de fachada`:`${visible} de ${items.length} estudos de fachada`;
 }
 for(const button of buttons)button.addEventListener('click',()=>applyFilter(button.dataset.facadeGroup));
 applyFilter('Neoclássico');
 const dialog=document.querySelector('#facade-dialog'),large=dialog.querySelector('img'),caption=dialog.querySelector('#facade-dialog-caption'),title=dialog.querySelector('#facade-dialog-title'),download=dialog.querySelector('a'),load=dialog.querySelector('[role="status"]');let current=0,opener=null,sequence=items;
 function show(index){current=(index+sequence.length)%sequence.length;const i=sequence[current];title.textContent=`${i.id.slice(0,2)} · ${i.title}`;caption.textContent=i.description+' '+evidence(i);large.alt=`Estudo conceitual da fachada: ${i.title}`;load.textContent='Carregando imagem…';large.src=i.image;download.href=i.image;download.download=`aquarius530-${i.id}.webp`;}
 large.addEventListener('load',()=>load.textContent='');large.addEventListener('error',()=>load.textContent='Não foi possível carregar a imagem. Tente abrir o arquivo abaixo.');
 section.addEventListener('click',e=>{const b=e.target.closest('[data-study]');if(!b)return;const visibleItems=items.filter((_,n)=>!grid.children[n].hidden);sequence=visibleItems.some(i=>i.id===b.dataset.study)?visibleItems:items;const index=sequence.findIndex(i=>i.id===b.dataset.study);if(index<0)return;opener=b;show(index);dialog.showModal();dialog.querySelector('[data-facade-close]').focus();});
 dialog.querySelector('[data-facade-close]').addEventListener('click',()=>dialog.close());dialog.addEventListener('close',()=>opener?.focus());dialog.querySelector('[data-facade-prev]').addEventListener('click',()=>show(current-1));dialog.querySelector('[data-facade-next]').addEventListener('click',()=>show(current+1));dialog.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();show(current+(e.key==='ArrowRight'?1:-1));}});
 const options=items.map(i=>`<option value="${i.id}">${i.id.slice(0,2)} · ${esc(i.title)}</option>`).join('');
 for(const [slot,initial] of [['a',data.compareWith],['b',data.latest]]){const select=section.querySelector(`#facade-compare-${slot}`);select.innerHTML=options;select.value=initial;const img=section.querySelector(`#facade-compare-image-${slot}`),label=section.querySelector(`#facade-compare-label-${slot}`);function update(){const i=byId.get(select.value)??latest;img.src=i.image;img.alt=`Comparação ${slot.toUpperCase()}: ${i.title}`;label.textContent=i.title;}select.addEventListener('change',update);update();}
 section.querySelector('#facade-comparison').hidden=false;
}
if(section)init().catch(()=>{section.querySelector('#facade-count').textContent='Não foi possível carregar a coleção. Recarregue a página para tentar novamente.';});
