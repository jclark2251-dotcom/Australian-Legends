import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import * as THREE from 'three';
import { Backpack, BookOpen, Compass, Heart, Menu, X, Zap, Users } from 'lucide-react';
import BattleOverlay from './BattleOverlay';
import { FIELD_SPECIES } from './data/creatures';
import { createPartyMember, SPECIES_DATA, type PartyMember } from './data/pokemon';

type Panel = 'dex' | 'bag' | 'map' | 'party' | null;
type Controls = { x:number; y:number; sprint:boolean; jump:boolean };

const mat = (colour:string, roughness=0.82, metalness=0) => new THREE.MeshStandardMaterial({color:colour,roughness,metalness});
const mesh = (geometry:THREE.BufferGeometry, material:THREE.Material, parent:THREE.Object3D, x=0,y=0,z=0) => {
  const item=new THREE.Mesh(geometry,material);item.position.set(x,y,z);item.castShadow=true;item.receiveShadow=true;parent.add(item);return item;
};

export default function App() {
  const mount = useRef<HTMLDivElement>(null);
  const controls = useRef<Controls>({x:0,y:0,sprint:false,jump:false});
  const [panel,setPanel] = useState<Panel>(null);
  const [message,setMessage] = useState('Explore the Red Centre. A wild Wattlekit is just ahead.');
  const [team,setTeam] = useState<string[]>(()=>{try{return JSON.parse(window.localStorage.getItem('al-team')||'[]') as string[];}catch{return [];}});
  const [party,setParty] = useState<PartyMember[]>(()=>{try{const saved=JSON.parse(window.localStorage.getItem('al-party')||'null') as PartyMember[]|null;if(Array.isArray(saved)&&saved.length)return saved.slice(0,6);const oldTeam=JSON.parse(window.localStorage.getItem('al-team')||'[]') as string[];const oldLevel=Math.max(1,Number(window.localStorage.getItem('al-partner-level')||3));const oldXp=Math.max(0,Number(window.localStorage.getItem('al-experience')||0));const members=oldTeam.slice(0,6).map(name=>createPartyMember(name,name==='Wattlekit'?oldLevel:3));if(!members.some(member=>member.name==='Wattlekit'))members.unshift(createPartyMember('Wattlekit',oldLevel));return members.slice(0,6).map(member=>member.name==='Wattlekit'?{...member,xp:oldXp,hp:Math.min(member.maxHp,Math.max(0,Number(window.localStorage.getItem('al-partner-hp')||member.maxHp)))}:member);}catch{return [createPartyMember('Wattlekit')];}});
  const [activePartyIndex,setActivePartyIndex] = useState(()=>Math.max(0,Math.min(5,Number(window.localStorage.getItem('al-active-party')||0))));
  const activeMember=party[activePartyIndex]??party[0]??createPartyMember('Wattlekit');
  useEffect(()=>{if(activePartyIndex>=party.length)setActivePartyIndex(0);},[activePartyIndex,party.length]);
  const [nearbySpecies,setNearbySpecies] = useState('');
  const [battleTarget,setBattleTarget] = useState('');
  const [battleLevel,setBattleLevel] = useState(3);
  const [battleRarity,setBattleRarity] = useState<'Common'|'Uncommon'|'Rare'>('Common');
  const [battleAlpha,setBattleAlpha] = useState(false);
  const [battleRewardXp,setBattleRewardXp] = useState(35);
  const [capsules,setCapsules] = useState(5);
  const wildRefs = useRef<Array<{name:string;group:THREE.Group;marker:THREE.Mesh;level:number;rarity:'Common'|'Uncommon'|'Rare';alpha:boolean;beacon?:THREE.Mesh;beaconTop?:THREE.Mesh}>>([]);
  const caughtRef = useRef(team.includes('Wattlekit'));
  const [stick,setStick] = useState({x:0,y:0});
  const [sprinting,setSprinting] = useState(false);
  const [stamina,setStamina] = useState(100);
  const [battleOpen,setBattleOpen] = useState(false);
  const partnerHp=activeMember.hp;
  const partnerLevel=activeMember.level;
  const experience=activeMember.xp;
  const [healingHerbs,setHealingHerbs] = useState(()=>Number(window.localStorage.getItem('al-healing-herbs')||2));
  const staminaRef = useRef(100);
  const staminaUiClock = useRef(0);

  useEffect(()=>{
    wildRefs.current.forEach(entity=>{const owned=team.includes(entity.name);entity.group.visible=!owned;entity.marker.visible=!owned;if(entity.beacon)entity.beacon.visible=!owned;if(entity.beaconTop)entity.beaconTop.visible=!owned;if(entity.name==='Wattlekit')caughtRef.current=owned;});
  },[team]);

  useEffect(()=>{
    window.localStorage.setItem('al-party',JSON.stringify(party));
    window.localStorage.setItem('al-active-party',String(activePartyIndex));
    window.localStorage.setItem('al-experience',String(experience));
    window.localStorage.setItem('al-partner-level',String(partnerLevel));
    window.localStorage.setItem('al-partner-hp',String(partnerHp));
    window.localStorage.setItem('al-healing-herbs',String(healingHerbs));
    window.localStorage.setItem('al-team',JSON.stringify(team));
  },[party,activePartyIndex,experience,partnerLevel,partnerHp,healingHerbs,team]);

  useEffect(()=>{
    if(!mount.current)return;
    const host=mount.current;
    const scene=new THREE.Scene();
    scene.background=new THREE.Color('#a9c5c3');
    scene.fog=new THREE.FogExp2('#a9c5c3',0.0085);
    const camera=new THREE.PerspectiveCamera(52,host.clientWidth/host.clientHeight,.1,220);
    const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.7));
    renderer.setSize(host.clientWidth,host.clientHeight);
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    renderer.toneMapping=THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.15;
    host.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xdceeff,0x74503a,2.05));
    const sun=new THREE.DirectionalLight(0xffe0ad,3.1);
    sun.position.set(-24,32,18);sun.castShadow=true;
    sun.shadow.mapSize.set(1536,1536);
    sun.shadow.camera.left=-42;sun.shadow.camera.right=42;sun.shadow.camera.top=42;sun.shadow.camera.bottom=-42;
    sun.shadow.bias=-0.00025;scene.add(sun);
    const fill=new THREE.DirectionalLight(0xc4d9df,.75);fill.position.set(18,10,-20);scene.add(fill);

    // Layered red-earth terrain with natural colour variation.
    const groundGeometry=new THREE.PlaneGeometry(220,220,110,110);
    const groundPositions=groundGeometry.attributes.position as THREE.BufferAttribute;
    const groundColours:number[]=[];
    for(let i=0;i<groundPositions.count;i++){
      const x=groundPositions.getX(i),z=groundPositions.getY(i);
      const broad=Math.sin(x*.075)*Math.cos(z*.061)*.13;
      const fine=Math.sin(x*.31+z*.17)*Math.cos(z*.27)*.045;
      groundPositions.setZ(i,broad+fine);
      const shade=.84+(Math.sin(x*.12)*Math.cos(z*.09)+1)*.075+Math.sin(x*.7+z*.4)*.018;
      groundColours.push(.65*shade,.34*shade,.22*shade);
    }
    groundGeometry.setAttribute('color',new THREE.Float32BufferAttribute(groundColours,3));
    groundGeometry.computeVertexNormals();
    const ground=mesh(groundGeometry,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}),scene);
    ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;
    const earthColours=['#bd7650','#8e4f37','#d18a5c','#9d593e','#c27a50'];
    for(let i=0;i<115;i++){
      const patch=mesh(new THREE.CircleGeometry(1,12),mat(earthColours[i%earthColours.length]),scene,(Math.random()-.5)*115,.018,(Math.random()-.5)*115);
      patch.rotation.x=-Math.PI/2;patch.scale.set(1.5+Math.random()*5,.7+Math.random()*3,1);patch.material=(patch.material as THREE.MeshStandardMaterial).clone();(patch.material as THREE.MeshStandardMaterial).transparent=true;(patch.material as THREE.MeshStandardMaterial).opacity=.22;
    }
    // Distant sandstone escarpments create a recognisable outback horizon.
    const ridgeMat=mat('#87513e'),ridgeLight=mat('#a96849');
    for(let i=0;i<13;i++){
      const ridge=mesh(new THREE.ConeGeometry(7+Math.random()*8,10+Math.random()*13,5),i%2?ridgeMat:ridgeLight,scene,(i-6)*13,4,-48-Math.random()*20);
      ridge.scale.z=.65;ridge.rotation.y=Math.random()*.8;
    }
    // Eucalypts: branching trunks, layered foliage and varied silhouettes.
    const bark=mat('#68513e'),leafA=mat('#536f55'),leafB=mat('#78906a'),leafC=mat('#3f604d');
    for(let i=0;i<42;i++){
      const x=(Math.random()-.5)*76,z=(Math.random()-.5)*76;
      if(Math.abs(x)<7&&z>-13&&z<11)continue;
      const tree=new THREE.Group();tree.position.set(x,0,z);scene.add(tree);
      const h=2.4+Math.random()*2.2;
      const trunk=mesh(new THREE.CylinderGeometry(.13,.25,h,8),bark,tree,0,h/2,0);trunk.rotation.z=(Math.random()-.5)*.12;
      for(let b=0;b<3;b++){
        const branch=mesh(new THREE.CylinderGeometry(.045,.09,1.1,6),bark,tree,(Math.random()-.5)*.5,h*.65+b*.25,0);
        branch.rotation.z=(b-1)*.7;
      }
      for(let c=0;c<4;c++){
        const crown=mesh(new THREE.IcosahedronGeometry(.8+Math.random()*.45,1),[leafA,leafB,leafC][c%3],tree,(Math.random()-.5)*.85,h+.35+(Math.random()-.5)*.55,(Math.random()-.5)*.65);
        crown.scale.set(1.05,1.25,.9);
      }
    }
    // Low scrub, spinifex clumps and scattered weathered rocks.
    const scrubMat=[mat('#6d794b'),mat('#879052'),mat('#4d694b')];
    for(let i=0;i<150;i++){
      const x=(Math.random()-.5)*90,z=(Math.random()-.5)*90;
      if(Math.abs(x)<5&&z>-12&&z<8)continue;
      const bush=new THREE.Group();bush.position.set(x,0,z);scene.add(bush);
      for(let j=0;j<5;j++){
        const blade=mesh(new THREE.ConeGeometry(.12+Math.random()*.13,.55+Math.random()*.65,5),scrubMat[j%3],bush,(Math.random()-.5)*.55,.25,(Math.random()-.5)*.55);
        blade.rotation.z=(Math.random()-.5)*.8;
      }
    }
    const rockMaterials=[mat('#80503b'),mat('#b87855'),mat('#6e493b')];
    for(let i=0;i<58;i++){
      const x=(Math.random()-.5)*92,z=(Math.random()-.5)*92;
      if(Math.abs(x)<5&&z>-12&&z<8)continue;
      const rock=mesh(new THREE.DodecahedronGeometry(.7+Math.random()*1.8,1),rockMaterials[i%3],scene,x,.45+Math.random()*.5,z);
      rock.scale.set(1.3,.75,.9);rock.rotation.set(Math.random(),Math.random(),Math.random());
    }

    // Original Wattlekit creature: a detailed, friendly Australian bushland animal.
    const creature=new THREE.Group();
    const fur=mat('#c88c42'),furLight=mat('#e0ad61'),furDark=mat('#80542e'),cream=mat('#f0d9a8'),noseMat=mat('#30251e',.45),eyeMat=mat('#171714',.25);
    const body=mesh(new THREE.SphereGeometry(.8,28,20),fur,creature,0,.92,0);body.scale.set(1.08,.88,1.28);
    const chest=mesh(new THREE.SphereGeometry(.48,24,16),cream,creature,0,.75,.58);chest.scale.set(.8,1,.45);
    const head=new THREE.Group();head.position.set(0,1.58,.48);creature.add(head);
    const skull=mesh(new THREE.SphereGeometry(.53,28,20),furLight,head,0,0,0);skull.scale.set(1,.9,1.05);
    const muzzle=mesh(new THREE.SphereGeometry(.29,20,14),cream,head,0,-.16,.42);muzzle.scale.set(1,.72,1.1);
    mesh(new THREE.SphereGeometry(.105,16,12),noseMat,head,0,-.08,.68);
    for(const x of [-.22,.22]){
      const eye=mesh(new THREE.SphereGeometry(.065,14,10),eyeMat,head,x,.1,.47);
      mesh(new THREE.SphereGeometry(.018,8,8),mat('#ffffff',.2),head,x-.018,.125,.52);
      const ear=mesh(new THREE.SphereGeometry(.2,18,12),furDark,head,x*1.65,.38,-.02);ear.scale.set(.65,1.2,.5);
      mesh(new THREE.SphereGeometry(.12,14,10),cream,head,x*1.65,.39,.055).scale.set(.65,1.1,.5);
    }
    // Soft dorsal spines and markings give the silhouette a distinctive creature identity.
    for(let row=0;row<3;row++)for(let col=0;col<5;col++){
      const spike=mesh(new THREE.ConeGeometry(.075,.38,5),furDark,creature,(col-2)*.25,1.55+Math.sin(col/4*Math.PI)*.12,-.55-row*.18);
      spike.rotation.x=-.28;spike.rotation.z=(col-2)*.08;
    }
    const legs:THREE.Group[]=[];
    for(const x of [-.48,.48])for(const z of [-.48,.48]){
      const leg=new THREE.Group();leg.position.set(x,.55,z);creature.add(leg);legs.push(leg);
      const limb=mesh(new THREE.CapsuleGeometry(.16,.38,4,8),furDark,leg,0,-.22,0);
      mesh(new THREE.SphereGeometry(.18,14,10),fur,leg,0,-.42,.08);
      for(let t=-1;t<=1;t++)mesh(new THREE.ConeGeometry(.035,.11,5),cream,leg,t*.09,-.48,.19);
    }
    const tail=mesh(new THREE.SphereGeometry(.19,14,10),furDark,creature,0,.75,-.95);tail.scale.set(.8,.8,1.2);
    creature.scale.setScalar(1.12);
    creature.position.set(0,0,-5.2);
    scene.add(creature);creature.visible=!caughtRef.current;
    // A separate ground ring and beacon stay visible even while the creature turns.
    const ring=mesh(new THREE.TorusGeometry(1.35,.045,10,64),new THREE.MeshBasicMaterial({color:'#ffe29a'}),scene,0,.08,-5.2);
    ring.rotation.x=-Math.PI/2;ring.visible=!caughtRef.current;
    const beacon=mesh(new THREE.CylinderGeometry(.035,.035,2.8,10,1,true),new THREE.MeshBasicMaterial({color:'#ffe6a8',transparent:true,opacity:.22,depthWrite:false}),scene,0,3.05,-5.2);
    const beaconTop=mesh(new THREE.SphereGeometry(.16,14,12),new THREE.MeshBasicMaterial({color:'#fff0b7'}),scene,0,4.55,-5.2);beacon.visible=!caughtRef.current;beaconTop.visible=!caughtRef.current;
    // Red Centre encounter group: procedural placeholder silhouettes with distinct palettes.
    const wildEntities:Array<{name:string;group:THREE.Group;marker:THREE.Mesh;target:THREE.Vector3;speed:number;phase:number;level:number;rarity:'Common'|'Uncommon'|'Rare';alpha:boolean}>=[{name:'Wattlekit',group:creature,marker:ring,target:new THREE.Vector3(1.1,0,-5.7),speed:.32,phase:0,level:3,rarity:'Common',alpha:false}];
    const variants=[{name:'Sandile',colour:'#b18a48',x:-8,z:-10,speed:.42,level:4,rarity:'Uncommon' as const},{name:'Trapinch',colour:'#c56e3e',x:8,z:-13,speed:.28,level:3,rarity:'Common' as const},{name:'Cacnea',colour:'#71934f',x:-11,z:5,speed:.24,level:2,rarity:'Common' as const},{name:'Kangaskhan',colour:'#8d9b9a',x:11,z:1,speed:.34,level:6,rarity:'Rare' as const}];
    variants.forEach((variant,index)=>{const group=creature.clone(true);group.position.set(variant.x,0,variant.z);const alpha=Math.random()<.045;group.scale.setScalar((index===3?1.34:index===1?.82:1.02)*(alpha?1.28:1));group.traverse(object=>{if(object instanceof THREE.Mesh){const source=object.material;const materials=Array.isArray(source)?source.map(material=>material.clone()):source.clone();object.material=materials;if(Array.isArray(materials))materials.forEach(material=>{if('color' in material)(material as THREE.MeshStandardMaterial).color.set(variant.colour);});else if('color' in materials)(materials as THREE.MeshStandardMaterial).color.set(variant.colour);}});scene.add(group);const marker=mesh(new THREE.TorusGeometry(index===3?1.55:1.25,.04,8,48),new THREE.MeshBasicMaterial({color:alpha?'#ff744f':index===2?'#a7d58a':'#ffe29a'}),scene,variant.x,.08,variant.z);marker.rotation.x=-Math.PI/2;wildEntities.push({name:variant.name,group,marker,target:new THREE.Vector3(variant.x+(Math.random()-.5)*2,0,variant.z+(Math.random()-.5)*2),speed:variant.speed,phase:index*.9,level:variant.level,rarity:variant.rarity,alpha});});
    wildRefs.current=wildEntities.map(entity=>({name:entity.name,group:entity.group,marker:entity.marker,level:entity.level,rarity:entity.rarity,alpha:entity.alpha,...(entity.name==='Wattlekit'?{beacon,beaconTop}:{})}));wildEntities.forEach(entity=>{const owned=team.includes(entity.name);entity.group.visible=!owned;entity.marker.visible=!owned;});caughtRef.current=team.includes('Wattlekit');

    // Explorer character with layered clothing, face, hat, gloves, boots and field backpack.
    const player=new THREE.Group();
    const skin=mat('#bd805d'),shirt=mat('#e0d1b0'),jacket=mat('#344f48'),jacketTrim=mat('#a7a17a'),pants=mat('#5a5142'),boots=mat('#302c27'),hatMat=mat('#c9a56d'),pack=mat('#8a5637');
    const torso=mesh(new THREE.CapsuleGeometry(.36,.72,8,14),jacket,player,0,1.12,0);torso.scale.set(1,1,.75);
    mesh(new THREE.SphereGeometry(.23,18,14),skin,player,0,1.86,.02);
    const neck=mesh(new THREE.CylinderGeometry(.12,.14,.2,12),skin,player,0,1.83,0);
    const shirtFront=mesh(new THREE.BoxGeometry(.28,.42,.035),shirt,player,0,1.22,.28);
    const collar=mesh(new THREE.ConeGeometry(.18,.18,4),shirt,player,0,1.63,.28);collar.rotation.x=Math.PI;
    const headGroup=new THREE.Group();headGroup.position.set(0,1.92,.02);player.add(headGroup);
    mesh(new THREE.SphereGeometry(.25,22,18),skin,headGroup,0,0,0).scale.set(.9,1.08,.88);
    const hair=mesh(new THREE.SphereGeometry(.255,18,12),mat('#47352b'),headGroup,0,.13,-.02);hair.scale.set(1,.65,1);
    for(const x of [-.09,.09])mesh(new THREE.SphereGeometry(.022,8,8),eyeMat,headGroup,x,-.015,.215);
    const brim=mesh(new THREE.CylinderGeometry(.57,.57,.075,32),hatMat,headGroup,0,.28,0);
    const crown=mesh(new THREE.CylinderGeometry(.34,.39,.34,20),hatMat,headGroup,0,.47,0);
    mesh(new THREE.SphereGeometry(.08,12,10),mat('#775334'),headGroup,0,.66,0);
    // Backpack behind the shoulders.
    mesh(new THREE.BoxGeometry(.56,.7,.3),pack,player,0,1.23,-.31);
    mesh(new THREE.BoxGeometry(.42,.16,.32),mat('#b37a4b'),player,0,1.58,-.31);
    for(const x of [-.48,.48]){
      const arm=new THREE.Group();arm.position.set(x,1.48,0);player.add(arm);
      const sleeve=mesh(new THREE.CapsuleGeometry(.14,.5,5,10),jacket,arm,0,-.28,0);sleeve.rotation.z=x*.22;
      mesh(new THREE.SphereGeometry(.13,12,10),skin,arm,0,-.62,.04);
      const leg=new THREE.Group();leg.position.set(x*.48,.66,0);player.add(leg);
      mesh(new THREE.CapsuleGeometry(.16,.5,5,10),pants,leg,0,-.24,0);
      mesh(new THREE.BoxGeometry(.3,.17,.46),boots,leg,0,-.55,.1);
      (player.userData.legs??=[]).push(leg);
      (player.userData.arms??=[]).push(arm);
    }
    player.position.set(0,0,2);scene.add(player);

    const keys=new Set<string>();
    const keyDown=(e:KeyboardEvent)=>{keys.add(e.key.toLowerCase());if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(e.key.toLowerCase()))e.preventDefault();};
    const keyUp=(e:KeyboardEvent)=>keys.delete(e.key.toLowerCase());
    window.addEventListener('keydown',keyDown);window.addEventListener('keyup',keyUp);
    let cameraYaw=0,cameraPitch=.58,cameraDistance=8.4,pinchStartDistance=0,pinchStartCameraDistance=8.4,jumpVelocity=0,elapsed=0,active=true,dragX:number|null=null,dragY:number|null=null,dragPointer:number|null=null,proximityElapsed=0,wanderElapsed=0;
    const activePointers=new Map<number,{x:number;y:number}>();
    const velocity=new THREE.Vector3();
    const pointerDown=(e:PointerEvent)=>{
      if(e.pointerType==='mouse'&&e.button!==0)return;
      activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      try{renderer.domElement.setPointerCapture(e.pointerId);}catch{}
      if(activePointers.size>=2){
        dragPointer=null;dragX=null;dragY=null;
        const points=[...activePointers.values()];
        pinchStartDistance=Math.max(1,Math.hypot(points[0].x-points[1].x,points[0].y-points[1].y));
        pinchStartCameraDistance=cameraDistance;
      }else{
        dragPointer=e.pointerId;dragX=e.clientX;dragY=e.clientY;
      }
    };
    const pointerMove=(e:PointerEvent)=>{
      if(!activePointers.has(e.pointerId))return;
      activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(activePointers.size>=2){
        const points=[...activePointers.values()];
        const distance=Math.max(1,Math.hypot(points[0].x-points[1].x,points[0].y-points[1].y));
        cameraDistance=THREE.MathUtils.clamp(pinchStartCameraDistance*pinchStartDistance/distance,4.4,15.5);
        return;
      }
      if(dragPointer!==e.pointerId||dragX===null||dragY===null)return;
      const dx=e.clientX-dragX,dy=e.clientY-dragY;
      cameraYaw-=dx*.0042;
      cameraPitch=THREE.MathUtils.clamp(cameraPitch+dy*.0025,.30,.88);
      dragX=e.clientX;dragY=e.clientY;
    };
    const pointerUp=(e:PointerEvent)=>{
      activePointers.delete(e.pointerId);
      if(dragPointer===e.pointerId){dragPointer=null;dragX=null;dragY=null;}
      if(activePointers.size===1){
        const remaining=[...activePointers.entries()][0];
        dragPointer=remaining[0];dragX=remaining[1].x;dragY=remaining[1].y;
      }
      try{if(renderer.domElement.hasPointerCapture(e.pointerId))renderer.domElement.releasePointerCapture(e.pointerId);}catch{}
    };
    const wheelZoom=(e:WheelEvent)=>{e.preventDefault();cameraDistance=THREE.MathUtils.clamp(cameraDistance+e.deltaY*.012,4.4,15.5);};
    renderer.domElement.addEventListener('pointerdown',pointerDown);
    renderer.domElement.addEventListener('pointermove',pointerMove);
    renderer.domElement.addEventListener('pointerup',pointerUp);
    renderer.domElement.addEventListener('pointercancel',pointerUp);
    renderer.domElement.addEventListener('lostpointercapture',pointerUp);
    renderer.domElement.addEventListener('wheel',wheelZoom,{passive:false});
    const clock=new THREE.Clock();
    const animate=()=>{
      if(!active)return;
      requestAnimationFrame(animate);
      const dt=Math.min(clock.getDelta(),.04);elapsed+=dt;
      const keyboardX=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0);
      const keyboardY=(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0);
      const inputX=keyboardX!==0?keyboardX:controls.current.x,inputY=keyboardY!==0?keyboardY:controls.current.y;
      const length=Math.hypot(inputX,inputY),normal=length>1?1/length:1;
      const forward=new THREE.Vector3(Math.sin(cameraYaw),0,-Math.cos(cameraYaw));
      const right=new THREE.Vector3(Math.cos(cameraYaw),0,Math.sin(cameraYaw));
      const desired=new THREE.Vector3().addScaledVector(forward,inputY*normal).addScaledVector(right,inputX*normal);
      const wantsSprint=controls.current.sprint||keys.has('shift');
      const sprintingNow=wantsSprint&&staminaRef.current>0.5&&length>.08;
      if(sprintingNow)staminaRef.current=Math.max(0,staminaRef.current-dt*24);
      else staminaRef.current=Math.min(100,staminaRef.current+dt*16);
      staminaUiClock.current+=dt;
      if(staminaUiClock.current>.15){staminaUiClock.current=0;setStamina(Math.round(staminaRef.current));}
      const topSpeed=sprintingNow?8.2:5.1;
      desired.multiplyScalar(length>.1?topSpeed*Math.min(1,length):0);
      // Acceleration and braking avoid the abrupt, slippery movement of the prototype.
      velocity.lerp(desired,1-Math.exp(-dt*(length>.1?11:15)));
      player.position.addScaledVector(velocity,dt);
      player.position.x=THREE.MathUtils.clamp(player.position.x,-28,28);
      player.position.z=THREE.MathUtils.clamp(player.position.z,-48,22);
      if(velocity.length()>.18){
        const targetYaw=Math.atan2(velocity.x,velocity.z);
        const angle=THREE.MathUtils.euclideanModulo(targetYaw-player.rotation.y+Math.PI,Math.PI*2)-Math.PI;
        player.rotation.y+=angle*Math.min(1,dt*13);
      }
      if(controls.current.jump&&player.position.y<=.001)jumpVelocity=5.2;
      controls.current.jump=false;
      jumpVelocity-=13*dt;player.position.y=Math.max(0,player.position.y+jumpVelocity*dt);
      if(player.position.y===0)jumpVelocity=0;
      const moveAmount=THREE.MathUtils.clamp(velocity.length()/topSpeed,0,1);
      const moving=moveAmount>.035;
      const gaitRate=sprintingNow?13:8.5;
      const swing=moving?Math.sin(elapsed*gaitRate)*.55*moveAmount:Math.sin(elapsed*1.7)*.025;
      (player.userData.legs as THREE.Group[]).forEach((leg,i)=>leg.rotation.x=swing*(i%2===0?1:-1));
      (player.userData.arms as THREE.Group[]).forEach((arm,i)=>arm.rotation.x=-swing*(i%2===0?1:-1));
      torso.scale.y=1+Math.sin(elapsed*2.2)*.012;
      headGroup.rotation.x=moving?Math.sin(elapsed*gaitRate*2)*.025:Math.sin(elapsed*1.1)*.025;
      headGroup.rotation.y=Math.sin(elapsed*.7)*.035;
      wildEntities.forEach((entity,index)=>{if(!entity.group.visible)return;if(index===0){wanderElapsed+=dt;if(wanderElapsed>4){wanderElapsed=0;entity.target.set((Math.random()-.5)*2.4,0,-5.7+(Math.random()-.5)*1.4);}}else if(Math.random()<dt*.22)entity.target.set(THREE.MathUtils.clamp(entity.group.position.x+(Math.random()-.5)*7,-25,25),0,THREE.MathUtils.clamp(entity.group.position.z+(Math.random()-.5)*7,-38,18));const direction=entity.target.clone().sub(entity.group.position);direction.y=0;if(direction.length()>.2){direction.normalize();entity.group.position.addScaledVector(direction,dt*entity.speed);entity.group.rotation.y=Math.atan2(direction.x,direction.z);}entity.group.position.y=Math.sin(elapsed*2+entity.phase)*.045;entity.marker.position.x=entity.group.position.x;entity.marker.position.z=entity.group.position.z;if(index===0){legs.forEach((leg,i)=>leg.rotation.x=Math.sin(elapsed*3+i*Math.PI/2)*.07);beacon.position.x=entity.group.position.x;beacon.position.z=entity.group.position.z;beaconTop.position.x=entity.group.position.x;beaconTop.position.z=entity.group.position.z;}});
      proximityElapsed+=dt;if(proximityElapsed>.2){proximityElapsed=0;let nearest:{name:string;distance:number}|null=null;for(const entity of wildEntities){if(!entity.group.visible)continue;const distance=player.position.distanceTo(entity.group.position);if(distance<4.8&&(!nearest||distance<nearest.distance))nearest={name:entity.name,distance};}setNearbySpecies(nearest?.name??'');}
      // Camera is deliberately aimed at the first creature on the opening view.
      const horizontal=Math.cos(cameraPitch)*cameraDistance;
      const offset=new THREE.Vector3(-Math.sin(cameraYaw)*horizontal,Math.sin(cameraPitch)*cameraDistance,Math.cos(cameraYaw)*horizontal);
      camera.position.lerp(player.position.clone().add(offset),1-Math.exp(-dt*7.5));
      const lookAhead=new THREE.Vector3(Math.sin(cameraYaw)*1.9,1.65+player.position.y,-Math.cos(cameraYaw)*1.9);
      camera.lookAt(player.position.clone().add(lookAhead));
      renderer.render(scene,camera);
    };
    animate();
    const resize=()=>{camera.aspect=host.clientWidth/host.clientHeight;camera.updateProjectionMatrix();renderer.setSize(host.clientWidth,host.clientHeight);};
    window.addEventListener('resize',resize);
    return()=>{
      active=false;window.removeEventListener('resize',resize);window.removeEventListener('keydown',keyDown);window.removeEventListener('keyup',keyUp);
      renderer.domElement.removeEventListener('pointerdown',pointerDown);renderer.domElement.removeEventListener('pointermove',pointerMove);
      renderer.domElement.removeEventListener('pointerup',pointerUp);renderer.domElement.removeEventListener('pointercancel',pointerUp);renderer.domElement.removeEventListener('lostpointercapture',pointerUp);renderer.domElement.removeEventListener('wheel',wheelZoom);
      wildRefs.current=[];renderer.dispose();if(host.contains(renderer.domElement))host.removeChild(renderer.domElement);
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
  const jump=()=>{if(staminaRef.current<12){setMessage('You need more stamina before jumping.');return;}staminaRef.current=Math.max(0,staminaRef.current-12);setStamina(Math.round(staminaRef.current));controls.current.jump=true;setMessage('You leap over the red earth.');};
  const interact=()=>{if(!nearbySpecies){setMessage('Move closer to a wild Pokémon to observe it.');return;}setMessage(nearbySpecies+' is watching you curiously. Tap THROW to try a capture capsule, or BATTLE to weaken it first.');};
  const startBattle=()=>{if(!nearbySpecies){setMessage('Move closer to a wild Pokémon before starting a battle.');return;}if(activeMember.hp<=0){setMessage('Your active Pokémon is exhausted. Switch to a healthy party member or heal it.');return;}const encounter=wildRefs.current.find(entity=>entity.name===nearbySpecies);if(!encounter)return;setBattleTarget(encounter.name);setBattleLevel(encounter.level);setBattleRarity(encounter.rarity);setBattleAlpha(encounter.alpha);setBattleRewardXp((encounter.level*8)+(encounter.rarity==='Rare'?20:0)+(encounter.alpha?45:0));setBattleOpen(true);setMessage((encounter.alpha?'An ALPHA ':'A wild ')+encounter.name+' (Lv. '+encounter.level+') is ready to battle!');};
  const throwCapsule=()=>{if(!nearbySpecies){setMessage('You are too far away. Get closer to a wild Pokémon.');return;}if(capsules<=0){setMessage('You are out of capture capsules.');return;}const target=nearbySpecies;const encounter=wildRefs.current.find(entity=>entity.name===target);const chance=(encounter?.rarity==='Rare'?.32:encounter?.rarity==='Uncommon'?.48:.62)-(encounter?.alpha?.22:0);setCapsules(value=>Math.max(0,value-1));if(Math.random()<chance){setTeam(current=>current.includes(target)?current:[...current,target]);setParty(current=>current.some(member=>member.name===target)||current.length>=6?current:[...current,createPartyMember(target,encounter?.level??3)]);setNearbySpecies('');setMessage('Capture successful! '+target+' has joined your collection.');}else setMessage('The capsule shook, then opened! '+target+' escaped. Try again while you are close.');};
  return <main className="game-shell">
    <div className="scene" ref={mount}/>
    <header className="topbar"><div className="brand"><span className="brand-mark">✦</span><div><strong>AUSTRALIAN LEGENDS</strong><small>FIELD EXPEDITION 01</small></div></div><div className="region"><span className="live-dot"/> RED CENTRE <span>☀ 26°</span></div></header>
    <section className="quest-card"><small>FIELD RESEARCH</small><strong>Discover the Red Centre</strong><span>Explore the outback and meet its wild inhabitants.</span><div className="progress"><i style={{width:Math.min(100,team.length/5*100)+'%'}}/></div><small>{Math.min(5,team.length)} / 05 DISCOVERIES</small></section>
    <section className="status-hud"><div className="status-line"><span>{activeMember.name.toUpperCase()}</span><b>HP</b><div className="meter hp"><i style={{width:(partnerHp/activeMember.maxHp*100)+'%'}}/></div><strong>{partnerHp}</strong></div><div className="status-line"><span>STAMINA</span><b>SP</b><div className="meter stamina"><i style={{width:stamina+'%'}}/></div><strong>{stamina}</strong></div><div className="team-status"><span>PARTY</span>{Array.from({length:6},(_,i)=><i key={i} className={i<party.length?'filled':''}>{i<party.length?party[i].name.slice(0,1).toUpperCase():'+'}</i>)}<small>{party.length}/6</small><span className="level-chip">{activeMember.name} · LV {partnerLevel} · {experience}/100 XP</span></div></section>
    {nearbySpecies&&(()=>{const encounter=wildRefs.current.find(entity=>entity.name===nearbySpecies);return <div className={'creature-tag'+(encounter?.alpha?' alpha-tag':'')}><span className="tag-dot"/> {encounter?.alpha?'ALPHA ':''}{nearbySpecies.toUpperCase()} <small>LV {encounter?.level??'?'}</small><small> · {encounter?.rarity?.toUpperCase()??'WILD'}</small></div>;})()}
    <div className="camera-hint">DRAG TO LOOK · PINCH TO ZOOM</div>
    <div className="mobile-controls">
      <div className="stick-base" onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);moveStick(e);}} onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))moveStick(e);}} onPointerUp={e=>{e.preventDefault();resetStick();}} onPointerCancel={resetStick} onLostPointerCapture={resetStick} aria-label="Movement joystick" role="application"><div className="stick-knob" style={{transform:`translate(${stick.x*37}px,${stick.y*37}px)`}}/></div>
      <div className="right-controls"><button className={sprinting?'control-button active':'control-button'} onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);controls.current.sprint=true;setSprinting(true);}} onPointerUp={()=>{controls.current.sprint=false;setSprinting(false);}} onPointerCancel={()=>{controls.current.sprint=false;setSprinting(false);}}><Zap size={19}/><span>SPRINT</span></button><button className="control-button" onPointerDown={e=>e.preventDefault()} onClick={jump}><span className="jump-symbol">↑</span><span>JUMP</span></button></div>
    </div>
    <div className="bottom-hud"><div className="message"><span>✦</span>{message}</div><div className="action-row"><button className="action primary" onClick={interact}><Heart size={18}/>{nearbySpecies?'OBSERVE':'APPROACH'}</button><button className="action" onClick={startBattle} disabled={!nearbySpecies||partnerHp<=0}>BATTLE</button><button className="action" onClick={throwCapsule} disabled={!nearbySpecies||capsules===0}>THROW · {capsules}</button></div><nav className="nav"><button onClick={()=>setPanel(panel==='dex'?null:'dex')}><BookOpen/><span>POKÉDEX</span></button><button onClick={()=>setPanel(panel==='bag'?null:'bag')}><Backpack/><span>BAG</span></button><button onClick={()=>setPanel(panel==='map'?null:'map')}><Compass/><span>MAP</span></button><button onClick={()=>setPanel(panel==='party'?null:'party')}><Users/><span>PARTY</span></button><button onClick={()=>setMessage('Settings will be added in a later build.')}><Menu/><span>MENU</span></button></nav></div>
    {battleOpen&&<BattleOverlay party={party} activeIndex={activePartyIndex} enemyName={battleTarget||'Wattlekit'} enemyLevel={battleLevel} enemyAlpha={battleAlpha} enemyRarity={battleRarity} capsules={capsules} xpReward={battleRewardXp} onCapture={(enemyHp)=>{if(capsules<=0||!battleTarget)return false;setCapsules(value=>Math.max(0,value-1));const chance=Math.min(.9,.45+(35-enemyHp)*.012-(battleAlpha?.22:0)+(battleRarity==='Rare'?.05:0));return Math.random()<chance;}} onClose={(result,updatedParty,xpEarned,updatedActiveIndex)=>{setBattleOpen(false);setActivePartyIndex(updatedActiveIndex);let finalParty=updatedParty;if(result==='capture'){setTeam(current=>current.includes(battleTarget)?current:[...current,battleTarget]);if(!finalParty.some(member=>member.name===battleTarget)&&finalParty.length<6)finalParty=[...finalParty,createPartyMember(battleTarget,battleLevel)];}setParty(finalParty);const active=finalParty[updatedActiveIndex]??finalParty[0];if(result==='capture')setMessage('Capture successful! '+battleTarget+' joined your collection. '+(xpEarned?'Your active Pokémon earned '+xpEarned+' XP.':''));else if(result==='win'){const previousName=party[updatedActiveIndex]?.name??active.name;setMessage('Victory! '+active.name+' earned '+xpEarned+' XP.'+(previousName!==active.name?' It evolved into '+active.name+'!':active.level>(party[updatedActiveIndex]?.level??active.level)?' It grew to Lv. '+active.level+'!':''));}else if(result==='lost')setMessage('Your whole party is exhausted. Use healing herbs from your satchel.');else setMessage('You left the battle and returned to the field.');}}/>}
    {panel&&<div className="panel"><button className="close" onClick={()=>setPanel(null)}><X/></button><small>FIELD COMPANION</small><h2>{panel==='dex'?'Pokédex':panel==='bag'?'Satchel':panel==='party'?'Your Party':'Region map'}</h2>{panel==='dex'?<><p className="dex-summary">{team.length} captured · {FIELD_SPECIES.length} regional entries</p><div className="dex-list">{FIELD_SPECIES.map(species=>{const owned=team.includes(species.name);return <article className={'dex-entry'+(owned?' owned':'')} key={species.name}><div className="dex-entry-icon">{owned?'✓':species.status==='prototype'?'✦':'?'}</div><div className="dex-entry-copy"><strong>{owned?species.name:'???'}</strong><span>{owned?species.type:species.status==='prototype'?'Prototype species':'Undiscovered species'}</span><small>{species.habitat} · {species.region}</small></div><em>{owned?'CAUGHT':species.status==='prototype'?'PROTOTYPE':'UNKNOWN'}</em></article>;})}</div><p className="dex-team">Your team: {team.length?team.join(', '):'No Pokémon caught yet'}</p></>:panel==='bag'?<p>Capture capsules: {capsules}<br/>Field snacks: 3<br/>Healing herbs: 2<br/>Stamina: {stamina}/100<br/>Active: {activeMember.name} · Lv. {partnerLevel} · {experience}/100 XP<br/>HP: {partnerHp}/{activeMember.maxHp}<br/>Healing herbs: {healingHerbs}<br/><button className="heal-button" disabled={partnerHp>=activeMember.maxHp||healingHerbs<=0} onClick={()=>{setParty(current=>current.map((member,index)=>index===activePartyIndex?{...member,hp:Math.min(member.maxHp,member.hp+45)}:member));setHealingHerbs(value=>Math.max(0,value-1));setMessage('You used a healing herb. '+activeMember.name+' recovered 45 HP.');}}>USE HEALING HERB (+45 HP)</button></p> :panel==='party'?<div className="party-list">{party.map((member,index)=><button key={member.name+index} className={index===activePartyIndex?'party-member active':'party-member'} onClick={()=>{setActivePartyIndex(index);setPanel(null);setMessage(member.name+' is now your active Pokémon.')}}><strong>{member.name}</strong><span>Lv. {member.level} · {member.hp}/{member.maxHp} HP</span><small>{SPECIES_DATA[member.name]?.types.join(' / ')??'Original'} · {member.ability}</small><small>{member.moves.join(' / ')}</small></button>)}</div>:<p>RED CENTRE<br/>Next regions: Tropical North · East Coast · Southern Coast</p>}</div>}
  </main>;
}
