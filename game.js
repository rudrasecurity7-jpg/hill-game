
'use strict';
/* ==========================================================
   HILL CLIMB RACING v2 — fixed physics
   • contact-point forces (real wheelies/stoppies)
   • normal-based tire collision • animated suspension
   • RWD / AWD • reverse • fuel • flips • garage • saves
   ========================================================== */

// ---------------- Canvas ----------------
const canvas=document.getElementById('game'), ctx=canvas.getContext('2d');
let W=0,H=0;
function resize(){
  const DPR=Math.min(2,window.devicePixelRatio||1);
  W=document.documentElement.clientWidth||window.innerWidth;
  H=window.visualViewport?window.visualViewport.height:window.innerHeight;
  canvas.width=W*DPR; canvas.height=H*DPR;
  canvas.style.width=W+'px'; canvas.style.height=H+'px';
  ctx.setTransform(DPR,0,0,DPR,0,0);
}
window.addEventListener('resize',resize); resize();
if(window.visualViewport)window.visualViewport.addEventListener('resize',resize);
window.addEventListener('contextmenu',e=>e.preventDefault());

// ---------------- Save ----------------
const SAVE_KEY='hillclimb_save_v2';
const save={coins:0,diamonds:0,best:0,upg:{engine:0,tires:0,susp:0,fuel:0,boost:0,jump:0},veh:0,
  unlocked:[true,false,false,true,false,false,false,false,false,false,false,false,false,false,false,false,false,false,false],
  muted:false,paint:{},world:0,runCheckpointDist:0,runCheckpointX:140,runCheckpointY:0,runCheckpointAngle:0};
let storedSave=null;
try{const s=JSON.parse(localStorage.getItem(SAVE_KEY));if(s&&typeof s==='object')storedSave=s;}catch(e){console.warn('Unable to read saved game data',e);}
function persist(){
  try{localStorage.setItem(SAVE_KEY,JSON.stringify(save));return true;}
  catch(e){console.warn('Unable to save game progress',e);return false;}
}

// ---------------- Audio ----------------
let AC=null,engineOsc=null,engineGain=null,masterGain=null;
function initAudio(){
  if(AC) return;
  try{
    AC=new (window.AudioContext||window.webkitAudioContext)();
    masterGain=AC.createGain(); masterGain.gain.value=save.muted?0:0.5; masterGain.connect(AC.destination);
    const lp=AC.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=900;
    engineOsc=AC.createOscillator(); engineOsc.type='sawtooth'; engineOsc.frequency.value=60;
    engineGain=AC.createGain(); engineGain.gain.value=0;
    engineOsc.connect(lp); lp.connect(engineGain); engineGain.connect(masterGain);
    engineOsc.start();
  }catch(e){}
}
function beep(f,d,type,vol,delay){
  if(!AC) return;
  const t=AC.currentTime+(delay||0);
  const o=AC.createOscillator(),g=AC.createGain();
  o.type=type||'sine'; o.frequency.value=f;
  g.gain.setValueAtTime(vol||0.2,t); g.gain.exponentialRampToValueAtTime(0.001,t+d);
  o.connect(g); g.connect(masterGain); o.start(t); o.stop(t+d+0.03);
}
const sndCoin =()=>{beep(950,0.08,'square',0.14);beep(1420,0.12,'square',0.14,0.07);};
const sndDiamond=()=>{beep(1180,0.09,'sine',0.2);beep(1660,0.16,'sine',0.18,0.08);};
const sndFuel =()=>{beep(320,0.15,'sine',0.25);beep(500,0.22,'sine',0.25,0.12);};
const sndClick=()=>{beep(600,0.05,'square',0.12);};
const sndJump=()=>{beep(260,0.11,'triangle',0.18);beep(420,0.14,'triangle',0.15,0.07);};
const sndFlip =()=>{beep(700,0.1,'triangle',0.2);beep(1050,0.16,'triangle',0.2,0.08);};
const sndBest =()=>{beep(660,0.12,'triangle',0.25);beep(880,0.12,'triangle',0.25,0.1);beep(1320,0.25,'triangle',0.25,0.2);};
function sndCrash(){
  if(!AC) return;
  const b=AC.createBuffer(1,AC.sampleRate*0.3,AC.sampleRate),d=b.getChannelData(0);
  for(let i=0;i<d.length;i++) d[i]=(Math.random()*2-1)*(1-i/d.length);
  const s=AC.createBufferSource(); s.buffer=b;
  const g=AC.createGain(); g.gain.value=0.4;
  s.connect(g); g.connect(masterGain); s.start();
}
function updateEngineSound(){
  if(!AC||!engineGain) return;
  const on=(state==='play'&&car&&!car.dead);
  const thr=on&&((input.gas&&car.fuel>0)||((input.boostKey||input.boostTouch)&&boostMeter>0));
  const rpm=thr?0.45+0.55*Math.min(1,Math.abs(car.vx)/1600):0.12;
  engineOsc.frequency.setTargetAtTime(50+rpm*160,AC.currentTime,0.05);
  engineGain.gain.setTargetAtTime(on?(thr?0.13:0.045):0,AC.currentTime,0.08);
}
function sndLand(strength){
  beep(95+Math.min(90,strength*0.035),0.18,'triangle',0.22);
  beep(55,0.22,'sine',0.16,0.025);
}
function sndLowFuel(){beep(520,0.09,'square',0.12);beep(390,0.12,'square',0.12,0.12);}
function toggleMute(){
  save.muted=!save.muted; persist();
  if(masterGain) masterGain.gain.value=save.muted?0:0.5;
}

