// Share one motion preference across canvas, diagrams and demo timers.
window.siteMotion = new EventTarget();
(() => {
  const state=window.siteMotion;
  const system=matchMedia('(prefers-reduced-motion: reduce)');
  const toggle=document.querySelector('#siteMotion');
  function setPaused(value){
    state.matches=value;
    document.documentElement.classList.toggle('motion-off',value);
    toggle.textContent=value?'▶':'Ⅱ';
    toggle.title=value?'Play all animations':'Pause all animations';
    toggle.setAttribute('aria-label',toggle.title);
    state.dispatchEvent(new Event('change'));
  }
  state.toggle=()=>setPaused(!state.matches);
  toggle.onclick=state.toggle;
  system.onchange=()=>setPaused(system.matches);
  setPaused(system.matches && new URLSearchParams(location.search).get('motion')!=='on');
})();
// A projection of braided traffic streams. Each packet follows the same
// continuous curve as its strand, even while the camera and phase change.
(() => {
  const canvas = document.querySelector('#streams');
  const ctx = canvas.getContext('2d');
  const stage = canvas.parentElement, hero = stage.parentElement;
  const motion = document.querySelector('#motion');
  const launch = document.querySelector('#launch');
  const tally = document.querySelector('#blocked');
  const reduced = window.siteMotion;
  let paused = reduced.matches, visible = false, frame, previous = 0;
  let time = 0, width, height, mobile;
  let pointer = 0, offset = 0, cursor = null;
  const threats = [], hits = [], shards = [];
  let blocked = 0, nextThreat = .6, zoom = 0;
  const {sin, cos, PI} = Math;

  // Seed the strands so pausing or resizing never scrambles the picture.
  let seed = 27;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const strands = Array.from({length: 190}, (_,i) => ({
    phase: random()*PI*2,
    radius: .28+random()*.72,
    speed: .045+random()*.095,
    start: random(),
    group: i%5,
    bright: random()
  }));
  const dust = Array.from({length:1100},()=>[random(),random(),random()]);

  // The logo's shield as a wall of cells, in flat units around its centre.
  const outline = new Path2D('M0 -99L80 -69V-5Q80 61 0 105Q-80 61 -80 -5V-69Z');
  const mesh = new Path2D();
  const cells = [];
  for(let row=-9;row<=9;row++) for(let col=-7;col<=7;col++) {
    const u=(col+(row&1)/2)*12.2, v=row*10.6;
    if(!ctx.isPointInPath(outline,u,v)) continue;
    const hex=new Path2D();
    for(let k=0;k<6;k++) hex.lineTo(u+6.3*cos(PI/6+k*PI/3),v+6.3*sin(PI/6+k*PI/3));
    hex.closePath();
    mesh.addPath(hex);
    cells.push({u,v,hex});
  }
  // Stand the wall across the stream, turned like the site's isometric shields.
  const wall = () => {
    const size=height*(mobile?.0017:.0031)*(1+15*zoom**2.4);
    const x=mobile?.7:.755, y=mobile?.655:.5, turn=Math.min(1,zoom*1.6);
    return {x:width*(x+(.5-x)*turn),y:height*(y+(.5-y)*turn),size};
  };
  const onWall = ({u,v}) => {
    const {x,y,size}=wall();
    return [x+.62*size*u,y+size*(v+.31*u)];
  };

  function yAt(x, strand) {
    const t = time*.52;
    const rise = mobile ? .22 : .52;
    const base = mobile ? .82 : .97;
    const scale = mobile ? .46 : 1;
    const middle = mobile ? .61 : .72;
    const {phase,radius,group} = strand;
    const u = (x-middle)*6;
    const curve = base-rise/(1+Math.exp(-u*2.6));
    const wave = .096*sin(8*x+t*.67+1.4)+.045*cos(12*x-t*.75)+offset*.035;
    const spread = .18+.13*cos(6*x+t*.62+.8);
    const twist = sin(phase+u*1.08+t*.55);
    const fold = .1*cos(phase*2+t*.48-u*.77);
    const lane = group===0 ? -.12*sin(5*x+t*.6) : 0;
    return height*(curve+scale*(wave+radius*(spread*twist+fold)+lane));
  }

  // A threat rides the traffic, then bends towards the cell that stops it.
  function attack(delay=0, from=null) {
    if(threats.length>240) return;
    threats.push({
      age:-delay, from, cell:cells[Math.floor(Math.random()*cells.length)],
      strand:strands[Math.floor(Math.random()*strands.length)],
      life:from ? .5+Math.random()*.45 : 1.3+Math.random()*.9,
      start:.12+Math.random()*.16, bow:(Math.random()-.5)*height*.34
    });
  }
  function place({from,cell,strand,start,bow}, p) {
    const [x1,y1]=onWall(cell);
    const x0=from ? from[0] : start*width;
    const x=x0+(x1-x0)*p;
    if(from) return [x,from[1]+(y1-from[1])*p*p*(3-2*p)+bow*sin(p*PI)];
    const lane=yAt(x/width,strand);
    return [x,lane+(y1-lane)*p**3];
  }
  function advance(dt) {
    nextThreat-=dt;
    if(nextThreat<0) {
      attack();
      nextThreat=.25+Math.random()*.6;
    }
    for(let i=threats.length-1;i>=0;i--) {
      const threat=threats[i];
      threat.age+=dt;
      if(threat.age<threat.life) continue;
      threats.splice(i,1);
      blocked++;
      hits.push({u:threat.cell.u,v:threat.cell.v,age:0});
      const [x,y]=onWall(threat.cell);
      for(let k=0;k<7;k++) shards.push({
        x,y,age:0,life:.35+Math.random()*.6,
        vx:-40-Math.random()*230,vy:(Math.random()-.6)*260,size:1+Math.random()*2.6
      });
    }
    for(const list of [hits,shards]) {
      for(const item of list) item.age+=dt;
    }
    while(hits.length && (hits.length>45 || hits[0].age>1.7)) hits.shift();
    for(let i=shards.length-1;i>=0;i--) {
      const s=shards[i];
      if(s.age>s.life) {shards.splice(i,1);continue}
      s.x+=s.vx*dt; s.y+=s.vy*dt; s.vy+=340*dt; s.vx*=1-1.6*dt;
    }
    tally.textContent=blocked.toLocaleString('en-US');
  }

  function drawThreats() {
    ctx.lineCap='round';
    for(const threat of threats) {
      const p=threat.age/threat.life;
      if(p<0) continue;
      let last=place(threat,p);
      const [x,y]=last;
      // Emerge from behind the headline.
      const fade=mobile||threat.from ? 1 : Math.max(0,Math.min(1,(x/width-.36)*5));
      ctx.strokeStyle='#ff6a3d';
      for(let k=1;k<=9;k++) {
        const next=place(threat,Math.max(0,p-k*.017));
        ctx.globalAlpha=fade*.8*(1-k/10)**1.4;
        ctx.lineWidth=2.6*(1-k/11);
        ctx.beginPath();
        ctx.moveTo(...last);
        ctx.lineTo(...next);
        ctx.stroke();
        last=next;
      }
      ctx.fillStyle='#ff6a3d';
      ctx.globalAlpha=fade*.25;
      ctx.beginPath();ctx.arc(x,y,9,0,PI*2);ctx.fill();
      ctx.fillStyle='#ffe1d4';
      ctx.globalAlpha=fade;
      ctx.beginPath();ctx.arc(x,y,2.1,0,PI*2);ctx.fill();
    }
    ctx.lineCap='butt';
  }
  function drawWall() {
    const {x,y,size}=wall();
    const mouse=cursor && {u:(cursor[0]-x)/(.62*size)};
    if(mouse) mouse.v=(cursor[1]-y)/size-.31*mouse.u;
    ctx.save();
    ctx.transform(.62*size,.31*size,0,size,x,y);
    ctx.fillStyle='#0a2b4a';
    ctx.globalAlpha=.34;
    ctx.fill(outline);
    ctx.save();
    ctx.clip(outline);
    const reach=[width/size/1.24+14,height/size/2+.31*width/size+14];
    for(const {u,v,hex} of cells) {
      if(Math.abs(u)>reach[0] || Math.abs(v)>reach[1]) continue;
      let glow=.05+.05*sin(u*.05+v*.035-time*1.3), hot=0;
      if(mouse) glow+=.4*Math.exp(-(((u-mouse.u)**2+(v-mouse.v)**2)/420));
      for(const hit of hits) {
        const d=Math.hypot(u-hit.u,v-hit.v);
        const ring=(d-hit.age*92)/9;
        if(ring*ring<6) glow+=.85*Math.exp(-ring*ring-hit.age*2.5);
        if(d<15) hot=Math.max(hot,(1-d/18)*Math.exp(-hit.age*4.2));
      }
      if(glow>.015) {
        ctx.fillStyle='#70deff';
        ctx.globalAlpha=.62*(1-Math.exp(-1.5*glow));
        ctx.fill(hex);
      }
      if(hot>.02) {
        // Paint over the blue instead of adding to it, so hits stay red.
        ctx.globalCompositeOperation='source-over';
        ctx.fillStyle='#ff6a3d';
        ctx.globalAlpha=Math.min(1,hot);
        ctx.fill(hex);
        ctx.globalCompositeOperation='lighter';
      }
    }
    ctx.strokeStyle='#70deff';
    ctx.lineWidth=.32;
    ctx.globalAlpha=.3;
    ctx.stroke(mesh);
    ctx.restore();
    ctx.strokeStyle='#70deff';
    ctx.lineWidth=3.4;
    ctx.globalAlpha=.1;
    ctx.stroke(outline);
    ctx.lineWidth=.8;
    ctx.globalAlpha=.85;
    ctx.stroke(outline);
    ctx.translate(15,-15);
    ctx.lineWidth=.4;
    ctx.globalAlpha=.3;
    ctx.stroke(outline);
    ctx.restore();
    ctx.globalCompositeOperation='source-over';
    ctx.fillStyle='#ff8a5f';
    for(const s of shards) {
      ctx.globalAlpha=1-s.age/s.life;
      ctx.fillRect(s.x,s.y,s.size,s.size);
    }
  }

  function draw() {
    if (!width) return;
    // Scrolling flies the camera through the shield.
    const run=hero.offsetHeight-height;
    zoom=paused || run<100 ? 0 : Math.max(0,Math.min(1,-hero.getBoundingClientRect().top/run));
    stage.style.setProperty('--zoom',zoom.toFixed(3));
    const t = time*.52;
    const middle = mobile ? .61 : .72;
    ctx.clearRect(0,0,width,height);
    const haze = ctx.createRadialGradient(width*middle,height*.54,0,width*middle,height*.54,width*.54);
    haze.addColorStop(0,'#103e68');
    haze.addColorStop(1,'#060d1b');
    ctx.fillStyle = haze;
    ctx.fillRect(0,0,width,height);
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = '#b8f2ff';
    for(const [x,y,r] of dust) {
      ctx.globalAlpha = .45*r*r;
      ctx.fillRect(((x+time*.009*r)%1)*width,(y+.018*sin(x*23+t))*height,r*1.8,r*1.8);
    }

    const steps = mobile ? 40 : 60;
    const count = mobile ? 110 : strands.length;
    for(let i=0;i<count;i++) {
      const strand = strands[i];
      const {start,speed,bright,group} = strand;
      ctx.strokeStyle = group===1 ? '#608fff' : '#70deff';
      ctx.lineWidth = bright>.94 ? 1.1 : .6;
      ctx.globalAlpha = .045+.28*bright**4;
      ctx.beginPath();
      for(let j=0;j<=steps;j++){
        const x = j/steps;
        ctx.lineTo(x*width,yAt(x,strand));
      }
      ctx.stroke();
      ctx.fillStyle = '#b8f2ff';
      // Short luminous dashes mark the moving packets.
      for(let k=0;k<6;k++){
        const x=(start+k*.167+time*speed)%1;
        const y=yAt(x,strand);
        const r=.6+bright*1.4;
        ctx.globalAlpha=.22+.7*bright;
        ctx.fillRect(x*width,y,r,r);
        if(k===0 && bright>.38) {
          ctx.beginPath();
          ctx.moveTo(x*width,y);
          ctx.lineTo((x-.009)*width,yAt(x-.009,strand));
          ctx.stroke();
          ctx.globalAlpha=.14;
          ctx.beginPath();
          ctx.arc(x*width,y,4,0,PI*2);
          ctx.fill();
        }
      }
    }
    ctx.globalCompositeOperation='source-over';
    ctx.globalAlpha=1;
    const veil=mobile ? ctx.createLinearGradient(0,0,0,height) : ctx.createLinearGradient(0,0,width,0);
    veil.addColorStop(0,'#060d1bf5');
    veil.addColorStop(mobile ? .48 : .31,'#060d1bcf');
    veil.addColorStop(mobile ? .68 : .59,'#060d1b00');
    ctx.fillStyle=veil;
    ctx.fillRect(0,0,width,height);
    ctx.globalCompositeOperation='lighter';
    drawWall();
    if(zoom<.35) drawThreats();
    ctx.globalCompositeOperation='source-over';
    ctx.globalAlpha=Math.max(0,Math.min(.94,(zoom-.45)*2.6));
    ctx.fillStyle='#060d1b';
    ctx.fillRect(0,0,width,height);
    ctx.globalAlpha=1;
  }

  function tick(now) {
    const dt=Math.min(64,now-previous)/1000;
    previous=now;
    time+=dt;
    offset+=(pointer-offset)*.04;
    advance(dt);
    draw();
    frame=requestAnimationFrame(tick);
  }
  function refresh() {
    cancelAnimationFrame(frame);
    motion.classList.toggle('paused',paused);
    launch.hidden=paused;
    motion.setAttribute('aria-label',paused?'Play animation':'Pause animation');
    if(visible && !paused && !document.hidden) frame=requestAnimationFrame(tick);
    else draw();
  }
  launch.onclick=()=>{
    for(let i=0;i<90;i++) attack(i*.018);
  };
  // Clicking the open canvas fires a burst from that point.
  stage.addEventListener('click',event=>{
    if(paused || zoom>.2 || event.target.closest('a,button,.intro')) return;
    const box=canvas.getBoundingClientRect();
    for(let i=0;i<14;i++) attack(i*.03,[event.clientX-box.left,event.clientY-box.top]);
  });
  motion.onclick=reduced.toggle;
  reduced.addEventListener('change',()=>{paused=reduced.matches;refresh()});
  document.addEventListener('visibilitychange',refresh);
  stage.addEventListener('pointermove',event=>{
    pointer=event.clientY/innerHeight*2-1;
    const box=canvas.getBoundingClientRect();
    cursor=[event.clientX-box.left,event.clientY-box.top];
  });
  stage.addEventListener('pointerleave',()=>{cursor=null});
  new ResizeObserver(()=>{
    width=canvas.clientWidth;
    height=canvas.clientHeight;
    mobile=width<=800;
    const dpr=Math.min(1.75,devicePixelRatio);
    canvas.width=width*dpr;
    canvas.height=height*dpr;
    ctx.scale(dpr,dpr);
    draw();
  }).observe(canvas);
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    refresh();
  }).observe(canvas);
})();
