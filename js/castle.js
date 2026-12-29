/* The Moonlight Parade. A separate little stage lets the family visit the distant castle
   without moving the forest boundary or changing the position of any star. */
(function () {
  'use strict';
  const UF = window.UF, T = window.THREE, L = UF.logic, K = UF.kit;
  if (!T) return;
  const { sin, cos, PI } = Math;
  const put = K.put, ball = K.ball;
  UF.Castle = function ({ dragon, sound, reduced }) {
    const scene = new T.Scene(), camera = new T.OrthographicCamera(-5,5,3.5,-3.5,0.1,80);
    camera.position.set(0,4.5,13); camera.lookAt(0,2.8,0);
    const mesh = (geo, mat, x, y, z) => {
      const m = new T.Mesh(geo,mat);
      scene.add(m); m.position.set(x,y,z); return m;
    };
    const flat = color => new T.MeshBasicMaterial({color});
    const rnd = L.rng(307), toy = K.toy(), gold = flat(0xffdb6d);
    const sky = K.canvas(32,512,(ctx,w,h) => {
      const g = ctx.createLinearGradient(0,0,0,h);
      g.addColorStop(0,'#141040'); g.addColorStop(0.56,'#493595'); g.addColorStop(1,'#ff96c7');
      ctx.fillStyle = g; ctx.fillRect(0,0,w,h);
    });
    scene.background = sky;
    const key = new T.DirectionalLight(0xffebd8,1.9);
    key.position.set(-4,8,6); scene.add(key,new T.HemisphereLight(0xffedff,0xd6adff,1.7));
    const stars = [], palace = [], windows = [], flags = [];
    const cyl = (x,y,z,r1,r2,h,c,n=18) => put(K.paint(new T.CylinderGeometry(r1,r2,h,n),c),x,y,z);
    const box = (x,y,z,w,h,d,c) => put(K.paint(new T.BoxGeometry(w,h,d),c),x,y,z);
    for(let i=0;i<130;i++) stars.push(put(K.paint(K.solid(K.starShape(0.018+rnd()*0.053,0.46),0.01,0.002),0xffefb8),
      rnd()*32-16, rnd()*16-1,-8));
    mesh(K.merge(stars),new T.MeshBasicMaterial({vertexColors:true}),0,0,0);
    // A scalloped stage, a pale projection wall and a pair of striped spires.
    palace.push(cyl(0,-0.24,1,18,18,0.24,0x454298,64),cyl(0,-0.14,0,5.9,6.1,0.24,0xfcae68,64),
      cyl(0,-0.06,0,5.75,5.8,0.13,0xb895ed,64),cyl(0,0.012,0,5.2,5.22,0.02,0xd7b7f2,64),
      box(0,2.34,-2.55,8,4.7,0.65,0xb797ed),box(0,4.65,-2.5,8.4,0.22,0.9,0xffcf86));
    for(let i=-7;i<=7;i++) palace.push(box(i*0.51,4.9,-2.5,0.32,0.36,0.58,0xffd4ec));
    mesh(new T.PlaneGeometry(60,8),flat(0x3a3785),0,-4.75,6.3); // the ground in front, for tall screens
    const screen = mesh(new T.PlaneGeometry(7.55,3.32),flat(dragon?0xffd39f:0x453687),0,2.86,-2.20);
    const tower = (x,z,h,r) => {
      palace.push(cyl(x,h/2,z,r,r*1.12,h,0xf8cadf),cyl(x,h-0.17,z,r*1.2,r,0.34,0xffaf7c),
        cyl(x,h+0.74,z,0.02,r*1.35,1.55,x<0?0xd74a9f:0x6152cc),
        put(ball(0.115,0xffc744),x,h+1.55,z));
      for(let i=0;i<3;i++) windows.push(put(ball(0.14,0xffffff),x,h-0.76-i*0.85,z+r,[1,1.8,0.35]));
      flags.push(put(ball(0.12,0xf75795),x+0.29,h+1.37,z,[2.1,1,0.4]));
    };
    for(const side of [-1,1]) {
      tower(side*4,-1.82,4.6,0.52); tower(side*5.65,-4.8,3.6,0.49);
      for(let i=0;i<9;i++) {
        const x = side*(4.6+rnd()*5);
        palace.push(put(ball(1,0x384991,0x5fa9bd),x,0,-0.8-rnd()*3,[0.75,0.8+rnd()*1.5,0.8]));
      }
    }
    for(let i=0;i<15;i++) {
      const x = (i-7)*0.48;
      windows.push(put(ball(0.082,0xffffff),x,4.39+0.14*cos(x*2),-2.03));
      palace.push(put(K.flower(0.21,L.RAINBOW[i%7]),x,0.3,3.4-0.07*x*x,1,1.1));
    }
    mesh(K.merge(palace.concat(flags)),toy,0,0,0);
    mesh(K.merge(windows),gold,0,0,0);
    const moon = mesh(K.merge([ball(0.49,0xffda66,0xfff8d6), ...[-1,1].map(s=>put(ball(0.043,0x52396e),s*0.15,0.02,0.46,[1,1.6,1])),
      put(K.paint(new T.TorusGeometry(0.078,0.015,6,12,PI),0x893877),0,-0.07,0.48,1,0,0,PI)]),toy,0,5.65,-1.4);
    const moonHalo = mesh(new T.RingGeometry(0.57,0.6,48),gold,0,5.65,-1.41);
    const sparks = Array.from({length:24},()=>mesh(K.solid(K.starShape(0.075,0.46),0.025,0.008),gold,0,0,1));
    const ink = flat(0x503373), pool = {}, lamps = [];
    const make = dragon && UF.makeDinoFactory();
    if (!dragon) {
      const glow = new T.MeshBasicMaterial({vertexColors:true});
      for(let i=0;i<48;i++) {
        const lamp = mesh(K.flower(0.148,0xffffff,0xffce49),glow.clone(),0,0,-1.95);
        lamp.rotation.x = PI/2; lamp.visible = false; lamps.push(lamp);
      }
    }
    let actors = [], dolls = [], drawing, clock = 0, bow = null, burst = 5, sparkX, sparkY, step = -1;
    function doll(type,i) {
      const id = type+i;
      if (!pool[id]) {
        // The shadow turns first and is pressed flat afterwards, so the wall shows a whole dinosaur from the side.
        const m = make(type), shadow = new T.Group(); shadow.add(m.clone());
        shadow.traverse(o => { if (o.isMesh) o.material = ink; });
        scene.add(m,shadow);
        pool[id] = { type,m,shadow };
      }
      const d = pool[id];
      d.m.visible = d.shadow.visible = true; d.hop = 0;
      return d;
    }
    function replay() {
      clock = 0; bow = null; step = -1;
      sound.play('magic');
    }
    function start(creation, family) {
      drawing = creation;
      // Borrow the actual family, keeping their forest transforms and seat intact.
      actors = family.map(actor => {
        const m = actor.group, parent = m.parent, old = m.matrix.clone();
        m.updateMatrix(); old.copy(m.matrix);
        scene.add(m);
        return {actor,m,parent,old};
      });
      if (dragon) dolls = creation.figures.map(doll);
      else lamps.forEach((lamp,i) => {
        const p = creation.points[i]; lamp.visible = !!p;
        if (!p) return;
        lamp.position.set(p[0]*0.81,2.82-p[1]*0.46,-1.95);
        lamp.material.color.copy(K.mix(L.PARTS.hair[creation.color],i/creation.points.length)).lerp(new T.Color(0xffffff),0.33);
      });
      replay();
    }
    function leave() {
      for (const {m,parent,old} of actors) {
        parent.add(m); old.decompose(m.position,m.quaternion,m.scale);
      }
      actors = [];
      for(const d of dolls) d.m.visible = d.shadow.visible = false;
      dolls = [];
    }
    function shower(x,y) { sparkX=x; sparkY=y; burst=0; sound.play('star'); }
    function finale() {
      if (bow !== null) return;
      bow=0; shower(0,4);
      actors.forEach(({actor}) => { actor.play('nod',true); actor.smile(2); });
    }
    function touch(x,y) {
      if (Math.hypot(x,y-5.65)<1) { finale(); return; }
      if (dragon) {
        const d = dolls.reduce((a,b)=>Math.abs(a.m.position.x-x)<Math.abs(b.m.position.x-x)?a:b);
        d.hop = 1;
        actors[0].actor.play('hop',true);
      } else actors.forEach(({actor},i) => actor.play(i%2?'twirl':'hop',true));
      shower(L.clamp(x,-4,4),L.clamp(y,0.5,4.5));
    }
    function update(dt) {
      clock+=dt; burst+=dt;
      if (clock>12) finale();
      if (bow!==null) bow+=dt;
      const dancing = bow===null && !reduced;
      const t = reduced ? 0 : clock;
      gold.color.setHex(bow!==null && bow<2 && sin(bow*6)<0 ? 0xff9bc6 : 0xffe897);
      moonHalo.scale.setScalar(1.06+0.08*sin(t*2));
      moon.rotation.z = 0.09*sin(t*2);
      actors.forEach(({m,actor},i)=>{
        const lead = i===0, side = i%2?1:-1;
        const x = lead ? (dragon?-2.85:0) : side*(1.24+Math.floor((i-1)/2)*1.03);
        m.position.set(x,0.04+(dancing?0.12*Math.abs(sin(t*4+i)):0),lead?0.24:1.87);
        m.rotation.set(bow!==null?0.2*sin(Math.min(PI,bow*3)):0,-x*0.19+(dancing?0.38*sin(t*2+i):0),0);
        m.scale.setScalar(lead?0.75/actor.size:0.95);
        actor.update(dt,{speed:0,look:{x:-0.1,y:0.1}});
      });
      if (dragon) {
        const moves = drawing.moves.length ? drawing.moves : drawing.figures, beat = Math.floor(clock/1.05);
        if (beat!==step && bow===null) {
          step=beat;
          const d=dolls.find(o=>o.type===moves[beat%moves.length]);
          if (d) d.hop=1;
          sound.play('tick');
        }
        dolls.forEach((d,i)=>{
          d.hop = Math.max(0,d.hop-dt);
          const x = 1.02+2.02*(i-(dolls.length-1)/2), h = sin(d.hop*PI);
          const yaw = (i%2?-1:1)*(1.12+0.22*sin(t*3));
          d.m.position.set(x,0.04+(reduced?0:h*0.45),0.65);
          d.m.rotation.y=yaw; d.m.scale.setScalar(0.52);
          const wide = dolls.length>2 ? 0.76 : 1.02, size = wide+(reduced?0.08:0.4)*h;
          d.shadow.position.set((i-(dolls.length-1)/2)*2.42,1.32,-1.75);
          d.shadow.children[0].rotation.y = (i%2?-1:1)*(1.42+0.1*sin(t*3));
          d.shadow.scale.set(size,size,0.035);
          for(const obj of [d.m,d.shadow]) {
            obj.getObjectByName('head').rotation.x = (d.type==='longneck'?-0.32:0.19)*h;
            obj.getObjectByName('tail').rotation.y = sin(t*4)*0.3;
          }
        });
        screen.material.color.setHex(0xffd39f);
      } else lamps.forEach((m,i)=>{
        const lit = i<clock*9;
        m.scale.setScalar(lit ? 1+sin(t*4+i)*0.16 : 0.18);
        m.rotation.y=t*0.5;
      });
      sparks.forEach((s,i)=>{
        s.visible = burst<1.3;
        if (!s.visible) return;
        const a=i*2.4, r=(reduced?0.32:1.5)*burst*(0.5+i%4*0.2);
        s.position.set(sparkX+cos(a)*r,sparkY+sin(a)*r-0.55*burst*burst,2);
        s.rotation.z=t+i; s.scale.setScalar(1.3-burst);
      });
    }
    return {scene,camera,start,leave,update,touch,replay};
  };
})();