// ---------------- Vehicles & Upgrades ----------------
const VEHICLES=[
 {name:'JEEP',price:0,axles:[-39,39],wheelR:19,bodyW:96,bodyH:30,wheelY:16,travel:20,engine:1500,grip:1,susp:1,fuelCap:100,mass:1,inertia:8500,awd:false,color:'#d23c2a',color2:'#f2f2f2'},
 {name:'MONSTER',price:4000,axles:[-43,43],wheelR:27,bodyW:104,bodyH:32,wheelY:20,travel:30,engine:1000,grip:1.1,susp:1.3,fuelCap:112,mass:1.22,inertia:12500,awd:true,color:'#3a7bd5',color2:'#ffd23c'},
 {name:'RACER',price:12000,axles:[-42,42],wheelR:17,bodyW:104,bodyH:24,wheelY:12,travel:16,engine:2000,grip:1.3,susp:0.9,fuelCap:92,mass:0.9,inertia:6800,awd:false,color:'#2fbf71',color2:'#151515'},
 {name:'DUNE RIG 4x4',price:0,axles:[-45,45],wheelR:22,bodyW:116,bodyH:32,wheelY:17,travel:26,engine:1650,grip:1.18,susp:1.18,fuelCap:108,mass:1.08,inertia:10200,awd:true,color:'#d59a38',color2:'#28251f'},
 {name:'HEAVY HAULER 6x6',price:900,axles:[-57,0,57],wheelR:21,bodyW:166,bodyH:38,wheelY:19,travel:28,engine:1320,grip:1.12,susp:1.4,fuelCap:120,mass:1.58,inertia:19000,awd:true,color:'#526b86',color2:'#e5bf61'},
 {name:'MEGA CRAWLER 10x10',price:2500,axles:[-96,-48,0,48,96],wheelR:19,bodyW:258,bodyH:40,wheelY:20,travel:32,engine:1750,grip:1.2,susp:1.55,fuelCap:132,mass:2.2,inertia:34000,awd:true,color:'#49795a',color2:'#c9df8a'},
 {name:'ROCKET BUGGY',price:1800,axles:[-43,43],wheelR:18,bodyW:112,bodyH:27,wheelY:13,travel:21,engine:2250,grip:1.12,susp:0.95,fuelCap:88,mass:0.82,inertia:7200,awd:false,gravityScale:0.9,color:'#8b4bc1',color2:'#ffc857',kind:'rocket'},
 {name:'RALLY UTILITY 4x4',price:1400,axles:[-48,48],wheelR:21,bodyW:122,bodyH:31,wheelY:17,travel:27,engine:1860,grip:1.22,susp:1.12,fuelCap:108,mass:1.12,inertia:12800,awd:true,color:'#e6a23c',color2:'#263238',kind:'rally'},
 {name:'EXPEDITION 6x6',price:3200,axles:[-72,0,72],wheelR:23,bodyW:194,bodyH:40,wheelY:20,travel:32,engine:1420,grip:1.16,susp:1.48,fuelCap:142,mass:1.86,inertia:27400,awd:true,color:'#457b68',color2:'#d6c48d',kind:'expedition'},
 {name:'HIGH-LIFT CRAWLER',price:2100,axles:[-55,55],wheelR:25,bodyW:138,bodyH:30,wheelY:19,travel:42,engine:1500,grip:1.34,susp:1.62,fuelCap:116,mass:1.34,inertia:16600,awd:true,color:'#ba533f',color2:'#e9d9b4',kind:'crawler'},
 {name:'GYRO STUNT RIG',price:2800,axles:[-48,0,48],wheelR:19,bodyW:142,bodyH:29,wheelY:15,travel:24,engine:1780,grip:1.12,susp:1.08,fuelCap:102,mass:1.02,inertia:17800,awd:true,gravityScale:0.96,color:'#7653b8',color2:'#69e0d1',kind:'gyro'},
 {name:'POGO HOPPER',price:2400,axles:[-43,43],wheelR:21,bodyW:120,bodyH:31,wheelY:17,travel:38,engine:1460,grip:1.28,susp:1.85,fuelCap:100,mass:0.94,inertia:11200,awd:true,jumpPower:1.65,springScale:1.22,damperScale:0.62,color:'#e6b737',color2:'#303744',kind:'hopper',trait:'BIG SPRING HOPS'},
 {name:'BOULDER BOUNCER',price:3300,axles:[-72,0,72],wheelR:27,bodyW:190,bodyH:43,wheelY:23,travel:30,engine:1240,grip:1.18,susp:1.42,fuelCap:150,mass:2.45,inertia:39000,awd:true,ballMass:2.2,color:'#bd4938',color2:'#ffce55',kind:'bulldozer',trait:'HEAVY BALL PUSH'},
 {name:'AERO GLIDER',price:4000,axles:[-47,47],wheelR:18,bodyW:130,bodyH:25,wheelY:12,travel:18,engine:2100,grip:1.16,susp:0.93,fuelCap:95,mass:0.85,inertia:10800,awd:true,boostMultiplier:1.55,airControl:1.4,glide:0.36,gravityScale:0.96,color:'#39a6cf',color2:'#d7f7ff',kind:'aero',trait:'BOOST + AIR GLIDE'},
 {name:'ECCENTRIC 8x8',price:2600,axles:[-72,-24,24,72],wheelR:19,bodyW:190,bodyH:34,wheelY:17,travel:29,engine:1600,grip:1.14,susp:1.18,fuelCap:118,mass:1.52,inertia:21000,awd:true,eccentricity:4,color:'#8b5a9e',color2:'#f3b4e3',kind:'eccentric',trait:'4-AXLE WOBBLE RIDE'},
 {name:'MUD BEAST 4x4',price:3400,axles:[-52,52],wheelR:25,bodyW:136,bodyH:37,wheelY:21,travel:34,engine:1740,grip:1.42,susp:1.35,fuelCap:128,mass:1.38,inertia:17500,awd:true,mudGrip:1.55,mudRollingMultiplier:0.78,color:'#789044',color2:'#d8c48a',kind:'mudBeast',trait:'MUD GRIP + LOW DRAG'},
 {name:'BRIDGE RIG 6x6',price:4200,axles:[-68,0,68],wheelR:24,bodyW:188,bodyH:42,wheelY:21,travel:34,engine:1380,grip:1.22,susp:1.58,fuelCap:146,mass:2.05,inertia:32500,awd:true,color:'#577489',color2:'#e1b96d',kind:'bridgeRig',trait:'HEAVY + STABLE'},
 {name:'STUNT SPRINTER 4x4',price:3800,axles:[-46,46],wheelR:19,bodyW:124,bodyH:27,wheelY:14,travel:22,engine:2180,grip:1.25,susp:1.02,fuelCap:96,mass:0.91,inertia:11600,awd:true,airControl:1.62,jumpPower:1.18,boostMultiplier:1.22,color:'#dc5269',color2:'#ffe082',kind:'stunt',trait:'AIR CONTROL + BOOST'},
 {name:'WOBBLE POD 8x8',price:3600,axles:[-70,-25,25,70],wheelR:18,bodyW:184,bodyH:35,wheelY:17,travel:34,engine:1580,grip:1.18,susp:1.32,fuelCap:116,mass:1.5,inertia:22500,awd:true,eccentricity:6,springScale:1.12,airControl:1.22,color:'#8b61bd',color2:'#7ef0d2',kind:'quirky',trait:'ECCENTRIC BOUNCE'}
];
const DEFAULT_VEHICLE_COLORS=VEHICLES.map(v=>v.color);
const WORLDS=[
 {name:'HIGHLANDS',gravity:1500,hill:1,detail:0,sky:['#6ec1f5','#cfeeff','#eaf9ff'],mountains:['#a9c3dd','#7fa0c6'],ground:['#8a5227','#3d2410'],accent:'#69d26e',sun:'#fff6b4'},
 {name:'NEON CANYON',gravity:1580,hill:1.28,detail:1,sky:['#160d3b','#48266d','#b0478b'],mountains:['#34275e','#563477'],ground:['#332048','#16112b'],accent:'#49f5e8',sun:'#7efff4'},
 {name:'SKY-RUINS',gravity:1080,hill:0.72,detail:2,sky:['#72c9ed','#c5f1ff','#f0f9ff'],mountains:['#94b7d4','#8aabd0'],ground:['#927a66','#554b67'],accent:'#d7f0ff',sun:'#fff4bf'},
 {name:'MAGMA FORGE',gravity:1740,hill:1.42,detail:3,sky:['#38151f','#9a3e26','#f7a94f'],mountains:['#593344','#7b4034'],ground:['#55261e','#21151b'],accent:'#ff8a3d',sun:'#ffd05a'}
];
const GRAVITY_MODES=[
 {name:'EARTH',multiplier:1,offset:0,color:'#4fc3f7'},
 {name:'MOON',multiplier:0.28,offset:0,color:'#dce775'},
 {name:'HEAVY',multiplier:1.75,offset:0,color:'#ff8a65'},
 {name:'ZERO-G',multiplier:0.12,offset:-150,color:'#ce93d8'}
];
function gravityAt(x,vehicleScale){
  const zone=gravityZonesArr.find(item=>x>=item.x&&x<=item.x+item.width&&(!item.expiresAt||runTime<item.expiresAt))||null;
  const mode=GRAVITY_MODES[zone?zone.mode:0];
  return{zone,mode,gravity:WORLDS[save.world].gravity*(vehicleScale||1)*mode.multiplier+mode.offset};
}
const ROAD_SECTION_PLAN=['randomizer','climb','mud','bridge','randomizer','stunt','metalBridge','bumpy','mud','randomizer','bridge','climb','bumpy','stunt','randomizer'];
const ROAD_SECTION_INFO={
  randomizer:{label:'MYSTERY SPOT',color:'#c47aff',hint:'One surprise: balls, launch pad, or gravity shift.'},
  climb:{label:'STEEP CLIMB',color:'#ffb74d',hint:'Hold torque uphill; balance carefully over the crest.'},
  mud:{label:'MUD PIT',color:'#a88756',hint:'Loose mud slows wheels; grip and boost help.'},
  bridge:{label:'BRIDGE',color:'#d2a35f',hint:'Plank span flexes gently under vehicle weight.'},
  metalBridge:{label:'METAL BRIDGE',color:'#90a4ae',hint:'Slippery steel rewards measured speed and air tilt.'},
  bumpy:{label:'BUMP RUN',color:'#83c46b',hint:'Short rolling bumps reward steady throttle.'},
  stunt:{label:'STUNT HILL',color:'#ffad4d',hint:'A smooth crest offers airtime and flip chances.'}
};
function applySavedData(){
  if(!storedSave)return;
  const s=storedSave;
  save.coins=Math.max(0,Math.floor(Number(s.coins)||0));
  save.diamonds=Math.max(0,Math.floor(Number(s.diamonds)||0));
  save.best=Math.max(0,Math.floor(Number(s.best)||0));
  save.runCheckpointDist=Math.max(0,Math.floor(Number(s.runCheckpointDist)||0));
  save.runCheckpointX=Number.isFinite(Number(s.runCheckpointX))?Math.max(140,Number(s.runCheckpointX)):140;
  save.runCheckpointY=Number.isFinite(Number(s.runCheckpointY))?Number(s.runCheckpointY):0;
  save.runCheckpointAngle=Number.isFinite(Number(s.runCheckpointAngle))?Number(s.runCheckpointAngle):0;
  if(s.upg&&typeof s.upg==='object')for(const u of UPG)save.upg[u.key]=Math.max(0,Math.min(u.max,Math.floor(Number(s.upg[u.key])||0)));
  save.veh=Math.max(0,Math.min(VEHICLES.length-1,Math.floor(Number(s.veh)||0)));
  save.unlocked=VEHICLES.map((v,i)=>i===0||i===3||!!(s.unlocked&&s.unlocked[i]));
  save.muted=!!s.muted;
  save.world=Math.max(0,Math.min(WORLDS.length-1,Math.floor(Number(s.world)||0)));
  save.paint={};
  if(s.paint&&typeof s.paint==='object'){
    for(let i=0;i<VEHICLES.length;i++){
      const color=s.paint[i];
      if(typeof color==='string'&&/^#[0-9a-f]{6}$/i.test(color)){
        save.paint[i]=color;VEHICLES[i].color=color;
      }
    }
  }
}
const UPG=[
 {key:'engine',name:'ENGINE',    max:10,base:120},
 {key:'tires', name:'TIRES',     max:10,base:120},
 {key:'susp',  name:'SUSPENSION',max:10,base:110},
 {key:'fuel',  name:'FUEL TANK', max:10,base:130},
 {key:'boost', name:'NITRO',     max:5,base:12,currency:'diamonds'},
 {key:'jump',  name:'JUMP KIT',  max:5,base:180},
];
applySavedData();
const upgCost=u=>{const l=save.upg[u.key];return Math.round(u.base*(l+1)*(1+l*0.55)/10)*10;};
const engineF =v=>v.engine*(1+0.15*save.upg.engine);
const gripMul =v=>v.grip  *(1+0.12*save.upg.tires);
const suspMul =v=>v.susp  *(1+0.10*save.upg.susp);
const maxFuel =()=>VEHICLES[save.veh].fuelCap*(1+0.20*save.upg.fuel);
const boostCapacity=()=>100+20*save.upg.boost;
const jumpCooldownMax=()=>Math.max(0.65,1.35-0.11*save.upg.jump);
function resetProgress(){
  const muted=save.muted;
  save.coins=0;save.diamonds=0;save.best=0;save.upg={engine:0,tires:0,susp:0,fuel:0,boost:0,jump:0};
  save.veh=0;save.unlocked=VEHICLES.map((v,i)=>i===0||i===3);
  save.world=0;save.paint={};save.muted=muted;
  save.runCheckpointDist=0;save.runCheckpointX=140;save.runCheckpointY=0;save.runCheckpointAngle=0;
  VEHICLES.forEach((v,i)=>v.color=DEFAULT_VEHICLE_COLORS[i]);
  return persist();
}

