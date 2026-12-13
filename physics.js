'use strict';
// ---------------- Spawning ----------------
function genAhead(){
  while(nextSectionX<car.x+W*1.5){
    const type=ROAD_SECTION_PLAN[routeSectionIndex%ROAD_SECTION_PLAN.length];
    const width=type==='randomizer'?94:type==='bridge'?920:type==='metalBridge'?760:type==='climb'?980:type==='stunt'?1080:type==='mud'?1020:940;
    const section={x:nextSectionX,width,type,index:routeSectionIndex};
    roadSectionsArr.push(section);
    if(type==='randomizer')randomizerSpotsArr.push({x:section.x,width:section.width,triggered:false,effect:null});
    routeSectionIndex++;
    nextSectionX+=5000+Math.random()*1500;
  }
  while(nextCoinX<car.x+W*1.5){
    const gx=nextCoinX, n=4+(Math.random()*4|0), arc=Math.random()<0.5;
    for(let i=0;i<n;i++){
      const cx=gx+i*36;
      const lift=arc?60+Math.sin(i/(n-1)*Math.PI)*55:55;
      coinsArr.push({x:cx,y:groundY(cx)-lift,taken:false,ph:Math.random()*6});
    }
    nextCoinX+=380+Math.random()*420;
  }
  while(nextFuelX<car.x+W*1.5){
    fuelsArr.push({x:nextFuelX,y:groundY(nextFuelX)-24,taken:false});
    nextFuelX+=3200+Math.min(6500,car.x*0.18)+Math.random()*1200;
  }
  while(nextDiamondX<car.x+W*1.5){
    const x=nextDiamondX;
    diamondsArr.push({x,y:groundY(x)-92-Math.random()*26,taken:false,ph:Math.random()*6});
    nextDiamondX+=1750+Math.random()*850;
  }
  coinsArr=coinsArr.filter(c=>!c.taken&&c.x>car.x-600);
  fuelsArr=fuelsArr.filter(f=>!f.taken&&f.x>car.x-600);
  diamondsArr=diamondsArr.filter(d=>!d.taken&&d.x>car.x-600);
  ballsArr=ballsArr.filter(ball=>ball.x>car.x-1000);
  rampsArr=rampsArr.filter(ramp=>!ramp.triggered||ramp.x+ramp.width>car.x-700);
  gravityZonesArr=gravityZonesArr.filter(zone=>(!zone.expiresAt||runTime<zone.expiresAt)&&zone.x+zone.width>car.x-1200);
  randomizerSpotsArr=randomizerSpotsArr.filter(spot=>spot.x+spot.width>car.x-500&&(!spot.triggered||runTime<spot.revealUntil));
  roadSectionsArr=roadSectionsArr.filter(section=>section.x+section.width>checkpointState.x-1200);
}

