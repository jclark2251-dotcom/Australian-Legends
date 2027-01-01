import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import * as THREE from 'three';
import { Backpack, BookOpen, Compass, Heart, Menu, X, Zap } from 'lucide-react';

type Panel = 'dex' | 'bag' | 'map' | null;
type Controls = { x:number; y:number; sprint:boolean; jump:boolean; cameraDelta:number };

export default function App() {
  const mount = useRef<HTMLDivElement>(null);
  const controls = useRef<Controls>({x:0,y:0,sprint:false,jump:false,cameraDelta:0});
  const [panel,setPanel] = useState<Panel>(null);
  const [message,setMessage] = useState('Explore the Red Centre. A wild Wattlekit is nearby.');
  const [caught,setCaught] = useState(false);
  const [nearby,setNearby] = useState(false);
  const [capsules,setCapsules] = useState(5);
  const [team,setTeam] = useState<string[]>([]);
  const creatureRef = useRef<THREE.Group|null>(null);
  const caughtRef = useRef(false);
  const [stick,setStick] = useState({x:0,y:0});
  const [sprinting,setSprinting] = useState(false);

  useEffect(()=>{
    if(!mount.current)return;
    const host=mount.current;
    const scene=new THREE.Scene();
    scene.background=new THREE.Color('#9bb9b4');
    scene.fog=new THREE.Fog('#9bb9b4',28,105);
    const camera=new THREE.PerspectiveCamera(58,host.clientWidth/host.clientHeight,.1,180);
    const renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:'low-power'});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.5));
    renderer.setSize(host.clientWidth,host.clientHeight);
    host.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xe5f4ed,0x8b5837,2));
    const sun=new THREE.DirectionalLight(0xffedcf,2.2);sun.position.set(-8,15,7);scene.add(sun);
    const ground=new THREE.Mesh(new THREE.PlaneGeometry(180,180),new THREE.MeshStandardMaterial({color:'#b66b43',roughness:1}));
    ground.rotation.x=-Math.PI/2;scene.add(ground);
    const rockMat=[new THREE.MeshStandardMaterial({color:'#98583d'}),new THREE.MeshStandardMaterial({color:'#c27b50'})];
    for(let i=0;i<34;i++){
      const a=i*2.399,r=12+(i%5)*4;
      const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(1,1),rockMat[i%2]);
      rock.position.set(Math.cos(a)*r,1.4+(i%4)*.5,-23-Math.sin(a)*r);
      rock.scale.set(3+(i%3),2+(i%4),2.5);scene.add(rock);
    }
    const trunkMat=new THREE.MeshStandardMaterial({color:'#59402e'});
    const leafMat=new THREE.MeshStandardMaterial({color:'#536e4d'});
    for(let i=0;i<22;i++){
      const x=(Math.random()-.5)*55,z=(Math.random()-.5)*55;
      if(Math.abs(x)<5&&Math.abs(z)<7)continue;
      const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.12,.2,2.1,5),trunkMat);trunk.position.set(x,1,z);scene.add(trunk);
      const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(1.05,1),leafMat);crown.position.set(x,2.5,z);crown.scale.set(1.1,1.25,1);scene.add(crown);
    }

    // Original placeholder creature: Wattlekit, a golden bushland companion.
    const creature=new THREE.Group(),gold=new THREE.MeshStandardMaterial({color:'#e9b84e',roughness:.85});
    const body=new THREE.Mesh(new THREE.SphereGeometry(.72,16,12),gold);body.scale.set(1,.85,1.15);body.position.y=.85;creature.add(body);
    const head=new THREE.Mesh(new THREE.SphereGeometry(.48,16,12),gold);head.position.set(0,1.55,.48);creature.add(head);
    const earGeo=new THREE.ConeGeometry(.17,.55,5);
    for(const x of [-.3,.3]){const ear=new THREE.Mesh(earGeo,gold);ear.position.set(x,2,.48);ear.rotation.z=x<0?.25:-.25;creature.add(ear);}
    const eyeMat=new THREE.MeshStandardMaterial({color:'#29251e'});
    for(const x of [-.17,.17]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.055,8,8),eyeMat);eye.position.set(x,1.58,.89);creature.add(eye);}
    // Keep the first encounter clearly in front of the player and easy to spot.
    creature.scale.setScalar(1.35);
    creature.position.set(0,0,-4.8);
    const encounterRing=new THREE.Mesh(
      new THREE.TorusGeometry(1.25,.055,8,40),
      new THREE.MeshBasicMaterial({color:'#f6d477',transparent:true,opacity:.9})
    );
    encounterRing.rotation.x=-Math.PI/2;encounterRing.position.y=.08;creature.add(encounterRing);
    const glow=new THREE.Mesh(
      new THREE.SphereGeometry(.12,10,8),
      new THREE.MeshBasicMaterial({color:'#fff0a6'})
    );
    glow.position.set(0,2.65,0);creature.add(glow);
    scene.add(creature);creatureRef.current=creature;

    const player=new THREE.Group();
    const jacket=new THREE.Mesh(new THREE.CapsuleGeometry(.38,.75,4,8),new THREE.MeshStandardMaterial({color:'#294d49'}));jacket.position.y=1;player.add(jacket);
    const hat=new THREE.Mesh(new THREE.CylinderGeometry(.48,.48,.1,12),new THREE.MeshStandardMaterial({color:'#d9b77a'}));hat.position.y=1.75;player.add(hat);
    player.position.set(0,0,2);scene.add(player);

    const keys=new Set<string>();
    const keyDown=(e:KeyboardEvent)=>{keys.add(e.key.toLowerCase());if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(e.key.toLowerCase()))e.preventDefault();};
    const keyUp=(e:KeyboardEvent)=>keys.delete(e.key.toLowerCase());
    window.addEventListener('keydown',keyDown);window.addEventListener('keyup',keyUp);
    let cameraYaw=0,jumpVelocity=0,elapsed=0,active=true;
    let dragX:number|null=null;
    const pointerDown=(e:PointerEvent)=>{dragX=e.clientX;};
    const pointerMove=(e:PointerEvent)=>{if(dragX!==null){cameraYaw-=(e.clientX-dragX)*.006;dragX=e.clientX;}};
    const pointerUp=()=>{dragX=null;};
    renderer.domElement.addEventListener('pointerdown',pointerDown);
    renderer.domElement.addEventListener('pointermove',pointerMove);
    renderer.domElement.addEventListener('pointerup',pointerUp);
    renderer.domElement.addEventListener('pointercancel',pointerUp);

    const clock=new THREE.Clock();
    let proximityElapsed=0,wanderElapsed=0;
    const wanderTarget=new THREE.Vector3(1.2,0,-6);
    const animate=()=>{
      if(!active)return;
      requestAnimationFrame(animate);
      const dt=Math.min(clock.getDelta(),.04);elapsed+=dt;
      const keyboardX=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0);
      const keyboardY=(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0);
      const inputX=keyboardX||controls.current.x,inputY=keyboardY||controls.current.y;
      const length=Math.hypot(inputX,inputY),normal=length>1?1/length:1;
      const speed=(controls.current.sprint||keys.has('shift')?8:5)*dt;
      const forward=new THREE.Vector3(Math.sin(cameraYaw),0,-Math.cos(cameraYaw));
      const right=new THREE.Vector3(Math.cos(cameraYaw),0,Math.sin(cameraYaw));
      player.position.addScaledVector(forward,inputY*normal*speed);
      player.position.addScaledVector(right,inputX*normal*speed);
      player.position.x=THREE.MathUtils.clamp(player.position.x,-22,22);
      player.position.z=THREE.MathUtils.clamp(player.position.z,-42,18);
      if(length>.08)player.rotation.y=Math.atan2(inputX,-inputY)+cameraYaw;
      if(controls.current.jump&&player.position.y<=.001)jumpVelocity=5.2;
      controls.current.jump=false;
      jumpVelocity-=13*dt;player.position.y=Math.max(0,player.position.y+jumpVelocity*dt);
      if(player.position.y===0)jumpVelocity=0;
      if(!caughtRef.current){
        wanderElapsed+=dt;
        if(wanderElapsed>3.2){wanderElapsed=0;wanderTarget.set((Math.random()-.5)*3,0,-5.8+(Math.random()-.5)*2.4);}
        const wanderDirection=wanderTarget.clone().sub(creature.position);wanderDirection.y=0;
        if(wanderDirection.length()>.18){wanderDirection.normalize();creature.position.addScaledVector(wanderDirection,dt*.62);creature.rotation.y=Math.atan2(wanderDirection.x,wanderDirection.z);}
        creature.position.y=Math.sin(elapsed*2)*.08;
        proximityElapsed+=dt;
        if(proximityElapsed>.2){proximityElapsed=0;setNearby(player.position.distanceTo(creature.position)<4.8);}
      }
      const offset=new THREE.Vector3(Math.sin(cameraYaw)*9,5.7,Math.cos(cameraYaw)*9);
      camera.position.lerp(player.position.clone().add(offset),.12);
      camera.lookAt(player.position.x,2.0+player.position.y,player.position.z-3.2);
      renderer.render(scene,camera);
    };
    animate();
    const resize=()=>{camera.aspect=host.clientWidth/host.clientHeight;camera.updateProjectionMatrix();renderer.setSize(host.clientWidth,host.clientHeight);};
    window.addEventListener('resize',resize);
    return()=>{
      active=false;window.removeEventListener('resize',resize);window.removeEventListener('keydown',keyDown);window.removeEventListener('keyup',keyUp);
      renderer.domElement.removeEventListener('pointerdown',pointerDown);renderer.domElement.removeEventListener('pointermove',pointerMove);
      renderer.domElement.removeEventListener('pointerup',pointerUp);renderer.domElement.removeEventListener('pointercancel',pointerUp);
      creatureRef.current=null;renderer.dispose();if(host.contains(renderer.domElement))host.removeChild(renderer.domElement);
    };
  },[]);

  const moveStick=(e:ReactPointerEvent<HTMLDivElement>)=>{
    e.preventDefault();
    const rect=e.currentTarget.getBoundingClientRect(),cx=rect.left+rect.width/2,cy=rect.top+rect.height/2;
    const dx=e.clientX-cx,dy=e.clientY-cy,limit=rect.width*.34,dist=Math.hypot(dx,dy),scale=dist>limit?limit/dist:1;
    const x=dx*scale/limit,y=dy*scale/limit;
    setStick({x,y});controls.current.x=x;controls.current.y=-y;
  };
  const resetStick=()=>{setStick({x:0,y:0});controls.current.x=0;controls.current.y=0;};
  const jump=()=>{controls.current.jump=true;setMessage('You leap over the red earth.');};
  const interact=()=>{
    if(caught){setMessage('Wattlekit is already travelling with your team.');return;}
    if(!nearby){setMessage('Move closer to Wattlekit. It is wandering among the red rocks.');return;}
    setMessage('Wattlekit is watching you curiously. Tap THROW to try a capture capsule.');
  };
  const throwCapsule=()=>{
    if(caught){setMessage('You already caught Wattlekit. Check your Pokédex or team.');return;}
    if(!nearby){setMessage('You are too far away. Get closer before throwing a capsule.');return;}
    if(capsules<=0){setMessage('You are out of capture capsules.');return;}
    setCapsules(value=>Math.max(0,value-1));
    if(Math.random()<.58){
      caughtRef.current=true;
      if(creatureRef.current)creatureRef.current.visible=false;
      setCaught(true);setTeam(['Wattlekit']);setNearby(false);
      setMessage('Capture successful! Wattlekit has joined your team and been added to the Pokédex.');
    }else{
      setMessage('The capsule shook, then opened! Wattlekit escaped. Try again while you are close.');
    }
  };
  return <main className="game-shell">
    <div className="scene" ref={mount}/>
    <header className="topbar"><div className="brand"><span className="brand-mark">✦</span><div><strong>AUSTRALIAN LEGENDS</strong><small>FIELD EXPEDITION 01</small></div></div><div className="region"><span className="live-dot"/> RED CENTRE <span>☀ 26°</span></div></header>
    <section className="quest-card"><small>FIELD RESEARCH</small><strong>Discover the Red Centre</strong><span>Explore the outback and meet its wild inhabitants.</span><div className="progress"><i/></div><small>{caught?'02':'01'} / 05 DISCOVERIES</small></section>
    {!caught&&<div className="creature-tag"><span className="tag-dot"/> WATTLEKIT <small>Lv. 3</small>{nearby&&<small> · IN RANGE</small>}</div>}
    <div className="camera-hint">DRAG TO LOOK AROUND</div>
    <div className="mobile-controls">
      <div className="stick-base" onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);moveStick(e);}} onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))moveStick(e);}} onPointerUp={e=>{e.preventDefault();resetStick();}} onPointerCancel={resetStick} onLostPointerCapture={resetStick} aria-label="Movement joystick" role="application">
        <div className="stick-knob" style={{transform:`translate(${stick.x*37}px,${stick.y*37}px)`}}/>
      </div>
      <div className="right-controls"><button className={sprinting?'control-button active':'control-button'} onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);controls.current.sprint=true;setSprinting(true);}} onPointerUp={()=>{controls.current.sprint=false;setSprinting(false);}} onPointerCancel={()=>{controls.current.sprint=false;setSprinting(false);}}><Zap size={19}/><span>SPRINT</span></button><button className="control-button" onPointerDown={e=>e.preventDefault()} onClick={jump}><span className="jump-symbol">↑</span><span>JUMP</span></button></div>
    </div>
    <div className="bottom-hud">
      <div className="message"><span>✦</span>{message}</div>
      <div className="action-row"><button className="action primary" onClick={interact}><Heart size={18}/>{caught?'CAUGHT':nearby?'OBSERVE':'APPROACH'}</button><button className="action" onClick={throwCapsule} disabled={caught||capsules===0}>THROW · {capsules}</button></div>
      <nav className="nav"><button onClick={()=>setPanel(panel==='dex'?null:'dex')}><BookOpen/><span>POKÉDEX</span></button><button onClick={()=>setPanel(panel==='bag'?null:'bag')}><Backpack/><span>BAG</span></button><button onClick={()=>setPanel(panel==='map'?null:'map')}><Compass/><span>MAP</span></button><button onClick={()=>setMessage('Settings will be added in a later build.')}><Menu/><span>MENU</span></button></nav>
    </div>
    {panel&&<div className="panel"><button className="close" onClick={()=>setPanel(null)}><X/></button><small>FIELD COMPANION</small><h2>{panel==='dex'?'Pokédex':panel==='bag'?'Satchel':'Region map'}</h2>{panel==='dex'?<p>{caught?'Wattlekit · Discovered and caught · Lv. 3':'No creatures recorded yet. Find Wattlekit in the nearby bushland and use a capture capsule.'}<br/><br/>Team: {team.length?team.join(', '):'No Pokémon yet'}</p>:panel==='bag'?<p>Capture capsules: {capsules}<br/>Field snacks: 3<br/>Healing herbs: 2</p>:<p>RED CENTRE<br/>Next regions: Tropical North · East Coast · Southern Coast</p>}</div>}
  </main>;
}