// ---------------- Terrain ----------------
function smooth(t){return t*t*(3-2*t);}
function hash(n){const x=Math.sin(n*127.1)*43758.5453;return x-Math.floor(x);}
const SURFACES=[
  {name:'PACKED DIRT',grip:1.0,rolling:1.0,edge:'#69d26e',detail:'#527c38'},
  {name:'ROCK',grip:1.12,rolling:1.18,edge:'#b6b3ad',detail:'#77736e'},
  {name:'MUD',grip:0.68,rolling:1.8,edge:'#9a9c53',detail:'#55402c'},
  {name:'ICE',grip:0.42,rolling:0.58,edge:'#a9e8f4',detail:'#e8fbff'},
  {name:'GRAVEL',grip:0.78,rolling:1.42,edge:'#bd9c75',detail:'#827363'},
  {name:'SAND',grip:0.62,rolling:2.05,edge:'#e2bf79',detail:'#b28c56'}
];
function roadSectionBlendAt(x){
  for(const section of roadSectionsArr){
    if(section.type==='randomizer')continue;
    const edge=150;
    const enter=smooth(Math.max(0,Math.min(1,(x-(section.x-edge))/edge)));
    const leave=smooth(Math.max(0,Math.min(1,(section.x+section.width+edge-x)/edge)));
    const weight=enter*leave;
    if(weight>0.001)return{section,weight};
  }
  return null;
}
function surfaceAt(x){
  const length=11200,transition=420,pos=Math.max(0,x);
  const index=Math.floor(pos/length)%SURFACES.length,within=pos%length;
  const current=SURFACES[index];
  let from=current,to=current,t=0;
  if(within>length-transition){
    to=SURFACES[(index+1)%SURFACES.length];
    t=smooth((within-(length-transition))/transition);
  }
  let name=t<0.5?from.name:to.name;
  let grip=from.grip+(to.grip-from.grip)*t;
  let rolling=from.rolling+(to.rolling-from.rolling)*t;
  let edge=t<0.5?from.edge:to.edge;
  let detail=t<0.5?from.detail:to.detail;
  const overlay=roadSectionBlendAt(pos);
  if(overlay&&overlay.section.type==='mud'){
    grip+=(0.5-grip)*overlay.weight;
    rolling+=(2.55-rolling)*overlay.weight;
    if(overlay.weight>0.48){name='MUD';edge='#b58a54';detail='#60452f';}
  }else if(overlay&&(overlay.section.type==='bridge'||overlay.section.type==='metalBridge')){
    const metal=overlay.section.type==='metalBridge';
    const bridgeGrip=metal?0.68:0.96,bridgeRolling=metal?0.62:0.82;
    grip+=(bridgeGrip-grip)*overlay.weight;
    rolling+=(bridgeRolling-rolling)*overlay.weight;
    if(overlay.weight>0.48){
      name=metal?'METAL BRIDGE':'BRIDGE';
      edge=metal?'#90a4ae':'#d8ae6d';detail=metal?'#455a64':'#6b4c32';
    }
  }
  return{name,grip,rolling,edge,detail};
}
function groundY(x){
  const world=WORLDS[save.world]||WORLDS[0];
  const d=Math.max(0,x);
  const runDistance=Math.max(0,d-START_X);
  const terrainBlend=smooth(Math.max(0,Math.min(1,(runDistance-150*PPM)/(80*PPM))));
  const gentleHills=Math.sin(x*0.0016)*13+Math.sin(x*0.0037+1.4)*6;
  const ease=0.25+0.75*smooth(Math.min(1,d/900));
  const ramp=Math.min(1,d/2500);
  const ramp2=Math.min(1,d/9000);
  let h=0;
  h+=Math.sin(x*0.0015)      *150*(0.35+0.65*ramp);
  h+=Math.sin(x*0.0038+2.1)  * 80*(0.30+0.70*ramp);
  h+=Math.sin(x*0.0085+4.7)  * 38*ramp;
  h+=Math.sin(x*0.020+1.3)   * 15*ramp2;
  h+=Math.sin(x*0.043+3.9)   *  6*ramp2;
  if(world.detail===1)h+=Math.sin(x*0.006+0.8)*32*ramp;
  if(world.detail===2)h+=Math.sin(x*0.0011+2.4)*82*ramp;
  if(world.detail===3)h+=Math.sin(x*0.0043+1.5)*55*ramp;
  if(world.detail===1||world.detail===3){
    const period=world.detail===1?2900:3500;
    const phase=((x%period)+period)%period;
    const distance=Math.abs(phase-period*0.62)/(period*0.1);
    h+=smooth(Math.max(0,1-distance))*(world.detail===1?92:118)*ramp;
  }
  for(const section of roadSectionsArr){
    const t=(x-section.x)/section.width;
    if(t>=0&&t<=1&&(section.type==='bumpy'||section.type==='stunt')){
      const fadeIn=smooth(Math.max(0,Math.min(1,t/0.14)));
      const fadeOut=smooth(Math.max(0,Math.min(1,(1-t)/0.14)));
      const envelope=fadeIn*fadeOut;
      if(section.type==='bumpy'){
        h+=(Math.sin(t*Math.PI*8)*26+Math.sin(t*Math.PI*15+0.6)*10)*envelope;
      }else{
        h+=Math.pow(Math.sin(Math.PI*t),1.25)*92*envelope;
      }
    }
    if(t>=0&&t<=1&&section.type==='climb'){
      const rise=smooth(Math.max(0,Math.min(1,t/0.43)));
      const fall=smooth(Math.max(0,Math.min(1,(t-0.63)/0.37)));
      h+=175*(rise-fall);
    }
    if(t>=0&&t<=1&&(section.type==='bridge'||section.type==='metalBridge')){
      h+=Math.pow(Math.sin(Math.PI*t),1.2)*(section.type==='metalBridge'?36:26);
    }
    if((section.type==='bridge'||section.type==='metalBridge')&&car&&car.bridgeLoad>0&&x>=section.x&&x<=section.x+section.width){
      const support=Math.max(0,1-Math.abs(x-car.x)/(section.width*0.34));
      const mass=VEHICLES[save.veh].mass;
      h-=support*car.bridgeLoad*Math.min(9,3+mass*2.2);
    }
  }
  return -(gentleHills*(1-terrainBlend)+h*ease*world.hill*terrainBlend);
}
const slopeAt=x=>(groundY(x+2)-groundY(x-2))/4;