function advanceBalls(dt){
  for(const ball of ballsArr){
    ball.hitCooldown=Math.max(0,ball.hitCooldown-dt);
    const gravity=gravityAt(ball.x,1).gravity;
    const slope=slopeAt(ball.x);
    ball.vx+=gravity*slope/(1+slope*slope)*0.42*dt;
    ball.vx*=Math.exp(-ball.friction*dt);
    ball.vy+=gravity*dt;
    ball.x+=ball.vx*dt;
    ball.y+=ball.vy*dt;
    const floor=groundY(ball.x)-ball.radius;
    if(ball.y>=floor){
      const impact=ball.vy;
      ball.y=floor;
      ball.vy=impact>90?-impact*ball.bounce:0;
      ball.vx*=Math.exp(-ball.rollingResistance*dt);
    }
    ball.spin+=ball.vx/ball.radius*dt;
  }
}
function collideBalls(v,carMass,inertia){
  car.ballContact=false;
  const carRadius=Math.max(v.bodyH*0.68,v.bodyW*0.32);
  for(const ball of ballsArr){
    const dx=car.x-ball.x,dy=car.y-ball.y;
    const distance=Math.hypot(dx,dy)||1;
    const overlap=carRadius+ball.radius-distance;
    if(overlap<=0)continue;
    car.ballContact=true;
    const nx=dx/distance,ny=dy/distance;
    const mass=carMass*(v.ballMass||1);
    const invCar=1/mass,invBall=1/ball.mass;
    const relativeNormal=(car.vx-ball.vx)*nx+(car.vy-ball.vy)*ny;
    if(relativeNormal<0){
      const impulse=-(1.32*relativeNormal)/(invCar+invBall);
      car.vx+=impulse*invCar*nx;
      car.vy+=impulse*invCar*ny;
      ball.vx-=impulse*invBall*nx;
      ball.vy-=impulse*invBall*ny;
      car.av+=(-ny*impulse*carRadius*0.12)/inertia;
      ball.spin+=impulse*invBall/ball.radius;
    }
    const separation=Math.min(18,overlap*0.55);
    car.x+=nx*separation;
    car.y+=ny*separation;
    ball.x-=nx*separation*0.82;
    ball.y-=ny*separation*0.82;
    if(ball.hitCooldown<=0){
      ball.hitCooldown=0.28;
      shake=Math.max(shake,Math.min(4,overlap*0.12));
      burst(ball.x,ball.y,5,ball.color);
    }
  }
}
function triggerRandomizers(v){
  for(const spot of randomizerSpotsArr){
    if(spot.triggered||car.x+v.bodyW*0.5<spot.x||car.x-v.bodyW*0.5>spot.x+spot.width)continue;
    spot.triggered=true;
    const outcome=Math.floor(Math.random()*3);
    if(outcome===0){
      spot.effect='BOUNCY BALLS';
      for(let i=0;i<3;i++){
        const x=spot.x+115+i*74,radius=23+Math.random()*6;
        ballsArr.push({x,y:groundY(x)-radius,radius,vx:-115-Math.random()*70,vy:0,spin:0,
          mass:0.72+radius*0.018,bounce:0.42,friction:0.18,rollingResistance:0.32,
          hitCooldown:0,color:i%2?'#4fc3f7':'#ff8b38'});
      }
      addPopup(car.x,car.y-125,'MYSTERY: BOUNCY BALLS','#ffab40');
    }else if(outcome===1){
      spot.effect='MEGA LAUNCH';
      rampsArr.push({x:spot.x-26,width:220,triggered:false,power:1.85});
      addPopup(car.x,car.y-125,'MYSTERY: MEGA LAUNCH','#ffe082');
    }else{
      const mode=Math.random()<0.5?1:2;
      spot.effect='GRAVITY SHIFT';
      gravityZonesArr.push({x:spot.x-70,width:1500,mode,expiresAt:runTime+8.5});
      addPopup(car.x,car.y-125,'MYSTERY: '+GRAVITY_MODES[mode].name+' GRAVITY',GRAVITY_MODES[mode].color);
    }
    spot.revealUntil=runTime+3;
    burst(spot.x+spot.width/2,groundY(spot.x)-18,12,'#d7a8ff');
    sndBest();
    break;
  }
}

// ---------------- FX ----------------
function addPopup(x,y,txt,color){popups.push({x,y,txt,color,t:0});}
function burst(x,y,n,color){
  for(let i=0;i<n;i++){const a=Math.random()*6.283,s=80+Math.random()*260;
    particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-120,t:0,life:0.5+Math.random()*0.5,color,r:2+Math.random()*3});}
}
function updateFx(dt){
  for(const p of popups)p.t+=dt;
  popups=popups.filter(p=>p.t<1.4);
  for(const p of particles){p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=700*dt;}
  particles=particles.filter(p=>p.t<p.life);
  if(shake>0.2)shake*=Math.pow(0.02,dt);else shake=0;
  if(state==='play'&&car&&!car.dead&&input.gas&&car.fuel>0){
    exTimer-=dt;
    if(exTimer<=0){exTimer=0.05;
      const v=VEHICLES[save.veh],ca=Math.cos(car.angle),sa=Math.sin(car.angle);
      const lx=-v.bodyW/2,ly=0;
      particles.push({x:car.x+lx*ca-ly*sa,y:car.y+lx*sa+ly*ca,
        vx:-60-Math.random()*40,vy:-40-Math.random()*40,t:0,life:0.4+Math.random()*0.3,color:'rgba(120,120,120,0.7)',r:3+Math.random()*3});
    }
  }
  if(state==='play'&&car&&!car.dead&&(input.boostKey||input.boostTouch)&&boostMeter>0){
    boostFxTimer-=dt;
    if(boostFxTimer<=0){
      boostFxTimer=0.025;
      const v=VEHICLES[save.veh],ca=Math.cos(car.angle),sa=Math.sin(car.angle);
      const lx=-v.bodyW*0.47,ly=0;
      particles.push({x:car.x+lx*ca,y:car.y+lx*sa,
        vx:-ca*(180+Math.random()*160)+(Math.random()-0.5)*35,
        vy:-sa*(180+Math.random()*160)+(Math.random()-0.5)*35,
        t:0,life:0.18+Math.random()*0.16,color:Math.random()<0.5?'#7cecff':'#ffb74d',r:3+Math.random()*4});
    }
  }
  if(state==='play'&&car&&WORLDS[save.world].detail===3){
    emberTimer-=dt;
    if(emberTimer<=0){
      emberTimer=0.12;
      const x=car.x+(Math.random()-0.5)*W*0.9;
      particles.push({x,y:groundY(x)-20-Math.random()*90,vx:(Math.random()-0.5)*22,
        vy:-35-Math.random()*45,t:0,life:1+Math.random()*0.8,color:'#ff8a3d',r:1.5+Math.random()*2});
    }
  }
}

