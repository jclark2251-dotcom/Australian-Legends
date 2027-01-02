import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import * as THREE from 'three';
import { loadCreatureAssets, updateCreatureAssetAnimation } from './assetPipeline';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { SSAOPass } from 'three/examples/jsm/postprocessing/SSAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Backpack, BookOpen, Compass, Heart, Menu, X, Zap, Users } from 'lucide-react';
import BattleOverlay from './BattleOverlay';
import { FIELD_SPECIES } from './data/creatures';
import { getAvailableEncounters, REGIONAL_ENCOUNTERS, type EncounterBehaviour, type EncounterDefinition, type EncounterWeather, type AustralianRegion } from './data/encounters';
import { createPartyMember, ensureIndividualData, calculateStats, calculateCaptureChance, MOVE_DATA, SPECIES_DATA, experienceProgress, type PartyMember, type StatusCondition, type CaptureBall, CAPTURE_BALLS } from './data/pokemon';

type Panel = 'dex' | 'bag' | 'map' | 'party' | null;
type CollectionTab = 'party' | 'storage';
type BagCategory='Recovery'|'Capture'|'Key Items';
type UsableItem='Healing Herb'|'Oran Berry'|'Revive'|'Antidote'|'Awakening';
type Controls = { x:number; y:number; sprint:boolean; jump:boolean; climb:boolean };

const mat = (colour:string, roughness=0.82, metalness=0) => new THREE.MeshStandardMaterial({color:colour,roughness,metalness});
const mesh = (geometry:THREE.BufferGeometry, material:THREE.Material, parent:THREE.Object3D, x=0,y=0,z=0) => {
  const item=new THREE.Mesh(geometry,material);item.position.set(x,y,z);item.castShadow=true;item.receiveShadow=true;parent.add(item);return item;
};

const POKEMON_ARTWORK:Record<string,string>={Cyndaquil:'155',Quilava:'156',Typhlosion:'157',Sandshrew:'27',Sandslash:'28',Kangaskhan:'115',Komala:'775',Flygon:'330',Krookodile:'553',Tropius:'357',Camerupt:'323',Pelipper:'279',Ampharos:'181',Lapras:'131',Sandile:'551',Krokorok:'552',Trapinch:'328',Vibrava:'329',Cacnea:'331',Cacturne:'332',Psyduck:'54',Croagunk:'453',Mareep:'179',Wooloo:'831',Shroomish:'285',Corsola:'222',Wailmer:'320'};
const pokemonArtwork=(name:string)=>POKEMON_ARTWORK[name]?'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/'+POKEMON_ARTWORK[name]+'.png':null;

const fract=(value:number)=>value-Math.floor(value);
const hash2=(x:number,z:number)=>fract(Math.sin(x*127.1+z*311.7)*43758.5453);
const smoothNoise=(x:number,z:number)=>{
  const ix=Math.floor(x),iz=Math.floor(z),fx=x-ix,fz=z-iz;
  const sx=fx*fx*(3-2*fx),sz=fz*fz*(3-2*fz);
  const a=hash2(ix,iz),b=hash2(ix+1,iz),c=hash2(ix,iz+1),d=hash2(ix+1,iz+1);
  return THREE.MathUtils.lerp(THREE.MathUtils.lerp(a,b,sx),THREE.MathUtils.lerp(c,d,sx),sz)*2-1;
};
const redCentreTerrainHeightAt=(x:number,z:number)=>{
  const broad=smoothNoise(x*.018+13,z*.018-7)*1.45;
  const medium=smoothNoise(x*.052-4,z*.052+9)*.58;
  const fine=smoothNoise(x*.14+2,z*.14)*.13;
  const ridgeLine=Math.exp(-Math.pow((z+37+Math.sin(x*.075)*5)/8,2))*1.55;
  const easternRise=Math.exp(-Math.pow((x-31)/12,2))*Math.max(0,Math.sin((z+25)*.055))*.8;
  const spawnFlatten=Math.exp(-((x*x)+(z-1)*(z-1))/210)*.78;
  return broad+medium+fine+ridgeLine+easternRise-spawnFlatten;
};