// ---------------- State ----------------
const PPM=28, START_X=140, COIN_VALUE=5;
let state='menu';
let car=null,coinsArr=[],fuelsArr=[],diamondsArr=[],ballsArr=[],rampsArr=[],gravityZonesArr=[],randomizerSpotsArr=[],roadSectionsArr=[],popups=[],particles=[];
let vehiclePage=0;
let camX=0,camY=0,menuCam=0,menuCamY=0;
let dist=0,runCoins=0,flips=0,landedFlips=0,flipsInFlight=0,airTime=0,rotAccum=0,airGrace=0,wasInAir=false;
let gameTime=0,runTime=0,nextCoinX=0,nextFuelX=0,nextDiamondX=0,nextSectionX=0,routeSectionIndex=0;
let deadTimer=0,stuckTimer=0,upsideDownTimer=0,fuelOutTimer=0,exTimer=0;
let nextCheckpoint=500,lastCheckpointDist=0,checkpointX=START_X,checkpointStreak=0;
let checkpointState={dist:0,x:START_X,y:0,angle:0},lowFuelWarned=false,garageReturn='menu';
let lastSurface='DIRT';
let dieReason='',newBest=false,beatBest=false,shake=0,acc=0;
let activeGravityMode=GRAVITY_MODES[0],activeGravityZone=null;
let wheelSpin=[0,0],comp=[0,0];
let uiButtons=[],dustTimer=[0,0],saveToastUntil=0,emberTimer=0;
let saveToastText='SAVED';
let boostMeter=0,jumpCooldown=0,boostFxTimer=0,jumpBufferTimer=0,landingGripTimer=0;

