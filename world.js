'use strict';
function drawBackground(cx){
  const world=WORLDS[save.world];
  const sky=ctx.createLinearGradient(0,0,0,H);
  sky.addColorStop(0,world.sky[0]);sky.addColorStop(0.7,world.sky[1]);sky.addColorStop(1,world.sky[2]);
  ctx.fillStyle=sky;ctx.fillRect(-20,-20,W+40,H+40);
  ctx.fillStyle=world.accent+'55';ctx.beginPath();ctx.arc(W*0.8,H*0.15,52,0,7);ctx.fill();
  ctx.fillStyle=world.sun;ctx.beginPath();ctx.arc(W*0.8,H*0.15,34,0,7);ctx.fill();
  if(world.detail===0||world.detail===2){
    ctx.fillStyle='rgba(255,255,255,0.78)';
    for(let i=0;i<5;i++){
      const span=W+260,cx2=(((i*373-cx*0.15)%span)+span)%span-130,cy=H*(0.08+(i%3)*0.07);
      ctx.beginPath();
      ctx.ellipse(cx2,cy,42,15,0,0,7);ctx.ellipse(cx2+30,cy+5,32,12,0,0,7);ctx.ellipse(cx2-32,cy+6,30,11,0,0,7);
      ctx.fill();
    }
  }else if(world.detail===1){
    ctx.fillStyle='rgba(190,245,255,0.7)';
    for(let i=0;i<28;i++){
      const span=W+40,x=(((i*137-cx*0.06)%span)+span)%span-20,y=(i*83%Math.max(1,H*0.55));
      ctx.fillRect(x,y,2,2);
    }
  }
  mountain(cx,0.18,H*0.66,H*0.16,0.004,world.mountains[0]);
  mountain(cx,0.38,H*0.76,H*0.20,0.006,world.mountains[1]);
  if(world.detail===2){
    const span=W+260;
    for(let i=0;i<5;i++){
      const x=(((i*251-cx*0.28)%span)+span)%span-130,y=H*(0.38+(i%3)*0.11);
      ctx.fillStyle='rgba(80,113,143,0.8)';ctx.beginPath();ctx.ellipse(x,y,40,12,0,0,7);ctx.fill();
      ctx.fillStyle='rgba(126,157,179,0.9)';ctx.beginPath();ctx.moveTo(x-20,y+4);ctx.lineTo(x-9,y+29);ctx.lineTo(x+2,y+7);ctx.lineTo(x+18,y+28);ctx.lineTo(x+24,y+3);ctx.closePath();ctx.fill();
    }
  }else if(world.detail===1){
    ctx.globalAlpha=0.36;ctx.strokeStyle=world.accent;ctx.lineWidth=2;
    for(let i=0;i<7;i++){
      const x=(((i*191-cx*0.38)%(W+80))+W+80)%(W+80)-40;
      ctx.beginPath();ctx.moveTo(x,H*0.52);ctx.lineTo(x+16,H*0.64);ctx.stroke();
    }
    ctx.globalAlpha=1;
  }
}
function mountain(cx,par,base,amp,freq,color){
  ctx.beginPath();ctx.moveTo(-20,H+20);
  for(let sx=-20;sx<=W+20;sx+=14){
    const wx=sx+cx*par;
    ctx.lineTo(sx,base+Math.sin(wx*freq)*amp+Math.sin(wx*freq*2.7+1.7)*amp*0.35);
  }
  ctx.lineTo(W+20,H+20);ctx.closePath();
  ctx.fillStyle=color;ctx.fill();
}
function drawTerrain(cx,cy){
  ctx.save();
  const world=WORLDS[save.world];
  ctx.beginPath();ctx.moveTo(-20,H+20);
  for(let sx=-20;sx<=W+20;sx+=6)ctx.lineTo(sx,groundY(sx+cx)-cy);
  ctx.lineTo(W+20,H+20);ctx.closePath();
  const g=ctx.createLinearGradient(0,H*0.3,0,H);
  g.addColorStop(0,world.ground[0]);g.addColorStop(1,world.ground[1]);
  ctx.fillStyle=g;ctx.fill();
  ctx.lineCap='round';
  for(let sx=-20;sx<W+20;sx+=12){
    const ex=Math.min(W+20,sx+12),mat=surfaceAt(cx+sx+6);
    ctx.beginPath();
    ctx.moveTo(sx,groundY(sx+cx)-cy);
    ctx.lineTo(ex,groundY(ex+cx)-cy);
    ctx.strokeStyle=mat.edge;ctx.lineWidth=8;ctx.stroke();
    ctx.strokeStyle=mat.detail;ctx.lineWidth=2;ctx.stroke();
  }
  for(let wx=Math.floor(cx/70)*70;wx<cx+W+70;wx+=70){
    const h=hash(Math.round(wx/70)),y=groundY(wx)-cy,mat=surfaceAt(wx);
    if((mat.name==='PACKED DIRT'||mat.name==='MUD')&&h<0.4){
      ctx.strokeStyle='#2e7d32';ctx.lineWidth=2;
      for(let q=-1;q<=1;q++){ctx.beginPath();ctx.moveTo(wx-cx+q*3,y-2);ctx.lineTo(wx-cx+q*5,y-10-h*8);ctx.stroke();}
    }else if(mat.name==='ROCK'&&h<0.72){
      ctx.fillStyle=mat.detail;ctx.beginPath();ctx.ellipse(wx-cx,y-3,4+h*4,2+h*2,0,0,7);ctx.fill();
    }else if(mat.name==='GRAVEL'&&h<0.78){
      ctx.fillStyle=mat.detail;ctx.beginPath();ctx.arc(wx-cx,y-3,2+h*3,0,7);ctx.fill();
      ctx.fillStyle='#ded0bd';ctx.beginPath();ctx.arc(wx-cx+4,y-5,1.5+h,0,7);ctx.fill();
    }else if(mat.name==='SAND'&&h<0.72){
      ctx.strokeStyle=mat.detail;ctx.lineWidth=1.5;ctx.beginPath();
      ctx.moveTo(wx-cx-5,y-3);ctx.lineTo(wx-cx+5,y-3-h*2);ctx.stroke();
    }else if(mat.name==='ICE'&&h<0.65){
      ctx.fillStyle=mat.detail;ctx.beginPath();ctx.arc(wx-cx,y-4,2+h*2,0,7);ctx.fill();
    }else if(mat.name==='MUD'&&h<0.55){
      ctx.fillStyle='#55402c';ctx.beginPath();ctx.ellipse(wx-cx,y-2,5+h*4,2+h,0,0,7);ctx.fill();
    }else if(mat.name==='PACKED DIRT'&&h<0.55){
      ctx.fillStyle='#6d4c41';ctx.beginPath();ctx.arc(wx-cx,y-3,3+h*4,0,7);ctx.fill();
    }
  }
  ctx.restore();
}
function drawSectionSign(x,y,label,color){
  ctx.strokeStyle='#59452c';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(x,y-2);ctx.lineTo(x,y-50);ctx.stroke();
  ctx.fillStyle='rgba(25,28,30,0.88)';rr(x-43,y-72,86,24,5);ctx.fill();
  ctx.strokeStyle=color;ctx.lineWidth=2;rr(x-43,y-72,86,24,5);ctx.stroke();
  ctx.fillStyle=color;ctx.font='bold 8px Verdana';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(label,x,y-60);
}
function drawRoadSections(cx,cy){
  for(const section of roadSectionsArr){
    if(section.type==='randomizer')continue;
    const sx=section.x-cx,ex=sx+section.width;
    if(ex<-80||sx>W+80)continue;
    if(section.type==='mud'){
      ctx.beginPath();
      for(let x=section.x;x<=section.x+section.width;x+=18){
        const px=x-cx,py=groundY(x)-cy;
        if(x===section.x)ctx.moveTo(px,py);else ctx.lineTo(px,py);
      }
      ctx.strokeStyle='rgba(76,51,31,0.82)';ctx.lineWidth=15;ctx.stroke();
      ctx.strokeStyle='rgba(164,125,72,0.82)';ctx.lineWidth=3;ctx.stroke();
      for(let x=section.x+35;x<section.x+section.width-20;x+=107){
        const y=groundY(x)-cy;
        ctx.fillStyle='rgba(53,39,29,0.62)';ctx.beginPath();ctx.ellipse(x-cx,y-3,18,4,0,0,7);ctx.fill();
        ctx.fillStyle='rgba(181,141,84,0.42)';ctx.beginPath();ctx.ellipse(x-cx-4,y-5,6,2,0,0,7);ctx.fill();
      }
    }else if(section.type==='bridge'||section.type==='metalBridge'){
      const metal=section.type==='metalBridge';
      for(let i=0;i<3;i++){
        const x=section.x+section.width*(0.14+i*0.36),y=groundY(x)-cy;
        ctx.strokeStyle=metal?'#37474f':'#62452e';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(x-cx,y+3);ctx.lineTo(x-cx,y+45);ctx.stroke();
        ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x-cx-12,y+45);ctx.lineTo(x-cx+12,y+45);ctx.stroke();
      }
      ctx.beginPath();
      for(let x=section.x;x<=section.x+section.width;x+=18){
        const px=x-cx,py=groundY(x)-cy-2;
        if(x===section.x)ctx.moveTo(px,py);else ctx.lineTo(px,py);
      }
      ctx.strokeStyle=metal?'#263238':'#573b2b';ctx.lineWidth=13;ctx.stroke();
      ctx.strokeStyle=metal?'#78909c':'#bb8952';ctx.lineWidth=8;ctx.stroke();
      for(let x=section.x+8;x<section.x+section.width;x+=25){
        const y=groundY(x)-cy-6;
        ctx.strokeStyle=metal?'#cfd8dc':'#62452e';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x-cx,y-2);ctx.lineTo(x-cx,y+3);ctx.stroke();
      }
      ctx.strokeStyle=metal?'#b0bec5':'#d2aa70';ctx.lineWidth=3;ctx.beginPath();
      ctx.moveTo(sx,groundY(section.x)-cy-18);ctx.lineTo(ex,groundY(section.x+section.width)-cy-18);ctx.stroke();
    }
    const label=ROAD_SECTION_INFO[section.type].label;
    const center=section.x+section.width/2;
    drawSectionSign(center-cx,groundY(center)-cy, label, ROAD_SECTION_INFO[section.type].color);
  }
}
// car with animated suspension: wheels drawn with compression offset + struts
function drawCarShape(sx,sy,ang,v,spins,cm,lean,knockedOut){
  ctx.save();ctx.translate(sx,sy);ctx.rotate(ang);
  for(let i=0;i<v.axles.length;i++){
    const lx=v.axles[i],spin=Array.isArray(spins)?(spins[i]||0):(spins||0);
    const eccentricOffset=v.eccentricity?Math.sin(spin)*v.eccentricity:0;
    const wy=v.wheelY+eccentricOffset-(cm?cm[i]*0.85:0); // visual compression
    ctx.strokeStyle='#31343a';ctx.lineWidth=4;
    ctx.beginPath();ctx.moveTo(lx,-v.bodyH*0.3);ctx.lineTo(lx,wy);ctx.stroke();
    ctx.strokeStyle='#e2b84f';ctx.lineWidth=2;
    ctx.beginPath();
    const sy0=-v.bodyH*0.18,sy1=wy-2,steps=6;
    for(let q=0;q<=steps;q++){
      const yy=sy0+(sy1-sy0)*q/steps;
      const xx=lx+(q===0||q===steps?0:(q%2?4:-4));
      q===0?ctx.moveTo(xx,yy):ctx.lineTo(xx,yy);
    }
    ctx.stroke();
    ctx.save();ctx.translate(lx,wy);ctx.rotate(spin);
    ctx.fillStyle='#1b1b1b';ctx.beginPath();ctx.arc(0,0,v.wheelR,0,7);ctx.fill();
    ctx.strokeStyle='#343434';ctx.lineWidth=2;
    for(let q=0;q<12;q++){
      const a=q*Math.PI/6;
      ctx.beginPath();ctx.moveTo(Math.cos(a)*(v.wheelR-1),Math.sin(a)*(v.wheelR-1));
      ctx.lineTo(Math.cos(a+0.12)*(v.wheelR+1),Math.sin(a+0.12)*(v.wheelR+1));ctx.stroke();
    }
    ctx.fillStyle='#5b5b5b';ctx.beginPath();ctx.arc(0,0,v.wheelR*0.55,0,7);ctx.fill();
    ctx.strokeStyle='#d8d8d8';ctx.lineWidth=3;
    for(let q=0;q<4;q++){ctx.beginPath();ctx.moveTo(0,0);
      ctx.lineTo(Math.cos(q*Math.PI/2)*v.wheelR*0.5,Math.sin(q*Math.PI/2)*v.wheelR*0.5);ctx.stroke();}
    ctx.fillStyle='#999';ctx.beginPath();ctx.arc(0,0,v.wheelR*0.16,0,7);ctx.fill();
    ctx.restore();
  }
  const bw=v.bodyW,bh=v.bodyH;
  ctx.fillStyle=v.color;rr(-bw/2,-bh/2+6,bw,bh-6,7);ctx.fill();
  const bodyShade=ctx.createLinearGradient(0,-bh/2,0,bh/2);
  bodyShade.addColorStop(0,'rgba(255,255,255,0.28)');
  bodyShade.addColorStop(0.55,'rgba(255,255,255,0)');
  bodyShade.addColorStop(1,'rgba(0,0,0,0.2)');
  ctx.fillStyle=bodyShade;rr(-bw/2,-bh/2+6,bw,bh-6,7);ctx.fill();
  ctx.strokeStyle='rgba(0,0,0,0.35)';ctx.lineWidth=2;rr(-bw/2,-bh/2+6,bw,bh-6,7);ctx.stroke();
  if(v.kind==='hopper'){
    ctx.strokeStyle='#e7c84d';ctx.lineWidth=5;ctx.beginPath();
    ctx.moveTo(-2,-bh/2+2);ctx.lineTo(-2,-bh/2-22);ctx.moveTo(2,-bh/2+2);ctx.lineTo(2,-bh/2-22);ctx.stroke();
    ctx.strokeStyle='#fff0a0';ctx.lineWidth=2;ctx.beginPath();
    for(let i=0;i<5;i++){const y=-bh/2-4-i*4;ctx.moveTo(-7,y);ctx.lineTo(7,y-2);}
    ctx.stroke();
  }else if(v.kind==='bulldozer'){
    ctx.fillStyle='#41474c';ctx.strokeStyle='#ffc857';ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(bw/2-8,-bh/2+2);ctx.lineTo(bw/2+16,-bh/2-2);
    ctx.lineTo(bw/2+25,bh/2+4);ctx.lineTo(bw/2-8,bh/2+4);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle='#d5d9dc';ctx.fillRect(bw/2+15,-bh/2+4,7,bh+2);
  }else if(v.kind==='aero'){
    ctx.fillStyle=v.color2;ctx.beginPath();ctx.moveTo(-bw*0.1,-bh/2+8);
    ctx.lineTo(bw*0.34,-bh/2-11);ctx.lineTo(bw*0.43,-bh/2+8);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.moveTo(-bw*0.35,bh/2-2);ctx.lineTo(-bw*0.48,bh/2+12);
    ctx.lineTo(-bw*0.16,bh/2+5);ctx.closePath();ctx.fill();
  }else if(v.kind==='eccentric'){
    ctx.strokeStyle=v.color2;ctx.lineWidth=3;ctx.beginPath();
    ctx.moveTo(-bw*0.38,bh/2+4);ctx.lineTo(bw*0.38,bh/2+4);ctx.stroke();
    ctx.fillStyle='#f6d5f0';ctx.beginPath();ctx.arc(0,-bh/2-3,4,0,7);ctx.fill();
  }else if(v.kind==='mudBeast'){
    ctx.fillStyle='#39472a';ctx.strokeStyle=v.color2;ctx.lineWidth=3;
    for(const x of [-bw*0.34,bw*0.34]){
      ctx.beginPath();ctx.arc(x,bh*0.12,v.wheelR+5,Math.PI,Math.PI*2);ctx.lineTo(x+v.wheelR+5,bh*0.22);ctx.lineTo(x-v.wheelR-5,bh*0.22);ctx.closePath();ctx.fill();ctx.stroke();
    }
    ctx.strokeStyle='#d4d8c0';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(bw*0.34,-bh/2+4);ctx.lineTo(bw*0.39,-bh/2-15);ctx.lineTo(bw*0.46,-bh/2-15);ctx.stroke();
    ctx.strokeStyle='#41474c';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(bw/2-4,bh/2+3);ctx.lineTo(bw/2+13,bh/2+8);ctx.stroke();
  }else if(v.kind==='bridgeRig'){
    ctx.fillStyle='#62452e';rr(-bw*0.04,-bh/2-8,bw*0.53,10,2);ctx.fill();
    ctx.strokeStyle=v.color2;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-bw*0.02,-bh/2-10);ctx.lineTo(bw*0.46,-bh/2-10);ctx.stroke();
    for(let i=0;i<4;i++){ctx.fillStyle=i%2?'#a77b48':'#c69b61';ctx.fillRect(-bw*0.02+i*10,-bh/2-7,7,7);}
    ctx.fillStyle='#303c43';ctx.fillRect(-bw*0.12,-bh/2-3,5,bh*0.42);
  }else if(v.kind==='stunt'){
    ctx.fillStyle=v.color2;ctx.beginPath();ctx.moveTo(-bw*0.44,-bh/2+7);ctx.lineTo(-bw*0.53,-bh/2-9);
    ctx.lineTo(-bw*0.25,-bh/2-4);ctx.lineTo(-bw*0.2,-bh/2+7);ctx.closePath();ctx.fill();
    ctx.strokeStyle='#34343a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(bw*0.32,-bh/2+4);ctx.lineTo(bw*0.38,-bh/2-13);ctx.lineTo(bw*0.49,-bh/2-13);ctx.stroke();
    ctx.fillStyle=v.color2;ctx.fillRect(bw*0.32,-bh/2-16,bw*0.2,4);
  }else if(v.kind==='quirky'){
    ctx.strokeStyle=v.color2;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,-bh/2+4);ctx.lineTo(3,-bh/2-17);ctx.stroke();
    ctx.fillStyle='#fff3c4';ctx.beginPath();ctx.arc(3,-bh/2-20,5,0,7);ctx.fill();
    ctx.strokeStyle='#30343a';ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(0,-bh/2-5,bw*0.32,7,0,0,7);ctx.stroke();
  }
  if(v.kind==='rally'){
    ctx.fillStyle=v.color2;ctx.fillRect(-bw*0.12,bh*0.04,bw*0.55,4);
    ctx.fillStyle='#fff4d6';ctx.fillRect(-bw*0.06,bh*0.19,bw*0.45,2);
  }else if(v.kind==='expedition'){
    ctx.fillStyle='#5e4934';rr(bw*0.17,-bh/2-3,bw*0.24,12,2);ctx.fill();
    ctx.strokeStyle=v.color2;ctx.lineWidth=3;ctx.beginPath();
    ctx.moveTo(bw*0.14,-bh/2-5);ctx.lineTo(bw*0.42,-bh/2-5);ctx.stroke();
  }else if(v.kind==='crawler'){
    ctx.strokeStyle='#252a2c';ctx.lineWidth=4;ctx.beginPath();
    ctx.moveTo(-bw*0.34,-bh/2+6);ctx.lineTo(-bw*0.30,-bh/2-17);
    ctx.lineTo(bw*0.30,-bh/2-17);ctx.lineTo(bw*0.34,-bh/2+6);ctx.stroke();
    ctx.fillStyle='#ffca55';ctx.beginPath();ctx.arc(-bw*0.18,-bh/2-13,3,0,7);ctx.arc(bw*0.18,-bh/2-13,3,0,7);ctx.fill();
  }else if(v.kind==='gyro'){
    ctx.strokeStyle=v.color2;ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(0,-bh*0.08,bw*0.3,bh*0.9,0,0,7);ctx.stroke();
    ctx.fillStyle=v.color2;ctx.fillRect(-4,-bh/2-15,8,7);
  }
  ctx.fillStyle=v.color;rr(-bw*0.32,-bh/2-12,bw*0.46,20,6);ctx.fill();
  ctx.strokeStyle='rgba(0,0,0,0.35)';rr(-bw*0.32,-bh/2-12,bw*0.46,20,6);ctx.stroke();
  ctx.fillStyle='#bfe6ff';rr(-bw*0.27,-bh/2-9,bw*0.20,13,3);ctx.fill();
  ctx.fillStyle=v.color2;rr(bw*0.16,-bh/2+8,bw*0.30,5,2);ctx.fill();
  ctx.fillStyle='#fff7ae';ctx.beginPath();ctx.arc(bw/2-3,-bh/2+12,3.5,0,7);ctx.fill();
  if(input.brake){
    ctx.shadowColor='#ff2e22';ctx.shadowBlur=10;
    ctx.fillStyle='#ff3022';rr(-bw/2+1,-bh/2+10,7,8,2);ctx.fill();
    ctx.shadowBlur=0;
  }else{
    ctx.fillStyle='#a92f2a';rr(-bw/2+1,-bh/2+10,7,8,2);ctx.fill();
  }
  if(v.kind==='rocket'){
    ctx.fillStyle='#e6e2eb';rr(-bw/2-10,-bh/2+10,20,12,4);ctx.fill();
    ctx.fillStyle='#ff8a3d';ctx.beginPath();ctx.moveTo(-bw/2-10,-bh/2+11);ctx.lineTo(-bw/2-24,-bh/2+16);ctx.lineTo(-bw/2-10,-bh/2+21);ctx.closePath();ctx.fill();
  }
  ctx.save();ctx.translate(0,-bh/2-8);
  ctx.rotate(knockedOut?-0.95:(lean||0));
  if(knockedOut)ctx.translate(-3,3);
  ctx.fillStyle='#31505a';rr(-8,-10,16,19,5);ctx.fill();
  ctx.fillStyle='#f1c27d';ctx.beginPath();ctx.arc(0,-18,8,0,7);ctx.fill();
  ctx.fillStyle=v.color2;ctx.beginPath();ctx.arc(0,-18,9,Math.PI,0);ctx.fill();
  ctx.strokeStyle='#fff';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,-18,9,Math.PI,0);ctx.stroke();
  ctx.fillStyle='#333';ctx.fillRect(2,-20,6,3);
  if(knockedOut){
    ctx.strokeStyle='#d32f2f';ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(-3,-21);ctx.lineTo(1,-17);ctx.moveTo(1,-21);ctx.lineTo(-3,-17);ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
}
function drawCoinIcon(x,y,r){
  ctx.fillStyle='#ffd23c';ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();
  ctx.strokeStyle='#c89000';ctx.lineWidth=2;ctx.stroke();
  ctx.fillStyle='#c89000';ctx.font='bold '+r+'px Verdana';
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('$',x,y+1);
}
function drawDiamondIcon(x,y,r){
  ctx.save();ctx.translate(x,y);
  ctx.fillStyle='#68e5ff';ctx.strokeStyle='#d5fbff';ctx.lineWidth=1.5;
  ctx.beginPath();ctx.moveTo(0,-r);ctx.lineTo(r*0.78,-r*0.25);ctx.lineTo(r*0.55,r);
  ctx.lineTo(-r*0.55,r);ctx.lineTo(-r*0.78,-r*0.25);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.strokeStyle='rgba(12,104,151,0.7)';ctx.lineWidth=1;
  ctx.beginPath();ctx.moveTo(-r*0.78,-r*0.25);ctx.lineTo(r*0.78,-r*0.25);
  ctx.moveTo(0,-r);ctx.lineTo(0,r);ctx.moveTo(-r*0.78,-r*0.25);ctx.lineTo(0,r);ctx.moveTo(r*0.78,-r*0.25);ctx.lineTo(0,r);ctx.stroke();
  ctx.restore();
}

