(() => {
  const $ = s => document.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  const reduced = window.siteMotion;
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
        const points=path.map(([x,y,z])=>point(side?y:x,side?x:y,z)).join(' ');
        drawing+='<polyline fill="none" opacity=".48" points="'+points+'"/>';
        if(i%30===0) drawing+='<polyline class="trace" style="--i:'+(i/30+side*3)+'" pathLength="100" points="'+points+'"/>';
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
        +repeat(3,j=>box(x+5+j*5,y+24,z+1,3,1,3,j===0?lime:paper))
        +'<circle class="led" style="--i:'+(i+x+y)%11+'" cx="'+(x-y-1)+'" cy="'+(.55*(x+y+47)-z-2)+'" r="1.7" fill="'+lime+'" stroke="none"/>';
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
      <path class="check" pathLength="100" d="M-40 -6L-10 24 41 -36" stroke="${wire?lime:black}" stroke-width="10" fill="none"/>
    </g>`;
  }
  const pins=repeat(5,i=>'<path class="pulse" style="--i:'+i+'" d="M'+(i*12-24)+' -50v-140" stroke="'+lime+'" stroke-width="2" stroke-dasharray="7 21"/>');
  const scanner = '<g transform="matrix(.91 .4 0 1 0 0)"><circle r="107" fill="black"/>'+
    repeat(4,i=>'<circle r="'+(22+i*28)+'" fill="none"/>')+
    repeat(48,i=>'<path d="M0 -99v6" transform="rotate('+i*7.5+')"/>')+
    '<path d="M-105 0H105M0 -105V105" opacity=".55"/><g class="sweep">'+
    repeat(36,i=>'<path d="M0 0V-104A104 104 0 0 0 -5.5 -103.85Z" transform="rotate('+(-3*i)+')" fill="'+lime+'" opacity="'+(.45*(1-i/36)**2)+'" stroke="none"/>')+
    '<path d="M0 0V-104" stroke-width="2.6"/><circle cy="-104" r="3" fill="'+lime+'"/></g>'+
    [[18,62],[79,78],[126,40],[181,88],[227,55],[278,31],[316,79]].map(([angle,r])=>{
      // Match each echo to the beam's bearing on its four-second sweep.
      const a=angle*Math.PI/180;
      return '<g transform="translate('+r*Math.sin(a)+' '+(-r*Math.cos(a))+')" style="--delay:'+((angle/360-1)*4)+'s">'+
        '<circle class="echo" fill="none" r="6"/><rect class="target" x="-4" y="-4" width="8" height="8" fill="'+lime+'"/></g>';
    }).join('')+'</g>';
  const fleet = repeat(3,i=>{
    const x=[0,-105,105][i],y=[-55,48,48][i];
    return '<path class="pulse" stroke-dasharray="5 5" d="M0 18L'+x+' '+y+'"/><g transform="translate('+x+' '+y+') scale(.47)">'+
      box(-60,-60,0,120,120,19,black,true)+repeat(3,j=>box(-43,-43,19+j*31,86,86,27,black,true)+repeat(5,k=>box(k*13-34,43,27+j*31,7,1,6,lime,true)))+'</g>';
  });
  const icons=[scanner,shield(true),fleet];
  $('#wire').innerHTML=`<svg viewBox="-220 -365 440 490" stroke="${lime}" stroke-width=".85" stroke-linejoin="round">${board(true)}${chip(true)}${pins}<g transform="translate(0 -215)"><g class="hovering">${icons.map((icon,i)=>`<g class="symbol" data-on="${i===0}">${icon}</g>`).join("")}</g></g></svg>`;
  const benefits=all('.benefits button');
  function cycle(root,items,show,interval){
    let current=0,timer,inside=false,hover=false,focused=false;
    function schedule(){
      clearTimeout(timer);
      if(inside && !hover && !focused && !document.hidden && !reduced.matches){
        timer=setTimeout(()=>choose((current+1)%items.length),interval);
      }
    }
    function choose(i){
      current=i;
      show(i);
      schedule();
    }
    items.forEach((item,i)=>{
      item.addEventListener('pointermove',e=>{
        if(e.pointerType!=='mouse' || hover && current===i)return;
        hover=true;
        choose(i);
      });
      item.addEventListener('pointerleave',()=>{hover=false;schedule()});
      item.addEventListener('focusin',e=>{
        if(e.target.matches(':focus-visible')){focused=true;choose(i)}
      });
      item.addEventListener('focusout',()=>{focused=false;schedule()});
      item.addEventListener('click',e=>{if(e.isTrusted)choose(i)});
    });
    const reading=root.querySelector('.decision') || root.parentElement.querySelector(':scope > .chapters');
    if(reading){
      reading.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hover=true;schedule()}});
      reading.addEventListener('pointerleave',()=>{hover=false;schedule()});
      reading.addEventListener('focusin',()=>{focused=true;schedule()});
      reading.addEventListener('focusout',()=>{focused=false;schedule()});
    }
    new IntersectionObserver(([entry])=>{inside=entry.isIntersecting;schedule()} ).observe(root);
    document.addEventListener('visibilitychange',schedule);
    reduced.addEventListener('change',schedule);
    choose(0);
  }
  cycle($('#features'),all('.benefits article'),i=>{
    benefits.forEach((b,j)=>b.setAttribute('aria-expanded',String(i===j)));
    all('.symbol').forEach((el,j)=>el.dataset.on=String(i===j));
    $('#wire').style.setProperty('--speed',[1.6,.55,1.1][i]+'s');
  },5800);

  const racks=repeat(3,row=>repeat(3,col=>rack(col*58-73,row*55-68,60)));
  const processors=repeat(4,i=>box(i%2*84-72,Math.floor(i/2)*84-72,10,60,60,12)+
    repeat(16,j=>box(i%2*84-66+j%4*13,Math.floor(i/2)*84-66+Math.floor(j/4)*13,22,9,9,4,j===i*4?lime:ash)));
  function linksAbove(level){
    const starts=level===2 ? [[-24,-49],[0,-62],[24,-49]] :
      [[-166,-9],[-148,-3],[148,-3],[166,-9]];
    return starts.map(([x,y],i)=>{
      const d='M'+x+' '+y+'V0';
      return '<g class="bus" style="--i:'+(i+3*level)+'"><path d="'+d+'" opacity=".34"/><path class="packet" d="'+d+'"/><circle cx="'+x+'" cy="'+y+'" r="3" fill="'+lime+'"/></g>';
    }).join('');
  }
  const layers=[board()+racks,board()+processors,board()+chip(),shield(false)].map((g,i)=>
    '<g class="drift" style="--level:'+i+'">'+g+(i<3?linksAbove(i):'')+'</g>');
  $('#stack').innerHTML=`<svg viewBox="-255 -630 510 780" stroke="#171817" stroke-width=".68" stroke-linejoin="round">${layers.map((g,i)=>'<g class="layer" data-level="'+i+'">'+g+(i===3?'':'<path class="indicator" d="M-200 -9L0 101 200 -9V0L0 110 -200 0Z" fill="'+lime+'"/>')+'</g>').join('')}</svg>`;
  const chapters=all('.chapters article'), steps=all('.steps button');

  const levels=all('.layer');
  const buses=levels.map(el=>[...el.querySelectorAll('.bus path')]);
  levels.forEach(el=>{
    const edge=el.querySelector('.indicator');
    if(edge)el.querySelector('.drift').append(edge);
  });
  const poses=[[0,233,314,492],[0,124,310,494],[0,115,188,467]];
  let active=-1, pending=false, position, lastTime=0;
  function paint(now) {
    pending=false;

    const target=selectedLayer;
    const dt=Math.min(60,now-lastTime);
    lastTime=now;
    if(position===undefined || reduced.matches || Math.abs(target-position)<.0005){
      position=target;
    }else{
      position+=(target-position)*(1-Math.exp(-dt/88));
      follow();
    }
    const progress=position;
    const index=Math.round(progress);
    if(index!==active){
      active=index;
      steps.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===active)));
      chapters.forEach((a,i)=>a.classList.toggle('current',i===active));
      levels.forEach((el,i)=>el.classList.toggle('selected',i===active));
    }
    const from=Math.min(1,Math.floor(progress));
    const fraction=progress-from;
    const heights=levels.map((el,i)=>{
      const t=Math.max(0,Math.min(1,(fraction-.05*i)/.85));
      const eased=t*t*(3-2*t);
      const lift=reduced.matches?poses[index][i]:poses[from][i]+(poses[from+1][i]-poses[from][i])*eased;
      el.style.transform='translateY(-'+lift+'px)';
      return lift;
    });
    buses.forEach((paths,i)=>{
      const gap=heights[i+1]-heights[i];
      paths.forEach(path=>{
        const [x,y]=path.getAttribute('d').slice(1).split('V')[0].split(' ');
        const end=i===2 ? 77-gap : 56-Math.abs(Number(x))*.55-gap;
        path.setAttribute('d','M'+x+' '+y+'V'+end);
      });
    });
  }
  function follow(){
    if(!pending){pending=true;requestAnimationFrame(paint)}
  }
  reduced.addEventListener('change',follow);
  let selectedLayer=0;
  cycle($('.pinned'),steps,i=>{
    selectedLayer=i;
    follow();
  },6500);
  follow();

  const runs=all('.runs button');
  const outcomes=['Flood blocked','Botnet blocked','Scan filtered','Traffic allowed'];
  const art=$('#flowArt');
  const routes=repeat(9,i=>{
    const y=42+i*31;
    const path='M-5 '+y+' H110 Q150 '+y+' 180 '+(y*.48+86)+' L280 '+(145+i*5);
    const exit='M320 '+(145+i*5)+' Q420 '+(145+i*5)+' 465 '+y+' H600';
    return '<g style="--i:'+i+'"><path d="'+path+'"/><path class="incoming" d="'+path+'"/><path d="'+exit+'"/><path class="outgoing" d="'+exit+'"/></g>';
  });
  art.innerHTML=routes+'<g transform="translate(300 173) scale(.78)" stroke="#d3f312">'+shield(true).replaceAll('mesh','flowMesh')+'</g>';
  const decision=$('.decision');
  all('.decision details').forEach(row=>{
    function expand(){
      all('.decision details').forEach(d=>d.open=d===row);
    }
    row.onpointerenter=e=>{if(e.pointerType==='mouse')expand()};
    row.querySelector('summary').onclick=e=>{e.preventDefault();expand()};
  });
  document.addEventListener('DOMContentLoaded',()=>cycle($('#simulator'),runs,i=>{
    runs.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
    runs[i].dispatchEvent(new Event('click'));
    art.dataset.pattern=runs[i].dataset.scenario;
    $('#decisionTitle').textContent=outcomes[i];
    if(!reduced.matches)decision.animate([{opacity:.3,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:460});
  },7200));

  const visibility=new IntersectionObserver(entries=>{
    for(const entry of entries)entry.target.classList.toggle('resting',!entry.isIntersecting);
  });
  visibility.observe($('#wire'));
  visibility.observe($('#stack'));
  const panels=all('.lab section');
  const links=all('.demo-nav a');
  function showDemo(hash) {
    const selected=panels.find(p=>'#'+p.id===hash);
    if(!selected)return;
    const changed=selected.hidden;
    panels.forEach(p=>p.hidden=p!==selected);
    if(changed && !reduced.matches)selected.animate([{opacity:0,transform:'translateY(15px)'},{opacity:1,transform:'none'}],{duration:480,easing:'cubic-bezier(.2,.7,.3,1)'});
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