function checkpointPose(x,v){
  const bridgeLoad=car?car.bridgeLoad:0;
  if(car)car.bridgeLoad=0;
  const angle=Math.atan(slopeAt(x)),ca=Math.cos(angle),sa=Math.sin(angle);
  let y=0;
  for(const axle of v.axles){
    const wheelX=x+axle*ca-v.wheelY*sa;
    const wheelOffsetY=axle*sa+v.wheelY*ca;
    y+=groundY(wheelX)-wheelOffsetY-v.wheelR;
  }
  if(car)car.bridgeLoad=bridgeLoad;
  return{x,y:y/v.axles.length,angle};
}
function startRun(){
  if(state==='play'&&car&&car.dead)return;
  const v=VEHICLES[save.veh];
  coinsArr=[];fuelsArr=[];diamondsArr=[];ballsArr=[];rampsArr=[];gravityZonesArr=[];randomizerSpotsArr=[];roadSectionsArr=[];popups=[];particles=[];
  const initialCheckpoint=checkpointPose(START_X,v);
  checkpointState={dist:0,x:initialCheckpoint.x,y:initialCheckpoint.y,angle:initialCheckpoint.angle};
  save.runCheckpointDist=0;save.runCheckpointX=initialCheckpoint.x;
  save.runCheckpointY=initialCheckpoint.y;save.runCheckpointAngle=initialCheckpoint.angle;persist();
  routeSectionIndex=0;nextSectionX=START_X+210*PPM;
  car={x:initialCheckpoint.x,y:initialCheckpoint.y,vx:0,vy:0,angle:initialCheckpoint.angle,av:0,longitudinalAccel:0,bridgeLoad:0,fuel:maxFuel(),dead:false,driverLean:0,driverKnockout:false};
  camX=car.x-W*0.36; camY=car.y-H*0.55;
  dist=0;runCoins=0;flips=0;landedFlips=0;flipsInFlight=0;airTime=0;rotAccum=0;airGrace=0;wasInAir=false;
  runTime=0;
  nextCoinX=600;nextFuelX=6000;nextDiamondX=1200;
  deadTimer=0;stuckTimer=0;upsideDownTimer=0;fuelOutTimer=0;shake=0;acc=0;
  activeGravityMode=GRAVITY_MODES[0];activeGravityZone=null;
  nextCheckpoint=500;lastCheckpointDist=0;checkpointX=initialCheckpoint.x;checkpointStreak=0;lowFuelWarned=false;dustTimer=Array(v.axles.length).fill(0);
  boostMeter=boostCapacity();jumpCooldown=0;boostFxTimer=0;
  jumpBufferTimer=0;landingGripTimer=0;
  lastSurface=surfaceAt(car.x).name;
  wheelSpin=Array(v.axles.length).fill(0);comp=Array(v.axles.length).fill(0);
  newBest=false;beatBest=false;dieReason='';
  clearControls(true);
  navigateTo('play',state==='over'||state==='pause');
}
function finishRun(){
  if(state!=='play'||!car||!car.dead)return;
  newBest=dist>save.best;
  if(newBest) save.best=dist;
  save.coins+=runCoins; persist();
  traceStateTransition('over',dieReason||'run ended');
  clearControls(false);
  state='over';
}
function clearHazardsNear(x,radius){
  ballsArr=ballsArr.filter(ball=>Math.abs(ball.x-x)>radius);
  rampsArr=rampsArr.filter(ramp=>ramp.x+ramp.width<x-radius||ramp.x>x+radius);
  randomizerSpotsArr=randomizerSpotsArr.filter(spot=>spot.x+spot.width<x-radius||spot.x>x+radius);
  gravityZonesArr=gravityZonesArr.filter(zone=>zone.x+zone.width<x-radius||zone.x>x+radius);
}
function respawnAtCheckpoint(){
  if(!car||lastCheckpointDist<=0)return false;
  const v=VEHICLES[save.veh];
  clearHazardsNear(checkpointState.x,900);
  car={
    x:checkpointState.x,y:checkpointState.y,vx:0,vy:0,angle:checkpointState.angle,av:0,
    longitudinalAccel:0,bridgeLoad:0,fuel:maxFuel(),dead:false,driverLean:0,driverKnockout:false
  };
  dist=checkpointState.dist;
  nextCheckpoint=checkpointState.dist+500;
  camX=car.x-W*0.36;camY=car.y-H*0.55;
  deadTimer=0;stuckTimer=0;upsideDownTimer=0;fuelOutTimer=0;airTime=0;rotAccum=0;
  airGrace=0;wasInAir=false;flipsInFlight=0;jumpCooldown=0;jumpBufferTimer=0;
  landingGripTimer=0;shake=0;acc=0;
  boostMeter=boostCapacity();boostFxTimer=0;
  activeGravityMode=GRAVITY_MODES[0];activeGravityZone=null;
  lastSurface=surfaceAt(car.x).name;
  wheelSpin=Array(v.axles.length).fill(0);comp=Array(v.axles.length).fill(0);
  dustTimer=Array(v.axles.length).fill(0);
  popups=[];particles=[];
  dieReason='';
  clearControls(true);
  addPopup(car.x,car.y-100,'RESPAWN · CHECKPOINT '+dist+'m','#80deea');
  if(state!=='play')navigateTo('play',true);
  return true;
}
function fullResetGame(){
  if(!resetProgress())return false;
  coinsArr=[];fuelsArr=[];diamondsArr=[];ballsArr=[];rampsArr=[];gravityZonesArr=[];randomizerSpotsArr=[];roadSectionsArr=[];popups=[];particles=[];
  car=null;
  dist=0;runCoins=0;flips=0;landedFlips=0;flipsInFlight=0;airTime=0;rotAccum=0;airGrace=0;wasInAir=false;
  runTime=0;deadTimer=0;stuckTimer=0;upsideDownTimer=0;fuelOutTimer=0;exTimer=0;shake=0;acc=0;
  nextCoinX=0;nextFuelX=0;nextDiamondX=0;nextSectionX=0;routeSectionIndex=0;
  nextCheckpoint=500;lastCheckpointDist=0;checkpointX=START_X;checkpointStreak=0;
  checkpointState={dist:0,x:START_X,y:0,angle:0};landingGripTimer=0;
  boostMeter=0;jumpCooldown=0;boostFxTimer=0;jumpBufferTimer=0;
  activeGravityMode=GRAVITY_MODES[0];activeGravityZone=null;
  lowFuelWarned=false;lastSurface='DIRT';wheelSpin=[0,0];comp=[0,0];dustTimer=[0,0];
  dieReason='';newBest=false;beatBest=false;
  clearControls(true);
  navigateTo('menu',true);
  menuCam=0;menuCamY=0;
  saveToastText='PROGRESS RESET';saveToastUntil=gameTime+1.5;
  return true;
}
function restartAtCheckpoint(){
  if(state!=='over'||lastCheckpointDist<=0)return startRun();
  respawnAtCheckpoint();
}
function die(reason){
  if(state!=='play'||!car||car.dead)return;
  if(!['DRIVER HIT','FLIPPED OVER','ROOF SLAM','STUCK','OUT OF FUEL'].includes(reason))return;
  if(reason==='DRIVER HIT'&&(!Number.isFinite(car.headGroundGap)||car.headGroundGap>9))return;
  if(reason==='FLIPPED OVER'&&upsideDownTimer<=2.2)return;
  if(reason==='STUCK'&&stuckTimer<=5)return;
  if(reason==='OUT OF FUEL'&&car.fuel>0)return;
  car.dead=true;car.driverKnockout=true;car.driverLean=0.85;
  car.vx=0;car.vy=0;car.av=0;dieReason=reason;deadTimer=0;shake=12;
  clearControls(false);sndCrash();
  burst(car.x,car.y-30,26,'#e53935'); burst(car.x,car.y-30,18,'#9e9e9e');
}
function togglePause(force){
  clearControls(true);
  if(state==='play'&&car&&!car.dead){traceStateTransition('pause','user pause');state='pause';sndClick();}
  else if(state==='pause'&&force!==true){traceStateTransition('play','resume');state='play';sndClick();}
}