function drawGravityBands(cx){
  for(const zone of gravityZonesArr){
    const sx=zone.x-cx,width=zone.width,mode=GRAVITY_MODES[zone.mode];
    if(sx>W||sx+width<0)continue;
    ctx.save();ctx.globalAlpha=0.11;ctx.fillStyle=mode.color;ctx.fillRect(sx,0,width,H);ctx.restore();
    ctx.save();ctx.globalAlpha=0.45;ctx.strokeStyle=mode.color;ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(sx,0);ctx.lineTo(sx,H);ctx.moveTo(sx+width,0);ctx.lineTo(sx+width,H);ctx.stroke();
    ctx.globalAlpha=1;
    const center=sx+width/2;
    if(center>-100&&center<W+100){
      ctx.fillStyle='rgba(0,0,0,0.6)';rr(center-74,96,148,28,8);ctx.fill();
      ctx.strokeStyle=mode.color;ctx.lineWidth=2;rr(center-74,96,148,28,8);ctx.stroke();
      ctx.fillStyle=mode.color;ctx.font='bold 11px Verdana';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText(mode.name+' GRAVITY',center,110);
    }
    ctx.restore();
  }
}
function drawLaunchRamps(cx,cy){
  for(const ramp of rampsArr){
    const sx=ramp.x-cx,ex=sx+ramp.width;
    if(ex<-30||sx>W+30)continue;
    const y0=groundY(ramp.x)-cy,y1=groundY(ramp.x+ramp.width)-cy;
    ctx.save();ctx.globalAlpha=ramp.triggered?0.48:1;
    ctx.fillStyle='#ff9f32';ctx.strokeStyle='#fff0a6';ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(sx,y0);ctx.lineTo(ex,y1-52);ctx.lineTo(ex,y1);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.strokeStyle='#fff3c0';ctx.lineWidth=3;
    for(let i=0;i<3;i++){
      const t=0.25+i*0.22,x=sx+ramp.width*t,y=y0+(y1-52-y0)*t;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+13,y-8);ctx.stroke();
    }
    ctx.fillStyle='#ffe082';ctx.font='bold 9px Verdana';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(ramp.triggered?'LAUNCHED':'SPRING PAD',sx+ramp.width*0.5,y0-20);
    ctx.restore();
  }
}
function drawRollingBalls(cx,cy){
  for(const ball of ballsArr){
    const sx=ball.x-cx,sy=ball.y-cy,r=ball.radius;
    if(sx<-r-10||sx>W+r+10)continue;
    ctx.save();ctx.translate(sx,sy);ctx.rotate(ball.spin);
    const sphere=ctx.createRadialGradient(-r*0.34,-r*0.4,2,0,0,r);
    sphere.addColorStop(0,'#fff6d8');sphere.addColorStop(0.24,ball.color);sphere.addColorStop(1,'#243038');
    ctx.fillStyle='rgba(0,0,0,0.24)';ctx.beginPath();ctx.ellipse(4,r*0.88,r*0.9,r*0.22,0,0,7);ctx.fill();
    ctx.fillStyle=sphere;ctx.strokeStyle='rgba(20,25,30,0.72)';ctx.lineWidth=2;
    ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.fill();ctx.stroke();
    ctx.strokeStyle='rgba(255,255,255,0.62)';ctx.lineWidth=2;
    ctx.beginPath();ctx.ellipse(0,0,r*0.36,r*0.95,0,0,7);ctx.stroke();
    ctx.beginPath();ctx.ellipse(0,0,r*0.95,r*0.32,0,0,7);ctx.stroke();
    ctx.fillStyle='rgba(255,255,255,0.8)';ctx.beginPath();ctx.arc(-r*0.32,-r*0.38,Math.max(2,r*0.1),0,7);ctx.fill();
    ctx.restore();
  }
}
function drawRandomizerSpots(cx,cy){
  for(const spot of randomizerSpotsArr){
    if(spot.triggered&&runTime>spot.revealUntil)continue;
    const sx=spot.x-cx,center=sx+spot.width/2,gy=groundY(spot.x+spot.width/2)-cy;
    if(center<-100||center>W+100)continue;
    const effectColor=spot.effect==='BOUNCY BALLS'?'#ffab40':spot.effect==='MEGA LAUNCH'?'#ffe082':'#ce93d8';
    ctx.save();
    ctx.globalAlpha=spot.triggered?0.68:1;
    ctx.fillStyle=spot.triggered?effectColor:'#c47aff';
    ctx.strokeStyle='#fff3c4';ctx.lineWidth=2;
    ctx.beginPath();ctx.ellipse(center,gy-2,spot.width*0.57,8,0,0,7);ctx.fill();ctx.stroke();
    ctx.strokeStyle='#f0d7ff';ctx.lineWidth=4;
    ctx.beginPath();ctx.moveTo(center,gy-6);ctx.lineTo(center,gy-76);ctx.stroke();
    ctx.fillStyle='rgba(28,18,45,0.92)';rr(center-48,gy-106,96,34,8);ctx.fill();
    ctx.strokeStyle=effectColor;ctx.lineWidth=2;rr(center-48,gy-106,96,34,8);ctx.stroke();
    ctx.fillStyle=effectColor;ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='bold 17px Verdana';ctx.fillText(spot.triggered?'!':'?',center,gy-93);
    ctx.font='bold 8px Verdana';
    ctx.fillText(spot.triggered?spot.effect:'MYSTERY SPOT',center,gy-81);
    ctx.restore();
  }
}

