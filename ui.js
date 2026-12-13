'use strict';
// ---------------- Draw helpers ----------------
function rr(x,y,w,h,r){
  ctx.beginPath();ctx.moveTo(x+r,y);
  ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();
}
function uiButton(x,y,w,h,label,cb,opts){
  opts=opts||{};
  uiButtons.push({x,y,w,h,hold:opts.hold||null,cb:()=>{sndClick();cb();}});
  ctx.fillStyle='rgba(0,0,0,0.3)';rr(x+3,y+4,w,h,10);ctx.fill();
  ctx.fillStyle=opts.disabled?'#8d8d8d':(opts.color||'#4caf50');rr(x,y,w,h,10);ctx.fill();
  ctx.strokeStyle='rgba(255,255,255,0.65)';ctx.lineWidth=2;rr(x,y,w,h,10);ctx.stroke();
  ctx.fillStyle='#fff';ctx.font='bold '+(opts.font||18)+'px Verdana';
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(label,x+w/2,y+h/2+1);
}
function drawHUD(){
  ctx.textAlign='left';ctx.textBaseline='alphabetic';
  ctx.font='bold 26px Verdana';
  ctx.strokeStyle='rgba(0,0,0,0.5)';ctx.lineWidth=4;
  ctx.strokeText(dist+' m',14,38);ctx.fillStyle='#fff';ctx.fillText(dist+' m',14,38);
  ctx.font='bold 13px Verdana';
  ctx.strokeText('BEST '+save.best+' m',14,58);ctx.fillStyle='#ffe082';ctx.fillText('BEST '+save.best+' m',14,58);
  const fw=Math.min(180,W*0.48),fx=14,fy=72,pct=Math.max(0,car.fuel/maxFuel());
  ctx.fillStyle='rgba(0,0,0,0.4)';rr(fx,fy,fw,18,9);ctx.fill();
  const blink=pct<0.25&&((gameTime*4|0)%2===0);
  ctx.fillStyle=pct>0.5?'#4caf50':pct>0.25?'#ff9800':blink?'#ff1744':'#e53935';
  if(pct>0){rr(fx+2,fy+2,Math.max(4,(fw-4)*pct),14,7);ctx.fill();}
  ctx.strokeStyle='#fff';ctx.lineWidth=2;rr(fx,fy,fw,18,9);ctx.stroke();
  ctx.fillStyle='#fff';ctx.font='bold 11px Verdana';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText('FUEL',fx+fw/2,fy+10);
  const material=surfaceAt(car.x);
  ctx.textAlign='left';ctx.font='bold 10px Verdana';ctx.fillStyle=material.edge;
  ctx.fillText('SURFACE: '+material.name,fx,fy+64);
  ctx.fillStyle=activeGravityMode.color;
  ctx.fillText('GRAVITY: '+activeGravityMode.name,fx,fy+78);
  const boostPct=Math.max(0,boostMeter/boostCapacity()),boostY=fy+26;
  ctx.fillStyle='rgba(0,0,0,0.42)';rr(fx,boostY,fw,16,8);ctx.fill();
  if(boostPct>0){ctx.fillStyle='#39d8ef';rr(fx+2,boostY+2,Math.max(3,(fw-4)*boostPct),12,6);ctx.fill();}
  ctx.strokeStyle='#d5fbff';ctx.lineWidth=1.5;rr(fx,boostY,fw,16,8);ctx.stroke();
  ctx.fillStyle='#fff';ctx.font='bold 10px Verdana';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText('NITRO',fx+fw/2,boostY+8);
  drawCoinIcon(W-92,70,11);
  ctx.textAlign='left';ctx.font='bold 20px Verdana';
  ctx.strokeStyle='rgba(0,0,0,0.5)';ctx.lineWidth=4;
  ctx.strokeText(''+runCoins,W-76,77);ctx.fillStyle='#ffd23c';ctx.fillText(''+runCoins,W-76,77);
  drawDiamondIcon(W-91,108,10);
  ctx.textAlign='left';ctx.font='bold 16px Verdana';ctx.strokeStyle='rgba(0,0,0,0.5)';ctx.lineWidth=4;
  ctx.strokeText(''+save.diamonds,W-76,114);ctx.fillStyle='#8be9ff';ctx.fillText(''+save.diamonds,W-76,114);
  drawRoadPreview();
  uiButton(W-181,8,38,40,'R',startRun,{color:'#ff9800',font:16});
  uiButton(W-136,8,38,40,save.muted?'×':'♪',toggleMute,{color:'#607d8b',font:16});
  uiButton(W-91,8,38,40,'G',()=>{garageReturn='play';navigateTo('garage');},{color:'#8e5bb7',font:16});
  uiButton(W-46,8,38,40,'Ⅱ',()=>togglePause(),{color:'#607d8b',font:16});
  const kmh=Math.round(Math.abs(car.vx)/PPM*3.6);
  const gaugeX=W/2,gaugeY=H-112,gaugeR=31;
  ctx.fillStyle='rgba(0,0,0,0.35)';ctx.beginPath();ctx.arc(gaugeX,gaugeY,gaugeR,0,7);ctx.fill();
  ctx.strokeStyle='rgba(255,255,255,0.8)';ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(gaugeX,gaugeY,gaugeR-3,Math.PI,Math.PI*2);ctx.stroke();
  for(let tick=0;tick<=4;tick++){
    const a=Math.PI+Math.PI*tick/4;
    ctx.beginPath();ctx.moveTo(gaugeX+Math.cos(a)*(gaugeR-8),gaugeY+Math.sin(a)*(gaugeR-8));
    ctx.lineTo(gaugeX+Math.cos(a)*(gaugeR-4),gaugeY+Math.sin(a)*(gaugeR-4));ctx.stroke();
  }
  const needle=Math.PI+Math.PI*Math.min(1,kmh/120);
  ctx.strokeStyle='#ff5252';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(gaugeX,gaugeY);
  ctx.lineTo(gaugeX+Math.cos(needle)*(gaugeR-10),gaugeY+Math.sin(needle)*(gaugeR-10));ctx.stroke();
  ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(gaugeX,gaugeY,3,0,7);ctx.fill();
  ctx.textAlign='center';ctx.font='bold 11px Verdana';
  ctx.strokeStyle='rgba(0,0,0,0.6)';ctx.lineWidth=3;
  ctx.strokeText(kmh+' km/h',gaugeX,gaugeY+17);ctx.fillStyle='#fff';ctx.fillText(kmh+' km/h',gaugeX,gaugeY+17);
  const gear=Math.max(1,Math.min(5,Math.floor(kmh/32)+1));
  const rpm=Math.round(850+Math.min(6100,Math.abs(car.vx)/PPM*22/gear)+(input.gas?450:0));
  ctx.font='bold 9px Verdana';ctx.fillStyle='#ffe082';
  ctx.strokeText('G'+gear+'  '+rpm+' RPM',gaugeX,gaugeY-25);ctx.fillText('G'+gear+'  '+rpm+' RPM',gaugeX,gaugeY-25);
  if(car.vx<-15){
    ctx.font='bold 9px Verdana';ctx.fillStyle='#ff8a80';
    ctx.fillText('REVERSE',gaugeX,gaugeY-13);
  }
  ctx.fillStyle='#fff';ctx.font='bold 10px Verdana';ctx.textAlign='center';
  ctx.fillText(lastCheckpointDist>0?
    'CHECKPOINT '+lastCheckpointDist+'m  ·  STREAK x'+checkpointStreak:
    'NEXT CHECKPOINT '+nextCheckpoint+'m',W/2,114);

  ctx.textBaseline='middle';
  const safeBottom=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-bottom'))||10;
  const controlH=Math.min(72,Math.max(56,H*0.13));
  const gap=7,clusterLimit=Math.max(96,(W-24-2*gap)/2);
  const actionW=Math.min(66,Math.max(48,Math.min(controlH*0.92,clusterLimit-55)));
  const pedalW=Math.max(48,Math.min(96,clusterLimit-actionW-gap));
  const clusterW=pedalW+actionW+gap;
  const py=H-controlH-Math.max(8,safeBottom);
  const leftX=12,rightX=W-12-clusterW;
  uiButton(leftX,py,pedalW,controlH,'BRAKE',()=>{},
    {color:input.brake?'#d8433e':'#a83230',font:11,hold:'brake'});
  const jumpLabel=jumpCooldown>0?'JUMP '+jumpCooldown.toFixed(1):'JUMP';
  uiButton(leftX+pedalW+gap,py,actionW,controlH,jumpLabel,queueJump,
    {color:jumpCooldown>0?'#607d8b':'#039be5',font:10});
  uiButton(rightX,py,pedalW,controlH,'GAS',()=>{},
    {color:input.gas?'#388e3c':'#287c32',font:12,hold:'gas'});
  uiButton(rightX+pedalW+gap,py,actionW,controlH,'BOOST',()=>{},
    {color:(input.boostKey||input.boostTouch)?'#00acc1':'#00838f',font:10,hold:'boost'});
}
function drawMenu(){
  drawBackground(menuCam);
  drawTerrain(menuCam,menuCamY);
  const v=VEHICLES[save.veh];
  const wx=menuCam+W*0.45,gy=groundY(wx);
  drawCarShape(W*0.45,gy-menuCamY-(v.wheelY+v.wheelR)+2+Math.sin(gameTime*2)*1.5,Math.atan(slopeAt(wx)),v,gameTime*3,null);
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='900 '+Math.min(64,W*0.11)+'px Verdana';
  ctx.strokeStyle='#1b5e20';ctx.lineWidth=10;
  ctx.strokeText('HILL CLIMB 3',W/2,H*0.16);
  ctx.fillStyle='#66d06a';ctx.fillText('HILL CLIMB 3',W/2,H*0.16);
  ctx.font='900 '+Math.min(30,W*0.05)+'px Verdana';
  ctx.strokeStyle='#7a4a21';ctx.lineWidth=6;
  ctx.strokeText('O F F - R O A D',W/2,H*0.16+Math.min(64,W*0.11)*0.7);
  ctx.fillStyle='#ffd23c';ctx.fillText('O F F - R O A D',W/2,H*0.16+Math.min(64,W*0.11)*0.7);
  drawCoinIcon(W/2-70,34,12);
  ctx.textAlign='left';ctx.font='bold 20px Verdana';ctx.fillStyle='#ffd23c';
  ctx.strokeStyle='rgba(0,0,0,0.5)';ctx.lineWidth=4;
  ctx.strokeText(''+save.coins,W/2-52,36);ctx.fillText(''+save.coins,W/2-52,36);
  drawDiamondIcon(W/2+42,34,10);
  ctx.font='bold 16px Verdana';ctx.fillStyle='#8be9ff';
  ctx.strokeText(''+save.diamonds,W/2+58,36);ctx.fillText(''+save.diamonds,W/2+58,36);
  ctx.textAlign='center';ctx.font='bold 14px Verdana';ctx.fillStyle='#fff';
  ctx.strokeText('BEST: '+save.best+' m',W/2,60);ctx.fillText('BEST: '+save.best+' m',W/2,60);
  ctx.font='bold 11px Verdana';ctx.fillStyle=WORLDS[save.world].accent;
  ctx.fillText(WORLDS[save.world].name,W/2,82);
  const compact=H<500,navY=H*(compact?0.34:0.405),navGap=7,navW=(W-28-navGap*2)/3;
  uiButton(14,navY,navW,36,'VEHICLES',()=>{vehiclePage=0;navigateTo('vehicles');},{color:'#455a64',font:11});
  uiButton(14+navW+navGap,navY,navW,36,'WORLDS',()=>navigateTo('worlds'),{color:'#455a64',font:11});
  uiButton(14+(navW+navGap)*2,navY,navW,36,'ROUTE',()=>navigateTo('route'),{color:'#455a64',font:11});
  const vy=H*(compact?0.50:0.60),locked=!save.unlocked[save.veh];
  uiButton(W/2-160,vy-22,44,44,'◀',()=>{save.veh=(save.veh+VEHICLES.length-1)%VEHICLES.length;persist();},{color:'#78909c'});
  uiButton(W/2+116,vy-22,44,44,'▶',()=>{save.veh=(save.veh+1)%VEHICLES.length;persist();},{color:'#78909c'});
  ctx.fillStyle='#fff';ctx.font='bold 22px Verdana';
  ctx.strokeStyle='rgba(0,0,0,0.55)';ctx.lineWidth=4;
  ctx.strokeText(v.name,W/2,vy);ctx.fillText(v.name,W/2,vy);
  ctx.font='bold 12px Verdana';ctx.fillStyle='#e3f2fd';
  const stats=v.axles.length*2+'x'+v.axles.length+'   POWER '+(v.engine/1000).toFixed(1)+'   GRIP '+v.grip.toFixed(2);
  ctx.strokeText(stats,W/2,vy+22);ctx.fillText(stats,W/2,vy+22);
  if(locked){
    uiButton(W/2-90,vy+34,180,48,'BUY  '+v.price,()=>{
      if(save.coins>=v.price){save.coins-=v.price;save.unlocked[save.veh]=true;persist();}
    },{color:save.coins>=v.price?'#ff9800':'#8d8d8d'});
  }else{
    uiButton(W/2-100,vy+34,200,54,'START',startRun,{color:'#4caf50',font:22});
  }
  uiButton(W/2-100,vy+100,200,48,'GARAGE',()=>{garageReturn='menu';navigateTo('garage');},{color:'#ff9800'});
  uiButton(W-52,8,42,42,save.muted?'✕':'♪',toggleMute,{color:'#607d8b',font:16});
  uiButton(W-160,8,98,42,'RESET',()=>{
    if(window.confirm('Are you sure you want to reset all saved progress?')){
      fullResetGame();
    }
  },{color:'#b23b37',font:13});
  if(gameTime<saveToastUntil){ctx.fillStyle=saveToastText==='SAVE FAILED'?'#ff8a80':'#80de81';ctx.font='bold 10px Verdana';ctx.textAlign='center';ctx.fillText(saveToastText,W-110,62);}
  ctx.fillStyle='rgba(255,255,255,0.85)';ctx.font='bold '+Math.max(9,Math.min(11,W*0.032))+'px Verdana';
  ctx.fillText('GAS →/D   BRAKE ←/A   JUMP ↑/W   BOOST SPACE/SHIFT',W/2,H-14);
}
function drawGarage(){
  drawBackground(menuCam);
  drawTerrain(menuCam,menuCamY);
  ctx.fillStyle='rgba(0,0,0,0.45)';ctx.fillRect(0,0,W,H);
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='900 38px Verdana';ctx.fillStyle='#ffd23c';
  ctx.strokeStyle='rgba(0,0,0,0.6)';ctx.lineWidth=6;
  ctx.strokeText('GARAGE',W/2,50);ctx.fillText('GARAGE',W/2,50);
  drawCoinIcon(W/2-60,90,12);
  ctx.textAlign='left';ctx.font='bold 20px Verdana';
  ctx.strokeText(''+save.coins,W/2-42,92);ctx.fillText(''+save.coins,W/2-42,92);
  drawDiamondIcon(W/2+46,90,10);
  ctx.textAlign='left';ctx.font='bold 18px Verdana';ctx.fillStyle='#8be9ff';
  ctx.fillText(''+save.diamonds,W/2+62,92);
  const paintColors=['#d23c2a','#3a7bd5','#2fbf71','#d59a38','#526b86','#8b4bc1','#f4f1dc'];
  const swatch=Math.min(28,Math.max(16,(W-70)/7)),gap=5,paintW=paintColors.length*swatch+(paintColors.length-1)*gap;
  for(let i=0;i<paintColors.length;i++){
    const color=paintColors[i],x=(W-paintW)/2+i*(swatch+gap),selected=VEHICLES[save.veh].color===color;
    uiButton(x,112,swatch,swatch,selected?'✓':'',()=>{
      VEHICLES[save.veh].color=color;save.paint[save.veh]=color;persist();
    },{color:color,font:14});
  }
  const startY=151,rowH=Math.max(27,Math.min(58,(H-180)/UPG.length));
  const pipX=Math.min(190,Math.max(95,W*0.32));
  const pipW=Math.max(42,Math.min(150,W-150-10-pipX));
  for(let i=0;i<UPG.length;i++){
    const u=UPG[i],lvl=save.upg[u.key],y=startY+i*rowH;
    ctx.fillStyle='rgba(255,255,255,0.1)';rr(14,y,W-28,rowH-10,10);ctx.fill();
    ctx.textAlign='left';ctx.font='bold 15px Verdana';ctx.fillStyle='#fff';
    ctx.fillText(u.name,26,y+rowH/2-5);
    const pw=pipW/u.max;
    for(let j=0;j<u.max;j++){
      ctx.fillStyle=j<lvl?'#4caf50':'rgba(255,255,255,0.25)';
      rr(pipX+j*pw,y+rowH/2-12,pw-3,12,3);ctx.fill();
    }
    if(u.key==='boost'){
      const refillCost=8,canRefill=garageReturn==='play'&&car&&boostMeter<boostCapacity()&&save.diamonds>=refillCost;
      uiButton(W-150,y+5,52,Math.max(17,rowH-10),'FILL '+refillCost+'D',()=>{
        if(garageReturn==='play'&&car&&boostMeter<boostCapacity()&&save.diamonds>=refillCost){
          save.diamonds-=refillCost;boostMeter=boostCapacity();persist();
        }
      },{color:canRefill?'#00838f':'#777',font:Math.max(8,Math.min(10,rowH*0.2))});
      if(lvl>=u.max){
        uiButton(W-90,y+5,64,Math.max(17,rowH-10),'MAX',()=>{},{disabled:true,font:Math.max(8,Math.min(10,rowH*0.2))});
      }else{
        const c=upgCost(u),balance=save.diamonds;
        uiButton(W-90,y+5,64,Math.max(17,rowH-10),'UP '+c+'D',()=>{
          if(save.diamonds>=c){save.diamonds-=c;save.upg.boost++;persist();}
        },{color:balance>=c?'#4caf50':'#8d8d8d',font:Math.max(8,Math.min(10,rowH*0.2))});
      }
    }else if(lvl>=u.max){
      uiButton(W-150,y+5,124,Math.max(17,rowH-10),'MAX',()=>{},{disabled:true,font:Math.max(9,Math.min(15,rowH*0.34))});
    }else{
      const c=upgCost(u);
      const balance=u.currency==='diamonds'?save.diamonds:save.coins;
      uiButton(W-150,y+5,124,Math.max(17,rowH-10),'UP '+c+(u.currency==='diamonds'?' DIA':''),()=>{
        const funds=u.currency==='diamonds'?save.diamonds:save.coins;
        if(funds>=c){
          if(u.currency==='diamonds')save.diamonds-=c;else save.coins-=c;
          save.upg[u.key]++;persist();
        }
      },{color:balance>=c?'#4caf50':'#8d8d8d',font:Math.max(9,Math.min(15,rowH*0.34))});
    }
  }
  uiButton(16,16,90,40,garageReturn==='play'?'RESUME':'← BACK',goBack,{color:'#78909c',font:14});
  uiButton(W-120,16,104,36,'SAVE',()=>{saveToastText=persist()?'SAVED':'SAVE FAILED';saveToastUntil=gameTime+1.5;},{color:'#1e8e70',font:14});
  if(gameTime<saveToastUntil){ctx.fillStyle=saveToastText==='SAVE FAILED'?'#ff8a80':'#80de81';ctx.font='bold 11px Verdana';ctx.textAlign='center';ctx.fillText(saveToastText,W-68,66);}
  ctx.textAlign='center';ctx.font='bold 12px Verdana';ctx.fillStyle='rgba(255,255,255,0.7)';
  ctx.fillText('UPGRADES APPLY TO ALL VEHICLES',W/2,Math.min(H-14,startY+UPG.length*rowH+9));
}
function drawVehicles(){
  drawBackground(menuCam);drawTerrain(menuCam,menuCamY);
  ctx.fillStyle='rgba(0,0,0,0.52)';ctx.fillRect(0,0,W,H);
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='900 30px Verdana';ctx.fillStyle='#ffe082';ctx.fillText('VEHICLE SELECT',W/2,48);
  const cols=2,perPage=6,pages=Math.ceil(VEHICLES.length/perPage),gap=8,cardW=(W-28-gap)/2;
  vehiclePage=Math.max(0,Math.min(pages-1,vehiclePage));
  const cardH=Math.min(104,Math.max(46,(H-174)/3.35)),first=vehiclePage*perPage;
  for(let slot=0;slot<perPage;slot++){
    const i=first+slot;
    if(i>=VEHICLES.length)continue;
    const v=VEHICLES[i],row=Math.floor(slot/cols),col=slot%cols,x=14+col*(cardW+gap),y=94+row*(cardH+7);
    const open=save.unlocked[i],selected=save.veh===i;
    uiButton(x,y,cardW,cardH,v.name,()=>{
      if(open){save.veh=i;persist();}
      else if(save.coins>=v.price){save.coins-=v.price;save.unlocked[i]=true;save.veh=i;persist();}
    },{color:open?v.color:'#656565',font:Math.max(10,Math.min(14,cardW*0.09))});
    ctx.fillStyle='#fff';ctx.font='bold 10px Verdana';
    const status=open?(selected?'SELECTED':'SELECT'):'LOCKED  '+v.price+' COINS';
    ctx.fillText(status,x+cardW/2,y+cardH*(v.trait&&cardH>75?0.59:0.69));
    ctx.fillStyle='rgba(255,255,255,0.85)';ctx.font='10px Verdana';
    if(v.trait&&cardH>75){
      ctx.fillStyle=v.color2;ctx.font='bold 9px Verdana';
      ctx.fillText(v.trait,x+cardW/2,y+cardH*0.77);
      ctx.fillStyle='rgba(255,255,255,0.85)';ctx.font='9px Verdana';
    }
    ctx.fillText(v.axles.length*2+'x'+v.axles.length+'  •  '+(v.awd?'AWD':'RWD')+'  •  '+v.engine+' power',x+cardW/2,y+cardH*(v.trait&&cardH>75?0.92:0.87));
  }
  uiButton(16,16,92,38,'← BACK',goBack,{color:'#607d8b',font:13});
  if(pages>1){
    uiButton(18,H-50,74,34,'◀',()=>{vehiclePage=(vehiclePage+pages-1)%pages;},{color:'#607d8b',font:16});
    ctx.fillStyle='#fff';ctx.font='bold 12px Verdana';ctx.fillText((vehiclePage+1)+' / '+pages,W/2,H-33);
    uiButton(W-92,H-50,74,34,'▶',()=>{vehiclePage=(vehiclePage+1)%pages;},{color:'#607d8b',font:16});
  }
}
function drawWorldSelect(){
  drawBackground(menuCam);drawTerrain(menuCam,menuCamY);
  ctx.fillStyle='rgba(0,0,0,0.46)';ctx.fillRect(0,0,W,H);
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='900 30px Verdana';ctx.fillStyle='#fff';ctx.fillText('SELECT WORLD',W/2,48);
  const gap=10,cardW=(W-28-gap)/2,cardH=Math.min(142,Math.max(90,(H-155)/2));
  for(let i=0;i<WORLDS.length;i++){
    const world=WORLDS[i],col=i%2,row=Math.floor(i/2),x=14+col*(cardW+gap),y=104+row*(cardH+10);
    uiButton(x,y,cardW,cardH,world.name,()=>{
      save.world=i;persist();goBack();
    },{color:world.detail===save.world?world.accent:'#596573',font:Math.max(11,Math.min(16,cardW*0.1))});
    ctx.fillStyle='rgba(255,255,255,0.9)';ctx.font='bold 11px Verdana';
    ctx.fillText('GRAVITY '+world.gravity+'  •  HILLS '+world.hill.toFixed(1)+'x',x+cardW/2,y+cardH*0.70);
    if(world.detail===save.world){ctx.fillStyle='#fff';ctx.font='bold 10px Verdana';ctx.fillText('CURRENT WORLD',x+cardW/2,y+cardH*0.88);}
  }
  uiButton(16,16,92,38,'← BACK',goBack,{color:'#607d8b',font:13});
}
function drawRoadPreview(){
  if(state!=='play'||!car)return;
  let section=roadSectionsArr.find(item=>item.x+item.width>car.x);
  let type=section?section.type:ROAD_SECTION_PLAN[routeSectionIndex%ROAD_SECTION_PLAN.length];
  const sectionX=section?section.x:nextSectionX;
  const inside=!!section&&car.x>=section.x&&car.x<=section.x+section.width;
  const info=ROAD_SECTION_INFO[type];
  if(!info)return;
  const remaining=Math.max(0,Math.round((sectionX-car.x)/PPM));
  const label=inside?'NOW · '+info.label:info.label+' · '+remaining+'m';
  const width=Math.min(220,W*0.52),height=26,x=(W-width)/2,y=76;
  ctx.fillStyle='rgba(0,0,0,0.58)';rr(x,y,width,height,9);ctx.fill();
  ctx.strokeStyle=info.color;ctx.lineWidth=1.5;rr(x,y,width,height,9);ctx.stroke();
  ctx.fillStyle=info.color;ctx.font='bold 10px Verdana';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(inside?label:'NEXT · '+label,W/2,y+height/2);
}
function drawRouteGuide(){
  drawBackground(menuCam);drawTerrain(menuCam,menuCamY);
  ctx.fillStyle='rgba(0,0,0,0.55)';ctx.fillRect(0,0,W,H);
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='900 30px Verdana';ctx.fillStyle='#ffe082';ctx.fillText('ROAD SECTIONS',W/2,48);
  ctx.font='bold 11px Verdana';ctx.fillStyle='#fff';ctx.fillText('A new section appears about every 180–230m',W/2,72);
  const types=['climb','mud','bridge','metalBridge','bumpy','stunt','randomizer'];
  const cols=2,gap=8,cardW=(W-32-gap)/cols,rows=Math.ceil(types.length/cols);
  const top=94,rowH=Math.min(78,(H-top-22)/rows);
  for(let i=0;i<types.length;i++){
    const info=ROAD_SECTION_INFO[types[i]],col=i%cols,row=Math.floor(i/cols);
    const x=16+col*(cardW+gap),y=top+row*rowH;
    ctx.fillStyle='rgba(255,255,255,0.13)';rr(x,y,cardW,rowH-6,9);ctx.fill();
    ctx.fillStyle=info.color;ctx.font='bold 12px Verdana';ctx.textAlign='left';
    ctx.fillText(info.label,x+10,y+18);
    ctx.fillStyle='rgba(255,255,255,0.88)';ctx.font='9px Verdana';
    ctx.fillText(info.hint,x+10,y+38,cardW-20);
  }
  uiButton(16,16,92,38,'← BACK',goBack,{color:'#607d8b',font:13});
}
function drawOver(){
  drawWorld();
  ctx.fillStyle='rgba(0,0,0,0.55)';ctx.fillRect(0,0,W,H);
  const pw=Math.min(380,W-40),ph=330,px=(W-pw)/2,py=(H-ph)/2;
  ctx.fillStyle='rgba(30,30,30,0.95)';rr(px,py,pw,ph,16);ctx.fill();
  ctx.strokeStyle='#ffd23c';ctx.lineWidth=3;rr(px,py,pw,ph,16);ctx.stroke();
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='900 30px Verdana';ctx.fillStyle='#ff5252';
  ctx.fillText('GAME OVER',W/2,py+38);
  ctx.font='bold 14px Verdana';ctx.fillStyle='#ffab91';
  ctx.fillText(dieReason,W/2,py+68);
  ctx.font='bold 20px Verdana';ctx.fillStyle='#fff';
  ctx.fillText('DISTANCE   '+dist+' m',W/2,py+105);
  ctx.fillStyle='#ffd23c';ctx.fillText('COINS   +'+runCoins,W/2,py+138);
  ctx.fillStyle='#7ee081';ctx.fillText('FLIPS   '+flips,W/2,py+171);
  ctx.fillStyle='#ffe082';ctx.font='bold 16px Verdana';
  ctx.fillText('BEST: '+save.best+' m',W/2,py+204);
  if(newBest){
    ctx.fillStyle=(gameTime*3|0)%2?'#ffeb3b':'#ff9800';
    ctx.font='900 22px Verdana';ctx.fillText('★ NEW BEST! ★',W/2,py+234);
  }
  uiButton(px+30,py+ph-70,150,50,lastCheckpointDist>0?'CHECKPOINT RETRY':'RETRY',restartAtCheckpoint,{color:'#4caf50'});
  uiButton(px+pw-180,py+ph-70,150,50,'MENU',goBack,{color:'#78909c'});
}
function drawPause(){
  drawWorld();
  ctx.fillStyle='rgba(0,0,0,0.6)';ctx.fillRect(0,0,W,H);
  ctx.textAlign='center';ctx.textBaseline='middle';
  const compact=H<500;
  const titleY=compact?H*0.16:H*0.28;
  const firstY=compact?H*0.26:H*0.40;
  const rowH=compact?44:64;
  const buttonH=compact?38:52;
  ctx.font='900 '+(compact?30:42)+'px Verdana';ctx.fillStyle='#fff';ctx.fillText('PAUSED',W/2,titleY);
  uiButton(W/2-110,firstY,220,buttonH,'RESUME',()=>togglePause(),{color:'#4caf50'});
  uiButton(W/2-110,firstY+rowH,220,buttonH,'RESTART',startRun,{color:'#ff9800'});
  uiButton(W/2-110,firstY+rowH*2,220,buttonH,'MENU',goBack,{color:'#78909c'});
  uiButton(W/2-110,firstY+rowH*3,220,compact?36:44,save.muted?'SOUND: OFF':'SOUND: ON',toggleMute,{color:'#607d8b',font:15});
  uiButton(W/2-110,firstY+rowH*4,220,compact?36:44,'FULL RESET',()=>{
    if(window.confirm('Reset all vehicles, upgrades, coins, diamonds, and run progress?'))fullResetGame();
  },{color:'#b23b37',font:14});
}
function draw(){
  ctx.save();
  if(shake>0.2)ctx.translate((Math.random()-0.5)*shake,(Math.random()-0.5)*shake);
  if(state==='play'&&(input.boostKey||input.boostTouch)&&boostMeter>0){
    ctx.translate(W/2,H/2);ctx.scale(1.025,1.025);ctx.translate(-W/2,-H/2);
  }
  if(state==='menu')drawMenu();
  else if(state==='garage')drawGarage();
  else if(state==='vehicles')drawVehicles();
  else if(state==='worlds')drawWorldSelect();
  else if(state==='route')drawRouteGuide();
  else if(state==='play'){drawWorld();drawHUD();}
  else if(state==='pause')drawPause();
  else if(state==='over')drawOver();
  ctx.restore();
}