export default function App() {
  const mount = useRef<HTMLDivElement>(null);
  const controls = useRef<Controls>({x:0,y:0,sprint:false,jump:false,climb:false});
  const [panel,setPanel] = useState<Panel>(null);
  const [activeRegion,setActiveRegion] = useState<AustralianRegion>(()=>window.localStorage.getItem('al-region')==='Tropical North'?'Tropical North':'Red Centre');
  const [message,setMessage] = useState('Explore the Red Centre. A wild Wattlekit is just ahead.');
  const [team,setTeam] = useState<string[]>(()=>{try{return JSON.parse(window.localStorage.getItem('al-team')||'[]') as string[];}catch{return [];}});
  const [party,setParty] = useState<PartyMember[]>(()=>{try{const saved=JSON.parse(window.localStorage.getItem('al-party')||'null') as PartyMember[]|null;if(Array.isArray(saved)&&saved.length)return saved.slice(0,6).map(ensureIndividualData);const oldTeam=JSON.parse(window.localStorage.getItem('al-team')||'[]') as string[];const oldLevel=Math.max(1,Number(window.localStorage.getItem('al-partner-level')||3));const oldXp=Math.max(0,Number(window.localStorage.getItem('al-experience')||0));const members=oldTeam.slice(0,6).map(name=>createPartyMember(name,name==='Wattlekit'?oldLevel:3));if(!members.some(member=>member.name==='Wattlekit'))members.unshift(createPartyMember('Wattlekit',oldLevel));return members.slice(0,6).map(member=>ensureIndividualData(member.name==='Wattlekit'?{...member,xp:oldXp,hp:Math.min(member.maxHp,Math.max(0,Number(window.localStorage.getItem('al-partner-hp')||member.maxHp)))}:member));}catch{return [createPartyMember('Wattlekit')];}});
  const [activePartyIndex,setActivePartyIndex] = useState(()=>Math.max(0,Math.min(5,Number(window.localStorage.getItem('al-active-party')||0))));
  const [collection,setCollection] = useState<PartyMember[]>(()=>{try{const saved=JSON.parse(window.localStorage.getItem('al-collection')||'null') as PartyMember[]|null;const names=JSON.parse(window.localStorage.getItem('al-team')||'[]') as string[];const existing=JSON.parse(window.localStorage.getItem('al-party')||'[]') as PartyMember[];if(Array.isArray(saved))return [...saved.map(ensureIndividualData),...existing.filter(member=>!saved.some(item=>item.id&&member.id?item.id===member.id:item.name===member.name)).map(ensureIndividualData)];return [...new Set([...names,...existing.map(member=>member.name)])].map(name=>ensureIndividualData(existing.find(member=>member.name===name)??createPartyMember(name)));}catch{return [];}});
  const [collectionTab,setCollectionTab] = useState<CollectionTab>('party');
  const [selectedPartyIndex,setSelectedPartyIndex] = useState<number|null>(null);
  const activeMember=party[activePartyIndex]??party[0]??createPartyMember('Wattlekit');
  useEffect(()=>{if(activePartyIndex>=party.length)setActivePartyIndex(0);},[activePartyIndex,party.length]);
  const [nearbySpecies,setNearbySpecies] = useState('');
  const [battleTarget,setBattleTarget] = useState('');
  const [battleLevel,setBattleLevel] = useState(3);
  const [battleRarity,setBattleRarity] = useState<'Common'|'Uncommon'|'Rare'>('Common');
  const [battleAlpha,setBattleAlpha] = useState(false);
  const [battleRewardXp,setBattleRewardXp] = useState(35);
  const [capsules,setCapsules] = useState(()=>Number(window.localStorage.getItem('al-ball-poke')||5));
  const [ballInventory,setBallInventory]=useState<Record<CaptureBall,number>>(()=>({ 'Poke Ball':Number(window.localStorage.getItem('al-ball-poke')||5),'Great Ball':Number(window.localStorage.getItem('al-ball-great')||2),'Ultra Ball':Number(window.localStorage.getItem('al-ball-ultra')||1),'Dusk Ball':Number(window.localStorage.getItem('al-ball-dusk')||2) }));
  const [selectedBall,setSelectedBall]=useState<CaptureBall>('Poke Ball');
  const [gameHour,setGameHour]=useState(()=>Number(window.localStorage.getItem('al-game-hour')||9));
  const [weather,setWeather]=useState<EncounterWeather>(()=>{const saved=window.localStorage.getItem('al-weather');return saved==='Overcast'||saved==='Rain'||saved==='Dust'?saved:'Clear';});
  const [berries,setBerries]=useState(()=>Number(window.localStorage.getItem('al-berries')||3));
  const [revives,setRevives]=useState(()=>Number(window.localStorage.getItem('al-revives')||1));
  const [antidotes,setAntidotes]=useState(()=>Number(window.localStorage.getItem('al-antidotes')||2));
  const [awakenings,setAwakenings]=useState(()=>Number(window.localStorage.getItem('al-awakenings')||1));
  const [bagCategory,setBagCategory]=useState<BagCategory>('Recovery');
  const [pendingItem,setPendingItem]=useState<UsableItem|null>(null);
  const wildRefs = useRef<Array<{name:string;group:THREE.Group;marker:THREE.Mesh;level:number;rarity:'Common'|'Uncommon'|'Rare';alpha:boolean;shiny:boolean;beacon?:THREE.Mesh;beaconTop?:THREE.Mesh}>>([]);
  const capturedWildRef=useRef<Set<THREE.Group>>(new Set());
  const caughtRef = useRef(team.includes('Wattlekit'));
  const ownedSpeciesRef = useRef(team);
  const [stick,setStick] = useState({x:0,y:0});
  const [sprinting,setSprinting] = useState(false);
  const [nearbyClimb,setNearbyClimb] = useState(false);
  const [stamina,setStamina] = useState(100);
  const [battleOpen,setBattleOpen] = useState(false);
  const partnerHp=activeMember.hp;
  const partnerLevel=activeMember.level;
  const experience=activeMember.xp;
  const [healingHerbs,setHealingHerbs] = useState(()=>Number(window.localStorage.getItem('al-healing-herbs')||2));
  const staminaRef = useRef(100);
  const worldClockRef=useRef(gameHour);
  const weatherRef=useRef(weather);
  const staminaUiClock = useRef(0);

  useEffect(()=>{worldClockRef.current=gameHour;weatherRef.current=weather;},[gameHour,weather]);

  useEffect(()=>{const timer=window.setInterval(()=>{setGameHour(hour=>(hour+1)%24);},90000);const weatherTimer=window.setInterval(()=>{setWeather(current=>{const options:EncounterWeather[]=activeRegion==='Tropical North'?['Clear','Overcast','Rain']:['Clear','Overcast','Rain','Dust'];return options[(options.indexOf(current)+1+Math.floor(Math.random()*2))%options.length];});},240000);return()=>{window.clearInterval(timer);window.clearInterval(weatherTimer);};},[activeRegion]);
  useEffect(()=>{window.localStorage.setItem('al-region',activeRegion);if(activeRegion==='Tropical North'&&weather==='Dust')setWeather('Clear');},[activeRegion,weather]);

  useEffect(()=>{
    // Owning a species must not remove every wild member of that species from the world.
    // Captures are individual Pokémon; wild populations continue to respawn naturally.
    ownedSpeciesRef.current=team;
    caughtRef.current=team.includes('Wattlekit');
  },[team]);

  useEffect(()=>{
    window.localStorage.setItem('al-party',JSON.stringify(party));
    window.localStorage.setItem('al-collection',JSON.stringify(collection));
    window.localStorage.setItem('al-active-party',String(activePartyIndex));
    window.localStorage.setItem('al-experience',String(experience));
    window.localStorage.setItem('al-partner-level',String(partnerLevel));
    window.localStorage.setItem('al-partner-hp',String(partnerHp));
    window.localStorage.setItem('al-healing-herbs',String(healingHerbs));
    window.localStorage.setItem('al-ball-poke',String(ballInventory['Poke Ball']));window.localStorage.setItem('al-ball-great',String(ballInventory['Great Ball']));window.localStorage.setItem('al-ball-ultra',String(ballInventory['Ultra Ball']));window.localStorage.setItem('al-ball-dusk',String(ballInventory['Dusk Ball']));window.localStorage.setItem('al-berries',String(berries));window.localStorage.setItem('al-revives',String(revives));window.localStorage.setItem('al-antidotes',String(antidotes));window.localStorage.setItem('al-awakenings',String(awakenings));window.localStorage.setItem('al-game-hour',String(gameHour));window.localStorage.setItem('al-weather',weather);
    window.localStorage.setItem('al-team',JSON.stringify(team));
  },[party,collection,activePartyIndex,experience,partnerLevel,partnerHp,healingHerbs,team,ballInventory,berries,revives,antidotes,awakenings,gameHour,weather]);

  useEffect(()=>{
    if(!mount.current)return;
    const host=mount.current;
    const tropical=activeRegion==='Tropical North';
    const scene=new THREE.Scene();
    const skyColour=tropical?'#9dbbb0':'#a9c5c3';
    scene.background=new THREE.Color(skyColour);
    scene.fog=new THREE.FogExp2(skyColour,tropical?.0068:.0085);const worldFog=scene.fog as THREE.FogExp2;
    // A procedural inland sky adds a natural horizon gradient, high thin cloud and warm sun haze.
    const skyMaterial=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{uTime:{value:0},uNight:{value:0},uTropical:{value:tropical?1:0}},vertexShader:'varying vec3 vDirection;void main(){vDirection=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:`uniform float uTime;uniform float uNight;uniform float uTropical;varying vec3 vDirection;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);}
      void main(){vec3 d=normalize(vDirection);float h=max(d.y,0.0);vec3 horizon=mix(mix(vec3(.78,.72,.59),vec3(.56,.72,.67),uTropical),vec3(.035,.055,.12),uNight),zenith=mix(vec3(.20,.43,.57),vec3(.008,.018,.065),uNight);vec3 col=mix(horizon,zenith,pow(h,.62));
      float cloudBand=smoothstep(.12,.38,h)*(1.0-smoothstep(.58,.78,h));vec2 p=d.xz*5.5+vec2(uTime*.006,-uTime*.002);float clouds=noise(p)+noise(p*2.1)*.34+noise(p*4.3)*.12;float wisps=smoothstep(.58,.88,clouds)*cloudBand;col=mix(col,vec3(.91,.88,.78),wisps*.34*(1.0-uNight*.85));
      vec3 sunDir=normalize(vec3(-.52,.67,.48));float sunDot=max(dot(d,sunDir),0.0);float halo=pow(sunDot,18.0)*.24+pow(sunDot,95.0)*.48;col+=vec3(1.0,.73,.43)*halo*(1.0-uNight*.98);
      float lowerHaze=(1.0-smoothstep(.015,.22,h))*0.10;col=mix(col,vec3(.78,.67,.53),lowerHaze);gl_FragColor=vec4(col,1.0);}`});
    const skyDome=new THREE.Mesh(new THREE.SphereGeometry(190,32,20),skyMaterial);skyDome.frustumCulled=false;skyDome.renderOrder=-100;scene.add(skyDome);
    const camera=new THREE.PerspectiveCamera(52,host.clientWidth/host.clientHeight,.1,220);
    const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.35));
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
    const fill=new THREE.DirectionalLight(0xc4d9df,.88);fill.position.set(18,10,-20);scene.add(fill);
    const warmBounce=new THREE.DirectionalLight(0xd59b6d,.38);warmBounce.position.set(-8,5,-16);scene.add(warmBounce);
    const skyBounce=new THREE.DirectionalLight(0xe0e9d9,.28);skyBounce.position.set(2,18,4);scene.add(skyBounce);

    // Procedural Red Centre landscape: seeded terrain, layered earth texture and natural elevation.
    const worldRandom=(()=>{let seed=tropical?417203:91357;return()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};})();
    const terrainHeightAt=(x:number,z:number)=>{if(!tropical)return redCentreTerrainHeightAt(x,z);const broad=smoothNoise(x*.014+4,z*.014-8)*.82;const rolling=smoothNoise(x*.038-3,z*.038+5)*.34;const fine=smoothNoise(x*.13,z*.13)*.07;const creek=Math.exp(-Math.pow((z+23+Math.sin(x*.045)*7)/7,2))*.38;const spawnFlatten=Math.exp(-((x*x)+(z-1)*(z-1))/210)*.5;return broad+rolling+fine-creek-spawnFlatten;};
    const groundGeometry=new THREE.PlaneGeometry(220,220,180,180);
    const groundPositions=groundGeometry.attributes.position as THREE.BufferAttribute;
    const groundColours:number[]=[];
    for(let i=0;i<groundPositions.count;i++){
      const x=groundPositions.getX(i),z=-groundPositions.getY(i),height=terrainHeightAt(x,z);
      groundPositions.setZ(i,height);
      const grain=smoothNoise(x*.32,z*.32)*.035+smoothNoise(x*.9,z*.9)*.018;
      const grassPatch=Math.max(0,smoothNoise(x*.075+21,z*.075-3)-.27)*(tropical?.24:.13);
      const rockExposure=THREE.MathUtils.clamp((height-1.15)*.12,0,.16);
      const shade=1+grain-grassPatch*.18;
      if(tropical)groundColours.push(THREE.MathUtils.clamp((.19+rockExposure*.2)*shade,0,1),THREE.MathUtils.clamp((.34+grassPatch)*shade,0,1),THREE.MathUtils.clamp((.205+rockExposure*.12)*shade,0,1));
      else groundColours.push(THREE.MathUtils.clamp((.61+rockExposure)*shade,0,1),THREE.MathUtils.clamp((.315+grassPatch+rockExposure*.12)*shade,0,1),THREE.MathUtils.clamp((.19+rockExposure*.04)*shade,0,1));
    }
    groundGeometry.setAttribute('color',new THREE.Float32BufferAttribute(groundColours,3));
    groundGeometry.computeVertexNormals();

    // A small generated texture gives the earth fine gravel, wind streaks and mineral variation.
    const earthCanvas=document.createElement('canvas');earthCanvas.width=512;earthCanvas.height=512;
    const earthContext=earthCanvas.getContext('2d');
    if(earthContext){
      earthContext.fillStyle=tropical?'#c6d0b9':'#eee5dc';earthContext.fillRect(0,0,512,512);
      for(let i=0;i<14500;i++){
        const shade=worldRandom(),size=.35+worldRandom()*2.1;
        earthContext.fillStyle=shade>.52?'rgba(58,43,34,0.13)':'rgba(255,255,255,0.18)';
        earthContext.beginPath();earthContext.ellipse(worldRandom()*512,worldRandom()*512,size,size*.55,worldRandom()*Math.PI,0,Math.PI*2);earthContext.fill();
      }
      for(let i=0;i<90;i++){
        earthContext.strokeStyle=i%2?'rgba(74,57,45,0.07)':'rgba(255,255,255,0.1)';
        earthContext.lineWidth=.5+worldRandom()*1.2;earthContext.beginPath();
        const x=worldRandom()*512,y=worldRandom()*512;
        earthContext.moveTo(x,y);earthContext.quadraticCurveTo(x+(worldRandom()-.5)*90,y+(worldRandom()-.5)*35,x+(worldRandom()-.5)*150,y+(worldRandom()-.5)*55);earthContext.stroke();
      }
    }
    const earthTexture=new THREE.CanvasTexture(earthCanvas);
    earthTexture.wrapS=earthTexture.wrapT=THREE.RepeatWrapping;earthTexture.repeat.set(22,22);earthTexture.colorSpace=THREE.SRGBColorSpace;
    earthTexture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    const makeDataTexture=(size:number,paint:(x:number,y:number)=>[number,number,number])=>{const canvas=document.createElement('canvas');canvas.width=size;canvas.height=size;const context=canvas.getContext('2d');if(!context)return new THREE.CanvasTexture(canvas);const image=context.createImageData(size,size);for(let y=0;y<size;y++)for(let x=0;x<size;x++){const index=(y*size+x)*4,[r,g,b]=paint(x,y);image.data[index]=r;image.data[index+1]=g;image.data[index+2]=b;image.data[index+3]=255;}context.putImageData(image,0,0);const texture=new THREE.CanvasTexture(canvas);texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(22,22);texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return texture;};
    const relief=(x:number,y:number)=>smoothNoise(x*.11+5,y*.11-8)*.52+smoothNoise(x*.29-2,y*.29+4)*.22+smoothNoise(x*.67,y*.67)*.08;
    const normalTexture=makeDataTexture(256,(x,y)=>{const left=relief(x-1,y),right=relief(x+1,y),up=relief(x,y-1),down=relief(x,y+1);const nx=(left-right)*2.7,ny=(up-down)*2.7,nz=1/Math.sqrt(nx*nx+ny*ny+1);return [Math.round((nx*nz*.5+.5)*255),Math.round((ny*nz*.5+.5)*255),Math.round((nz*.5+.5)*255)];});
    const roughnessTexture=makeDataTexture(256,(x,y)=>{const value=THREE.MathUtils.clamp(218+smoothNoise(x*.09,y*.09)*24+smoothNoise(x*.31,y*.31)*13,165,255);return [value,value,value];});
    const aoTexture=makeDataTexture(256,(x,y)=>{const groove=Math.max(0,Math.abs(smoothNoise(x*.075+3,y*.075-4))-.48);const value=Math.round(255-groove*95-Math.max(0,smoothNoise(x*.22,y*.22))*24);return [value,value,value];});
    groundGeometry.setAttribute('uv2',groundGeometry.attributes.uv.clone());
    const groundMaterial=new THREE.MeshStandardMaterial({map:earthTexture,normalMap:normalTexture,normalScale:new THREE.Vector2(.62,.62),roughnessMap:roughnessTexture,aoMap:aoTexture,aoMapIntensity:.62,vertexColors:true,roughness:.94});
    const ground=mesh(groundGeometry,groundMaterial,scene);
    ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;

    // A softly winding, compacted-earth track follows the terrain instead of floating above it.
    const trackCurve=new THREE.CatmullRomCurve3([
      new THREE.Vector3(1,0,5),new THREE.Vector3(-2,0,-5),new THREE.Vector3(-5,0,-16),
      new THREE.Vector3(-1,0,-27),new THREE.Vector3(7,0,-38),new THREE.Vector3(11,0,-53)
    ]);
    const trackVertices:number[]=[];const trackIndices:number[]=[];const trackSegments=100;
    for(let i=0;i<=trackSegments;i++){
      const t=i/trackSegments,point=trackCurve.getPoint(t),tangent=trackCurve.getTangent(t);
      const side=new THREE.Vector3(-tangent.z,0,tangent.x).normalize();
      const width=1.35+Math.sin(t*Math.PI)*.45;
      for(const sign of [-1,1]){
        const x=point.x+side.x*width*sign,z=point.z+side.z*width*sign;
        trackVertices.push(x,terrainHeightAt(x,z)+.035,-z);
      }
      if(i<trackSegments){const a=i*2;trackIndices.push(a,a+1,a+2,a+1,a+3,a+2);}
    }
    const trackGeometry=new THREE.BufferGeometry();
    trackGeometry.setAttribute('position',new THREE.Float32BufferAttribute(trackVertices,3));trackGeometry.setIndex(trackIndices);trackGeometry.computeVertexNormals();
    const track=mesh(trackGeometry,new THREE.MeshStandardMaterial({color:tropical?'#6f7350':'#9b6044',roughness:1,side:THREE.DoubleSide}),scene);

    // Irregular faceted sandstone: custom displaced icosahedra with broken silhouettes,
    // compressed bedding layers and non-uniform erosion rather than round primitive boulders.
    const rockMaterials=(tropical?['#716f55','#89866a','#5e6751','#a19b79','#77765e']:['#80503b','#a96649','#704737','#bd8662','#925c43']).map((colour,i)=>new THREE.MeshStandardMaterial({color:colour,roughness:.96,flatShading:true}));
    const makeSandstone=(seed:number)=>{
      const geometry=new THREE.IcosahedronGeometry(1,2);
      const positions=geometry.attributes.position as THREE.BufferAttribute;
      for(let v=0;v<positions.count;v++){
        const x=positions.getX(v),y=positions.getY(v),z=positions.getZ(v);
        const n=Math.sin(x*8.7+seed*2.1)*Math.cos(z*7.3-seed)*.105+Math.sin(y*13.1+z*5.2+seed)*.055+Math.cos(x*17.2-y*9.1+seed*3)*.025;
        const strata=Math.sin((y+.18)*19+seed*.7)*.025;
        const factor=1+n+strata;
        positions.setXYZ(v,x*factor,y*factor,z*factor);
      }
      geometry.computeVertexNormals();return geometry;
    };
    // Foreground outcrops also expose simple gameplay collision surfaces.
    // The visual rocks remain procedural, while these stable bounds let the explorer
    // step onto low ledges and land on larger rock tops after jumping.
    const rockColliders:Array<{x:number;z:number;radius:number;rx:number;rz:number;angle:number;shapeSeed:number;topY:number}>=[];
    const treeColliders:Array<{x:number;z:number;radius:number}>=[];
    const rockFootprintDistance=(x:number,z:number,rock:{x:number;z:number;rx:number;rz:number;angle:number;shapeSeed:number})=>{const dx=x-rock.x,dz=z-rock.z,c=Math.cos(rock.angle),sn=Math.sin(rock.angle),lx=dx*c-dz*sn,lz=dx*sn+dz*c,nx=lx/rock.rx,nz=lz/rock.rz,a=Math.atan2(nz,nx),edge=1+Math.sin(a*3+rock.shapeSeed)*.065+Math.cos(a*5-rock.shapeSeed)*.035;return Math.hypot(nx,nz)/edge;};
    const makeOutcrop=(x:number,z:number,size:number,seed:number,parent:THREE.Object3D=scene)=>{
      const base=terrainHeightAt(x,z),group=new THREE.Group();group.position.set(x,base,z);group.rotation.y=seed*1.71;parent.add(group);
      const layers=2+Math.floor((seed*7)%3);
      for(let layer=0;layer<layers;layer++){
        const height=size*(.34+((seed+layer*.37)%1)*.13);
        const rock=mesh(makeSandstone(seed+layer*.43),rockMaterials[Math.floor(Math.abs(seed*13+layer*3))%rockMaterials.length],group,(layer%2-.5)*size*.12,height*.42-layer*.035,((layer%3)-1)*size*.08);
        rock.scale.set(size*(.76-layer*.11)*(1+.13*Math.sin(seed+layer)),height,size*(.62-layer*.07)*(1+.1*Math.cos(seed*2+layer)));
        rock.rotation.set(.08*Math.sin(seed+layer),seed*.63+layer*.31,.08*Math.cos(seed*1.4+layer));
        // A few outcrops have a broken side shelf, creating more varied silhouettes
        // and a readable lip for the mantle interaction.
        if(layer===0&&Math.abs(Math.sin(seed*1.37))>.38){
          const side=Math.sin(seed*2.17)>=0?1:-1;
          const shelf=mesh(makeSandstone(seed+91.7),rockMaterials[Math.floor(Math.abs(seed*5+2))%rockMaterials.length],group,side*size*.48,height*.62,-size*.08);
          shelf.scale.set(size*.42,height*.48,size*.55);
          shelf.rotation.set(.06*Math.sin(seed),seed*.41,.09*side);
        }
      }
      const footprintAngle=seed*.63,rx=size*.76*1.12,rz=size*.62*.88;
      rockColliders.push({x,z,radius:size*.82,rx,rz,angle:footprintAngle,shapeSeed:seed,topY:base+size*.56});
      return group;
    };
    // Distant escarpment silhouettes use broad, broken, stratified formations.
    for(let i=0;i<17;i++){
      const x=(i-8)*10.5+(worldRandom()-.5)*5,z=-58-worldRandom()*19;
      const size=6.5+worldRandom()*5.8,base=terrainHeightAt(x,z);
      const mesa=new THREE.Group();mesa.position.set(x,base,z);scene.add(mesa);
      for(let ledge=0;ledge<3;ledge++){
        const chunk=mesh(makeSandstone(i*3+ledge+.5),rockMaterials[(i+ledge)%rockMaterials.length],mesa,(worldRandom()-.5)*size*.35,ledge*size*.42,(worldRandom()-.5)*size*.3);
        chunk.scale.set(size*(1.15-ledge*.18),size*(.55-ledge*.08),size*(.68-ledge*.08));
        chunk.rotation.set((worldRandom()-.5)*.12,worldRandom()*Math.PI,(worldRandom()-.5)*.1);
      }
      // A broken, stepped cliff face and talus fragments soften the mesa base.
      for(let talus=0;talus<4;talus++){const angle=talus*Math.PI*.5+worldRandom()*.4,dist=size*(.65+worldRandom()*.25),tx=x+Math.cos(angle)*dist,tz=z+Math.sin(angle)*dist;const fragment=mesh(makeSandstone(i*7+talus),rockMaterials[(i+talus+2)%rockMaterials.length],scene,tx,terrainHeightAt(tx,tz)+size*.16,tz);fragment.scale.set(size*.22,size*.3,size*.24);}
    }
    // Foreground rocks are clustered into believable outcrops, with rubble and fractured faces.
    for(let i=0;i<31;i++){
      const x=(worldRandom()-.5)*92,z=(worldRandom()-.5)*92;
      if(Math.abs(x)<5&&z>-12&&z<8)continue;
      const size=.8+worldRandom()*1.65;
      makeOutcrop(x,z,size,worldRandom()*40+i);
      for(let rubble=0;rubble<2+Math.floor(worldRandom()*3);rubble++){
        const angle=worldRandom()*Math.PI*2,dist=size*(.7+worldRandom()*.65),rx=x+Math.cos(angle)*dist,rz=z+Math.sin(angle)*dist,rs=.22+worldRandom()*.48;
        const piece=mesh(makeSandstone(i*4+rubble+worldRandom()),rockMaterials[Math.floor(worldRandom()*rockMaterials.length)],scene,rx,terrainHeightAt(rx,rz)+rs*.42,rz);
        piece.scale.set(rs*(1.1+worldRandom()*.7),rs*(.45+worldRandom()*.5),rs*(.8+worldRandom()*.5));
        // Small rubble pieces are low, walkable step-ups rather than non-solid decoration.
        if(rs>.34)rockColliders.push({x:rx,z:rz,radius:rs*.9,rx:rs*.9,rz:rs*.72,angle:0,shapeSeed:i+rubble,topY:terrainHeightAt(rx,rz)+rs*.72});
      }
    }

    // Eucalypts have leaning trunks, visible branches and irregular, airy crowns.
    const bark=mat(tropical?'#514b38':'#68513e'),barkLight=mat(tropical?'#796b4b':'#92745a');
    const leafMaterial=(colour:string)=>new THREE.MeshPhysicalMaterial({color:colour,roughness:.88,sheen:.32,sheenColor:new THREE.Color('#a9c58b'),sheenRoughness:.78,side:THREE.DoubleSide});
    const leafA=leafMaterial(tropical?'#315e3d':'#536f55'),leafB=leafMaterial(tropical?'#4e7c48':'#78906a'),leafC=leafMaterial(tropical?'#244d38':'#3f604d'),leafD=leafMaterial(tropical?'#7b9a55':'#8b966d'),leafE=leafMaterial(tropical?'#47704b':'#657d61');
    const swayingTrees:Array<{group:THREE.Group;phase:number;strength:number}>=[];
    const swayingScrub:Array<{group:THREE.Group;phase:number;strength:number}>=[];
    for(let i=0;i<(tropical?92:54);i++){
      const x=(worldRandom()-.5)*82,z=(worldRandom()-.5)*82;
      if(Math.abs(x)<7&&z>-13&&z<11)continue;
      const tree=new THREE.Group();tree.position.set(x,terrainHeightAt(x,z),z);tree.rotation.y=worldRandom()*Math.PI*2;scene.add(tree);
      treeColliders.push({x,z,radius:.48});
      const h=(tropical?4.1:2.8)+worldRandom()*(tropical?3.8:3.1),lean=(worldRandom()-.5)*.2;
      const trunk=mesh(new THREE.CylinderGeometry(.12,.28,h,9),i%3===0?barkLight:bark,tree,lean,h/2,0);trunk.rotation.z=lean;
      for(let b=0;b<3;b++){
        const branch=mesh(new THREE.CylinderGeometry(.035,.095,1.2+worldRandom()*.5,7),bark,tree,(worldRandom()-.5)*.6,h*.55+b*.24,0);
        branch.rotation.z=(b-1)*.72+lean;branch.rotation.x=(worldRandom()-.5)*.6;
      }
      for(let c=0;c<(tropical?7:5);c++){
        const crown=mesh(new THREE.IcosahedronGeometry(.7+worldRandom()*.55,1),[leafA,leafB,leafC][c%3],tree,(worldRandom()-.5)*1.35,h+.25+(worldRandom()-.5)*.8,(worldRandom()-.5)*1.05);
        crown.scale.set(.85+worldRandom()*.5,1.05+worldRandom()*.45,.8+worldRandom()*.45);
        if(c===4&&worldRandom()>.45){
          const outer=mesh(new THREE.IcosahedronGeometry(.48+worldRandom()*.22,1),worldRandom()>.5?leafD:leafE,tree,(worldRandom()-.5)*1.8,h+.05+(worldRandom()-.5)*.9,(worldRandom()-.5)*1.55);
          outer.scale.set(1.25,.72,1.05);
        }
      }
      swayingTrees.push({group:tree,phase:worldRandom()*Math.PI*2,strength:.004+worldRandom()*.006});
    }

    // Spinifex, low saltbush, dry grass tufts and small flowering scrub.
    const scrubMat=(tropical?['#315b3c','#477448','#284d37','#79945a']:['#6d794b','#879052','#4d694b','#a18a54']).map(colour=>mat(colour));
    for(let i=0;i<(tropical?430:245);i++){
      const x=(worldRandom()-.5)*96,z=(worldRandom()-.5)*96;
      if(Math.abs(x)<5&&z>-12&&z<8)continue;
      const bush=new THREE.Group();bush.position.set(x,terrainHeightAt(x,z),z);bush.rotation.y=worldRandom()*Math.PI;scene.add(bush);swayingScrub.push({group:bush,phase:worldRandom()*Math.PI*2,strength:.018+worldRandom()*.025});
      const blades=5+Math.floor(worldRandom()*5);
      for(let j=0;j<blades;j++){
        const angle=j/blades*Math.PI*2+worldRandom()*.5;
        const length=.38+worldRandom()*.72;
        const blade=mesh(new THREE.ConeGeometry(.07+worldRandom()*.09,length,5),scrubMat[j%4],bush,Math.cos(angle)*.2,length*.32,Math.sin(angle)*.2);
        blade.rotation.z=Math.cos(angle)*.55;blade.rotation.x=Math.sin(angle)*.55;
      }
    }
    // A denser, more varied Red Centre understory. Instanced meshes keep the extra
    // vegetation and ground scatter inexpensive enough for mobile GPUs.
    const foliageRandom=worldRandom;
    const grassGeometry=new THREE.ConeGeometry(.055,.62,5);
    const grassMaterials=(tropical?['#477447','#639052','#7c9c5a','#315b40']:['#687747','#879052','#a18d59','#536b49']).map(colour=>new THREE.MeshStandardMaterial({color:colour,roughness:1}));
    const grassInstances=grassMaterials.map(material=>{const batch=new THREE.InstancedMesh(grassGeometry,material,1500);batch.castShadow=false;batch.receiveShadow=false;scene.add(batch);return {batch,count:0};});
    const shrubGeometry=new THREE.IcosahedronGeometry(1,1);
    const shrubMaterials=(tropical?['#315d3d','#477b49','#608d50','#254c38']:['#65764a','#7d8751','#89905a','#536b4b']).map(colour=>new THREE.MeshStandardMaterial({color:colour,roughness:.96,flatShading:true}));
    const shrubInstances=shrubMaterials.map(material=>{const batch=new THREE.InstancedMesh(shrubGeometry,material,260);batch.castShadow=false;batch.receiveShadow=false;scene.add(batch);return {batch,count:0};});
    const pebbleGeometry=new THREE.DodecahedronGeometry(1,0);
    const pebbleMaterials=['#9c7253','#b28a65','#70513e'].map(colour=>new THREE.MeshStandardMaterial({color:colour,roughness:1,flatShading:true}));
    const pebbleInstances=pebbleMaterials.map(material=>{const batch=new THREE.InstancedMesh(pebbleGeometry,material,220);batch.castShadow=false;batch.receiveShadow=false;scene.add(batch);return {batch,count:0};});
    const flowerGeometry=new THREE.SphereGeometry(.075,7,5);
    const flowerMaterial=new THREE.MeshStandardMaterial({color:'#e4bd55',roughness:.85,emissive:'#4b3510',emissiveIntensity:.12});
    const flowerBatch=new THREE.InstancedMesh(flowerGeometry,flowerMaterial,180);
    flowerBatch.castShadow=false;flowerBatch.receiveShadow=false;scene.add(flowerBatch);
    const instanceDummy=new THREE.Object3D();
    const addInstance=(batch:THREE.InstancedMesh,index:number,x:number,y:number,z:number,sx:number,sy:number,sz:number,rotation:number)=>{
      instanceDummy.position.set(x,y,z);instanceDummy.rotation.set((foliageRandom()-.5)*.18,rotation,(foliageRandom()-.5)*.18);
      instanceDummy.scale.set(sx,sy,sz);instanceDummy.updateMatrix();batch.setMatrixAt(index,instanceDummy.matrix);
    };
    // Fine spinifex blades break up the broad bare-earth areas without filling the scene.
    for(let i=0;i<1450;i++){
      const x=(foliageRandom()-.5)*106,z=(foliageRandom()-.5)*106;
      if((Math.abs(x)<5&&z>-12&&z<8)||(x+15)**2+(z+22)**2<42)continue;
      const y=terrainHeightAt(x,z),batch=grassInstances[i%grassInstances.length],height=.45+foliageRandom()*.75;
      addInstance(batch.batch,batch.count++,x,y+height*.3,z,.72+foliageRandom()*.65,height,.72+foliageRandom()*.65,foliageRandom()*Math.PI*2);
    }
    grassInstances.forEach(({batch,count})=>{batch.count=count;batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();});
    // Low saltbush and mulga-like shrubs provide a layered mid-ground silhouette.
    for(let i=0;i<720;i++){
      const x=(foliageRandom()-.5)*104,z=(foliageRandom()-.5)*104;
      if((Math.abs(x)<6&&z>-13&&z<10)||(x+15)**2+(z+22)**2<52)continue;
      const batch=shrubInstances[i%shrubInstances.length],size=.18+foliageRandom()*.36;
      addInstance(batch.batch,batch.count++,x,terrainHeightAt(x,z)+size*.42,z,size*(1.1+foliageRandom()*.8),size*(.65+foliageRandom()*.55),size,foliageRandom()*Math.PI*2);
    }
    shrubInstances.forEach(({batch,count})=>{batch.count=count;batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();});
    // Angular gravel and small ochre stones add scale cues along the track and open ground.
    for(let i=0;i<600;i++){
      const x=(foliageRandom()-.5)*108,z=(foliageRandom()-.5)*108;
      const size=.035+foliageRandom()*.105,batch=pebbleInstances[i%pebbleInstances.length];
      addInstance(batch.batch,batch.count++,x,terrainHeightAt(x,z)+size*.35,z,size*(1.1+foliageRandom()),size*.48,size*(.7+foliageRandom()*.6),foliageRandom()*Math.PI*2);
    }
    pebbleInstances.forEach(({batch,count})=>{batch.count=count;batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();});
    // Small flowering accents are deliberately sparse, like seasonal desert blooms.
    for(let i=0;i<150;i++){
      const x=(foliageRandom()-.5)*92,z=(foliageRandom()-.5)*92,size=.65+foliageRandom()*.8;
      if(Math.abs(x)<7&&z>-13&&z<11)continue;
      addInstance(flowerBatch,i,x,terrainHeightAt(x,z)+size*.55,z,size,size*.55,size,foliageRandom()*Math.PI*2);
    }
    flowerBatch.instanceMatrix.needsUpdate=true;flowerBatch.computeBoundingSphere();
    // Dry fallen limbs add scale and detail near the ground.
    for(let i=0;i<28;i++){
      const x=(worldRandom()-.5)*84,z=(worldRandom()-.5)*84;
      if(Math.abs(x)<5&&z>-12&&z<8)continue;
      const limb=mesh(new THREE.CylinderGeometry(.035,.075,1.3+worldRandom()*1.8,6),barkLight,scene,x,terrainHeightAt(x,z)+.1,z);
      limb.rotation.set((worldRandom()-.5)*.2,worldRandom()*Math.PI,Math.PI/2+(worldRandom()-.5)*.4);
    }

    // A shallow outback waterhole with a natural rocky bank and subtle reflective surface.
    const waterX=-15,waterZ=-22,waterY=terrainHeightAt(waterX,waterZ);
    const shore=mesh(new THREE.CircleGeometry(6.7,56),mat(tropical?'#788568':'#8c6548'),scene,waterX,waterY+.045,waterZ);shore.rotation.x=-Math.PI/2;
    // A natural inland waterhole: opaque, dark mineral-green water with subdued ripples.
    // Avoid mirror-like planar reflections, which made the surface read as ice.
    const poolGeometry=new THREE.CircleGeometry(5.58,96);
    const poolPositions=poolGeometry.attributes.position as THREE.BufferAttribute;
    for(let i=0;i<poolPositions.count;i++){
      const px=poolPositions.getX(i),py=poolPositions.getY(i),radius=Math.hypot(px,py);
      if(radius>0.001){const angle=Math.atan2(py,px);const edge=1+.035*Math.sin(angle*5+1.2)+.022*Math.sin(angle*9-.7);poolPositions.setXY(i,px*edge,py*edge);}
    }
    poolGeometry.computeVertexNormals();
    const waterMaterial=new THREE.MeshPhysicalMaterial({color:tropical?'#315f59':'#344f43',roughness:.34,metalness:0,clearcoat:.22,clearcoatRoughness:.42,transparent:false});
    const water=mesh(poolGeometry,waterMaterial,scene,waterX,waterY+.105,waterZ);water.rotation.x=-Math.PI/2;water.name='natural-waterhole';
    const waterOverlay=new THREE.Mesh(new THREE.CircleGeometry(5.53,96),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTime:{value:0}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'uniform float uTime;varying vec2 vUv;float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}void main(){vec2 p=vUv*vec2(19.0,13.0)+vec2(uTime*.012,-uTime*.008);float n=noise(p)+noise(p*2.0)*.24;float ripple=pow(max(0.0,1.0-abs(n-.52)*9.0),7.0);float caustic=pow(max(0.0,1.0-abs(noise(p*.42)-.5)*7.0),9.0);float alpha=ripple*.075+caustic*.025;gl_FragColor=vec4(.55,.66,.52,alpha);}'}));
    const waterSheen=mesh(new THREE.CircleGeometry(5.51,96),waterOverlay.material,scene,waterX,waterY+.113,waterZ);waterSheen.rotation.x=-Math.PI/2;
    const rippleMaterial=new THREE.MeshBasicMaterial({color:'#a0aa83',transparent:true,opacity:.13,depthWrite:false});
    const waterRipples:THREE.Mesh[]=[];
    for(let i=0;i<4;i++){const ripple=mesh(new THREE.TorusGeometry(.55+i*.52,.012,5,72),rippleMaterial,scene,waterX+(i%2-.5)*1.1,waterY+.12,waterZ+(i%2-.5)*.7);ripple.rotation.x=-Math.PI/2;ripple.scale.set(1.35,.72,1);ripple.userData.phase=i*Math.PI*.5;waterRipples.push(ripple);}
    for(let i=0;i<26;i++){
      const angle=worldRandom()*Math.PI*2,radius=5.9+worldRandom()*1.4,size=.25+worldRandom()*.65;
      const x=waterX+Math.cos(angle)*radius,z=waterZ+Math.sin(angle)*radius;
      const stone=mesh(makeSandstone(100+i),rockMaterials[i%rockMaterials.length],scene,x,terrainHeightAt(x,z)+size*.22,z);
      stone.scale.set(1.25,.52,.92);stone.rotation.set(.12*worldRandom(),worldRandom()*Math.PI,.1*worldRandom());
    }
    const reedMat=mat('#657d4b');
    for(let i=0;i<18;i++){
      const angle=worldRandom()*Math.PI*2,radius=5.7+worldRandom()*1.2,x=waterX+Math.cos(angle)*radius,z=waterZ+Math.sin(angle)*radius;
      const reed=mesh(new THREE.ConeGeometry(.07,.65+worldRandom()*.5,5),reedMat,scene,x,terrainHeightAt(x,z)+.3,z);
      reed.rotation.z=(worldRandom()-.5)*.35;
    }

    // Original Wattlekit creature: a detailed, friendly Australian bushland animal.
    if(tropical){
      // A shallow winding creek and rainforest floor make the Tropical North a distinct biome.
      const creekCurve=new THREE.CatmullRomCurve3([new THREE.Vector3(-54,0,-31),new THREE.Vector3(-34,0,-26),new THREE.Vector3(-14,0,-30),new THREE.Vector3(5,0,-22),new THREE.Vector3(25,0,-25),new THREE.Vector3(54,0,-16)]);
      const creekVertices:number[]=[];const creekIndices:number[]=[];const creekSegments=140;
      for(let i=0;i<=creekSegments;i++){const t=i/creekSegments,p=creekCurve.getPoint(t),tangent=creekCurve.getTangent(t),side=new THREE.Vector3(-tangent.z,0,tangent.x).normalize(),y=terrainHeightAt(p.x,p.z)+.12;creekVertices.push(p.x-side.x*2.25,y,p.z-side.z*2.25,p.x+side.x*2.25,y,p.z+side.z*2.25);if(i<creekSegments){const a=i*2;creekIndices.push(a,a+1,a+2,a+1,a+3,a+2);}}
      const creekGeometry=new THREE.BufferGeometry();creekGeometry.setAttribute('position',new THREE.Float32BufferAttribute(creekVertices,3));creekGeometry.setIndex(creekIndices);creekGeometry.computeVertexNormals();const creek=mesh(creekGeometry,new THREE.MeshStandardMaterial({color:'#3c7770',roughness:.28,metalness:.02,side:THREE.DoubleSide}),scene);creek.receiveShadow=false;creek.castShadow=false;
      const fernMaterials=['#28583b','#397349','#58824a'].map(colour=>mat(colour));
      for(let i=0;i<210;i++){const x=(worldRandom()-.5)*100,z=(worldRandom()-.5)*96;if(Math.abs(x)<6&&z>-12&&z<9)continue;const fern=new THREE.Group();fern.position.set(x,terrainHeightAt(x,z),z);fern.rotation.y=worldRandom()*Math.PI*2;scene.add(fern);for(let leaf=0;leaf<7;leaf++){const angle=leaf/7*Math.PI*2,len=.7+worldRandom()*.65;const blade=mesh(new THREE.ConeGeometry(.12,len,5),fernMaterials[leaf%3],fern,Math.cos(angle)*.34,len*.28,Math.sin(angle)*.34);blade.rotation.z=-Math.cos(angle)*.72;blade.rotation.x=Math.sin(angle)*.72;}}
    }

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
    // Species-specific low-poly field models. Each silhouette is built from its own
    // proportions and signature features rather than recolouring the Wattlekit model.
    const makeWildModel=(name:string)=>{
      const g=new THREE.Group();
      g.userData.species=name;
      g.userData.motionPhase=Math.random()*Math.PI*2;
      const material=(c:string,rough=.86)=>mat(c,rough);
      const motion:{tails:THREE.Object3D[];wings:THREE.Object3D[];fins:THREE.Object3D[];heads:THREE.Object3D[];mandibles:THREE.Object3D[];limbs:THREE.Object3D[]}={tails:[],wings:[],fins:[],heads:[],mandibles:[],limbs:[]};
      const sphere=(p:THREE.Object3D,c:string,x:number,y:number,z:number,sx:number,sy:number,sz:number,segments=20)=>{
        const m=mesh(new THREE.SphereGeometry(1,segments,16),material(c),p,x,y,z);m.scale.set(sx,sy,sz);return m;
      };
      const capsule=(p:THREE.Object3D,c:string,x:number,y:number,z:number,r:number,h:number,rz=0)=>{
        const m=mesh(new THREE.CapsuleGeometry(r,h,5,10),material(c),p,x,y,z);m.rotation.z=rz;return m;
      };
      // Put each procedural leg on a hip/shoulder pivot so it swings from its joint,
      // rather than rotating the capsule around its own centre.
      const limb=(p:THREE.Object3D,c:string,x:number,y:number,z:number,r:number,h:number,rz=0)=>{
        const pivot=new THREE.Group();pivot.position.set(x,y+h*.5,z);pivot.userData.gaitPhase=(x*z<0?Math.PI:0);
        p.add(pivot);const segment=mesh(new THREE.CapsuleGeometry(r,h,5,10),material(c),pivot,0,-h*.5,0);segment.rotation.z=rz;
        return pivot;
      };
      const cone=(p:THREE.Object3D,c:string,x:number,y:number,z:number,r:number,h:number,rz=0,rx=0)=>{
        const m=mesh(new THREE.ConeGeometry(r,h,9),material(c),p,x,y,z);m.rotation.set(rx,0,rz);return m;
      };
      const eyes=(p:THREE.Object3D,xs:number[],y:number,z:number,r=.075,c='#e9d34d')=>xs.forEach(x=>{
        sphere(p,'#171512',x,y,z,r*1.12,r*1.15,r*.58);
        sphere(p,c,x-r*.12,y+r*.06,z+r*.48,r*.52,r*.56,r*.18,12);
        sphere(p,'#fff7dc',x-r*.23,y+r*.27,z+r*.61,r*.17,r*.18,r*.1,10);
      });
      if(name==='Cyndaquil'){
        const gold='#e8bd4e',cream='#f0dfb0',navy='#33465a',flame='#ef6036';
        sphere(g,gold,0,.72,0,.48,.56,.68,24);sphere(g,cream,0,.49,.39,.37,.27,.35,18);
        sphere(g,gold,0,1.25,.4,.39,.38,.38,20);sphere(g,cream,0,1.13,.69,.25,.17,.18,16);
        eyes(g,[-.2,.2],1.31,.72,.055,'#382f28');
        for(const side of [-1,1]){
          cone(g,navy,side*.29,1.58,.31,.12,.34,side*.25);
          motion.limbs.push(limb(g,gold,side*.34,.3,.17,.095,.22,side*.3));
          motion.limbs.push(limb(g,gold,side*.28,.25,-.37,.1,.23,side*.18));
        }
        for(let i=0;i<3;i++){const backFlame=cone(g,i===1?'#f6c34b':flame,(i-1)*.22,1.12-i*.035,-.42-i*.16,.18,.46,Math.PI);backFlame.rotation.x=-.22;}
        const tail=cone(g,gold,0,.55,-.87,.12,.46,Math.PI);tail.rotation.x=Math.PI/2;motion.tails.push(tail);
      }else if(name==='Sandshrew'||name==='Sandslash'){
        const sand=name==='Sandshrew'?'#d9ad58':'#bd8d43',light='#f0d59a',dark='#755331',claw='#e7dfc8';
        sphere(g,sand,0,.73,-.02,.54,.62,.65,24);sphere(g,light,0,.57,.37,.42,.38,.32,20);
        sphere(g,sand,0,1.24,.36,.39,.38,.38,20);sphere(g,light,0,1.11,.63,.23,.14,.17,16);
        eyes(g,[-.2,.2],1.31,.68,.055,'#30271e');
        for(const side of [-1,1]){
          motion.limbs.push(limb(g,sand,side*.48,.73,.18,.12,.33,-side*.42));
          motion.limbs.push(limb(g,sand,side*.31,.25,-.23,.14,.28,side*.1));
          for(let clawIndex=0;clawIndex<3;clawIndex++)cone(g,claw,side*(.49+(clawIndex-1)*.075),.48,.39,.035,.16,Math.PI);
        }
        for(let row=0;row<3;row++)for(let col=-1;col<=1;col++){
          const spike=cone(g,name==='Sandslash'?light:dark,col*.24,1.2-row*.13,-.34-row*.19,.09,.27,Math.PI+(col*.16));spike.rotation.x=-.28;
        }
        if(name==='Sandslash')for(let i=0;i<5;i++){const angle=(i/5-.5)*1.25;const spike=cone(g,light,Math.sin(angle)*.38,.8,-.72-Math.cos(angle)*.12,.075,.28,angle);spike.rotation.x=-.5;}
        const tail=sphere(g,sand,0,.62,-.77,.27,.25,.43,16);motion.tails.push(tail);
      }else if(name==='Sandile'){
        const ochre='#c99b48',gold='#e2bd69',black='#332c25',cream='#e8d6a3',red='#c34e3b';
        // Long, low crocodilian body, heavy jaw, striped back and tapering tail.
        sphere(g,ochre,0,.66,-.02,.48,.43,.88);
        sphere(g,cream,0,.43,.25,.39,.19,.58);
        sphere(g,gold,0,.73,.78,.4,.26,.48);
        sphere(g,ochre,0,.83,1.04,.37,.22,.36);
        sphere(g,black,0,.64,1.31,.32,.065,.18);
        sphere(g,red,0,.57,1.39,.19,.035,.035);
        // Signature dark eye-mask wrapping across the face.
        for(const s of [-1,1]){
          sphere(g,black,s*.25,.99,.91,.22,.13,.16);
          eyes(g,[s*.25],1.0,1.025,.073,'#f1d65c');
          sphere(g,ochre,s*.34,1.22,.56,.105,.16,.11);
          motion.limbs.push(limb(g,black,s*.34,.25,.49,.105,.23,s*.12));
          sphere(g,ochre,s*.34,.12,.62,.14,.09,.2);
          // Back legs and small claws.
          motion.limbs.push(limb(g,ochre,s*.34,.25,-.39,.12,.24,s*.1));
          sphere(g,black,s*.34,.12,-.28,.13,.065,.16);
        }
        for(let i=0;i<5;i++){
          const z=.18-i*.22;
          sphere(g,black,0,1.035,z,.43-i*.018,.045,.075,14);
        }
        const tail=mesh(new THREE.ConeGeometry(.24,.9,10),material(ochre),g,0,.56,-1.02);tail.rotation.x=-Math.PI/2;tail.rotation.z=Math.PI;motion.tails.push(tail);
        sphere(g,black,0,.91,-.78,.25,.055,.09);
        // nostrils
        for(const s of [-1,1])sphere(g,black,s*.13,.91,1.33,.035,.025,.025,10);
      }else if(name==='Trapinch'){
        const orange='#e87936',light='#f4ad58',dark='#a9472c',jaw='#f2b45d';
        // Very round antlion body and enormous angular, open pincers.
        sphere(g,orange,0,.69,-.02,.73,.66,.68,24);
        sphere(g,light,0,.35,.26,.55,.25,.49);
        sphere(g,orange,0,1.03,.25,.48,.35,.44);
        // Distinct open triangular mandibles, rather than small horns.
        for(const s of [-1,1]){
          const mandible=new THREE.Shape();
          mandible.moveTo(0,0);mandible.lineTo(s*.42,-.12);mandible.lineTo(s*.27,-.68);mandible.lineTo(s*.08,-.48);mandible.closePath();
          const geo=new THREE.ShapeGeometry(mandible);
          const jawMesh=mesh(geo,material(jaw),g,s*.29,.79,.75);jawMesh.scale.set(1,1,.65);motion.mandibles.push(jawMesh);
          sphere(g,dark,s*.37,.96,.56,.13,.16,.07);
          eyes(g,[s*.37],1.19,.61,.105,'#b72f24');
          sphere(g,light,s*.39,.77,.86,.12,.09,.06);
        }
        for(const s of [-1,1])for(let i=0;i<3;i++){
          const z=.24-i*.34;
          motion.limbs.push(limb(g,orange,s*.62,.47,z,.085,.29,s*.88));
          sphere(g,dark,s*.77,.29,z+.04,.09,.055,.12);
        }
        sphere(g,orange,0,.63,-.66,.2,.18,.32);
        // small dorsal plates
        for(let i=0;i<3;i++)cone(g,light,0,1.25,-.22-i*.2,.12,.2,Math.PI);
      }else if(name==='Cacnea'){
        const green='#6e9c4c',light='#a6bd68',yellow='#e7c94f',spike='#ead9a2',red='#b84236';
        // Cactus-shaped body with a broad head, tiny feet and raised arms.
        sphere(g,green,0,.78,0,.55,.65,.48,24);
        sphere(g,light,0,1.18,.04,.46,.3,.42);
        sphere(g,yellow,0,1.43,.02,.34,.13,.32);
        // Flower-like crown and pointed petals.
        for(let i=0;i<7;i++){const a=i*Math.PI*2/7;const petal=sphere(g,yellow,Math.cos(a)*.23,1.48+Math.sin(a)*.05,Math.sin(a)*.2,.12,.09,.12,12);petal.rotation.y=-a;}
        sphere(g,'#f2d96b',0,1.52,.02,.11,.08,.11,12);
        eyes(g,[-.19,.19],1.18,.405,.05,'#c73e35');
        sphere(g,'#31472d',0,1.02,.45,.11,.045,.035);
        for(const s of [-1,1]){
          const arm=capsule(g,green,s*.62,.88,0,.17,.4,-s*.88);
          sphere(g,green,s*.83,.65,.02,.2,.2,.2);
          cone(g,spike,s*.91,.43,.02,.14,.35,Math.PI);
          // cream cactus spines along the shoulders and flanks
          for(let i=0;i<3;i++)cone(g,spike,s*(.4+i*.07),.91-i*.18,.35,.055,.2,s*.55,s*.25);
        }
        for(let i=0;i<8;i++){const a=i*Math.PI/4;cone(g,spike,Math.cos(a)*.48,.85+Math.sin(a)*.45,.08,.055,.2,-Math.cos(a)*.8,Math.sin(a)*.45);}
        sphere(g,green,0,.19,-.03,.35,.18,.32);
      }else if(name==='Kangaskhan'){
        const blue='#84999a',belly='#d8c9aa',dark='#526568',inner='#bd8c86',baby='#aeb9b2';
        // Tall, powerful kangaroo-like biped with a long balancing tail.
        sphere(g,blue,0,1.22,-.02,.61,.84,.43,24);
        sphere(g,belly,0,1.19,.37,.43,.61,.13);
        sphere(g,dark,0,1.04,.49,.42,.3,.09);
        sphere(g,inner,0,1.03,.57,.32,.2,.055);
        const head=new THREE.Group();head.position.set(0,2.0,.04);g.add(head);motion.heads.push(head);
        sphere(head,blue,0,.08,0,.42,.43,.38,24);
        for(const s of [-1,1]){
          sphere(head,blue,s*.3,.51,-.03,.16,.52,.14);
          sphere(head,inner,s*.3,.53,.09,.085,.35,.035);
          sphere(head,dark,s*.3,.52,.125,.035,.19,.018,10);
          eyes(head,[s*.19],.12,.34,.06,'#d7c85d');
          motion.limbs.push(limb(g,blue,s*.48,.83,.01,.18,.5,s*.18));
          sphere(g,blue,s*.51,.54,.16,.2,.19,.22);
          motion.limbs.push(sphere(g,blue,s*.27,.34,.04,.17,.33,s*.08));
          sphere(g,dark,s*.27,.17,.16,.18,.09,.24);
        }
        sphere(head,dark,0,-.1,.34,.17,.11,.09);
        sphere(head,'#242525',-.06,-.12,.41,.025,.02,.02,10);
        sphere(head,'#242525',.06,-.12,.41,.025,.02,.02,10);
        // Thick tail trails behind the legs.
        const tail=capsule(g,blue,0,.58,-.66,.15,.64,Math.PI/2);motion.tails.push(tail);
        sphere(g,blue,0,.47,-1.02,.13,.12,.27);
        // Joey clearly visible sitting in the pouch.
        sphere(g,baby,0,1.15,.62,.22,.25,.14);
        sphere(g,baby,-.15,1.34,.61,.075,.14,.065);
        sphere(g,baby,.15,1.34,.61,.075,.14,.065);
        eyes(g,[-.075,.075],1.18,.75,.025,'#3b4945');
        sphere(g,inner,0,1.0,.72,.13,.1,.035);
      }else if(name==='Psyduck'){
        const yellow='#e7c94e',bill='#d98c32',feet='#c87d2d',tuft='#f1d96b';
        // A round yellow duck with its signature bill, three head tufts and webbed feet.
        sphere(g,yellow,0,.82,0,.58,.66,.52,24);sphere(g,yellow,0,1.52,.16,.48,.5,.45,24);
        sphere(g,bill,0,1.34,.57,.25,.17,.25,16);sphere(g,'#8f4e24',0,1.27,.73,.16,.025,.08,12);
        eyes(g,[-.2,.2],1.57,.535,.07,'#30291e');
        for(let i=-1;i<=1;i++)cone(g,tuft,i*.12,2.0,.04,.09,.38,i*.2);
        for(const side of [-1,1]){capsule(g,yellow,side*.55,.9,.08,.12,.38,side*.65);sphere(g,yellow,side*.68,.7,.22,.13,.12,.16);motion.limbs.push(limb(g,feet,side*.2,.16,.12,.09,.18));sphere(g,feet,side*.2,.08,.25,.16,.045,.18);}
      }else if(name==='Croagunk'){
        const blue='#4e9ca5',dark='#294e55',orange='#e9a04a',cream='#d7d0a6';
        // Compact frog fighter with orange cheek sacs and dark finger markings.
        sphere(g,blue,0,.78,0,.53,.63,.45,24);sphere(g,blue,0,1.43,.08,.47,.43,.4,24);
        sphere(g,orange,-.43,1.38,.19,.18,.2,.17);sphere(g,orange,.43,1.38,.19,.18,.2,.17);
        eyes(g,[-.19,.19],1.55,.42,.065,'#d9e2d0');
        sphere(g,dark,0,1.27,.47,.24,.07,.045);
        for(const side of [-1,1]){capsule(g,blue,side*.57,.93,.02,.12,.39,side*.55);for(let finger=0;finger<3;finger++)sphere(g,dark,side*(.65+finger*.055),.72,.2+finger*.1,.055,.07,.06,10);motion.limbs.push(limb(g,blue,side*.22,.25,.02,.11,.28));sphere(g,dark,side*.22,.12,.16,.14,.06,.2);}
        sphere(g,cream,0,.65,.43,.24,.2,.05);
      }else if(name==='Pelipper'){
        const white='#e8e6d7',blue='#4c91a7',yellow='#e3b84e',dark='#314b54';
        // Broad-winged seabird with an oversized pouch-like bill and yellow feet.
        sphere(g,white,0,.98,-.02,.58,.67,.48,24);sphere(g,white,0,1.67,.02,.42,.39,.38,20);
        sphere(g,yellow,0,1.46,.48,.46,.3,.5,20);sphere(g,'#bd8538',0,1.31,.72,.35,.09,.25,16);
        eyes(g,[-.2,.2],1.75,.36,.055,'#263b43');
        for(const side of [-1,1]){const wing=sphere(g,blue,side*.72,1.12,-.02,.25,.13,.67);wing.rotation.z=side*-.16;motion.wings.push(wing);motion.limbs.push(limb(g,yellow,side*.22,.24,.02,.075,.22));sphere(g,yellow,side*.22,.12,.2,.14,.05,.22);}
        const tail=cone(g,blue,0,.9,-.72,.2,.55,Math.PI);tail.rotation.x=Math.PI/2;
        sphere(g,dark,0,2.03,-.08,.08,.1,.08,12);
      }else if(name==='Tropius'){
        const green='#6d9c56',light='#9abf69',leaf='#397c49',yellow='#e6c94d',brown='#806346';
        // Long-necked rainforest herbivore with a broad leaf canopy and hanging fruit.
        sphere(g,green,0,.92,-.05,.75,.72,.95,24);sphere(g,light,0,.62,.56,.56,.37,.42);
        capsule(g,green,0,1.75,.38,.25,.95,-.12);sphere(g,green,0,2.28,.46,.36,.34,.38);
        eyes(g,[-.16,.16],2.32,.77,.045,'#514b37');
        for(const side of [-1,1]){const wing=sphere(g,leaf,side*.64,1.36,-.12,.52,.1,.83);wing.rotation.z=side*-.24;motion.wings.push(wing);for(let i=0;i<2;i++)sphere(g,yellow,side*.19,1.48-i*.2,.79,.11,.17,.1,12);capsule(g,green,side*.43,.38,.04,.16,.42);motion.limbs.push(limb(g,brown,side*.29,.12,.1,.12,.17));}
        for(let i=0;i<3;i++)sphere(g,leaf,(i-1)*.25,2.72,-.05,.17,.06,.46,14);
        const tail=cone(g,green,0,.82,-1.03,.18,.75,Math.PI);tail.rotation.x=Math.PI/2;motion.tails.push(tail);
      }else if(name==='Wailmer'){
        const blue='#559dbd',dark='#34718e',white='#d9e7e8',spot='#8bc0d1';
        // Large rounded whale Pokémon with pale underside, side fins and tail flukes.
        sphere(g,blue,0,.92,0,.91,.76,1.03,28);sphere(g,white,0,.52,.12,.72,.28,.78,24);
        sphere(g,blue,0,1.63,-.04,.12,.06,.12,12);
        for(const side of [-1,1]){const fin=sphere(g,dark,side*.78,.74,-.2,.3,.11,.48,16);fin.rotation.z=side*.3;motion.fins.push(fin);sphere(g,spot,side*.38,1.35,.46,.11,.08,.08,12);}
        const tail=mesh(new THREE.SphereGeometry(.38,14,10),material(blue),g,0,.92,-1.02);tail.scale.set(1,.15,.65);motion.tails.push(tail);
        for(const side of [-1,1]){const fluke=sphere(g,dark,side*.29,.94,-1.31,.36,.1,.3,14);fluke.rotation.y=side*.35;}
        eyes(g,[-.52,.52],1.18,.72,.055,'#172d39');
      }
      g.userData.species=name;g.userData.motion=motion;return g;
    };
    type WildEntity={name:string;group:THREE.Group;marker:THREE.Mesh;target:THREE.Vector3;speed:number;phase:number;level:number;rarity:'Common'|'Uncommon'|'Rare';alpha:boolean;shiny:boolean;behaviour:EncounterBehaviour;encounter?:EncounterDefinition;nextWander:number;available:boolean};
    const wattlekitEncounter=getAvailableEncounters('Red Centre',worldClockRef.current,weatherRef.current).find(entry=>entry.species==='Wattlekit');
    const wildEntities:WildEntity[]=activeRegion==='Red Centre'?[{name:'Wattlekit',group:creature,marker:ring,target:new THREE.Vector3(1.1,0,-5.7),speed:.32,phase:0,level:3,rarity:'Common',alpha:false,shiny:false,behaviour:'curious',encounter:wattlekitEncounter,nextWander:4,available:true}]:[];
    creature.visible=activeRegion==='Red Centre'&&!caughtRef.current;ring.visible=creature.visible;beacon.visible=creature.visible;beaconTop.visible=creature.visible;
    // Build a small, varied population from the active habitat and conditions.
    // Unique species keep the existing species-based Pokédex and capture flow intact.
    const spawnPoints=[{x:-9,z:-12},{x:9,z:-15},{x:-13,z:5},{x:13,z:3},{x:3,z:-31},{x:-20,z:-27},{x:20,z:-24},{x:0,z:13}];
    const chosen=new Set<string>(activeRegion==='Red Centre'?['Wattlekit']:[]);
    // Prefer species active in the current time period, while allowing the habitat's other weather windows.
    // If that still leaves too few choices, use the region's full native pool so the field never feels empty.
    const weatherWindows:EncounterWeather[]=['Clear','Overcast','Rain','Dust'];
    const periodPool=[...new Map(weatherWindows.flatMap(condition=>getAvailableEncounters(activeRegion,worldClockRef.current,condition)).filter(entry=>entry.species!=='Wattlekit').map(entry=>[entry.species,entry])).values()];
    const initialPool=(periodPool.length>=4?periodPool:REGIONAL_ENCOUNTERS[activeRegion].filter(entry=>entry.species!=='Wattlekit'));
    const candidates:EncounterDefinition[]=[];
    const remaining=[...initialPool];
    while(remaining.length&&candidates.length<(activeRegion==='Red Centre'?5:6)){
      const total=remaining.reduce((sum,entry)=>sum+entry.weight,0);
      let roll=Math.random()*total;
      const selectedIndex=remaining.findIndex(entry=>{roll-=entry.weight;return roll<0;});
      candidates.push(remaining.splice(selectedIndex<0?remaining.length-1:selectedIndex,1)[0]);
    }
    candidates.forEach((definition,index)=>{
      if(chosen.has(definition.species))return;
      chosen.add(definition.species);
      const level=definition.minLevel+Math.floor(Math.random()*(definition.maxLevel-definition.minLevel+1));
      const alpha=Math.random()<(definition.alphaChance??.045);
      const shiny=Math.random()<1/1024;
      const variant={...definition,level,alpha,shiny};
      const point=definition.species==='Wailmer'?{x:waterX,z:waterZ}:spawnPoints[index%spawnPoints.length];
      const group=makeWildModel(definition.species);
      group.traverse(object=>{if(object instanceof THREE.Mesh){object.castShadow=true;object.receiveShadow=true;const material=object.material;if(material instanceof THREE.MeshStandardMaterial){material.roughness=Math.max(.68,material.roughness);material.envMapIntensity=.45;}}});
      group.position.set(point.x,terrainHeightAt(point.x,point.z),point.z);
      const baseScale=definition.species==='Kangaskhan'?1.12:definition.species==='Trapinch'?.88:definition.species==='Tropius'?1.28:definition.species==='Wailmer'?1.3:definition.species==='Pelipper'?1.08:definition.species==='Cyndaquil'?.82:definition.species==='Sandshrew'?.9:definition.species==='Sandslash'?1.08:1;
      group.scale.setScalar(baseScale*(alpha?1.28:1));group.userData.baseScaleY=group.scale.y;
      scene.add(group);
      const marker=mesh(new THREE.TorusGeometry(definition.species==='Kangaskhan'?1.55:1.25,.04,8,48),new THREE.MeshBasicMaterial({color:shiny?'#5ee7ff':alpha?'#ff744f':definition.species==='Cacnea'?'#a7d58a':'#ffe29a'}),scene,point.x,.08,point.z);
      marker.rotation.x=-Math.PI/2;
      const speed=definition.behaviour==='burrow'?.13:definition.behaviour==='forage'?.18:definition.behaviour==='patrol'?.36:definition.behaviour==='roam'?.3:.22;
      wildEntities.push({name:definition.species,group,marker,target:new THREE.Vector3(point.x+(Math.random()-.5)*2,0,point.z+(Math.random()-.5)*2),speed,phase:index*.9,level:variant.level,rarity:definition.rarity,alpha:variant.alpha,shiny:variant.shiny,behaviour:definition.behaviour,encounter:definition,nextWander:2+Math.random()*3,available:true});
    });
    wildRefs.current=wildEntities.map(entity=>({name:entity.name,group:entity.group,marker:entity.marker,level:entity.level,rarity:entity.rarity,alpha:entity.alpha,shiny:entity.shiny,...(entity.name==='Wattlekit'?{beacon,beaconTop}:{})}));
    wildEntities.forEach(entity=>{entity.group.visible=true;entity.marker.visible=true;});
    // Lightweight ambient motes add scale and atmosphere without textures or external assets.
    // They follow the player so the effect remains local and inexpensive on mobile GPUs.
    const moteCount=tropical?72:54;
    const motePositions=new Float32Array(moteCount*3);
    const moteDrift=new Float32Array(moteCount*3);
    for(let i=0;i<moteCount;i++){
      motePositions[i*3]=(worldRandom()-.5)*34;
      motePositions[i*3+1]=.4+worldRandom()*7;
      motePositions[i*3+2]=(worldRandom()-.5)*34;
      moteDrift[i*3]=(worldRandom()-.5)*.12;
      moteDrift[i*3+1]=.08+worldRandom()*.16;
      moteDrift[i*3+2]=(worldRandom()-.5)*.12;
    }
    const moteGeometry=new THREE.BufferGeometry();
    moteGeometry.setAttribute('position',new THREE.BufferAttribute(motePositions,3));
    const moteMaterial=new THREE.PointsMaterial({color:tropical?'#c8e6a0':'#f3d29a',size:tropical?.095:.075,transparent:true,opacity:tropical?.48:.34,depthWrite:false,sizeAttenuation:true});
    const ambientMotes=new THREE.Points(moteGeometry,moteMaterial);ambientMotes.frustumCulled=false;scene.add(ambientMotes);
    // Rain is rendered as a compact local particle field, avoiding expensive full-screen effects.
    const rainCount=220;
    const rainPositions=new Float32Array(rainCount*3);
    for(let i=0;i<rainCount;i++){rainPositions[i*3]=(worldRandom()-.5)*28;rainPositions[i*3+1]=worldRandom()*15;rainPositions[i*3+2]=(worldRandom()-.5)*28;}
    const rainGeometry=new THREE.BufferGeometry();rainGeometry.setAttribute('position',new THREE.BufferAttribute(rainPositions,3));
    const rainMaterial=new THREE.PointsMaterial({color:'#c5dce2',size:.055,transparent:true,opacity:0,depthWrite:false,sizeAttenuation:true});
    const rainParticles=new THREE.Points(rainGeometry,rainMaterial);rainParticles.frustumCulled=false;scene.add(rainParticles);
    caughtRef.current=team.includes('Wattlekit');

    // Stylised outback explorer: rounded proportions, layered soft shapes and a readable silhouette.
    const player=new THREE.Group();
    const skin=mat('#bd805d'),shirt=mat('#e5d6b7'),jacket=mat('#35564d'),jacketTrim=mat('#b5a77d'),pants=mat('#665844'),boots=mat('#3a3028'),hatMat=mat('#c9a56d'),pack=mat('#8a5637');
    const softSphere=new THREE.SphereGeometry(1,20,16);
    const torso=mesh(new THREE.CapsuleGeometry(.37,.56,8,16),jacket,player,0,1.13,0);torso.scale.set(1.02,1,.82);
    const playerChest=mesh(new THREE.SphereGeometry(.285,20,16),shirt,player,0,1.25,.235);playerChest.scale.set(.78,.78,.22);
    const neck=mesh(new THREE.CapsuleGeometry(.105,.12,5,10),skin,player,0,1.65,.015);
    const collar=mesh(new THREE.TorusGeometry(.145,.045,8,24),jacketTrim,player,0,1.57,.02);collar.rotation.x=Math.PI/2;
    const headGroup=new THREE.Group();headGroup.position.set(0,1.91,.025);player.add(headGroup);
    const face=mesh(new THREE.SphereGeometry(.305,24,20),skin,headGroup,0,0,0);face.scale.set(.91,1.04,.88);
    const hairMat=mat('#47352b');
    const hair=mesh(new THREE.SphereGeometry(.29,20,16),hairMat,headGroup,0,.145,-.045);hair.scale.set(1,.7,.96);
    for(const x of [-1,1]){
      const fringe=mesh(new THREE.SphereGeometry(.105,14,12),hairMat,headGroup,x*.16,.12,.205);fringe.scale.set(1,.72,.7);
      mesh(new THREE.SphereGeometry(.043,12,10),eyeMat,headGroup,x*.095,-.015,.254);
      mesh(new THREE.SphereGeometry(.012,8,8),mat('#fff1d8'),headGroup,x*.095-.012,-.004,.289);
      const brow=mesh(new THREE.CapsuleGeometry(.012,.065,3,6),hairMat,headGroup,x*.095,.065,.25);brow.rotation.z=x*-.12;
      const cheek=mesh(new THREE.SphereGeometry(.045,12,10),mat('#d99579'),headGroup,x*.19,-.105,.21);cheek.scale.set(1,.55,.35);
    }
    const nose=mesh(new THREE.SphereGeometry(.035,12,10),skin,headGroup,0,-.075,.275);nose.scale.set(.8,.8,.8);
    const brim=mesh(new THREE.CylinderGeometry(.48,.5,.075,40),hatMat,headGroup,0,.285,-.005);brim.scale.set(1.08,1,.9);
    const crown=mesh(new THREE.CapsuleGeometry(.245,.18,6,16),hatMat,headGroup,0,.46,-.015);crown.scale.set(1,.92,.9);
    const hatBand=mesh(new THREE.TorusGeometry(.25,.025,8,28),mat('#79543a'),headGroup,0,.405,0);hatBand.scale.set(1,.9,.9);
    // Small functional details give the explorer a more believable field-research silhouette.
    const hatStitch=mesh(new THREE.TorusGeometry(.445,.008,5,40),mat('#ead3a4'),headGroup,0,.25,-.005);hatStitch.scale.set(1.08,1,.9);
    const hatVent=mesh(new THREE.SphereGeometry(.018,8,8),mat('#634b35'),headGroup,-.12,.48,-.205);
    const packBedroll=mesh(new THREE.CylinderGeometry(.105,.105,.57,14),mat('#b8a17c'),player,0,1.51,-.49);packBedroll.rotation.z=Math.PI/2;
    const bedrollStrap=mesh(new THREE.TorusGeometry(.11,.018,6,18),mat('#594331'),player,-.17,1.51,-.49);bedrollStrap.rotation.y=Math.PI/2;
    const bedrollStrap2=mesh(new THREE.TorusGeometry(.11,.018,6,18),mat('#594331'),player,.17,1.51,-.49);bedrollStrap2.rotation.y=Math.PI/2;
    const belt=mesh(new THREE.CylinderGeometry(.285,.285,.075,24),mat('#4b4030'),player,0,.84,0);belt.scale.set(1,.7,.82);
    const buckle=mesh(new THREE.BoxGeometry(.105,.09,.035),mat('#c5a45e',.42,.35),player,0,.84,.275);
    const pouch=mesh(new THREE.BoxGeometry(.15,.19,.105),mat('#805239'),player,.29,.86,.11);pouch.rotation.z=-.12;
    const pouchFlap=mesh(new THREE.BoxGeometry(.16,.055,.115),mat('#bd8654'),player,.29,.965,.11);
    const bottle=mesh(new THREE.CylinderGeometry(.055,.065,.31,12),mat('#557b75',.3),player,-.31,1.12,-.12);bottle.rotation.z=-.12;
    const bottleCap=mesh(new THREE.CylinderGeometry(.04,.04,.045,10),mat('#d4bd82'),player,-.31,1.3,-.12);
    const bottleLoop=mesh(new THREE.TorusGeometry(.075,.012,5,16),mat('#c8b38b'),player,-.31,1.2,-.12);bottleLoop.rotation.x=Math.PI/2;
    const kneePads=[-.19,.19].map(x=>mesh(new THREE.SphereGeometry(.13,14,10),mat('#88785e'),player,x,.43,.13)).forEach(p=>p.scale.set(1,.58,.38));
    // Soft, rounded field pack with curved side straps and a front utility pocket.
    const backpack=mesh(new THREE.CapsuleGeometry(.245,.42,6,14),pack,player,0,1.22,-.32);backpack.scale.set(1.08,1,.72);
    const packPocket=mesh(new THREE.CapsuleGeometry(.16,.12,5,12),mat('#a66c43'),player,0,1.12,-.535);packPocket.scale.set(1,.8,.55);
    for(const x of [-.245,.245]){
      const strap=mesh(new THREE.CapsuleGeometry(.045,.46,4,8),jacketTrim,player,x*.72,1.34,.12);strap.rotation.z=x*.48;
    }
    for(const side of [-1,1]){
      const arm=new THREE.Group();arm.position.set(side*.39,1.43,0);player.add(arm);
      const sleeve=mesh(new THREE.CapsuleGeometry(.145,.43,6,12),jacket,arm,0,-.27,0);sleeve.rotation.z=-side*.12;
      mesh(new THREE.SphereGeometry(.125,16,12),skin,arm,0,-.56,.045);
      const cuff=mesh(new THREE.TorusGeometry(.125,.025,7,18),jacketTrim,arm,0,-.51,.01);cuff.rotation.x=Math.PI/2;
      const leg=new THREE.Group();leg.position.set(side*.19,.64,0);player.add(leg);
      mesh(new THREE.CapsuleGeometry(.155,.43,6,12),pants,leg,0,-.235,0);
      const boot=mesh(new THREE.CapsuleGeometry(.145,.16,5,12),boots,leg,0,-.52,.075);boot.scale.set(1,1,1.28);
      mesh(new THREE.SphereGeometry(.115,14,10),mat('#594637'),leg,0,-.56,.16).scale.set(1,.48,.8);
      (player.userData.legs??=[]).push(leg);
      (player.userData.arms??=[]).push(arm);
    }
    player.position.set(0,0,2);scene.add(player);
    const torsoBaseY=1.13;

    const keys=new Set<string>();
    const keyDown=(e:KeyboardEvent)=>{keys.add(e.key.toLowerCase());if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(e.key.toLowerCase()))e.preventDefault();};
    const keyUp=(e:KeyboardEvent)=>keys.delete(e.key.toLowerCase());
    window.addEventListener('keydown',keyDown);window.addEventListener('keyup',keyUp);
    let cameraYaw=0,cameraPitch=.58,cameraDistance=8.4,pinchStartDistance=0,pinchStartCameraDistance=8.4,jumpVelocity=0,jumpBuffer=0,coyoteTime=0,landingPulse=0,wasAirborne=false,elapsed=0,active=true,dragX:number|null=null,dragY:number|null=null,dragPointer:number|null=null,proximityElapsed=0,wanderElapsed=0,climbPromptElapsed=0;
    // Optional original GLB assets upgrade individual species at runtime; the detailed procedural model remains the instant fallback.
    void loadCreatureAssets(wildEntities,()=>active).catch(error=>console.warn('Creature asset pipeline unavailable; using procedural models.',error));
    let climbState:{fromX:number;fromZ:number;fromY:number;toX:number;toZ:number;toY:number;progress:number}|null=null;
    let climbPromptVisible=false;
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
    const hazeUniforms={uTime:{value:0}};
    const hazeMaterial=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:hazeUniforms,vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'uniform float uTime;varying vec2 vUv;float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}void main(){vec2 p=vUv*vec2(5.0,2.0)+vec2(uTime*.012,0.0);float n=noise(p)+noise(p*2.1)*.28;float edge=smoothstep(0.0,.22,vUv.x)*smoothstep(0.0,.22,1.0-vUv.x)*smoothstep(0.0,.42,vUv.y)*smoothstep(0.0,.42,1.0-vUv.y);float alpha=smoothstep(.42,.82,n)*edge*.13;gl_FragColor=vec4(.78,.79,.72,alpha);}'});
    for(const haze of [{x:-24,y:2.5,z:-42,w:34,h:12},{x:19,y:3.2,z:-52,w:38,h:14},{x:3,y:2.1,z:-34,w:24,h:9}]){const bank=new THREE.Mesh(new THREE.PlaneGeometry(haze.w,haze.h),hazeMaterial);bank.position.set(haze.x,haze.y,haze.z);bank.rotation.x=-.12;bank.renderOrder=2;scene.add(bank);}
    const composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));
    const ssaoPass=new SSAOPass(scene,camera,host.clientWidth,host.clientHeight);ssaoPass.kernelRadius=8;ssaoPass.minDistance=.004;ssaoPass.maxDistance=.16;ssaoPass.enabled=host.clientWidth>760;composer.addPass(ssaoPass);
    const bloomPass=new UnrealBloomPass(new THREE.Vector2(host.clientWidth,host.clientHeight),.2,.55,.84);composer.addPass(bloomPass);composer.addPass(new OutputPass());
    const clock=new THREE.Clock();
    const cameraLookTarget=new THREE.Vector3();
    const cameraLook=new THREE.Vector3();
    const animate=()=>{
      if(!active)return;
      requestAnimationFrame(animate);
      const dt=Math.min(clock.getDelta(),.04);elapsed+=dt;hazeUniforms.uTime.value=elapsed;skyMaterial.uniforms.uTime.value=elapsed;const hour=worldClockRef.current;const nightTarget=hour<5||hour>=20?1:hour>=6&&hour<18?0:.5;const nightValue=nightTarget;skyMaterial.uniforms.uNight.value=THREE.MathUtils.damp(skyMaterial.uniforms.uNight.value,nightValue,1.8,dt);const weatherNow=weatherRef.current;const weatherDim=weatherNow==='Rain'?.62:weatherNow==='Overcast'?.78:weatherNow==='Dust'?.82:1;sun.intensity=THREE.MathUtils.damp(sun.intensity,(nightTarget?.22:3.1)*weatherDim,1.5,dt);fill.intensity=THREE.MathUtils.damp(fill.intensity,nightTarget?.24:.88,1.5,dt);worldFog.density=THREE.MathUtils.damp(worldFog.density,weatherNow==='Rain'?.014:weatherNow==='Dust'?.012:nightTarget?.011:.0085,1.2,dt);(waterOverlay.material as THREE.ShaderMaterial).uniforms.uTime.value=elapsed;waterRipples.forEach(ripple=>{const phase=(elapsed*.22+ripple.userData.phase)%(Math.PI*2);const scale=.68+phase*.34;ripple.scale.set(scale*1.35,scale*.72,1);(ripple.material as THREE.MeshBasicMaterial).opacity=.16*(1-phase/(Math.PI*2));});
      const windStrength=weatherNow==='Rain'?1.8:weatherNow==='Dust'?2.2:weatherNow==='Overcast'?1.25:1;swayingTrees.forEach(({group,phase,strength})=>{group.rotation.z=Math.sin(elapsed*.48+phase)*strength*windStrength;group.rotation.x=Math.cos(elapsed*.37+phase)*strength*.55*windStrength;});
      swayingScrub.forEach(({group,phase,strength})=>{group.rotation.z=Math.sin(elapsed*1.05+phase)*strength*windStrength;group.rotation.x=Math.cos(elapsed*.82+phase)*strength*.55*windStrength;});
      const keyboardX=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0);
      const keyboardY=(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0);
      const inputX=keyboardX!==0?keyboardX:controls.current.x,inputY=keyboardY!==0?keyboardY:controls.current.y;
      const length=Math.hypot(inputX,inputY),normal=length>1?1/length:1;
      const forward=new THREE.Vector3(Math.sin(cameraYaw),0,-Math.cos(cameraYaw));
      const right=new THREE.Vector3(Math.cos(cameraYaw),0,Math.sin(cameraYaw));
      const desired=new THREE.Vector3().addScaledVector(forward,inputY*normal).addScaledVector(right,inputX*normal);
      const hasInput=length>.08;
      const wantsSprint=controls.current.sprint||keys.has('shift');
      const sprintingNow=wantsSprint&&staminaRef.current>0.5&&hasInput;
      // A longer, steadier stamina reserve makes sprinting useful for exploration.
      if(sprintingNow)staminaRef.current=Math.max(0,staminaRef.current-dt*15);
      else staminaRef.current=Math.min(100,staminaRef.current+dt*22);
      staminaUiClock.current+=dt;
      if(staminaUiClock.current>.12){staminaUiClock.current=0;setStamina(Math.round(staminaRef.current));}
      const topSpeed=sprintingNow?8.8:4.65;
      desired.multiplyScalar(hasInput?topSpeed*Math.min(1,length):0);
      // Sprint has a stronger push-off; normal movement stays controlled and responsive.
      const acceleration=hasInput?(sprintingNow?29:18):25;
      const velocityDelta=desired.clone().sub(velocity);
      const deltaLength=velocityDelta.length();
      if(deltaLength>0)velocity.add(velocityDelta.multiplyScalar(Math.min(1,acceleration*dt/deltaLength)));
      const previousX=player.position.x,previousZ=player.position.z;
      player.position.addScaledVector(velocity,dt);
      player.position.x=THREE.MathUtils.clamp(player.position.x,-28,28);
      player.position.z=THREE.MathUtils.clamp(player.position.z,-48,22);
      const horizontalSpeed=Math.hypot(velocity.x,velocity.z);
      if(horizontalSpeed>.12){
        const targetYaw=Math.atan2(velocity.x,velocity.z);
        const angle=THREE.MathUtils.euclideanModulo(targetYaw-player.rotation.y+Math.PI,Math.PI*2)-Math.PI;
        const turnRate=hasInput?10.5:7;
        player.rotation.y+=angle*(1-Math.exp(-dt*turnRate));
      }
      let groundY=terrainHeightAt(player.position.x,player.position.z);
      // Detect a reachable ledge in front of the explorer and expose a contextual
      // climb control. The short mantle animation moves onto the rock's stable top.
      let climbCandidate:{x:number;z:number;topY:number;radius:number;distance:number}|null=null;
      for(const rock of rockColliders){
        const dx=player.position.x-rock.x,dz=player.position.z-rock.z,distance=rockFootprintDistance(player.position.x,player.position.z,rock);
        const rise=rock.topY-groundY;
        if(distance<=rock.radius+1.05&&rise>.65&&rise<=2.15&&player.position.y<rock.topY-.2&&(!climbCandidate||distance<climbCandidate.distance)){
          climbCandidate={...rock,distance};
        }
      }
      climbPromptElapsed+=dt;
      if(climbPromptElapsed>.22){
        climbPromptElapsed=0;
        const visible=!!climbCandidate&&!climbState;
        if(visible!==climbPromptVisible){climbPromptVisible=visible;setNearbyClimb(visible);}
      }
      if(controls.current.climb){
        controls.current.climb=false;
        if(climbCandidate&&!climbState&&staminaRef.current>=14){
          const dx=player.position.x-climbCandidate.x,dz=player.position.z-climbCandidate.z,distance=Math.max(.01,Math.hypot(dx,dz));
          const landingDistance=climbCandidate.radius*.28;
          climbState={fromX:player.position.x,fromZ:player.position.z,fromY:player.position.y,toX:climbCandidate.x+dx/distance*landingDistance,toZ:climbCandidate.z+dz/distance*landingDistance,toY:climbCandidate.topY+.035,progress:0};
          staminaRef.current-=14;jumpVelocity=0;jumpBuffer=0;coyoteTime=0;
          setMessage('Climbing up the rock face…');
        }else if(staminaRef.current<14){
          setMessage('You need more stamina to climb.');
        }
      }
      const climbingNow=!!climbState;
      if(climbState){
        climbState.progress=Math.min(1,climbState.progress+dt/.92);
        const t=climbState.progress,eased=t*t*(3-2*t);
        player.position.x=THREE.MathUtils.lerp(climbState.fromX,climbState.toX,eased);
        player.position.z=THREE.MathUtils.lerp(climbState.fromZ,climbState.toZ,eased);
        const startY=terrainHeightAt(climbState.fromX,climbState.fromZ);
        const baseY=THREE.MathUtils.lerp(startY,climbState.toY,eased);
        // A compact upward arc gives the mantle a lift over the lip instead of
        // sliding the character straight through the rock face.
        const mantleArc=Math.sin(Math.PI*t)*.42;
        groundY=baseY+mantleArc;
        player.position.y=groundY;jumpVelocity=0;velocity.set(0,0,0);
        const reach=Math.sin(Math.min(1,t*1.55)*Math.PI*.5);
        (player.userData.arms as THREE.Group[]).forEach((arm,i)=>{
          const side=i===0?-1:1;
          arm.rotation.x=THREE.MathUtils.damp(arm.rotation.x,-1.05*reach,13,dt);
          arm.rotation.z=THREE.MathUtils.damp(arm.rotation.z,side*.2,13,dt);
        });
        (player.userData.legs as THREE.Group[]).forEach((leg,i)=>{
          leg.rotation.x=THREE.MathUtils.damp(leg.rotation.x,(i===0?-.52:.34)*Math.sin(Math.PI*t),12,dt);
        });
        torso.rotation.x=THREE.MathUtils.damp(torso.rotation.x,-.24*Math.sin(Math.PI*t),10,dt);
        if(t>=1){
          climbState=null;setNearbyClimb(false);climbPromptVisible=false;
          player.position.y=groundY;
          setMessage('You reached the top.');
        }
      }
      // Low rock lips are walkable. Once the explorer is on a rock top, keep
      // that surface as the ground so the character can stand and move there.
      let blockedByRock=false;
      if(!climbingNow)for(const rock of rockColliders){
        const dx=player.position.x-rock.x,dz=player.position.z-rock.z,distance=rockFootprintDistance(player.position.x,player.position.z,rock);
        if(distance>=1)continue;
        const rise=rock.topY-groundY;
        if(rise<=.9&&player.position.y<=rock.topY+.7){
          groundY=Math.max(groundY,rock.topY);
        }else if(player.position.y>=rock.topY-.2){
          groundY=Math.max(groundY,rock.topY);
        }else{
          blockedByRock=true;
          break;
        }
      }
      if(blockedByRock){
        // Resolve the blocking axis independently so the explorer can slide around
        // outcrop edges instead of becoming pinned against a circular collider.
        const tryAxis=(x:number,z:number)=>{
          for(const rock of rockColliders){
            const distance=rockFootprintDistance(x,z,rock);
            if(distance>=1)continue;
            const rise=rock.topY-groundY;
            const alreadyAbove=player.position.y>=rock.topY-.2;
            if(rise>.9&&!alreadyAbove)return false;
          }
          return true;
        };
        const canKeepX=tryAxis(player.position.x,previousZ);
        const canKeepZ=tryAxis(previousX,player.position.z);
        if(canKeepX){player.position.z=previousZ;velocity.z=0;}
        else if(canKeepZ){player.position.x=previousX;velocity.x=0;}
        else{
          // If numerical overlap leaves the player inside a rock, push them to
          // the nearest safe edge rather than leaving them trapped in the mesh.
          let nearest:{x:number;z:number;distance:number;rx:number;rz:number;angle:number;shapeSeed:number}|null=null;
          for(const rock of rockColliders){
            const distance=rockFootprintDistance(player.position.x,player.position.z,rock);
            if(distance<1&&(!nearest||distance<nearest.distance))nearest={x:rock.x,z:rock.z,distance,rx:rock.rx,rz:rock.rz,angle:rock.angle,shapeSeed:rock.shapeSeed};
          }
          if(nearest){
            const dx=player.position.x-nearest.x,dz=player.position.z-nearest.z,c=Math.cos(nearest.angle),sn=Math.sin(nearest.angle);
            const lx=dx*c-dz*sn,lz=dx*sn+dz*c,nx=lx/nearest.rx,nz=lz/nearest.rz,a=Math.atan2(nz,nx),edge=1+Math.sin(a*3+nearest.shapeSeed)*.065+Math.cos(a*5-nearest.shapeSeed)*.035,length=Math.max(.001,Math.hypot(nx,nz));
            const safeX=(nx/length)*(1.14*edge)*nearest.rx,safeZ=(nz/length)*(1.14*edge)*nearest.rz;
            player.position.x=nearest.x+safeX*c+safeZ*sn;
            player.position.z=nearest.z-safeX*sn+safeZ*c;
          }else{player.position.x=previousX;player.position.z=previousZ;}
          velocity.x=0;velocity.z=0;
        }
      }
      // Tree trunks are solid obstacles. Resolve horizontal movement with edge sliding,
      // while allowing the explorer to pass beneath the canopy.
      if(!climbingNow){
        for(const tree of treeColliders){
          const dx=player.position.x-tree.x,dz=player.position.z-tree.z,minDistance=tree.radius+.34,distance=Math.hypot(dx,dz);
          if(distance>=minDistance)continue;
          const previousDistance=Math.hypot(previousX-tree.x,previousZ-tree.z);
          if(previousDistance>=minDistance){
            const canKeepX=Math.hypot(player.position.x-tree.x,previousZ-tree.z)>=minDistance;
            const canKeepZ=Math.hypot(previousX-tree.x,player.position.z-tree.z)>=minDistance;
            if(canKeepX){player.position.z=previousZ;velocity.z=0;}
            else if(canKeepZ){player.position.x=previousX;velocity.x=0;}
            else{
              const nx=distance>.001?dx/distance:(previousX-tree.x)||1,nz=distance>.001?dz/distance:(previousZ-tree.z);
              player.position.x=tree.x+nx*minDistance;player.position.z=tree.z+nz*minDistance;velocity.x=0;velocity.z=0;
            }
          }else{
            const nx=distance>.001?dx/distance:1,nz=distance>.001?dz/distance:0;
            player.position.x=tree.x+nx*minDistance;player.position.z=tree.z+nz*minDistance;velocity.x=0;velocity.z=0;
          }
        }
      }
      const grounded=player.position.y<=groundY+.055&&jumpVelocity<=0;
      coyoteTime=grounded ? .13 : Math.max(0,coyoteTime-dt);
      if(climbingNow){jumpBuffer=0;controls.current.jump=false;}
      else if(controls.current.jump)jumpBuffer=.16;
      else jumpBuffer=Math.max(0,jumpBuffer-dt);
      controls.current.jump=false;
      // Small input buffer and coyote window make mobile taps reliable near take-off/landing.
      if(jumpBuffer>0&&coyoteTime>0){
        if(staminaRef.current>=10){
          jumpVelocity=6.0+Math.min(.8,horizontalSpeed*.12);
          player.position.y=Math.max(player.position.y,groundY+.025);
          staminaRef.current=Math.max(0,staminaRef.current-10);
          setMessage('You leap over the red earth.');
        }else{
          setMessage('You need more stamina before jumping.');
        }
        jumpBuffer=0;coyoteTime=0;
      }
      jumpVelocity-=(jumpVelocity>0?15.8:22.5)*dt;
      player.position.y=Math.max(groundY,player.position.y+jumpVelocity*dt);
      if(player.position.y<=groundY+.001&&jumpVelocity<0)jumpVelocity=0;
      const airborne=player.position.y>groundY+.08;
      if(wasAirborne&&!airborne&&jumpVelocity<=0)landingPulse=.18;
      landingPulse=Math.max(0,landingPulse-dt);
      wasAirborne=airborne;
      const landingSquash=THREE.MathUtils.clamp(landingPulse/.18,0,1);
      const rising=airborne&&jumpVelocity>0,falling=airborne&&jumpVelocity<=0;
      const jumpBlend=airborne?THREE.MathUtils.clamp(Math.abs(jumpVelocity)/6.2,0,1):0;
      const moveAmount=THREE.MathUtils.clamp(horizontalSpeed/topSpeed,0,1);
      const gaitTarget=THREE.MathUtils.clamp(moveAmount*1.12,0,1);
      const gaitBlend=THREE.MathUtils.damp(player.userData.gaitBlend??0,gaitTarget,8,dt);
      player.userData.gaitBlend=gaitBlend;
      // Distance-driven stride with eased cadence and a softer, asymmetric footfall.
      player.userData.gaitPhase=(player.userData.gaitPhase??0)+horizontalSpeed*dt*(sprintingNow?1.92:1.62);
      const gaitPhase=player.userData.gaitPhase as number;
      const cycle=gaitPhase*2.0;
      const stride=Math.sin(cycle)*.46*gaitBlend;
      const counterStride=Math.sin(cycle+Math.PI)*.46*gaitBlend;
      const stepLift=Math.max(0,Math.sin(cycle))*Math.max(0,Math.cos(cycle))*.10*gaitBlend;
      if(!climbState){
        (player.userData.legs as THREE.Group[]).forEach((leg,i)=>{
          const walkPose=i===0?stride:counterStride;
          leg.rotation.x=THREE.MathUtils.damp(leg.rotation.x,walkPose+(rising?-.18:falling?.16:0)-jumpBlend*.12,11,dt);
        });
        (player.userData.arms as THREE.Group[]).forEach((arm,i)=>{
          const runPose=i===0?counterStride*.72:stride*.72;
          const airbornePose=rising?-.42:falling?.24:0;
          arm.rotation.x=THREE.MathUtils.damp(arm.rotation.x,runPose+airbornePose,10,dt);
          arm.rotation.z=THREE.MathUtils.damp(arm.rotation.z,(i===0?1:-1)*(sprintingNow?.035:.018)*gaitBlend,9,dt);
        });
        const lean=-gaitBlend*(sprintingNow?.105:.045)+(rising?-.10:falling?.12:0)+landingSquash*.15;
        torso.rotation.x=THREE.MathUtils.damp(torso.rotation.x,lean,9,dt);
      }
      const footfall=Math.pow(Math.max(0,Math.sin(cycle)),1.4)*gaitBlend;
      const gearSway=Math.sin(cycle+Math.PI*.22)*gaitBlend;
      const bodyBob=footfall*(sprintingNow?.045:.022);
      torso.position.y=THREE.MathUtils.damp(torso.position.y,torsoBaseY+bodyBob+stepLift*.35-landingSquash*.035,10,dt);
      torso.scale.y=THREE.MathUtils.damp(torso.scale.y,1+bodyBob*.35-landingSquash*.12,12,dt);
      torso.scale.x=THREE.MathUtils.damp(torso.scale.x,1+landingSquash*.045,12,dt);
      torso.scale.z=THREE.MathUtils.damp(torso.scale.z,1+landingSquash*.045,12,dt);
      headGroup.rotation.x=THREE.MathUtils.damp(headGroup.rotation.x,Math.sin(cycle)*.014*gaitBlend+(falling?.035:0),8,dt);
      headGroup.rotation.y=THREE.MathUtils.damp(headGroup.rotation.y,Math.sin(elapsed*.7)*.025,5,dt);
      backpack.rotation.x=THREE.MathUtils.damp(backpack.rotation.x,gearSway*(sprintingNow?.075:.035)+(airborne?-.045:0),8,dt);
      backpack.rotation.z=THREE.MathUtils.damp(backpack.rotation.z,Math.sin(cycle*.5)*.018*gaitBlend,7,dt);
      bedrollStrap.rotation.x=THREE.MathUtils.damp(bedrollStrap.rotation.x,gearSway*.035,8,dt);
      bedrollStrap2.rotation.x=THREE.MathUtils.damp(bedrollStrap2.rotation.x,-gearSway*.035,8,dt);
      pouch.rotation.x=THREE.MathUtils.damp(pouch.rotation.x,gearSway*.06,8,dt);
      bottleLoop.rotation.z=THREE.MathUtils.damp(bottleLoop.rotation.z,gearSway*.045,8,dt);
      const moteAttribute=moteGeometry.attributes.position as THREE.BufferAttribute;
      for(let i=0;i<moteCount;i++){
        let x=moteAttribute.getX(i)+moteDrift[i*3]*dt+(player.position.x-moteAttribute.getX(i))*0;
        let y=moteAttribute.getY(i)+moteDrift[i*3+1]*dt;
        let z=moteAttribute.getZ(i)+moteDrift[i*3+2]*dt;
        const px=player.position.x, pz=player.position.z;
        if(y>7.8){y=.35; x=(worldRandom()-.5)*34; z=(worldRandom()-.5)*34;}
        if(Math.abs(x-px)>20)x=px+(worldRandom()-.5)*34;
        if(Math.abs(z-pz)>20)z=pz+(worldRandom()-.5)*34;
        moteAttribute.setXYZ(i,x,y,z);
      }
      moteAttribute.needsUpdate=true;
      rainMaterial.opacity=weatherNow==='Rain'?.34:0;rainParticles.position.set(player.position.x,0,player.position.z);
      const rainAttribute=rainGeometry.attributes.position as THREE.BufferAttribute;
      for(let i=0;i<rainCount;i++){
        let x=rainAttribute.getX(i),y=rainAttribute.getY(i)-dt*13.5,z=rainAttribute.getZ(i);
        if(y<0){y=11+worldRandom()*4;x=(worldRandom()-.5)*28;z=(worldRandom()-.5)*28;}
        rainAttribute.setXYZ(i,x,y,z);
      }
      rainAttribute.needsUpdate=true;
      wildEntities.forEach((entity,index)=>{
        // Defeated wild Pokémon return to the habitat after a short cooldown.
        // Reuse the same entity so its loaded GLB and animation rig remain attached.
        const respawnAt=Number(entity.group.userData.defeatedUntil??0);
        if(respawnAt>0&&performance.now()>=respawnAt&&entity.encounter){
          const point=spawnPoints[(index+Math.floor(Math.random()*spawnPoints.length))%spawnPoints.length];
          entity.group.position.set(point.x,terrainHeightAt(point.x,point.z),point.z);
          entity.target.set(point.x+(Math.random()-.5)*2,0,point.z+(Math.random()-.5)*2);
          entity.level=entity.encounter.minLevel+Math.floor(Math.random()*(entity.encounter.maxLevel-entity.encounter.minLevel+1));
          entity.alpha=Math.random()<(entity.encounter.alphaChance??.045);
          entity.shiny=Math.random()<1/1024;
          entity.group.scale.setScalar((entity.group.userData.baseScaleY??1)*(entity.alpha?1.28:1));
          entity.group.userData.defeatedUntil=0;
          entity.marker.material=new THREE.MeshBasicMaterial({color:entity.shiny?'#5ee7ff':entity.alpha?'#ff744f':entity.name==='Cacnea'?'#a7d58a':'#ffe29a'});
          entity.marker.position.set(point.x,.08,point.z);
          const ref=wildRefs.current.find(item=>item.group===entity.group);
          if(ref){ref.level=entity.level;ref.alpha=entity.alpha;ref.shiny=entity.shiny;}
          entity.group.visible=true;entity.marker.visible=true;entity.available=true;
        }
        const conditions=getAvailableEncounters(activeRegion,worldClockRef.current,weatherRef.current);
        const available=!capturedWildRef.current.has(entity.group)&&Number(entity.group.userData.defeatedUntil??0)===0;
        entity.available=available;
        entity.group.visible=available;entity.marker.visible=available;
        if(!available)return;
        if(elapsed>=entity.nextWander){
          const radius=entity.name==='Wailmer'?2:entity.behaviour==='curious'?1.4:entity.behaviour==='burrow'?2.2:entity.behaviour==='forage'?3.2:entity.behaviour==='patrol'?5.5:8;
          const interval=entity.behaviour==='burrow'?5+Math.random()*4:entity.behaviour==='forage'?3.5+Math.random()*3:2.5+Math.random()*3.5;
          entity.target.set(entity.name==='Wailmer'?waterX+(Math.random()-.5)*radius*2:THREE.MathUtils.clamp(entity.group.position.x+(Math.random()-.5)*radius*2,-27,27),0,entity.name==='Wailmer'?waterZ+(Math.random()-.5)*radius*2:THREE.MathUtils.clamp(entity.group.position.z+(Math.random()-.5)*radius*2,-40,20));
          entity.nextWander=elapsed+interval;
        }
        const playerDistance=entity.group.position.distanceTo(player.position);
        // Wild creatures react to the explorer rather than wandering like floating props.
        if(playerDistance<5.2&&(entity.behaviour==='forage'||entity.behaviour==='burrow'||entity.behaviour==='flock')){
          const away=entity.group.position.clone().sub(player.position);away.y=0;
          if(away.lengthSq()>.01){away.normalize();entity.target.copy(entity.group.position).addScaledVector(away,entity.behaviour==='burrow'?4.5:6.5);entity.nextWander=elapsed+(entity.behaviour==='burrow'?4:2.2);}
        }else if(entity.behaviour==='curious'&&playerDistance>5.5&&playerDistance<13&&elapsed+dt>entity.nextWander){
          entity.target.copy(player.position);entity.nextWander=elapsed+2.8;
        }
        const direction=entity.target.clone().sub(entity.group.position);direction.y=0;
        const moving=direction.length()>.2;
        if(moving){direction.normalize();const alertBoost=playerDistance<5.2&&(entity.behaviour==='forage'||entity.behaviour==='burrow'||entity.behaviour==='flock')?2.25:1;entity.group.position.addScaledVector(direction,dt*entity.speed*alertBoost);entity.group.rotation.y=THREE.MathUtils.damp(entity.group.rotation.y,Math.atan2(direction.x,direction.z),7,dt);}
        const entityGround=terrainHeightAt(entity.group.position.x,entity.group.position.z);
        // Keep the creature's root level and stable. Locomotion belongs in the
        // articulated limbs, not whole-body bobbing or side-to-side roll.
        entity.group.position.y=entityGround;
        entity.group.rotation.z=THREE.MathUtils.damp(entity.group.rotation.z,0,8,dt);
        const creatureMotion=entity.group.userData.motion as {tails:THREE.Object3D[];wings:THREE.Object3D[];fins:THREE.Object3D[];heads:THREE.Object3D[];mandibles:THREE.Object3D[];limbs:THREE.Object3D[]}|undefined;
        updateCreatureAssetAnimation(entity.group,moving,dt);
        if(creatureMotion){const pace=moving?1:.42;creatureMotion.tails.forEach((part,i)=>{part.rotation.x=THREE.MathUtils.damp(part.rotation.x,Math.sin(elapsed*(moving?5.4:1.7)+entity.phase+i)*(.13*pace),5,dt);part.rotation.z=THREE.MathUtils.damp(part.rotation.z,Math.sin(elapsed*1.3+entity.phase)*.045,4,dt);});creatureMotion.wings.forEach((part,i)=>{const side=i%2===0?1:-1;part.rotation.x=THREE.MathUtils.damp(part.rotation.x,Math.sin(elapsed*(moving?7.2:1.25)+entity.phase)*(.09*pace),4,dt);part.rotation.z=THREE.MathUtils.damp(part.rotation.z,side*-.16+Math.sin(elapsed*1.1+entity.phase)*.035,4,dt);});creatureMotion.fins.forEach((part,i)=>{part.rotation.z=THREE.MathUtils.damp(part.rotation.z,Math.sin(elapsed*2.8+entity.phase+i)*.12+(i===0?-.3:.3),5,dt);});creatureMotion.heads.forEach(part=>{part.rotation.x=THREE.MathUtils.damp(part.rotation.x,Math.sin(elapsed*1.55+entity.phase)*.035+(moving?-.025:0),4,dt);part.rotation.y=THREE.MathUtils.damp(part.rotation.y,Math.sin(elapsed*.72+entity.phase)*.045,3,dt);});creatureMotion.mandibles.forEach((part,i)=>{part.rotation.y=THREE.MathUtils.damp(part.rotation.y,Math.sin(elapsed*1.7+entity.phase+i*.7)*.025,3,dt);});creatureMotion.limbs.forEach((part)=>{const phase=elapsed*(moving?7.1:1.25)+entity.phase+Number(part.userData.gaitPhase??0);const swing=moving?Math.sin(phase)*.48:Math.sin(phase)*.012;part.rotation.x=THREE.MathUtils.damp(part.rotation.x,swing,9,dt);});}
        entity.group.scale.y=THREE.MathUtils.damp(entity.group.scale.y,entity.group.userData.baseScaleY??1,8,dt);
        entity.marker.position.x=entity.group.position.x;entity.marker.position.y=entityGround+.08;entity.marker.position.z=entity.group.position.z;
        if(entity.name==='Wattlekit'){wanderElapsed+=dt;legs.forEach((leg,i)=>{const side=leg.position.x<0?0:Math.PI;const front=leg.position.z>0?0:Math.PI;const phase=elapsed*(moving?7.1:1.15)+entity.phase+(side===front?0:Math.PI);leg.rotation.x=THREE.MathUtils.damp(leg.rotation.x,moving?Math.sin(phase)*.38:Math.sin(phase)*.012,9,dt);});head.rotation.x=Math.sin(elapsed*1.7)*.012;head.rotation.y=Math.sin(elapsed*.8)*.015;tail.rotation.x=Math.sin(elapsed*2.1)*.07;body.scale.y=.88+Math.sin(elapsed*2.4)*.018;beacon.position.x=entity.group.position.x;beacon.position.y=entityGround+3.05;beacon.position.z=entity.group.position.z;beaconTop.position.x=entity.group.position.x;beaconTop.position.y=entityGround+4.55;beaconTop.position.z=entity.group.position.z;}
      });
      proximityElapsed+=dt;if(proximityElapsed>.2){proximityElapsed=0;let nearest:{name:string;distance:number}|null=null;for(const entity of wildEntities){if(!entity.group.visible)continue;const distance=player.position.distanceTo(entity.group.position);if(distance<4.8&&(!nearest||distance<nearest.distance))nearest={name:entity.name,distance};}setNearbySpecies(nearest?.name??'');}
      // Camera is deliberately aimed at the first creature on the opening view.
      const horizontal=Math.cos(cameraPitch)*cameraDistance;
      const offset=new THREE.Vector3(-Math.sin(cameraYaw)*horizontal,Math.sin(cameraPitch)*cameraDistance,Math.cos(cameraYaw)*horizontal);
      const cameraClimbBlend=climbState?1:0;
      const desiredPitch=THREE.MathUtils.lerp(cameraPitch,.78,cameraClimbBlend);
      const desiredDistance=THREE.MathUtils.lerp(cameraDistance,Math.max(cameraDistance,10.2),cameraClimbBlend);
      const cameraHorizontal=Math.cos(desiredPitch)*desiredDistance;
      const climbOffset=new THREE.Vector3(-Math.sin(cameraYaw)*cameraHorizontal,Math.sin(desiredPitch)*desiredDistance,Math.cos(cameraYaw)*cameraHorizontal);
      camera.position.lerp(player.position.clone().add(climbOffset),1-Math.exp(-dt*(climbState?3.8:6.2)));
      const lookAhead=new THREE.Vector3(Math.sin(cameraYaw)*1.65,1.62+player.position.y+(climbState?.55:0),-Math.cos(cameraYaw)*1.65);
      cameraLookTarget.copy(player.position).add(lookAhead);
      cameraLook.lerp(cameraLookTarget,1-Math.exp(-dt*8.5));
      camera.lookAt(cameraLook);
      composer.render();
    };
    animate();
    const resize=()=>{camera.aspect=host.clientWidth/host.clientHeight;camera.updateProjectionMatrix();renderer.setSize(host.clientWidth,host.clientHeight);composer.setSize(host.clientWidth,host.clientHeight);ssaoPass.enabled=host.clientWidth>760;};
    window.addEventListener('resize',resize);
    return()=>{
      active=false;window.removeEventListener('resize',resize);window.removeEventListener('keydown',keyDown);window.removeEventListener('keyup',keyUp);
      renderer.domElement.removeEventListener('pointerdown',pointerDown);renderer.domElement.removeEventListener('pointermove',pointerMove);
      renderer.domElement.removeEventListener('pointerup',pointerUp);renderer.domElement.removeEventListener('pointercancel',pointerUp);renderer.domElement.removeEventListener('lostpointercapture',pointerUp);renderer.domElement.removeEventListener('wheel',wheelZoom);
      wildRefs.current=[];composer.dispose();renderer.dispose();if(host.contains(renderer.domElement))host.removeChild(renderer.domElement);
    };
  },[activeRegion]);

  const moveStick=(e:ReactPointerEvent<HTMLDivElement>)=>{
    e.preventDefault();
    const rect=e.currentTarget.getBoundingClientRect(),cx=rect.left+rect.width/2,cy=rect.top+rect.height/2;
    const dx=e.clientX-cx,dy=e.clientY-cy,limit=rect.width*.34,dist=Math.hypot(dx,dy),scale=dist>limit?limit/dist:1;
    const x=dx*scale/limit,y=dy*scale/limit;
    setStick({x,y});controls.current.x=x;controls.current.y=-y;
  };
  const resetStick=()=>{setStick({x:0,y:0});controls.current.x=0;controls.current.y=0;};
  const jump=()=>{controls.current.jump=true;};
  const consumeBall=(ball:CaptureBall)=>{setBallInventory(current=>({...current,[ball]:Math.max(0,current[ball]-1)}));if(ball==='Poke Ball')setCapsules(value=>Math.max(0,value-1));};
  const interact=()=>{if(!nearbySpecies){setMessage('Move closer to a wild Pokémon to observe it.');return;}setMessage(nearbySpecies+' is watching you curiously. Tap CAPTURE to use your selected ball, or BATTLE to weaken it first.');};
  const startBattle=()=>{if(!nearbySpecies){setMessage('Move closer to a wild Pokémon before starting a battle.');return;}if(activeMember.hp<=0){setMessage('Your active Pokémon is exhausted. Switch to a healthy party member or heal it.');return;}const encounter=wildRefs.current.find(entity=>entity.name===nearbySpecies);if(!encounter)return;setBattleTarget(encounter.name);setBattleLevel(encounter.level);setBattleRarity(encounter.rarity);setBattleAlpha(encounter.alpha);setBattleRewardXp((encounter.level*8)+(encounter.rarity==='Rare'?20:0)+(encounter.alpha?45:0));setBattleOpen(true);setMessage((encounter.alpha?'An ALPHA ':'A wild ')+encounter.name+' (Lv. '+encounter.level+') is ready to battle!');};
  const throwCapsule=()=>{if(!nearbySpecies){setMessage('You are too far away. Get closer to a wild Pokémon.');return;}if((ballInventory[selectedBall]??0)<=0){setMessage('You are out of '+selectedBall+'s. Choose another ball in your satchel.');return;}const target=nearbySpecies;const encounter=wildRefs.current.find(entity=>entity.name===target);const caught={...createPartyMember(target,encounter?.level??3),shiny:encounter?.shiny??false};const effectiveBall=selectedBall==='Dusk Ball'&&gameHour>=6&&gameHour<18?'Poke Ball':selectedBall;const chance=calculateCaptureChance(target,caught.maxHp,caught.maxHp,effectiveBall,'none',encounter?.alpha??false);consumeBall(selectedBall);if(Math.random()<chance){if(encounter)capturedWildRef.current.add(encounter.group);setTeam(current=>current.includes(target)?current:[...current,target]);setCollection(current=>[...current,caught]);setParty(current=>current.length>=6?current:[...current,caught]);setNearbySpecies('');setMessage('Capture successful! '+(caught.shiny?'Shiny ':'')+target+(party.length>=6?' has been sent to your Pasture.':' has joined your party.'));}else setMessage('The capsule shook, then opened! '+target+' escaped. Try again while you are close.');};
  const moveToStorage=(index:number)=>{if(party.length<=1){setMessage('Keep at least one Pokémon in your active party.');return;}const member=party[index];setParty(current=>current.filter((_,i)=>i!==index));setActivePartyIndex(current=>index===current?Math.max(0,index-1):index<current?current-1:current);setCollection(current=>current.map(item=>item.id===member.id?member:item));setMessage(member.name+' was sent to the Pasture.');};
  const addFromStorage=(member:PartyMember)=>{if(party.length>=6){setMessage('Your party is full. Send a Pokémon to the Pasture first.');return;}setParty(current=>[...current,member]);setCollection(current=>current.map(item=>item.id===member.id?member:item));setMessage(member.name+' joined your active party.');};
  const activePercent=Math.max(0,Math.min(100,activeMember.hp/activeMember.maxHp*100));
  return <main className="game-shell">
    <div className="scene" ref={mount}/>
    <header className="topbar">
      <div className="brand"><span className="brand-mark">✦</span><div><strong>AUSTRALIAN LEGENDS</strong><small>{activeRegion.toUpperCase()} · EXPEDITION</small></div></div>
      <div className="topbar-right"><div className="region"><span className="live-dot"/> {activeRegion.toUpperCase()} <span>{gameHour>=6&&gameHour<18?'☀':'☾'} {String(gameHour).padStart(2,'0')}:00 · {weather.toUpperCase()}</span></div></div>
    </header>
    <section className="field-objective"><span className="objective-mark">✦</span><div><small>FIELD TASK</small><strong>Explore the {activeRegion}</strong></div><span className="objective-count">{team.length}/{FIELD_SPECIES.length}</span></section>
    <button className="active-pokemon-chip" onClick={()=>{setCollectionTab('party');setPanel('party');}} aria-label="Open active Pokémon">
      <span className="active-mon-mark">✦</span><span className="active-mon-copy"><strong>{activeMember.name} <small>Lv. {activeMember.level}</small></strong><i><b style={{width:activePercent+'%'}}/></i></span><span className="active-mon-hp">{activeMember.hp}/{activeMember.maxHp}</span>
    </button>
    {nearbySpecies&&(()=>{const encounter=wildRefs.current.find(entity=>entity.name===nearbySpecies);return <div className={'creature-tag'+(encounter?.alpha?' alpha-tag':'')}><span className="tag-dot"/>{encounter?.shiny?'SHINY ':''}{encounter?.alpha?'ALPHA ':''}{nearbySpecies.toUpperCase()} <small>LV {encounter?.level??'?'}</small><small> · {encounter?.rarity?.toUpperCase()??'WILD'}</small></div>;})()}
    <div className="mobile-controls">
      <div className="stick-base" onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);moveStick(e);}} onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))moveStick(e);}} onPointerUp={e=>{e.preventDefault();resetStick();}} onPointerCancel={resetStick} onLostPointerCapture={resetStick} aria-label="Movement joystick" role="application"><div className="stick-knob" style={{transform:`translate(${stick.x*37}px,${stick.y*37}px)`}}/></div>
      <div className="right-controls">{nearbyClimb&&<button className="control-button climb-control" onPointerDown={e=>{e.preventDefault();controls.current.climb=true;}}><span className="jump-symbol">↗</span><span>CLIMB</span></button>}<button className={sprinting?'control-button active':'control-button'} onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);controls.current.sprint=true;setSprinting(true);}} onPointerUp={()=>{controls.current.sprint=false;setSprinting(false);}} onPointerCancel={()=>{controls.current.sprint=false;setSprinting(false);}} onLostPointerCapture={()=>{controls.current.sprint=false;setSprinting(false);}}><Zap size={19}/><span>SPRINT</span></button><button className="control-button" onPointerDown={e=>{e.preventDefault();jump();}} onPointerCancel={()=>{controls.current.jump=false;}}><span className="jump-symbol">↑</span><span>JUMP</span></button></div>
    </div>
    <div className="field-message" role="status"><span>✦</span>{message}</div>
    {nearbySpecies&&<div className="encounter-actions"><button className="field-action observe" onClick={interact}><Heart size={17}/><span>OBSERVE</span></button><button className="field-action battle" onClick={startBattle} disabled={partnerHp<=0}>BATTLE</button><button className="field-action capture" onClick={throwCapsule} disabled={(ballInventory[selectedBall]??0)===0}>CAPTURE <small>{ballInventory[selectedBall]??0}</small></button></div>}
    <nav className="nav" aria-label="Field menu">
      <button onClick={()=>setPanel(panel==='dex'?null:'dex')}><BookOpen/><span>DEX</span></button>
      <button onClick={()=>setPanel(panel==='bag'?null:'bag')}><Backpack/><span>BAG</span></button>
      <button onClick={()=>setPanel(panel==='map'?null:'map')}><Compass/><span>MAP</span></button>
      <button onClick={()=>{setCollectionTab('party');setPanel(panel==='party'?null:'party');}}><Users/><span>POKÉMON</span></button>
    </nav>
    {battleOpen&&<BattleOverlay party={party} activeIndex={activePartyIndex} enemyName={battleTarget||'Wattlekit'} enemyLevel={battleLevel} enemyAlpha={battleAlpha} enemyRarity={battleRarity} enemyShiny={wildRefs.current.find(entity=>entity.name===battleTarget)?.shiny??false} weather={weather} capsules={ballInventory[selectedBall]??0} captureBall={selectedBall} xpReward={battleRewardXp} onCapture={(enemyHp,status)=>{if((ballInventory[selectedBall]??0)<=0||!battleTarget)return false;const effectiveBall=selectedBall==='Dusk Ball'&&gameHour>=6&&gameHour<18?'Poke Ball':selectedBall;consumeBall(selectedBall);const chance=calculateCaptureChance(battleTarget,enemyHp,100,effectiveBall,status,battleAlpha);return Math.random()<chance;}} onClose={(result,updatedParty,xpEarned,updatedActiveIndex)=>{setBattleOpen(false);setActivePartyIndex(updatedActiveIndex);let finalParty=updatedParty;let capturedFromBattle:PartyMember|null=null;if(result==='capture'){const capturedWild=wildRefs.current.find(entity=>entity.name===battleTarget);if(capturedWild)capturedWildRef.current.add(capturedWild.group);setTeam(current=>current.includes(battleTarget)?current:[...current,battleTarget]);capturedFromBattle={...createPartyMember(battleTarget,battleLevel),shiny:wildRefs.current.find(entity=>entity.name===battleTarget)?.shiny??false};if(finalParty.length<6)finalParty=[...finalParty,capturedFromBattle];}const evolvedNames=finalParty.filter((member,index)=>party[index]&&party[index].name!==member.name).map(member=>member.name);if(evolvedNames.length)setTeam(current=>[...new Set([...current,...evolvedNames])]);setParty(finalParty);setCollection(current=>{let next=[...current];for(let index=0;index<finalParty.length;index++){const updated=finalParty[index],previous=party[index];if(previous&&previous.id===updated.id&&previous.name!==updated.name)next=next.filter(member=>member.id!==previous.id);const found=next.findIndex(member=>member.id===updated.id);if(found>=0)next[found]=updated;else next.push(updated);}if(capturedFromBattle&&finalParty.length>=6)next.push(capturedFromBattle);return next;});const active=finalParty[updatedActiveIndex]??finalParty[0];if(result==='capture')setMessage('Capture successful! '+(capturedFromBattle?.shiny?'Shiny ':'')+battleTarget+(finalParty.length>=6?' was added to your collection.':' joined your party.')+(xpEarned?' Your active Pokémon earned '+xpEarned+' XP.':''));else if(result==='win'){const defeated=wildRefs.current.find(entity=>entity.name===battleTarget);if(defeated){defeated.group.userData.defeatedUntil=performance.now()+7000;defeated.group.visible=false;defeated.marker.visible=false;}const previousName=party[updatedActiveIndex]?.name??active.name;setMessage('Victory! '+active.name+' earned '+xpEarned+' XP.'+(previousName!==active.name?' It evolved into '+active.name+'!':active.level>(party[updatedActiveIndex]?.level??active.level)?' It grew to Lv. '+active.level+'!':''));}else if(result==='lost')setMessage('Your whole party is exhausted. Use healing herbs from your satchel.');else setMessage('You left the battle and returned to the field.');}}/>}
    {panel&&<div className={`panel field-panel${panel==='party'?' party-panel':''}`}>
      <button className="close" onClick={()=>setPanel(null)}><X/></button>
      <small>FIELD COMPANION</small>
      <h2>{panel==='dex'?'Pokédex':panel==='bag'?'Satchel':panel==='party'?'Pokémon': 'Region map'}</h2>
      {panel==='dex'?<><p className="dex-summary">{team.length} discovered · {FIELD_SPECIES.length} regional entries</p><div className="dex-list">{FIELD_SPECIES.map(species=>{const owned=team.includes(species.name);return <article className={'dex-entry'+(owned?' owned':'')} key={species.name}><div className="dex-entry-icon">{owned?'✓':species.status==='prototype'?'✦':'?'}</div><div className="dex-entry-copy"><strong>{owned?species.name:'???'}</strong><span>{owned?species.type:species.status==='prototype'?'Prototype species':'Undiscovered species'}</span><small>{species.habitat} · {species.region}</small></div><em>{owned?'CAUGHT':species.status==='prototype'?'PROTOTYPE':'UNKNOWN'}</em></article>;})}</div></>:panel==='bag'?<div className="bag-content">
          <div className="bag-tabs">{(['Recovery','Capture','Key Items'] as BagCategory[]).map(category=><button key={category} className={bagCategory===category?'selected':''} onClick={()=>{setBagCategory(category);setPendingItem(null);}}>{category}</button>)}</div>
          {bagCategory==='Recovery'&&<>{pendingItem?<div className="item-target-picker"><div className="item-target-heading"><div><strong>USE {pendingItem.toUpperCase()}</strong><small>Choose a Pokémon in your party</small></div><button onClick={()=>setPendingItem(null)}>CANCEL</button></div>{party.map((member,index)=>{const canUse=pendingItem==='Healing Herb'||pendingItem==='Oran Berry'?member.hp>0&&member.hp<member.maxHp:pendingItem==='Revive'?member.hp<=0:pendingItem==='Antidote'?member.status==='poison':member.status==='sleep';const percent=Math.max(0,Math.min(100,member.hp/member.maxHp*100));return <button key={member.id??member.name+index} className="item-target-row" disabled={!canUse} onClick={()=>{let updated=member;let result='';if(pendingItem==='Healing Herb'){const heal=Math.min(45,member.maxHp-member.hp);updated={...member,hp:member.hp+heal};setHealingHerbs(value=>Math.max(0,value-1));result=member.name+' recovered '+heal+' HP.';}else if(pendingItem==='Oran Berry'){const heal=Math.min(20,member.maxHp-member.hp);updated={...member,hp:member.hp+heal};setBerries(value=>Math.max(0,value-1));result=member.name+' recovered '+heal+' HP.';}else if(pendingItem==='Revive'){updated={...member,hp:Math.max(1,Math.floor(member.maxHp/2))};setRevives(value=>Math.max(0,value-1));result=member.name+' was revived with '+updated.hp+' HP.';}else if(pendingItem==='Antidote'){updated={...member,status:'none'};setAntidotes(value=>Math.max(0,value-1));result=member.name+' was cured of poison.';}else{updated={...member,status:'none'};setAwakenings(value=>Math.max(0,value-1));result=member.name+' woke up.';}setParty(current=>current.map((entry,i)=>i===index?updated:entry));setCollection(current=>current.map(entry=>entry.id===updated.id?updated:entry));setPendingItem(null);setMessage(result);}}><span className="item-target-art">{pokemonArtwork(member.name)?<img src={pokemonArtwork(member.name)!} alt=""/>:'✦'}</span><span className="item-target-info"><strong>{member.name} · Lv. {member.level}</strong><small>{member.hp}/{member.maxHp} HP · {member.status&&member.status!=='none'?member.status.toUpperCase():'No status'}</small><b><i style={{width:percent+'%'}}/></b></span><span className="item-target-action">{canUse?'SELECT':'—'}</span></button>;})}</div>:<div className="item-list">
            <div className="bag-category-heading">RECOVERY ITEMS <small>Choose an item, then choose its Pokémon</small></div>
            <button className="item-row" disabled={healingHerbs<=0} onClick={()=>setPendingItem('Healing Herb')}><span className="item-icon">✚</span><span><strong>Healing Herb</strong><small>Restores up to 45 HP.</small></span><b>{healingHerbs}</b></button>
            <button className="item-row" disabled={berries<=0} onClick={()=>setPendingItem('Oran Berry')}><span className="item-icon">●</span><span><strong>Oran Berry</strong><small>Restores up to 20 HP.</small></span><b>{berries}</b></button>
            <button className="item-row" disabled={revives<=0} onClick={()=>setPendingItem('Revive')}><span className="item-icon">✦</span><span><strong>Revive</strong><small>Restores a fainted Pokémon to half HP.</small></span><b>{revives}</b></button>
            <button className="item-row" disabled={antidotes<=0} onClick={()=>setPendingItem('Antidote')}><span className="item-icon">◇</span><span><strong>Antidote</strong><small>Cures poison.</small></span><b>{antidotes}</b></button>
            <button className="item-row" disabled={awakenings<=0} onClick={()=>setPendingItem('Awakening')}><span className="item-icon">☼</span><span><strong>Awakening</strong><small>Wakes a sleeping Pokémon.</small></span><b>{awakenings}</b></button>
          </div>}</>}
          {bagCategory==='Capture'&&<div className="item-list"><div className="bag-category-heading">CAPTURE EQUIPMENT <small>Select the ball used in the field and battle</small></div>{CAPTURE_BALLS.map(ball=><button key={ball} className={'ball-choice'+(selectedBall===ball?' selected':'')} disabled={ballInventory[ball]===0} onClick={()=>{setSelectedBall(ball);setMessage(ball+' selected for your next capture.');}}><span>{ball}</span><strong>{ballInventory[ball]}</strong>{ball==='Dusk Ball'&&<small>{gameHour>=6&&gameHour<18?'Night bonus only':'Night bonus active'}</small>}</button>)}</div>}
          {bagCategory==='Key Items'&&<div className="item-list"><div className="bag-category-heading">FIELD INFORMATION <small>Non-consumable expedition information</small></div><div className="bag-row"><span>Game time</span><strong>{String(gameHour).padStart(2,'0')}:00 · {gameHour>=6&&gameHour<18?'Day':'Night'}</strong></div><div className="bag-row"><span>Weather</span><strong>{weather}</strong></div><div className="bag-row"><span>Stamina</span><strong>{stamina}/100</strong></div></div>}
        </div>:panel==='party'?<div className="collection-view">
        <div className="collection-tabs"><button className={collectionTab==='party'?'selected':''} onClick={()=>{setCollectionTab('party');setSelectedPartyIndex(null);}}>ACTIVE PARTY <b>{party.length}/6</b></button><button className={collectionTab==='storage'?'selected':''} onClick={()=>{setCollectionTab('storage');setSelectedPartyIndex(null);}}>PASTURE <b>{Math.max(0,collection.length-party.length)}</b></button></div>
        {collectionTab==='party'?(selectedPartyIndex!==null&&party[selectedPartyIndex]?(()=>{const member=party[selectedPartyIndex];const species=SPECIES_DATA[member.name];const fieldInfo=FIELD_SPECIES.find(entry=>entry.name===member.name);const artwork=pokemonArtwork(member.name);const hpPercent=Math.max(0,Math.min(100,member.hp/member.maxHp*100));const calculatedStats=calculateStats(member);const strongestMove=member.moves.map(name=>MOVE_DATA[name]).filter(Boolean).sort((a,b)=>b.power-a.power)[0];return <div className="pokemon-detail">
          <div className="pokemon-detail-toolbar"><button className="detail-back" onClick={()=>setSelectedPartyIndex(null)}>‹ BACK TO PARTY</button><span>{selectedPartyIndex===activePartyIndex?'ACTIVE PARTNER':'PARTY MEMBER'}</span></div>
          <section className="pokemon-detail-hero">
            <div className="pokemon-detail-art">{artwork?<img src={artwork} alt={member.name}/>:<span>✦</span>}</div>
            <div className="pokemon-detail-heading"><small>POKÉMON PROFILE</small><h3>{member.name}</h3><div className="detail-type-list">{(species?.types??['Original']).map(type=><span key={type} className={'type-pill type-'+type.toLowerCase()}>{type}</span>)}</div><strong>Lv. {member.level}</strong></div>
          </section>
          <section className="detail-section"><h4>STATUS</h4>
            <div className="detail-status-row"><span>HP</span><b className="detail-meter hp"><i style={{width:hpPercent+'%'}}/></b><strong>{member.hp} / {member.maxHp}</strong></div>
            <div className="detail-status-row"><span>EXP</span><b className="detail-meter exp"><i style={{width:experienceProgress(member).progress+'%'}}/></b><strong>{member.xp} / {experienceProgress(member).totalForLevel}</strong></div>
            <div className="detail-stat-grid"><div><small>HP</small><strong>{calculatedStats.hp}</strong></div><div><small>ATTACK</small><strong>{calculatedStats.attack}</strong></div><div><small>DEFENCE</small><strong>{calculatedStats.defense}</strong></div><div><small>SP. ATK</small><strong>{calculatedStats.specialAttack}</strong></div><div><small>SP. DEF</small><strong>{calculatedStats.specialDefense}</strong></div><div><small>SPEED</small><strong>{calculatedStats.speed}</strong></div></div>
            <div className="detail-info-grid"><div><small>NATURE</small><strong>{member.nature??'Hardy'}</strong></div><div><small>IV TOTAL</small><strong>{Object.values(member.ivs??{}).reduce((sum,value)=>sum+value,0)} / 186</strong></div><div><small>EV TOTAL</small><strong>{Object.values(member.evs??{}).reduce((sum,value)=>sum+value,0)} / 510</strong></div><div><small>EXP TO NEXT LEVEL</small><strong>{experienceProgress(member).remaining}</strong></div></div>
          </section>
          <section className="detail-section"><h4>ABILITY</h4><div className="detail-ability"><strong>{member.ability}</strong><p>{member.ability==='Intimidate'?'Lowers the opposing Pokémon’s Attack when entering battle.':member.ability==='Moxie'?'Gains strength after knocking out an opponent.':member.ability==='Levitate'?'Avoids Ground-type attacks.':member.ability==='Hyper Cutter'?'Protects its Attack from being lowered.':member.ability==='Sand Veil'?'Uses sand to help avoid incoming attacks.':member.ability==='Water Absorb'?'Absorbs Water-type attacks.':member.ability==='Scrappy'?'Can hit Ghost-type opponents with Normal and Fighting moves.':member.ability==='Early Bird'?'Wakes from sleep more quickly.':member.ability==='Inner Focus'?'Prevents flinching.':member.ability==='Arena Trap'?'Prevents nearby opponents from escaping.':member.ability==='Sheer Force'?'Boosts certain attacks that have additional effects.':member.ability==='Bushrunner'?'A native field ability that helps Wattlekit move through scrub.':member.ability==='Dust Veil'?'Uses swirling dust to reduce the impact of incoming attacks.':'This Pokémon’s natural ability.'}</p></div></section>
          <section className="detail-section"><h4>MOVES</h4><div className="detail-move-list">{member.moves.map(name=>{const move=MOVE_DATA[name];return <article className="detail-move" key={name}><div><strong>{name}</strong><small>{move?.category??'Battle move'} · {move?.type??'Original'}</small></div><b>{move?.power?move.power+' PWR':'STATUS'}</b><p>{move?.description??'A special move used by this Pokémon.'}</p></article>;})}</div>{strongestMove&&<small className="detail-strongest">STRONGEST EQUIPPED MOVE · {strongestMove.name} ({strongestMove.power} power)</small>}</section>
          <section className="detail-section"><h4>POKÉDEX INFORMATION</h4><div className="detail-info-grid"><div><small>HEIGHT</small><strong>{species?.height?species.height.toFixed(1)+' m':'—'}</strong></div><div><small>HABITAT</small><strong>{species?.habitat??fieldInfo?.habitat??'Unknown habitat'}</strong></div><div><small>REGION</small><strong>{fieldInfo?.region??'Red Centre'}</strong></div><div><small>TYPE</small><strong>{(species?.types??['Original']).join(' / ')}</strong></div><div><small>KNOWN ABILITIES</small><strong>{species?.abilities.join(' · ')??member.ability}</strong></div></div>{species?.evolution&&<p className="detail-evolution">EVOLVES INTO <strong>{species.evolution.name}</strong> AT LEVEL {species.evolution.level}</p>}</section>
          <div className="detail-actions"><button className="detail-active-button" disabled={selectedPartyIndex===activePartyIndex||member.hp<=0} onClick={()=>{setActivePartyIndex(selectedPartyIndex);setMessage(member.name+' is now your active Pokémon.');setSelectedPartyIndex(null);}}>{selectedPartyIndex===activePartyIndex?'CURRENTLY ACTIVE':member.hp<=0?'FAINTED':'MAKE ACTIVE POKÉMON'}</button><button className="detail-storage-button" disabled={party.length<=1} onClick={()=>{moveToStorage(selectedPartyIndex);setSelectedPartyIndex(null);}}>SEND TO PASTURE</button></div>
        </div>;})():<div className="party-grid">{party.map((member,index)=>{const hpPercent=Math.max(0,Math.min(100,member.hp/member.maxHp*100));const artwork=pokemonArtwork(member.name);return <article className={'party-slot'+(index===activePartyIndex?' active':'')} key={member.name+index}>
          <button className="party-slot-select" onClick={()=>setSelectedPartyIndex(index)} aria-label={'View '+member.name+' details, level '+member.level}>
            <div className="party-artwork">{artwork?<img src={artwork} alt={member.name} loading="lazy"/>:<span className="original-art-mark">✦</span>}</div>
            <div className="party-slot-info">
              <div className="party-name-line"><strong>{member.name}</strong><span className="party-level">Lv. {member.level}</span></div>
              <div className="party-hp-line"><span>HP</span><b className={hpPercent<=25?'critical':hpPercent<=50?'warning':''}><i style={{width:hpPercent+'%'}}/></b><small>{member.hp}/{member.maxHp}</small></div>
              <div className="party-xp-line"><span>EXP</span><b><i style={{width:experienceProgress(member).progress+'%'}}/></b><small>{member.xp}/{experienceProgress(member).totalForLevel}</small></div>
              <small className="party-type">{SPECIES_DATA[member.name]?.types.join(' / ')??'Original'}</small>
            </div>
            <span className="party-active-label">{index===activePartyIndex?'ACTIVE':'SELECT'}</span>
          </button>
          {party.length>1&&<button className="party-storage-action" onClick={()=>moveToStorage(index)}>SEND TO PASTURE</button>}
        </article>;})}</div>):<div className="collection-list">{collection.filter(member=>!party.some(active=>active.id===member.id)).map(member=><article className="collection-card stored" key={member.id??member.name}><div className="collection-select"><span className="collection-mon-icon">{pokemonArtwork(member.name)?<img src={pokemonArtwork(member.name)!} alt="" loading="lazy"/>:member.name.slice(0,1)}</span><span className="collection-details"><strong>{member.name}</strong><small>Lv. {member.level} · {SPECIES_DATA[member.name]?.types.join(' / ')??'Original'}</small><small>{member.hp}/{member.maxHp} HP · {member.ability}</small><small className="known-moves">{member.moves.join(' · ')}</small></span></div><button className="storage-action add" disabled={party.length>=6} onClick={()=>addFromStorage(member)}>{party.length>=6?'PARTY FULL':'ADD TO PARTY'}</button></article>)}
        </div>}
      </div>:<div className="map-content"><strong>AUSTRALIAN FIELD MAP</strong><p>Current location: <b>{activeRegion}</b>. Your party, Pokédex, satchel and progress travel with you.</p><div className="region-destination"><div><span className="region-map-mark">✦</span><span><b>Red Centre</b><small>Red-earth ranges · Waterhole · Eucalypt woodland</small></span></div><button className={activeRegion==="Red Centre"?"current":""} disabled={activeRegion==="Red Centre"} onClick={()=>{setActiveRegion("Red Centre");setPanel(null);setNearbySpecies("");setMessage("Returned to the Red Centre. Your expedition continues.");}}>{activeRegion==="Red Centre"?"CURRENT":"TRAVEL"}</button></div><div className="region-destination"><div><span className="region-map-mark tropical-mark">✿</span><span><b>Tropical North</b><small>Rainforest creek · Dense canopy · Fern gullies</small></span></div><button className={activeRegion==="Tropical North"?"current":""} disabled={activeRegion==="Tropical North"} onClick={()=>{setActiveRegion("Tropical North");setPanel(null);setNearbySpecies("");setMessage("Arrived in the Tropical North. Explore the rainforest and creek.");}}>{activeRegion==="Tropical North"?"CURRENT":"TRAVEL"}</button></div><div className="region-destination locked"><div><span className="region-map-mark">⌁</span><span><b>Other regions</b><small>Outback · East Coast · Southern Australia · Great Barrier Reef · Tasmania</small></span></div><button disabled>COMING SOON</button></div><strong>REGIONAL FIELD GUIDE</strong><p>Wild Pokémon vary by region, habitat, time and weather. Tropical North encounters include Psyduck, Croagunk, Pelipper, Tropius and Wailmer.</p></div>}
    </div>}
  </main>;
}