// ---------------- Screens ----------------
function drawWorld(){
  drawBackground(camX);
  drawGravityBands(camX);
  drawTerrain(camX,camY);
  drawRoadSections(camX,camY);
  drawLaunchRamps(camX,camY);
  drawRollingBalls(camX,camY);
  drawRandomizerSpots(camX,camY);
  const visibleMarker=Math.floor(Math.max(0,(camX-START_X)/PPM)/500)*500;
  const markers=[visibleMarker,visibleMarker+500,visibleMarker+1000];
  if(lastCheckpointDist>0)markers.push(lastCheckpointDist);
  for(const marker of [...new Set(markers)].sort((a,b)=>a-b)){
    const mx=START_X+marker*PPM,sx=mx-camX,gy=groundY(mx)-camY;
    if(sx<-30||sx>W+30)continue;
    const active=marker===lastCheckpointDist&&lastCheckpointDist>0;
    const passed=marker<lastCheckpointDist;
    ctx.strokeStyle=active?'#00e5ff':passed?'#80deea':'#f4f1dc';ctx.lineWidth=active?6:4;
    ctx.beginPath();ctx.moveTo(sx,gy-5);ctx.lineTo(sx,gy-76);ctx.stroke();
    ctx.fillStyle=active?'#00e5ff':passed?'#00acc1':'#29b6f6';ctx.beginPath();
    ctx.moveTo(sx,gy-76);ctx.lineTo(sx+30,gy-65);ctx.lineTo(sx,gy-54);ctx.closePath();ctx.fill();
    ctx.fillStyle='#fff';ctx.font='bold 10px Verdana';ctx.textAlign='left';ctx.textBaseline='middle';
    ctx.fillText(marker+'m',sx+3,gy-65);
    if(active){
      ctx.fillStyle='#00e5ff';ctx.font='bold 8px Verdana';ctx.textAlign='center';
      ctx.fillText('ACTIVE',sx,gy-88);
    }
  }
  if(save.best>0){
    const bestX=START_X+save.best*PPM,sx=bestX-camX;
    if(sx>-24&&sx<W+24){
      ctx.save();ctx.globalAlpha=0.78;ctx.setLineDash([7,6]);ctx.strokeStyle='#ffe082';ctx.lineWidth=2;
      ctx.beginPath();ctx.moveTo(sx,0);ctx.lineTo(sx,H);ctx.stroke();ctx.setLineDash([]);
      ctx.fillStyle='rgba(32,27,17,0.86)';rr(Math.max(8,Math.min(W-108,sx-48)),H*0.24,96,24,6);ctx.fill();
      ctx.strokeStyle='#ffe082';ctx.lineWidth=1.5;rr(Math.max(8,Math.min(W-108,sx-48)),H*0.24,96,24,6);ctx.stroke();
      ctx.fillStyle='#ffe082';ctx.font='bold 9px Verdana';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText('BEST '+save.best+'m',Math.max(56,Math.min(W-56,sx)),H*0.24+12);ctx.restore();
    }
  }
  for(const c of coinsArr){
    if(c.taken)continue;
    const sx=c.x-camX,sy=c.y-camY;
    if(sx<-40||sx>W+40)continue;
    const s=Math.abs(Math.cos(gameTime*4+c.ph));
    ctx.save();ctx.translate(sx,sy);ctx.scale(Math.max(0.15,s),1);
    drawCoinIcon(0,0,13);ctx.restore();
  }
  for(const d of diamondsArr){
    if(d.taken)continue;
    const sx=d.x-camX,sy=d.y-camY;
    if(sx<-40||sx>W+40)continue;
    const scale=Math.abs(Math.cos(gameTime*4+d.ph));
    ctx.save();ctx.translate(sx,sy);ctx.scale(Math.max(0.25,scale),1);
    drawDiamondIcon(0,0,13);ctx.restore();
  }
  for(const f of fuelsArr){
    if(f.taken)continue;
    const sx=f.x-camX,sy=f.y-camY+Math.sin(gameTime*3+f.x)*3;
    if(sx<-40||sx>W+40)continue;
    ctx.save();ctx.translate(sx,sy);
    ctx.fillStyle='#e53935';rr(-12,-16,24,30,4);ctx.fill();
    ctx.fillStyle='#b71c1c';rr(-12,-16,24,8,4);ctx.fill();
    ctx.fillStyle='#fff';rr(-8,-4,16,11,2);ctx.fill();
    ctx.fillStyle='#e53935';ctx.font='bold 8px Verdana';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText('FUEL',0,2);
    ctx.strokeStyle='#7f0000';ctx.lineWidth=2;rr(-12,-16,24,30,4);ctx.stroke();
    ctx.restore();
  }
  for(const p of particles){
    ctx.globalAlpha=1-p.t/p.life;ctx.fillStyle=p.color;
    ctx.beginPath();ctx.arc(p.x-camX,p.y-camY,p.r,0,7);ctx.fill();
  }
  ctx.globalAlpha=1;
  if(car)drawCarShape(car.x-camX,car.y-camY,car.angle,VEHICLES[save.veh],wheelSpin,comp,car.driverLean,car.driverKnockout);
  if(state==='play'&&(input.boostKey||input.boostTouch)&&boostMeter>0){
    ctx.save();ctx.globalAlpha=0.28+0.12*Math.sin(gameTime*28);ctx.strokeStyle='#c7fbff';ctx.lineWidth=2;
    for(let i=0;i<12;i++){
      const y=(i*97+gameTime*520)%H,x=i%2===0?8+(i*29)%Math.max(1,W*0.2):W-8-(i*29)%Math.max(1,W*0.2);
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(i%2===0?18:-18),y-26);ctx.stroke();
    }
    ctx.restore();
  }
  for(const p of popups){
    ctx.globalAlpha=Math.max(0,1-p.t/1.4);
    ctx.font='bold 20px Verdana';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.strokeStyle='rgba(0,0,0,0.6)';ctx.lineWidth=4;
    const sx=p.x-camX,sy=p.y-camY-p.t*45;
    ctx.strokeText(p.txt,sx,sy);ctx.fillStyle=p.color;ctx.fillText(p.txt,sx,sy);
  }
  ctx.globalAlpha=1;
}