// ---------------- Input ----------------
const input={gas:false,brake:false,boostKey:false,boostTouch:false,jumpQueued:false};
const activePedals=new Map();
const activeBoostPointers=new Set();
const heldKeys=new Set();
const gasCodes=['ArrowRight','KeyD'];
const brakeCodes=['ArrowLeft','KeyA','ArrowDown','KeyS'];
const jumpCodes=['ArrowUp','KeyW'];
const boostCodes=['ShiftLeft','ShiftRight','KeyE','Space'];
const drivingCodes=new Set([...gasCodes,...brakeCodes,...jumpCodes,...boostCodes]);
const screenHistory=[];
let appHistoryDepth=0;
function hasHeldCode(codes){return codes.some(code=>heldKeys.has(code));}
function syncInputState(){
  const driving=state==='play';
  input.gas=driving&&(hasHeldCode(gasCodes)||[...activePedals.values()].includes('gas'));
  input.brake=driving&&(hasHeldCode(brakeCodes)||[...activePedals.values()].includes('brake'));
  input.boostKey=driving&&hasHeldCode(boostCodes);
  input.boostTouch=driving&&activeBoostPointers.size>0;
}
function clearControls(resetAccumulator){
  heldKeys.clear();activePedals.clear();activeBoostPointers.clear();
  input.gas=input.brake=input.boostKey=input.boostTouch=input.jumpQueued=false;
  jumpBufferTimer=0;
  if(resetAccumulator)acc=0;
}
function queueJump(){
  if(state==='play'&&car&&!car.dead)input.jumpQueued=true;
}
function traceStateTransition(next,reason){
  if(window.HILLCLIMB_DEBUG&&typeof console!=='undefined'&&typeof console.debug==='function'){
    console.debug('[Hill Climb] '+state+' -> '+next,{reason,distance:dist});
  }
}
function navigateTo(next,replace){
  if(next===state)return;
  if(!replace)screenHistory.push(state);
  clearControls(true);
  traceStateTransition(next,'navigation');
  state=next;
  try{
    const method=replace?'replaceState':'pushState';
    history[method]({hillClimb:true,screen:next},'','#'+next+'-'+Date.now());
    if(!replace)appHistoryDepth++;
  }catch(e){}
}
function goBack(){
  clearControls(true);
  if(appHistoryDepth>0){history.back();return;}
  if(screenHistory.length)state=screenHistory.pop();
  else state='menu';
}
window.addEventListener('popstate',e=>{
  if(screenHistory.length)state=screenHistory.pop();
  else state=e.state&&e.state.hillClimb?e.state.screen:'menu';
  appHistoryDepth=Math.max(0,appHistoryDepth-1);
  clearControls(true);
});
window.addEventListener('blur',()=>clearControls(true));
window.addEventListener('pagehide',()=>clearControls(true));
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)togglePause(true);
});
window.addEventListener('keydown',e=>{
  if(drivingCodes.has(e.code)||e.code==='KeyR')e.preventDefault();
  if(state==='play'&&drivingCodes.has(e.code)){
    heldKeys.add(e.code);
    syncInputState();
  }
  if(e.repeat)return;
  initAudio(); if(AC&&AC.state==='suspended')AC.resume();
  if(state==='play'&&jumpCodes.includes(e.code))queueJump();
  if(e.code==='KeyP'||e.code==='Escape')togglePause();
  if(e.code==='KeyM')toggleMute();
  if(e.code==='Enter'){if(state==='menu'&&save.unlocked[save.veh])startRun();else if(state==='over')startRun();}
  if(e.code==='KeyR'&&(state==='play'||state==='pause'||state==='over'))startRun();
});
window.addEventListener('keyup',e=>{
  heldKeys.delete(e.code);
  syncInputState();
});
canvas.addEventListener('pointerdown',e=>{
  e.preventDefault();
  initAudio(); if(AC&&AC.state==='suspended')AC.resume();
  const x=e.clientX,y=e.clientY;
  for(const b of uiButtons){
    if(x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h){
      if((b.hold==='gas'||b.hold==='brake')&&state==='play'){
        activePedals.set(e.pointerId,b.hold);syncInputState();
        if(canvas.setPointerCapture)canvas.setPointerCapture(e.pointerId);
      }else if(b.hold==='boost'&&state==='play'){
        if(!activeBoostPointers.size)sndClick();
        activeBoostPointers.add(e.pointerId);syncInputState();
        if(canvas.setPointerCapture)canvas.setPointerCapture(e.pointerId);
      }else b.cb();
      return;
    }
  }
  if(state==='play'){
    const zone=x<W/2?'brake':'gas';
    activePedals.set(e.pointerId,zone);syncInputState();
    if(canvas.setPointerCapture)canvas.setPointerCapture(e.pointerId);
  }
});
function releasePointer(e){
  activePedals.delete(e.pointerId);
  activeBoostPointers.delete(e.pointerId);
  syncInputState();
}
canvas.addEventListener('pointerup',releasePointer);
canvas.addEventListener('pointercancel',releasePointer);
canvas.addEventListener('lostpointercapture',releasePointer);

// ---------------- Main loop ----------------
let last=performance.now();
function loop(now){
  requestAnimationFrame(loop);
  let dt=(now-last)/1000;last=now;
  dt=Number.isFinite(dt)?Math.max(0,Math.min(0.05,dt)):0;
  gameTime+=dt;
  uiButtons.length=0;
  if(state==='play'){
    acc+=dt;
    const step=1/120;
    while(acc>=step){physics(step);acc-=step;}
    genAhead();updateCamera(dt);
  }else if(state==='menu'||state==='garage'||state==='vehicles'||state==='worlds'||state==='route'){
    menuCam+=55*dt;
    menuCamY+=((groundY(menuCam+W*0.45)-H*0.62)-menuCamY)*2*dt;
  }
  updateFx(dt);
  updateEngineSound();
  draw();
}
requestAnimationFrame(loop);
