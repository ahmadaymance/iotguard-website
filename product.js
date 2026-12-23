(() => {
  const $ = s => document.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  const reduced = window.siteMotion;
  const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
  const paper = '#f4f8ff';
  const ash = '#c6d7e9';
  const black = '#060d1b';
  // Shared isometric projection. Heights are measured up from each board.
  const point = (x,y,z) => [x-y, .55*(x+y)-z];
  function face(points,color) {
    return '<polygon points="'+points.map(p=>point(...p).join(',')).join(' ')+'" fill="'+color+'"/>';
  }
  function box(x,y,z,w,d,h,color=paper,outline=false) {
    const a=x+w,b=y+d,c=z+h;
    return face([[x,b,z],[a,b,z],[a,b,c],[x,b,c]],outline?black:ash)
      +face([[a,b,z],[a,y,z],[a,y,c],[a,b,c]],outline?black:'#93aac3')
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
    return g+'<text transform="matrix(1 .55 -1 .55 0 -25)" fill="'+(wire?accent:black)+'" stroke="none" text-anchor="middle" font-family="monospace" font-size="17">IoTGuard</text>';
  }
  function rack(x,y,h) {
    return box(x,y,10,29,24,h)+repeat(5,i=>{
      const z=15+i*(h-9)/5;
      return face([[x+3,y+24,z],[x+26,y+24,z],[x+26,y+24,z+5],[x+3,y+24,z+5]],'#454744')
        +repeat(3,j=>box(x+5+j*5,y+24,z+1,3,1,3,j===0?accent:paper))
        +'<circle class="led" style="--i:'+(i+x+y)%11+'" cx="'+(x-y-1)+'" cy="'+(.55*(x+y+47)-z-2)+'" r="1.7" fill="'+accent+'" stroke="none"/>';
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
        ${repeat(24,i=>'<rect class="bit" style="--i:'+i+'" x="'+((i*37%15-7)*10)+'" y="'+((i*47%17-8)*10)+'" width="10" height="10" fill="'+accent+'"/>')}
      </g>
      <path class="check" pathLength="100" d="M-40 -6L-10 24 41 -36" stroke="${wire?accent:black}" stroke-width="10" fill="none"/>
    </g>`;
  }
  const pins=repeat(5,i=>'<path class="pulse" style="--i:'+i+'" d="M'+(i*12-24)+' -50v-140" stroke="'+accent+'" stroke-width="2" stroke-dasharray="7 21"/>');
  const scanner = '<g transform="matrix(.91 .4 0 1 0 0)"><circle r="107" fill="black"/>'+
    repeat(4,i=>'<circle r="'+(22+i*28)+'" fill="none"/>')+
    repeat(48,i=>'<path d="M0 -99v6" transform="rotate('+i*7.5+')"/>')+
    '<path d="M-105 0H105M0 -105V105" opacity=".55"/><g class="sweep">'+
    repeat(36,i=>'<path d="M0 0V-104A104 104 0 0 0 -5.5 -103.85Z" transform="rotate('+(-3*i)+')" fill="'+accent+'" opacity="'+(.45*(1-i/36)**2)+'" stroke="none"/>')+
    '<path d="M0 0V-104" stroke-width="2.6"/><circle cy="-104" r="3" fill="'+accent+'"/></g>'+
    [[18,62],[79,78],[126,40],[181,88],[227,55],[278,31],[316,79]].map(([angle,r])=>{
      // Match each echo to the beam's bearing on its four-second sweep.
      const a=angle*Math.PI/180;
      return '<g transform="translate('+r*Math.sin(a)+' '+(-r*Math.cos(a))+')" style="--delay:'+((angle/360-1)*4)+'s">'+
        '<circle class="echo" fill="none" r="6"/><rect class="target" x="-4" y="-4" width="8" height="8" fill="'+accent+'"/></g>';
    }).join('')+'</g>';
  const fleet = repeat(3,i=>{
    const x=[0,-105,105][i],y=[-55,48,48][i];
    return '<path class="pulse" stroke-dasharray="5 5" d="M0 18L'+x+' '+y+'"/><g transform="translate('+x+' '+y+') scale(.47)">'+
      box(-60,-60,0,120,120,19,black,true)+repeat(3,j=>box(-43,-43,19+j*31,86,86,27,black,true)+repeat(5,k=>box(k*13-34,43,27+j*31,7,1,6,accent,true)))+'</g>';
  });
  const icons=[scanner,shield(true),fleet];
  $('#wire').innerHTML=`<svg viewBox="-220 -365 440 490" stroke="${accent}" stroke-width=".85" stroke-linejoin="round">${board(true)}${chip(true)}${pins}<g transform="translate(0 -215)"><g class="hovering">${icons.map((icon,i)=>`<g class="symbol" data-on="${i===0}">${icon}</g>`).join("")}</g></g></svg>`;
  const benefits=all('.benefits button');
  function choices(items,show){
    items.forEach((item,i)=>item.addEventListener('click',e=>{if(e.isTrusted)show(i)}));
    show(0);
  }
  choices(all('.benefits article'),i=>{
    benefits.forEach((b,j)=>b.setAttribute('aria-expanded',String(i===j)));
    all('.symbol').forEach((el,j)=>el.dataset.on=String(i===j));
    $('#wire').style.setProperty('--speed',[1.6,.55,1.1][i]+'s');
  });

  const racks=repeat(3,row=>repeat(3,col=>rack(col*58-73,row*55-68,60)));
  const processors=repeat(4,i=>box(i%2*84-72,Math.floor(i/2)*84-72,10,60,60,12)+
    repeat(16,j=>box(i%2*84-66+j%4*13,Math.floor(i/2)*84-66+Math.floor(j/4)*13,22,9,9,4,j===i*4?accent:ash)));
  function linksAbove(level){
    const starts=level===2 ? [[-24,-49],[0,-62],[24,-49]] :
      [[-166,-9],[-148,-3],[148,-3],[166,-9]];
    return starts.map(([x,y],i)=>{
      const d='M'+x+' '+y+'V0';
      return '<g class="bus" style="--i:'+(i+3*level)+'"><path d="'+d+'" opacity=".34"/><path class="packet" d="'+d+'"/><circle cx="'+x+'" cy="'+y+'" r="3" fill="'+accent+'"/></g>';
    }).join('');
  }
  const layers=[board()+racks,board()+processors,board()+chip(),shield(false)].map((g,i)=>
    '<g class="drift" style="--level:'+i+'">'+g+(i<3?linksAbove(i):'')+'</g>');
  $('#stack').innerHTML=`<svg viewBox="-255 -630 510 780" stroke="#171817" stroke-width=".68" stroke-linejoin="round">${layers.map((g,i)=>'<g class="layer" data-level="'+i+'">'+g+(i===3?'':'<path class="indicator" d="M-200 -9L0 101 200 -9V0L0 110 -200 0Z" fill="'+accent+'"/><path class="wave" d="M-200 -9L0 -119 200 -9 0 101Z" fill="none" stroke="'+accent+'"/>')+'</g>').join('')}</svg>`;
  const chapters=all('.chapters article'), steps=all('.steps button');

  const levels=all('.layer');
  const buses=levels.map(el=>[...el.querySelectorAll('.bus path')]);
  levels.forEach(el=>{
    const edge=el.querySelector('.indicator');
    if(edge)el.querySelector('.drift').append(edge);
  });
  const poses=[[0,233,314,492],[0,124,310,494],[0,115,188,467]];
  // Interpolate from the displayed pose, including when a click interrupts a move.
  let heights=[...poses[0]], origin=heights, started, frame, selected=0;
  // Camera shots over the pinned scroll: position, zoom, height in focus, how far open.
  const shots=[[0,.86,-130,0],[.15,1,-240,1],[.26,1.42,-40,1],[.4,1.42,-40,1],[.5,1.45,-130,1],
    [.66,1.45,-130,1],[.76,1.25,-300,1],[.88,1.25,-300,1],[1,1.05,-140,0]];
  const closed=[0,88,132,262], story=$('.story'), pinned=$('.pinned'), model=$('#stack'), giant=$('.giant'), words=all('.giant span');
  let open=1;
  const travel=()=>story.offsetHeight-pinned.offsetHeight;
  function film(){
    if(reduced.matches){
      open=1;
      model.style.transform='';
      pose();
      return;
    }
    const box=story.getBoundingClientRect();
    if(box.bottom<0 || box.top>innerHeight)return;
    const at=Math.max(0,Math.min(1,-box.top/travel()));
    const next=Math.max(1,shots.findIndex(shot=>shot[0]>=at));
    const [from,to]=[shots[next-1],shots[next]];
    const t=(at-from[0])/(to[0]-from[0]), ease=t*t*(3-2*t);
    const [,zoom,focus,opened]=from.map((v,i)=>v+(to[i]-v)*ease);
    const small=innerWidth<=720, scale=small?1+(zoom-1)*.4:zoom;
    open=opened;
    model.style.transform='translateX('+(small?0:Math.max(0,scale-1)*22)+'vw) scale('+scale+') translateY('+
      -(focus+240)*model.offsetHeight/780+'px)';
    // Hold each giant word behind its own chapter and slide between them.
    const slide=(a,b)=>{const t=Math.max(0,Math.min(1,(at-a)/(b-a)));return t*t*(3-2*t)};
    const word=slide(.38,.5)+slide(.65,.77), [a,b]=[words[Math.floor(word)],words[Math.ceil(word)]];
    const centre=el=>el.offsetLeft+el.offsetWidth/2;
    giant.style.transform='translateX('+(innerWidth/2-centre(a)-(centre(b)-centre(a))*(word%1)-at*60)+'px)';
    const step=at<.44?0:at<.71?1:2;
    if(step!==selected)selectLayer(step);
    pose();
  }
  function paint(now){
    started ??=now;
    const progress=reduced.matches?1:Math.min(1,(now-started)/1350);
    heights=levels.map((el,i)=>{
      const t=Math.max(0,Math.min(1,(progress-.035*i)/.895));
      const ease=t*t*t*(10+t*(-15+6*t));
      return origin[i]+(poses[selected][i]-origin[i])*ease;
    });
    if(progress<1)frame=requestAnimationFrame(paint);
    pose();
  }
  function pose(){
    const shown=heights.map((h,i)=>closed[i]+(h-closed[i])*open);
    levels.forEach((el,i)=>el.style.transform='translateY(-'+shown[i]+'px)');
    buses.forEach((paths,i)=>{
      const gap=shown[i+1]-shown[i];
      paths.forEach(path=>{
        const [x,y]=path.getAttribute('d').slice(1).split('V')[0].split(' ');
        const end=i===2 ? 77-gap : 56-Math.abs(Number(x))*.55-gap;
        path.setAttribute('d','M'+x+' '+y+'V'+end);
      });
    });
  }
  function selectLayer(i){
    selected=i;
    origin=heights;
    started=null;
    cancelAnimationFrame(frame);
    steps.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
    chapters.forEach((a,j)=>a.classList.toggle('current',i===j));
    levels.forEach((el,j)=>el.classList.toggle('selected',i===j));
    frame=requestAnimationFrame(paint);
  }
  paint(0);
  selectLayer(0);
  steps.forEach((step,i)=>step.addEventListener('click',()=>{
    if(reduced.matches)selectLayer(i);
    else scrollTo({top:scrollY+story.getBoundingClientRect().top+[.33,.58,.82][i]*travel(),behavior:'smooth'});
  }));
  addEventListener('scroll',film,{passive:true});
  addEventListener('resize',film);
  reduced.addEventListener('change',film);
  film();

  // Packet ribbon: drifts on its own and surges with the scroll.
  const ribbon=$('#ribbon');
  const log=[['MQTT 192.168.1.45',1],['TCP SYN 192.168.1.104',0],['CoAP 192.168.1.72',1],['Telnet 192.168.1.66',0],
    ['HTTPS 192.168.1.20',1],['Port scan 192.168.1.189',0]];
  ribbon.innerHTML=repeat(2,row=>{
    const items=[...log.slice(row*3),...log.slice(0,row*3)].map(([text,ok])=>'<span class="'+(ok?'pass':'drop')+'">'+text+'</span>').join('');
    return '<div class="row"><div>'+items+'</div><div>'+items+'</div></div>';
  });
  const rows=all('#ribbon .row');
  let ribbonAt=0, speed=0, lastScroll=scrollY, lastTime=0, ribbonFrame, ribbonVisible=false;
  function drift(now){
    const dt=Math.min(50,now-lastTime);
    lastTime=now;
    speed+=((scrollY-lastScroll)-speed)*.12;
    lastScroll=scrollY;
    ribbonAt=(ribbonAt+dt*.0022+speed*.035+50)%50;
    rows.forEach((row,i)=>row.style.transform='translateX('+(i?ribbonAt-50:-ribbonAt)+'%) skewX('+Math.max(-14,Math.min(14,-speed*.35))+'deg)');
    ribbonFrame=requestAnimationFrame(drift);
  }
  function runRibbon(){
    cancelAnimationFrame(ribbonFrame);
    lastScroll=scrollY;
    if(ribbonVisible && !reduced.matches)ribbonFrame=requestAnimationFrame(drift);
  }
  new IntersectionObserver(([entry])=>{ribbonVisible=entry.isIntersecting;runRibbon()}).observe(ribbon);
  reduced.addEventListener('change',runRibbon);

  // Render the traffic samples as a scrolling, continuous signal.
  const scope=$('#scope');
  scope.innerHTML=repeat(5,i=>'<path stroke="#30322e" d="M0 '+(5+i*50)+'h1000"/>')+
    '<path id="signal" fill="none" stroke-width="2" vector-effect="non-scaling-stroke"/>';
  const signal=$('#signal');
  let phase=0, mode=0, visible=false, last=0, loop;
  function draw(now){
    if(!reduced.matches)phase+=Math.min(50,now-last)*.004;
    last=now;
    let d='';
    for(let x=0;x<=1000;x+=2){
      const t=x*.026+phase;
      const burst=Math.pow(Math.max(0,Math.cos(t*.6)),10);
      const amplitude=[15,67,15+burst*60][mode];
      const y=105+amplitude*(Math.sin(t)+.26*Math.sin(3*t)+.13*Math.cos(13*t)) + 8*Math.sin(t*.47);
      d+=(x?'L':'M')+x+' '+y.toFixed(1);
    }
    signal.setAttribute('d',d);
    if(visible&&!reduced.matches&&!document.hidden)loop=requestAnimationFrame(draw);
  }
  function redraw(){cancelAnimationFrame(loop);draw(performance.now())}
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;redraw()}).observe(scope);
  reduced.addEventListener('change',redraw);
  document.addEventListener('visibilitychange',redraw);
  choices(all('.patterns button'),i=>{
    mode=i;
    all('.patterns button').forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)));
    $('#rate').textContent=['1,240','5,120','1,890'][i];
    const entry=['MQTT · 192.168.1.45 · Pass','TCP SYN · 192.168.1.104 · Drop','TCP · 192.168.1.189 · Drop'][i];
    $('#packetLog').innerHTML=['CoAP · 192.168.1.72 · Pass',entry,'MQTT · 192.168.1.16 · Pass'].map(row=>'<p>'+row+'</p>').join('');
    signal.style.stroke=[accent,'#ff8064','#ffd66b'][i];
    $('#trafficResult').textContent=['Allowed · Routine sensor updates pass through the gateway.','Blocked · IoTGuard drops the flood at the network driver.','Blocked · Repeated connection attempts across ports get the source blocked.'][i];
    redraw();
  });

  $('#scale').innerHTML=repeat(80,i=>'<line x1="220" y1="14" x2="220" y2="48" transform="rotate('+(-90+i*180/79)+' 220 220)"/>');
  $('#network').innerHTML='<g transform="translate(240 195)" stroke="var(--accent)" stroke-width="1">'+
    repeat(4,i=>{
      const x=i%2?165:-165,y=i<2?-105:105;
      return '<path class="route" d="M0 0L'+x+' '+y+'"/><g transform="translate('+x+' '+y+')">'+
        repeat(3,k=>box(-28,-28,k*14,56,56,12,black,true)+box(15,28,k*14+3,7,1,5,accent,true))+
        '<text y="55" text-anchor="middle" stroke="none" fill="white" font-family="monospace">0'+(i+1)+'</text></g>';
    })+'<g transform="scale(.64)">'+shield(true).replaceAll('mesh','hub')+'</g></g>';
  $('#fleetBroadcastBtn').addEventListener('click',()=>{
    if(!reduced.matches)all('.route').forEach(el=>el.animate([{strokeWidth:7,stroke:'white'},{strokeWidth:1,stroke:accent}],{duration:1050}));
  });
  document.addEventListener('DOMContentLoaded',()=>{
    all('.siem-tab').forEach(tab=>{
      tab.addEventListener('click',()=>{
        if(!reduced.matches)$('#siemCodePreview').animate([{opacity:.1,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:400});
      });
    });
    $('.siem-tab').click();
    $('.commands button').click();
  });

  const runs=all('.runs button');
  const outcomes=['Flood blocked','Botnet blocked','Scan blocked','Traffic allowed'];
  const art=$('#flowArt');
  const routes=repeat(9,i=>{
    const y=42+i*31;
    const path='M-5 '+y+' H110 Q150 '+y+' 180 '+(y*.48+86)+' L280 '+(145+i*5);
    const exit='M320 '+(145+i*5)+' Q420 '+(145+i*5)+' 465 '+y+' H600';
    return '<g style="--i:'+i+'"><path d="'+path+'"/><path class="incoming" d="'+path+'"/><path d="'+exit+'"/><path class="outgoing" d="'+exit+'"/></g>';
  });
  const impacts=repeat(9,i=>'<g class="impact" style="--i:'+i+'" transform="translate('+(238+Math.abs(i-4)*2)+' '+(96+i*18)+')"><circle r="13"/><path d="M-4 -4L-17 -11M-6 0H-21M-4 4L-17 11"/></g>');
  art.innerHTML=routes+'<g transform="translate(300 173)" stroke="var(--accent)"><g id="guard"><g transform="scale(.78)">'+shield(true).replaceAll('mesh','flowMesh')+'</g></g></g>'+impacts;
  const score=$('#simScoreVal'), experiment=$('.experiment');
  let counting;
  function countScore(){
    cancelAnimationFrame(counting);
    const target=Number(score.textContent), began=performance.now();
    (function step(now){
      const t=Math.min(1,Math.max(0,now-began)/900);
      score.textContent=(target*(1-(1-t)**4)).toFixed(3);
      if(t<1)counting=requestAnimationFrame(step);
    })(began);
  }
  const decision=$('.decision');
  document.addEventListener('DOMContentLoaded',()=>choices(runs,i=>{
    runs.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
    runs[i].dispatchEvent(new Event('click'));
    art.dataset.pattern=runs[i].dataset.scenario;
    $('#decisionTitle').textContent=outcomes[i];
    experiment.dataset.verdict=runs[i].dataset.scenario==='benign'?'allowed':'blocked';
    if(reduced.matches)return;
    // The verdict colour floods out from the shield, then the result wipes over it.
    decision.animate([{clipPath:'inset(0 0 0 100%)'},{clipPath:'inset(0 0 0 100%)',offset:.22},{clipPath:'inset(0)'}],{duration:760,easing:'cubic-bezier(.7,0,.15,1)'});
    $('#guard').animate([{transform:'scale(1.22)'},{transform:'scale(.95)',offset:.45},{transform:'none'}],{duration:620,easing:'cubic-bezier(.2,.8,.3,1)'});
    countScore();
  }));

  // Replay every recorded attack, read from the results table. Red comes in, blue is caught.
  const days=$('#days');
  let order=0;
  days.innerHTML=all('.bench-table tbody tr').map(row=>{
    const [attacks,caught]=[1,2].map(i=>Number(row.cells[i].textContent));
    return '<div class="day"><span>'+row.cells[0].textContent.replace(/ \d{4}$/,'')+'</span><div>'+
      repeat(attacks,i=>'<b class="'+(i<caught?'caught':'missed')+'" style="--i:'+(order++)+'"></b>')+'</div></div>';
  }).join('');
  const attacks=all('#days b');
  let replayFrame;
  function tally(count){
    const caught=attacks.slice(0,count).filter(el=>el.className==='caught').length;
    $('#caught').textContent=caught;
    $('#missed').textContent=count-caught;
  }
  function replay(){
    cancelAnimationFrame(replayFrame);
    days.classList.remove('run');
    if(reduced.matches){tally(attacks.length);return}
    days.offsetWidth; // restarts the CSS animations
    days.classList.add('run');
    const began=performance.now();
    (function step(now){
      const count=Math.max(0,Math.min(attacks.length,Math.floor((now-began-520)/42)+1));
      tally(count);
      if(count<attacks.length)replayFrame=requestAnimationFrame(step);
    })(began);
  }
  $('#replayAgain').onclick=replay;
  reduced.addEventListener('change',()=>{if(reduced.matches)replay()});
  new IntersectionObserver(([entry],observer)=>{
    if(entry.isIntersecting){observer.disconnect();replay()}
  },{threshold:.5}).observe(days);

  const visibility=new IntersectionObserver(entries=>{
    for(const entry of entries)entry.target.classList.toggle('resting',!entry.isIntersecting);
  });
  visibility.observe($('#wire'));
  visibility.observe($('#stack'));
  const panels=all('.lab section');
  const links=all('.demo-nav a');
  const stage=document.createElement('div');
  stage.className='demo-stage';
  panels[0].before(stage);
  stage.append(...panels);
  let resizeAnimation, entrance;
  function showDemo(hash) {
    const selected=panels.find(p=>'#'+p.id===hash);
    if(!selected)return;
    const animate=selected.hidden && !reduced.matches;
    const before=animate ? stage.getBoundingClientRect().height : 0;
    if(selected.hidden){
      resizeAnimation?.cancel();
      entrance?.cancel();
    }
    panels.forEach(p=>p.hidden=p!==selected);
    if(animate){
      const after=stage.getBoundingClientRect().height;
      const timing={duration:620,easing:'cubic-bezier(.22,.75,.2,1)'};
      resizeAnimation=stage.animate([{height:before+'px'},{height:after+'px'}],timing);
      entrance=selected.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],timing);
    }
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
