import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Backpack, BookOpen, Compass, Heart, Menu, X } from 'lucide-react';

type Panel = 'dex' | 'bag' | 'map' | null;

export default function App() {
  const mount = useRef<HTMLDivElement>(null);
  const [panel, setPanel] = useState<Panel>(null);
  const [message, setMessage] = useState('A new adventure begins in the Red Centre.');
  const [caught, setCaught] = useState(false);

  useEffect(() => {
    if (!mount.current) return;
    const host = mount.current;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#9bb9b4');
    scene.fog = new THREE.Fog('#9bb9b4', 24, 95);
    const camera = new THREE.PerspectiveCamera(58, host.clientWidth / host.clientHeight, .1, 160);
    camera.position.set(0, 5.5, 10);
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.7));
    renderer.setSize(host.clientWidth, host.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    host.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xe5f4ed, 0x8b5837, 2.0));
    const sun = new THREE.DirectionalLight(0xffedcf, 2.4);
    sun.position.set(-8, 15, 7); sun.castShadow = true; scene.add(sun);

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), new THREE.MeshStandardMaterial({ color: '#b66b43', roughness: 1 }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

    const makeRock = (x:number, y:number, z:number, sx:number, sy:number, sz:number, color:string) => {
      const mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color, roughness: 1 }));
      mesh.position.set(x,y,z); mesh.scale.set(sx,sy,sz); mesh.castShadow = true; scene.add(mesh);
    };
    for (let i=0;i<34;i++) {
      const a = i * 2.399, r = 12 + (i % 5) * 4;
      makeRock(Math.cos(a)*r, 1.4+(i%4)*.5, -23-Math.sin(a)*r, 3+(i%3), 2+(i%4), 2.5, i%2 ? '#98583d' : '#c27b50');
    }
    for (let i=0;i<22;i++) {
      const x = (Math.random()-.5)*55, z = (Math.random()-.5)*55;
      if (Math.abs(x)<5 && Math.abs(z)<7) continue;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.12,.2,2.1,5), new THREE.MeshStandardMaterial({color:'#59402e'}));
      trunk.position.set(x,1,z); scene.add(trunk);
      const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.05,1), new THREE.MeshStandardMaterial({color:'#536e4d'}));
      crown.position.set(x,2.5,z); crown.scale.set(1.1,1.25,1); scene.add(crown);
    }

    // Original placeholder creature: Wattlekit, a small golden bushland companion.
    const creature = new THREE.Group();
    const gold = new THREE.MeshStandardMaterial({color:'#e9b84e', roughness:.85});
    const body = new THREE.Mesh(new THREE.SphereGeometry(.72,16,12), gold); body.scale.set(1,.85,1.15); body.position.y=.85; creature.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(.48,16,12), gold); head.position.set(0,1.55,.48); creature.add(head);
    const earGeo = new THREE.ConeGeometry(.17,.55,5);
    for (const x of [-.3,.3]) { const ear = new THREE.Mesh(earGeo,gold); ear.position.set(x,2,.48); ear.rotation.z=x<0?.25:-.25; creature.add(ear); }
    const eyeMat = new THREE.MeshStandardMaterial({color:'#29251e'});
    for (const x of [-.17,.17]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(.055,8,8),eyeMat); eye.position.set(x,1.58,.89); creature.add(eye); }
    creature.position.set(3,0,-5); scene.add(creature);

    const player = new THREE.Group();
    const jacket = new THREE.Mesh(new THREE.CapsuleGeometry(.38,.75,4,8),new THREE.MeshStandardMaterial({color:'#294d49'}));
    jacket.position.y=1; player.add(jacket);
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(.48,.48,.1,12),new THREE.MeshStandardMaterial({color:'#d9b77a'}));
    hat.position.y=1.75; player.add(hat); player.position.set(0,0,2); scene.add(player);

    let forward=0, side=0, yaw=0, frame=0;
    const keys = new Set<string>();
    const down=(e:KeyboardEvent)=>{keys.add(e.key.toLowerCase());};
    const up=(e:KeyboardEvent)=>{keys.delete(e.key.toLowerCase());};
    window.addEventListener('keydown',down); window.addEventListener('keyup',up);
    let active=true;
    const clock=new THREE.Clock();
    const animate=()=>{
      if(!active)return;
      requestAnimationFrame(animate);
      const dt=Math.min(clock.getDelta(),.04); frame+=dt;
      const f=(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0);
      const s=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0);
      forward=f; side=s;
      player.position.x+=side*dt*5; player.position.z-=forward*dt*5;
      player.position.x=THREE.MathUtils.clamp(player.position.x,-18,18);
      player.position.z=THREE.MathUtils.clamp(player.position.z,-35,15);
      if(f||s) player.rotation.y=Math.atan2(side,forward);
      creature.position.y=Math.sin(frame*2)*.08;
      const target=new THREE.Vector3(player.position.x,2.2,player.position.z+7);
      camera.position.lerp(new THREE.Vector3(player.position.x,5.5,player.position.z+9),.08);
      camera.lookAt(target);
      renderer.render(scene,camera);
    };
    animate();
    const resize=()=>{camera.aspect=host.clientWidth/host.clientHeight;camera.updateProjectionMatrix();renderer.setSize(host.clientWidth,host.clientHeight);};
    window.addEventListener('resize',resize);
    return ()=>{active=false;window.removeEventListener('resize',resize);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);renderer.dispose();host.removeChild(renderer.domElement);};
  }, []);

  const interact=()=>{setCaught(true);setMessage('Wattlekit has joined your team! (Prototype capture)');};
  return <main className="game-shell">
    <div className="scene" ref={mount} />
    <header className="topbar"><div className="brand"><span className="brand-mark">✦</span><div><strong>AUSTRALIAN LEGENDS</strong><small>FIELD EXPEDITION 01</small></div></div><div className="region"><span className="live-dot"/> RED CENTRE <span>☀ 26°</span></div></header>
    <section className="quest-card"><small>FIELD RESEARCH</small><strong>Discover the Red Centre</strong><span>Explore the outback and meet its wild inhabitants.</span><div className="progress"><i/></div><small>01 / 05 DISCOVERIES</small></section>
    <div className="creature-tag"><span className="tag-dot"/> WATTLEKIT <small>Lv. 3</small></div>
    <div className="bottom-hud">
      <div className="message"><span>✦</span>{message}</div>
      <div className="action-row"><button className="action primary" onClick={interact}><Heart size={18}/>{caught?'CAUGHT':'APPROACH'}</button><button className="action" onClick={()=>setMessage('You toss a capture capsule. More capture mechanics coming soon!')}>THROW</button><button className="action" onClick={()=>setMessage('You hop over the red earth.')}>JUMP</button></div>
      <nav className="nav"><button onClick={()=>setPanel(panel==='dex'?null:'dex')}><BookOpen/><span>POKÉDEX</span></button><button onClick={()=>setPanel(panel==='bag'?null:'bag')}><Backpack/><span>BAG</span></button><button onClick={()=>setPanel(panel==='map'?null:'map')}><Compass/><span>MAP</span></button><button onClick={()=>setMessage('Settings will be added in a later build.')}><Menu/><span>MENU</span></button></nav>
    </div>
    {panel&&<div className="panel"><button className="close" onClick={()=>setPanel(null)}><X/></button><small>FIELD COMPANION</small><h2>{panel==='dex'?'Pokédex':panel==='bag'?'Satchel':'Region map'}</h2>{panel==='dex'?<p>{caught?'Wattlekit · Discovered and caught':'No creatures recorded yet. Approach Wattlekit to begin your first entry.'}</p>:panel==='bag'?<p>Capture capsules: 5<br/>Field snacks: 3<br/>Healing herbs: 2</p>:<p>RED CENTRE<br/>Next regions: Tropical North · East Coast · Southern Coast</p>}</div>}
    <div className="touch-hint">WASD / ARROWS TO MOVE · TOUCH CONTROLS COMING NEXT</div>
  </main>;
}