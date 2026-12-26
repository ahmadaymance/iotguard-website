(() => {
  const $ = s => document.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  const reduced = window.siteMotion;
  const accent = getComputedStyle(document.documentElement).getPropertyValue('--signal').trim();
  const repeat = (n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  function choices(items,show){
    items.forEach((item,i)=>item.addEventListener('click',e=>{if(e.isTrusted)show(i)}));
    show(0);
  }
  // Safe mode records the attack. Blocking stops it at the wall.
  all('.modes button').forEach(button=>button.onclick=()=>{
    const blocking=button.dataset.mode==='block';
    $('#blockDemo').dataset.mode=button.dataset.mode;
    all('.modes button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    $('#blockNote').textContent=blocking
      ?'Blocking on: the network driver drops the attack. Normal traffic still passes.'
      :'Safe mode: the attack still passes, and IoTGuard records what it would block.';
  });

  // Render the traffic samples as a scrolling, continuous signal.
  const scope=$('#scope');
  scope.innerHTML=repeat(5,i=>'<path stroke="#F2EFE61f" d="M0 '+(5+i*50)+'h1000"/>')+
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
    signal.style.stroke=[accent,'#FF3B30','#FFB020'][i];
    $('#trafficResult').textContent=['Allowed · Routine sensor updates pass through the gateway.','Blocked · IoTGuard drops the flood at the network driver.','Blocked · Repeated connection attempts across ports get the source blocked.'][i];
    redraw();
  });

  $('#scale').innerHTML=repeat(101,i=>'<line x1="220" y1="'+(i%10?20:12)+'" x2="220" y2="48" transform="rotate('+(-90+i*1.8)+' 220 220)" class="'+(i<65?'safe':i<95?'warn':'threat')+'"/>')+
    [[.65,'0.65 alert'],[.95,'0.95 block']].map(([at,name])=>{
      const a=Math.PI*(1-at), edge=[220+216*Math.cos(a),220-216*Math.sin(a)];
      return '<path class="limit" d="M'+(220+158*Math.cos(a))+' '+(220-158*Math.sin(a))+'L'+edge.join(' ')+'"/><text x="'+(at>.9?448:220+150*Math.cos(a))+'" y="'+(at>.9?244:224-150*Math.sin(a))+'" text-anchor="end">'+name+'</text>';
    }).join('')+'<path id="needle" d="M220 66V52"/>';
  document.addEventListener('DOMContentLoaded',()=>{
    $('.commands button').click();
  });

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
  all('.duty').forEach(el=>{el.classList.add('resting');visibility.observe(el)});
  // Mark the demo in view in the jump menu.
  const links=all('.demo-nav a');
  const inView=new IntersectionObserver(entries=>{
    for(const entry of entries)if(entry.isIntersecting)
      links.forEach(link=>{
        const current=link.hash==='#'+entry.target.id;
        link.setAttribute('aria-current',String(current));
        // On a phone the menu is wider than the screen.
        if(current)link.parentElement.scrollTo({left:link.offsetLeft-20});
      });
  },{rootMargin:'-30% 0px -65%'});
  all('.lab section').forEach(section=>inView.observe(section));
})();
