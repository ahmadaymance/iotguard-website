(() => {
  const $ = s => document.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const lime = '#d6fa16';
  const paper = '#fafaf8';
  const ash = '#d3d3d0';
  const black = '#080908';
  // Shared isometric projection. Heights are measured up from each board.
  const point = (x,y,z) => [x-y, .55*(x+y)-z];
  function face(points,color) {
    return '<polygon points="'+points.map(p=>point(...p).join(',')).join(' ')+'" fill="'+color+'"/>';
  }
  function box(x,y,z,w,d,h,color=paper,outline=false) {
    const a=x+w,b=y+d,c=z+h;
    return face([[x,b,z],[a,b,z],[a,b,c],[x,b,c]],outline?black:ash)
      +face([[a,b,z],[a,y,z],[a,y,c],[a,b,c]],outline?black:'#b4b5b1')
      +face([[x,y,c],[a,y,c],[a,b,c],[x,b,c]],color);
  }
  const repeat = (n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  function board(wire=false) {
    let drawing=box(-100,-100,0,200,200,9,wire?black:paper,wire);
    for(let i=-80;i<=80;i+=10){
      for(const side of [0,1]){
        const path=[[i,89,10],[i,70,10],[i*.65,54,10],[i*.65,31,10]];
        drawing+='<polyline fill="none" opacity=".48" points="'+path.map(([x,y,z])=>point(side?y:x,side?x:y,z)).join(' ')+'"/>';
      }
    }
    return drawing;
  }
  function chip(wire=false) {
    const fill=wire?black:paper;
    let g=box(-49,-49,10,98,98,9,fill,wire)+box(-38,-38,19,76,76,9,fill,wire);
    for(let j=-32;j<=32;j+=8) {
      g+=box(j,39,18,3,8,3,fill,wire)+box(39,j,18,8,3,3,fill,wire);
    }
    return g+'<text transform="matrix(1 .55 -1 .55 0 -25)" fill="'+(wire?lime:black)+'" stroke="none" text-anchor="middle" font-family="monospace" font-size="17">IoTGuard</text>';
  }
  function rack(x,y,h) {
    return box(x,y,10,29,24,h)+repeat(5,i=>{
      const z=15+i*(h-9)/5;
      return face([[x+3,y+24,z],[x+26,y+24,z],[x+26,y+24,z+5],[x+3,y+24,z+5]],'#454744')
        +repeat(3,j=>box(x+5+j*5,y+24,z+1,3,1,3,j===0?lime:paper));
    })+repeat(6,i=>box(x+29,y+3+i*3,18,1,1,h-16,ash));
  }
  function shield(wire) {
    const shape='M0 -99 L80 -69 V-5 Q80 61 0 105 Q-80 61 -80 -5 V-69Z';
    const id=wire?'mesh':'armor';
    return `<g transform="matrix(1 .5 0 1 -14 0)">
      <defs><clipPath id="${id}"><path d="${shape}"/></clipPath></defs>
      <path d="${shape}" transform="translate(30 -30)" fill="${wire?black:ash}"/>
      <path d="M-80 -69L-50 -99 30 -129 0 -99Z M0 -99L30 -129 110 -99 80 -69Z M80 -69L110 -99V-35 Q110 31 30 75L0 105Q80 61 80 -5Z" fill="${wire?black:ash}"/>
      <path d="${shape}" fill="${wire?black:paper}"/>
      <g clip-path="url(#${id})">
        <path opacity=".22" d="${repeat(22,i=>'M-90 '+(i*10-100)+'h180 M'+(i*10-100)+' -110v220')}"/>
        ${repeat(24,i=>'<rect class="bit" style="--i:'+i+'" x="'+((i*37%15-7)*10)+'" y="'+((i*47%17-8)*10)+'" width="10" height="10" fill="'+lime+'"/>')}
      </g>
      <path d="M-40 -6L-10 24 41 -36" stroke="${wire?lime:black}" stroke-width="10" fill="none"/>
    </g>`;
  }
  const pins=repeat(5,i=>'<path class="pulse" style="--i:'+i+'" d="M'+(i*12-24)+' -50v-140" stroke="'+lime+'" stroke-width="2" stroke-dasharray="7 21"/>');
  $('#wire').innerHTML=`<svg viewBox="-220 -365 440 490" stroke="${lime}" stroke-width=".85" stroke-linejoin="round">${board(true)}${chip(true)}${pins}<g transform="translate(0 -215)"><g class="hovering">${shield(true)}</g></g></svg>`;
  const benefits=all('.benefits button');
  benefits.forEach((btn,i)=>btn.onclick=()=>{
    const open=btn.getAttribute('aria-expanded')==='true';
    benefits.forEach(b=>b.setAttribute('aria-expanded',String(b===btn && !open)));
    const symbol=$('#wire svg');
    if(!reduced.matches) symbol.animate([{transform:'translateY(0)'},{transform:'translateY(-14px)'},{transform:'translateY(0)'}],{duration:540});
    $('#wire').style.setProperty('--speed',[1.6,.55,1.1][i]+'s');
  });

  const racks=repeat(3,row=>repeat(3,col=>rack(col*58-73,row*55-68,60)));
  const processors=repeat(4,i=>box(i%2*84-72,Math.floor(i/2)*84-72,10,60,60,12)+
    repeat(16,j=>box(i%2*84-66+j%4*13,Math.floor(i/2)*84-66+Math.floor(j/4)*13,22,9,9,4,j===i*4?lime:ash)));
  const layers=[board()+racks,board()+processors,board()+chip(),shield(false)];
  $('#stack').innerHTML=`<svg viewBox="-255 -630 510 780" stroke="#171817" stroke-width=".68" stroke-linejoin="round">${layers.map((g,i)=>'<g class="layer" data-level="'+i+'">'+g+(i===3?'':'<path class="indicator" d="M-200 -9L0 101 200 -9V0L0 110 -200 0Z" fill="'+lime+'"/>')+'</g>').join('')}</svg>`;
  const chapters=all('.chapters article'), steps=all('.steps button');

  const levels=all('.layer');
  let active=-1;
  function follow() {
    const center=innerWidth<=720 ? innerHeight*.75 : innerHeight*.5+36;
    const distance=chapters.map(el=>{
      const rect=el.getBoundingClientRect();
      return Math.abs(rect.top+rect.height*(innerWidth<=720 ? .78 : .5)-center);
    });
    const index=distance.indexOf(Math.min(...distance));
    if(index===active)return;
    active=index;
    steps.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===active)));
    chapters.forEach((a,i)=>a.classList.toggle('current',i===active));
    levels.forEach((el,i)=>{
      const lift=[[0,242,312,474],[0,129,332,494],[0,117,197,475]][active][i];
      el.style.transform='translateY(-'+lift+'px)';
      el.classList.toggle('selected',i===active);
    });
  }
  steps.forEach((b,i)=>b.onclick=()=>{
    const rect=chapters[i].getBoundingClientRect();
    window.scrollBy({top:rect.top+rect.height/2-innerHeight/2-36,behavior:reduced.matches?'instant':'smooth'});
  });
  addEventListener('scroll',follow,{passive:true});
  addEventListener('resize',follow);
  follow();

  const panels=all('.lab section');
  const links=all('.demo-nav a');
  function showDemo(hash) {
    const selected=panels.find(p=>'#'+p.id===hash);
    if(!selected)return;
    panels.forEach(p=>p.hidden=p!==selected);
    links.forEach(link=>link.setAttribute('aria-current',String(link.hash===hash)));
  }
  showDemo('#simulator');
  showDemo(location.hash);
  document.addEventListener('click',event=>{
    const link=event.target.closest('a[href^="#"]');
    if(link && !event.ctrlKey && !event.metaKey)showDemo(link.hash);
  },true);
  addEventListener('hashchange',()=>{
    showDemo(location.hash);
    if(links.some(a=>a.hash===location.hash))$(location.hash).scrollIntoView();
  });
  all('.arch-card').forEach(card=>{
    card.tabIndex=0;
    card.setAttribute('role','button');
    card.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();card.click()}};
  });
})();
