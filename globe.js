// Orthographic globe, with a tilted axis and elevated great-circle routes.
(() => {
  const canvas = document.querySelector('#globe');
  const ctx = canvas.getContext('2d');
  const status = document.querySelector('#globeStatus');
  const reduced = window.siteMotion;
  const rad = Math.PI / 180;
  const { sin, cos, sqrt } = Math;
  const points = [];
  const xyz = (lat, lon) => [cos(lat*rad)*sin(lon*rad), sin(lat*rad), cos(lat*rad)*cos(lon*rad)];

  for (let lat = -85; lat < 86; lat += .95) {
    const row = landRows[Math.round((lat+90)*2)];
    let i = 0;
    for (let lon = -180; lon < 180; lon += .95/cos(lat*rad)) {
      while (row[i] < lon*2) i++;
      if (i%2) points.push(xyz(lat, lon));
    }
  }

  const cities = [[51,0],[40,-74],[35,139],[25,55],[1,104],[-23,-46],[-33,18],[19,73],
    [6,3],[55,37],[31,121],[30,31],[37,-122],[-1,37],[60,11],[15,-17],[46,7],[40,116],[-6,106],[41,29]];
  const names = ['London','New York','Tokyo','Dubai','Singapore','São Paulo','Cape Town','Mumbai','Lagos','Moscow','Shanghai',
    'Cairo','San Francisco','Nairobi','Oslo','Dakar','Zürich','Beijing','Jakarta','Istanbul'];
  const hubs = cities.map(v => xyz(...v));
  const routes = [[0,1],[0,3],[0,8],[0,9],[1,5],[5,15],[6,13],[3,7],[7,4],[3,10],[9,17],
    [8,11],[13,3],[11,16],[16,19],[2,4],[14,12],[15,0],[18,6],[5,8],[9,3],[14,2],[6,8],[12,2]];
  const paths = routes.map(([a,b]) => {
    const distance = Math.hypot(...hubs[a].map((v,i) => v-hubs[b][i]));
    return Array.from({length:81}, (_,i) => {
      const t = i/80;
      const v = hubs[a].map((n,j) => n*(1-t)+hubs[b][j]*t);
      const scale = (1+.23*distance*sin(t*Math.PI))/Math.hypot(...v);
      return v.map(n => n*scale);
    });
  });

  // One gateway takes the hit, then the block rule travels route by route.
  let origin = 0, clock = 0, hops = [];
  function strike(next) {
    origin = next;
    clock = -.9;
    hops = hubs.map(()=>99);
    hops[next] = 0;
    for(let step=0;step<8;step++) for(const [a,b] of routes) {
      if(hops[a]===step) hops[b]=Math.min(hops[b],step+1);
      if(hops[b]===step) hops[a]=Math.min(hops[a],step+1);
    }
    status.textContent = 'Example: attack blocked in '+names[next]+', rule shared with 19 gateways';
  }
  const pace = .62;
  let paused = reduced.matches, visible = false, elapsed = 0, last = 0, frame;
  let c = 1, s = 0;
  const facing = ([x,y,z]) => (z*c+x*s)*.906+y*.423;
  function glow(x,y,r,color) {
    const g = ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);
    g.addColorStop(1,'transparent');
    ctx.fillStyle = g;
    ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  function dot(x,y,r,color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x,y,r,0,Math.PI*2);
    ctx.fill();
  }
  function draw() {
    const angle = (28+elapsed*5)*rad;
    c = cos(angle); s = sin(angle);
    ctx.resetTransform();
    ctx.clearRect(0,0,canvas.width,canvas.height);
    const size = canvas.width/1000;
    ctx.setTransform(size,0,0,size,canvas.width/2,canvas.height/2);
    ctx.scale(1.08,1.08);
    ctx.rotate(-.18);

    glow(-68,-67,444,'#1c7fd06b');
    const surface = ctx.createRadialGradient(86,128,36,0,0,320);
    for(const [stop,color] of [[0,'#060d1b'],[.58,'#081a30'],[.88,'#0d3054'],[.98,'#1a6a9c'],[1,'#a2eeff']])
      surface.addColorStop(stop,color);
    dot(0,0,320,surface);
    ctx.fillStyle = '#70c8ec';
    for (const [x,y,z] of points) {
      const depth = z*c+x*s;
      const front = depth*.906+y*.423;
      if(front<=0) continue;
      const u = (x*c-z*s)*320, v = (depth*.423-y*.906)*320;
      ctx.globalAlpha = Math.min(1,.46+front*.27-v*.0012);
      const d = 1.25+front*1.5;
      ctx.fillRect(u-d/2,v-d/2,d,d);
    }
    ctx.globalAlpha=1;
    const project = ([x,y,z]) => {
      const depth = z*c+x*s;
      const u = (x*c-z*s)*320, v = (depth*.423-y*.906)*320;
      return depth*.906+y*.423>0 || u*u+v*v>102400 ? [u,v] : null;
    };
    paths.forEach((path,i) => {
      ctx.beginPath();
      let connected = false;
      const [a,b] = routes[i];
      const from = Math.min(hops[a],hops[b]);
      const along = (clock-from*pace)/pace;
      const live = hops[a]!==hops[b] && along>=0 && along<=1;
      const index = Math.floor((hops[a]<hops[b] ? along : 1-along)*80);
      let packet;
      path.forEach((point,j) => {
        const p = project(point);
        if (p) {
          if (connected) ctx.lineTo(...p);
          else ctx.moveTo(...p);
          if(live && j===index) packet=p;
        }
        connected=!!p;
      });
      ctx.strokeStyle = along>0 ? '#70deffcc' : '#70deff3d';
      ctx.lineWidth = along>0 ? 1.7 : 1;
      ctx.stroke();
      if(packet){
        glow(...packet,16,'#70deff');
        dot(...packet,2.8,'white');
      }
    });
    hubs.forEach((hub,i) => {
      const p = project(hub);
      if(!p) return;
      const since = clock-hops[i]*pace;
      const hit = i===origin;
      if(since>0 && since<1.1) {
        ctx.globalAlpha = 1-since/1.1;
        ctx.strokeStyle = hit ? '#ff6a3d' : '#70deff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(...p,6+since*(hit?70:34),0,Math.PI*2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      const alarm = hit && clock<.5;
      dot(...p,8,alarm ? '#ff6a3d66' : since>0 ? '#70deff66' : '#70deff26');
      dot(...p,3.6,alarm ? '#ff6a3d' : since>0 ? '#ecfbff' : '#6f9fc2');
    });
    if(clock<0) {
      const fall = -clock/.9;
      const head = project(hubs[origin].map(v=>v*(1+fall*.75)));
      const tail = project(hubs[origin].map(v=>v*(1+Math.min(1,fall+.2)*.75)));
      if(head && tail) {
        ctx.strokeStyle = '#ff6a3d';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(...head);
        ctx.lineTo(...tail);
        ctx.stroke();
        glow(...head,18,'#ff6a3d');
        dot(...head,3,'#ffe1d4');
      }
    }
    const shade = ctx.createLinearGradient(0,-200,70,345);
    shade.addColorStop(0,'#060d1b00');
    shade.addColorStop(.65,'#060d1b3a');
    shade.addColorStop(1,'#060d1bf0');
    dot(0,0,321,shade);
  }

  function animate(now) {
    const dt = Math.min(now-last,64)/1000;
    last = now;
    elapsed += dt;
    clock += dt;
    if(clock>4.6) {
      // Pick a city that faces the viewer.
      const near = hubs.map((_,i)=>i).filter(i=>i!==origin && facing(hubs[i])>.45);
      strike(near[Math.floor(Math.random()*near.length)] ?? 0);
    }
    draw();
    frame = requestAnimationFrame(animate);
  }
  function update() {
    cancelAnimationFrame(frame);
    if(visible && !paused) frame=requestAnimationFrame(animate);
    else draw();
  }
  strike(0);
  if(paused) clock = 4;
  reduced.addEventListener('change',()=>{paused=reduced.matches;if(paused)clock=4;update()});
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update()}).observe(canvas);
  new ResizeObserver(()=>{
    canvas.width=canvas.height=Math.min(1800,canvas.clientWidth*devicePixelRatio);
    draw();
  }).observe(canvas);
})();