// ---------------- Physics (fixed) ----------------
function physics(dt){
  if(!car||state!=='play')return;
  if(!Number.isFinite(dt)||dt<=0)return;
  dt=Math.min(dt,0.05);
  if(car.dead){
    deadTimer+=dt;
    if(deadTimer>0.9){
      if(lastCheckpointDist>0)respawnAtCheckpoint();
      else finishRun();
    }
    return;
  }
  runTime+=dt;
  const previousVx=car.vx;
  const v=VEHICLES[save.veh],axles=v.axles,m=v.mass,I=v.inertia*1.7;
  const comOffset=Math.max(6,v.wheelY*0.45);
  triggerRandomizers(v);
  const gravityInfo=gravityAt(car.x,v.gravityScale||1);
  const gravity=gravityInfo.gravity;
  const priorGravityMode=activeGravityMode;
  activeGravityMode=gravityInfo.mode;
  activeGravityZone=gravityInfo.zone;
  if(priorGravityMode!==activeGravityMode){
    addPopup(car.x,car.y-125,activeGravityMode.name+' GRAVITY',activeGravityMode.color);
  }
  const gravityDownforce=Math.max(0,gravity);
  const wheelbase=Math.max(1,Math.max(...axles)-Math.min(...axles));
  const axleCenter=axles.reduce((sum,x)=>sum+x,0)/axles.length;
  const transferLimit=m*gravityDownforce*0.16;
  const loadTransfer=Math.max(-transferLimit,Math.min(transferLimit,(car.longitudinalAccel||0)*m*comOffset/wheelbase));
  const gas=input.gas&&car.fuel>0&&!car.dead;
  const brake=input.brake&&!car.dead;
  const boosting=(input.boostKey||input.boostTouch)&&boostMeter>0&&!car.dead;
  landingGripTimer=Math.max(0,landingGripTimer-dt);
  jumpCooldown=Math.max(0,jumpCooldown-dt);

  // fuel
  if(car.fuel>0&&!car.dead){
    const surface=surfaceAt(car.x);
    const climbGrade=Math.max(0,-slopeAt(car.x)*Math.sign(car.vx||1));
    const fuelLoad=Math.max(0,Math.min(1.5,climbGrade*1.6+Math.max(0,surface.rolling-1)*0.45));
    const engineOn=gas||(brake&&Math.abs(car.vx)<35)||boosting;
    car.fuel-=dt*(engineOn?0.35+(gas?2.6+fuelLoad:0)+(brake&&!gas?2.1:0)+(boosting?1.8:0):0);
    if(car.fuel<=0){car.fuel=0;addPopup(car.x,car.y-90,'OUT OF FUEL!','#ff5252');}
    if(!lowFuelWarned&&car.fuel/maxFuel()<0.2){
      lowFuelWarned=true;
      addPopup(car.x,car.y-105,'LOW FUEL!','#ff7043');
      sndLowFuel();
    }
  }

  // gravity + realistic quadratic air drag
  car.vy+=gravity*dt;
  car.vx-=0.0011*car.vx*Math.abs(car.vx)*dt;
  car.vy-=0.0011*car.vy*Math.abs(car.vy)*dt;
  if(boosting){
    boostMeter=Math.max(0,boostMeter-32*dt);
    const boostForce=(1450+save.upg.boost*190)*(v.boostMultiplier||1);
    car.vx+=Math.cos(car.angle)*boostForce/m*dt;
    car.vy+=Math.sin(car.angle)*boostForce/m*dt;
  }else boostMeter=Math.min(boostCapacity(),boostMeter+(7+save.upg.boost*1.6)*dt);
  advanceBalls(dt);

  const ca=Math.cos(car.angle),sa=Math.sin(car.angle);
  const axleScale=2/axles.length;
  const k=130*suspMul(v)*axleScale*(v.springScale||1);
  const cD=12*suspMul(v)*axleScale*(v.damperScale||1),maxT=v.travel;
  const maxShockForce=m*Math.max(120,gravityDownforce)*7/axles.length;
  const eng=engineF(v),grip=gripMul(v);
  let contacts=0;

  for(let i=0;i<axles.length;i++){
    const lx=axles[i],ly=v.wheelY+(v.eccentricity?Math.sin(wheelSpin[i])*v.eccentricity:0);
    const rx=lx*ca-ly*sa,ry=lx*sa+ly*ca;
    const Px=car.x+rx,Py=car.y+ry;
    const gy=groundY(Px),s=slopeAt(Px),L=Math.hypot(1,s);
    const material=surfaceAt(Px);
    const vehicleGrip=grip*(material.name==='MUD'?(v.mudGrip||1):1);
    const rollingResistance=material.rolling*(material.name==='MUD'?(v.mudRollingMultiplier||1):1);
    const Nx=s/L,Ny=-1/L;                          // surface normal (into air)
    const Tx=1/L,Ty=s/L;                           // surface tangent (forward)
    const distN=(gy-Py)/L;                         // signed distance along normal
    const pen=v.wheelR-distN;                      // >0 = contact
    let target=0;
    if(pen>0){
      contacts++;
      if(pen>v.wheelR*0.9){                        // deep-penetration safety
        const push=(pen-v.wheelR*0.9)*0.4;
        car.x+=Nx*push; car.y+=Ny*push;
      }
      const pvx=car.vx-car.av*(ry-comOffset),pvy=car.vy+car.av*rx;
      const vn=pvx*Nx+pvy*Ny;
      const axlePosition=(lx-axleCenter)/(wheelbase*0.5);
      let Fn=k*pen-cD*vn-loadTransfer*axlePosition; // spring, damper, and load transfer
      if(pen>maxT)Fn+=(pen-maxT)*450;              // bump stop
      Fn=Math.max(0,Math.min(maxShockForce,Fn));
      target=Math.min(pen,maxT);

      const vt=pvx*Tx+pvy*Ty;
      let Ft=-vt*1.4*rollingResistance;              // surface-dependent rolling resistance
      const driveShare=v.awd?1/axles.length:(i===0?1:0);
      if(gas)Ft+=eng*driveShare;
      if(brake){
        if(vt>35)Ft-=3600;                                          // brake while moving forward
        else Ft-=eng*driveShare*0.9;                                // reverse drive, including from rest
      }
      const maxFt=Fn*1.5*vehicleGrip*material.grip*(landingGripTimer>0?1.12:1)+30; // surface-dependent tire grip
      const FtC=Math.max(-maxFt,Math.min(maxFt,Ft));
      if(gas&&Math.abs(Ft-FtC)>50)wheelSpin[i]+=10*dt;              // burnout visual

      const Fx=Nx*Fn+Tx*FtC,Fy=Ny*Fn+Ty*FtC;
      // apply at CONTACT POINT -> real wheelies & stoppies
      const cxp=Px-Nx*v.wheelR,cyp=Py-Ny*v.wheelR;
      const ax=cxp-car.x,ay=cyp-car.y-comOffset;
      car.vx+=Fx/m*dt; car.vy+=Fy/m*dt;
      car.av+=(ax*Fy-ay*Fx)/I*dt;
      wheelSpin[i]+=vt/v.wheelR*dt;
      if(Math.abs(vt)>45&&Fn>80){
        dustTimer[i]-=dt;
        if(dustTimer[i]<=0){
          dustTimer[i]=0.045+Math.random()*0.045;
          const dust=material.name==='ICE'?'rgba(220,248,255,0.8)':material.name==='MUD'?'rgba(92,65,43,0.78)':material.name==='BRIDGE'?'rgba(195,153,95,0.42)':material.name==='METAL BRIDGE'?'rgba(176,190,197,0.5)':material.name==='SAND'?'rgba(220,185,121,0.62)':material.name==='GRAVEL'?'rgba(171,151,126,0.65)':'rgba(181,137,89,0.55)';
          particles.push({x:Px-Nx*v.wheelR,y:Py-Ny*v.wheelR,
            vx:-Tx*(25+Math.random()*55),vy:-35-Math.random()*45,
            t:0,life:0.35+Math.random()*0.35,
            color:dust,
            r:2+Math.random()*4});
          if(material.name==='MUD'){
            particles.push({x:Px-Nx*v.wheelR,y:Py-Ny*v.wheelR,
              vx:-Tx*(45+Math.random()*65),vy:-70-Math.random()*90,
              t:0,life:0.45+Math.random()*0.3,color:'#795330',r:3+Math.random()*4});
          }
        }
      }
    }else if(gas){
      wheelSpin[i]+=14*dt;
    }
    comp[i]+=(target-comp[i])*Math.min(1,18*dt);   // visual suspension
  }
  const bridgeMaterial=surfaceAt(car.x).name;
  car.bridgeLoad=contacts>0&&(bridgeMaterial==='BRIDGE'||bridgeMaterial==='METAL BRIDGE')?Math.min(1,contacts/axles.length):0;

  let rampLaunched=false;
  for(const ramp of rampsArr){
    if(ramp.triggered)continue;
    const overlapsRamp=car.x+v.bodyW*0.5>=ramp.x&&car.x-v.bodyW*0.5<=ramp.x+ramp.width;
    const nearTrack=car.y+v.wheelY+v.wheelR>=groundY(car.x)-maxT-55;
    if(overlapsRamp&&nearTrack){
      ramp.triggered=true;
      const power=ramp.power*(v.jumpPower||1);
      car.vx+=470*power/Math.pow(m,0.2);
      car.vy-=660*power/Math.pow(m,0.2);
      car.av-=0.24;
      car.y-=5;
      for(let i=0;i<comp.length;i++)comp[i]=Math.max(comp[i],v.travel*0.7);
      contacts=0;
      airGrace=0.12;
      rampLaunched=true;
      shake=Math.max(shake,4);
      addPopup(car.x,car.y-95,'SPRING LAUNCH!','#ffcf4f');
      burst(car.x,groundY(car.x)-10,12,'#ffc857');
      sndJump();
      break;
    }
  }

  // Ground contact damps chassis pitch; the weak slope spring prevents wheelies
  // from building while leaving enough freedom for bumps and deliberate stunts.
  if(contacts>0){
    car.av*=Math.exp(-(contacts>=2?3.4:2.2)*dt);
    if(contacts>=2){
      const groundAngle=Math.atan(slopeAt(car.x));
      const angleError=Math.atan2(Math.sin(groundAngle-car.angle),Math.cos(groundAngle-car.angle));
      car.av+=angleError*0.9*dt;
    }
    car.av=Math.max(-2.35,Math.min(2.35,car.av));
  }else{
    car.av*=Math.exp(-0.42*dt);
    car.av=Math.max(-3.2,Math.min(3.2,car.av));
  }

  if(input.jumpQueued){
    input.jumpQueued=false;
    jumpBufferTimer=0.16;
  }else{
    jumpBufferTimer=Math.max(0,jumpBufferTimer-dt);
  }
  let jumped=false;
  if(jumpBufferTimer>0&&contacts>0&&!car.dead&&jumpCooldown<=0){
    jumpBufferTimer=0;
    const slope=slopeAt(car.x),length=Math.hypot(1,slope);
    const impulse=(445+save.upg.jump*34)*(v.jumpPower||1)/Math.pow(m,0.2);
    car.vx+=slope/length*impulse;
    car.vy-=impulse/length;
    car.av*=0.78;
    for(let i=0;i<comp.length;i++)comp[i]=Math.max(comp[i],v.travel*0.55);
    jumpCooldown=jumpCooldownMax();
    airGrace=0.1;
    jumped=true;
    addPopup(car.x,car.y-85,'HOP!','#8be9ff');
    sndJump();
  }

  // Air control is deliberately gentle: throttle = nose up, brake = nose down.
  const inAir=contacts===0||jumped||rampLaunched;
  if(inAir)airGrace+=dt; else airGrace=0;
  const reallyAir=airGrace>0.09;                   // coyote time
  if(reallyAir){
    if(gas)car.av-=2.7*(v.airControl||1)*dt;
    if(brake)car.av+=2.7*(v.airControl||1)*dt;
    car.av=Math.max(-3.2,Math.min(3.2,car.av));
  }
  if(v.glide&&contacts===0){
    const liftLimit=Math.max(0,gravityDownforce*0.48);
    car.vy-=Math.min(liftLimit,Math.max(0,car.vx)*v.glide)*dt;
  }

  // gentle belly collision
  const bpen=(car.y+v.bodyH*0.5)-groundY(car.x);
  if(bpen>0){
    car.y-=bpen*0.15;
    if(car.vy>0)car.vy*=Math.max(0,1-8*dt);
    car.av*=Math.max(0,1-4*dt);
  }

  // integrate
  car.x+=car.vx*dt; car.y+=car.vy*dt; car.angle+=car.av*dt;
  collideBalls(v,m,I);
  const currentSurface=surfaceAt(car.x);
  if(currentSurface.name!==lastSurface){
    lastSurface=currentSurface.name;
    addPopup(car.x,car.y-105,currentSurface.name+' TRACK',currentSurface.edge);
  }

  const collisionCa=Math.cos(car.angle),collisionSa=Math.sin(car.angle);
  const driverTilt=car.driverLean||0;
  const headLocalX=18*Math.sin(driverTilt);
  const headLocalY=-v.bodyH/2-8-18*Math.cos(driverTilt);
  const headX=car.x+headLocalX*collisionCa-headLocalY*collisionSa;
  const headY=car.y+headLocalX*collisionSa+headLocalY*collisionCa;
  const headRadius=9,headSlope=slopeAt(headX);
  const headGap=(groundY(headX)-headY)/Math.hypot(1,headSlope);
  car.headGroundGap=headGap;
  if(headGap<=headRadius){die('DRIVER HIT');return;}

  const accelerationX=(car.vx-previousVx)/Math.max(dt,0.0001);
  car.longitudinalAccel=accelerationX;
  let impactLean=0;

  // flips & air-time
  if(reallyAir){
    airTime+=dt; rotAccum+=car.av*dt;
    if(Math.abs(rotAccum)>Math.PI*2){
      const front=rotAccum>0;
      rotAccum-=Math.sign(rotAccum)*Math.PI*2;
      flips++; runCoins+=25;
      flipsInFlight++;
      addPopup(car.x,car.y-80,(front?'FRONTFLIP':'BACKFLIP')+' +25','#ffd23c'); sndFlip();
    }
    wasInAir=true;
  }else{
    if(wasInAir&&airTime>0.12){
      landedFlips+=flipsInFlight;flipsInFlight=0;
    }else if(wasInAir)flipsInFlight=0;
    if(wasInAir&&airTime>0.12){
      const impact=Math.max(0,car.vy);
      const slopeAngle=Math.atan(slopeAt(car.x));
      const angleError=Math.atan2(Math.sin(slopeAngle-car.angle),Math.cos(slopeAngle-car.angle));
      if(impact>260&&Math.abs(angleError)>1.95){
        die('ROOF SLAM');
        return;
      }
      if(Math.abs(angleError)<0.24&&impact<190){
        landingGripTimer=1.5;
        car.vx+=Math.sign(car.vx||1)*Math.min(30,10+impact*0.06);
        addPopup(car.x,car.y-82,'WHEEL-FIRST · GRIP BONUS','#80deea');
      }
      if(impact>180){
        car.av*=impact>420?0.38:0.62;
        impactLean=Math.sign(car.vx||1)*Math.min(0.3,impact*0.0003);
        car.angle+=angleError*Math.min(0.12,impact*0.00012);
        shake=Math.max(shake,Math.min(13,impact*0.018));
        sndLand(impact);
        for(let i=0;i<axles.length;i++){
          const wx=car.x+axles[i];
          burst(wx,groundY(wx)-4,5,'rgba(173,132,88,0.8)');
        }
      }
    }
    if(wasInAir&&airTime>0.9){
      const bonus=Math.min(60,Math.floor(airTime*12));
      runCoins+=bonus; addPopup(car.x,car.y-80,'AIR TIME +'+bonus,'#7ee081'); sndFlip();
    }
    wasInAir=false; airTime=0; rotAccum=0;
  }

  const targetLean=Math.max(-0.45,Math.min(0.45,-accelerationX*0.00014+(brake?0.12:0)+(jumped?-0.12:0)+impactLean));
  car.driverLean+=(targetLean-car.driverLean)*Math.min(1,10*dt);

  // distance / best
  dist=Math.max(dist,Math.floor((car.x-START_X)/PPM));
  while(dist>=nextCheckpoint){
    const markerX=START_X+nextCheckpoint*PPM;
    const pose=checkpointPose(markerX,v);
    runCoins+=15;
    checkpointStreak++;
    addPopup(pose.x,pose.y-110,checkpointStreak>1?
      'CHECKPOINT STREAK x'+checkpointStreak+'  +15':'CHECKPOINT +15','#80deea');
    sndBest();
    lastCheckpointDist=nextCheckpoint;
    checkpointX=pose.x;
    checkpointState={dist:lastCheckpointDist,x:pose.x,y:pose.y,angle:pose.angle};
    save.runCheckpointDist=lastCheckpointDist;
    save.runCheckpointX=checkpointX;
    save.runCheckpointY=pose.y;
    save.runCheckpointAngle=pose.angle;
    persist();
    nextCheckpoint+=500;
  }
  if(!beatBest&&save.best>0&&dist>save.best){beatBest=true;addPopup(car.x,car.y-110,'NEW BEST!','#ffeb3b');sndBest();}

  // pickups
  for(const c of coinsArr){
    if(c.taken)continue;
    const dx=c.x-car.x,dy=c.y-car.y,d2=dx*dx+dy*dy;
    if(d2<110*110){const d=Math.sqrt(d2)||1;c.x-=dx/d*300*dt;c.y-=dy/d*300*dt;}
    if(d2<48*48){c.taken=true;runCoins+=COIN_VALUE;sndCoin();burst(c.x,c.y,8,'#ffd23c');}
  }
  for(const d of diamondsArr){
    if(d.taken)continue;
    const dx=d.x-car.x,dy=d.y-car.y,d2=dx*dx+dy*dy;
    if(d2<120*120){const length=Math.sqrt(d2)||1;d.x-=dx/length*330*dt;d.y-=dy/length*330*dt;}
    if(d2<52*52){
      d.taken=true;save.diamonds++;persist();sndDiamond();
      addPopup(d.x,d.y-28,'+1 DIAMOND','#8be9ff');
      burst(d.x,d.y,10,'#66e6ff');
    }
  }
  for(const f of fuelsArr){
    if(f.taken)continue;
    const dx=f.x-car.x,dy=f.y-car.y;
    if(dx*dx+dy*dy<58*58){f.taken=true;car.fuel=maxFuel();sndFuel();
      addPopup(f.x,f.y-40,'FUEL!','#4caf50');burst(f.x,f.y,12,'#e53935');}
  }

  const upsideDown=Math.cos(car.angle)<-0.58;
  upsideDownTimer=upsideDown?upsideDownTimer+dt:0;
  const grounded=contacts>0||(car.y+v.bodyH*0.5>=groundY(car.x)-4);
  const tryingToMove=gas||(brake&&Math.abs(car.vx)<35)||boosting;
  const hazardousSpot=Math.abs(slopeAt(car.x))>0.42||car.ballContact===true;
  stuckTimer=grounded&&tryingToMove&&hazardousSpot&&Math.hypot(car.vx,car.vy)<12?stuckTimer+dt:0;
  fuelOutTimer=car.fuel<=0?fuelOutTimer+dt:0;
  if(upsideDownTimer>2.2)die('FLIPPED OVER');
  else if(stuckTimer>5)die('STUCK');
  else if(fuelOutTimer>3.5)die('OUT OF FUEL');
}

// ---------------- Camera ----------------
function updateCamera(dt){
  const look=Math.max(-90,Math.min(250,car.vx*0.34+(car.longitudinalAccel||0)*0.018));
  const verticalLook=Math.max(-95,Math.min(115,car.vy*0.075));
  const followX=1-Math.exp(-5.4*dt),followY=1-Math.exp(-3.8*dt);
  camX+=(car.x-W*0.36+look-camX)*followX;
  camY+=(car.y-H*0.58+verticalLook-camY)*followY;
  camX=Math.max(camX,-200);
}

