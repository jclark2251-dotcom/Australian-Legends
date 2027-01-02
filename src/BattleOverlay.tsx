import { useEffect, useMemo, useRef, useState } from 'react';
import { Shield, Swords, Wind, X, Zap } from 'lucide-react';
import { MOVE_DATA, SPECIES_DATA, createPartyMember, evolveMember, getMovesForLevel, ensureIndividualData, calculateStats, awardEffortValues, type PartyMember, type MoveData, type StatusCondition, type CaptureBall, typeMultiplier } from './data/pokemon';
type Result='win'|'lost'|'run'|'capture';
type Props={party:PartyMember[];activeIndex:number;enemyName:string;enemyLevel:number;enemyAlpha:boolean;enemyRarity:string;enemyShiny:boolean;capsules:number;captureBall:CaptureBall;xpReward:number;onCapture:(enemyHp:number,status:StatusCondition)=>boolean;onClose:(result:Result,party:PartyMember[],xp:number,activeIndex:number)=>void};
const icon=(type:string)=>type==='Fire'?<Zap size={17}/>:type==='Ground'?<Wind size={17}/>:type==='Status'?<Shield size={17}/>:<Swords size={17}/>;
export default function BattleOverlay({party:initialParty,activeIndex:initialIndex,enemyName,enemyLevel,enemyAlpha,enemyRarity,enemyShiny,capsules,captureBall,xpReward,onCapture,onClose}:Props){
 const [party,setParty]=useState<PartyMember[]>(()=>initialParty.map(ensureIndividualData));
 const [activeIndex,setActiveIndex]=useState(initialIndex);
 const [enemyHp,setEnemyHp]=useState(100);
 const [enemyStatus,setEnemyStatus]=useState<StatusCondition>('none');
 const [enemyIndividual]=useState(()=>createPartyMember(enemyName,enemyLevel));
 const [playerStatus,setPlayerStatus]=useState<StatusCondition>(initialParty[initialIndex]?.status??'none');
 const [cooldowns,setCooldowns]=useState<Record<string,number>>({});
 const [clock,setClock]=useState(4.2);
 const [warning,setWarning]=useState(false);
 const [dodging,setDodging]=useState(false);
 const [message,setMessage]=useState((enemyAlpha?'An ALPHA ':'A wild ')+enemyName+' appeared! Choose a move.');
 const [finished,setFinished]=useState<Result|null>(null);
 const dodgeRef=useRef(false),guardRef=useRef(false),enemyRef=useRef(100),tickRef=useRef(0),attackDownRef=useRef(initialParty[initialIndex]?.ability==='Intimidate'),enemyDefenseDownRef=useRef(false),enemyAccuracyDownRef=useRef(false),playerAttackDownRef=useRef(false),criticalRef=useRef(false),enemyFlinchRef=useRef(false);
 const active=party[activeIndex]??party[0]??createPartyMember('Wattlekit');
 const playerSpecies=SPECIES_DATA[active.name]??SPECIES_DATA.Wattlekit;
 const playerStats=useMemo(()=>calculateStats(active),[active]);
 const enemyStats=useMemo(()=>calculateStats(enemyIndividual),[enemyIndividual]);
 const enemySpecies=SPECIES_DATA[enemyName]??SPECIES_DATA.Dustimp;
 const [enemyAbility]=useState(()=>{const abilities=enemySpecies.abilities;const available=abilities.length===3?abilities.slice(0,2):abilities;return available[Math.floor(Math.random()*available.length)];});
 useEffect(()=>{playerAttackDownRef.current=enemyAbility==='Intimidate';},[enemyAbility]);
 const moves=useMemo(()=>active.moves.map(name=>MOVE_DATA[name]).filter(Boolean),[active.moves]);
 const updateActive=(patch:Partial<PartyMember>)=>setParty(old=>old.map((member,index)=>index===activeIndex?{...member,...patch}:member));
 useEffect(()=>{if(finished)return;const timer=window.setInterval(()=>{
  setCooldowns(old=>Object.fromEntries(Object.entries(old).map(([name,value])=>[name,Math.max(0,value-.1)])));
  tickRef.current+=.1;const next=4.2-(tickRef.current%4.2);setClock(next);setWarning(next<=1.25);
  if(next<=.12){
   if(enemyStatus==='sleep'||enemyStatus==='freeze'){setMessage(enemyName+(enemyStatus==='sleep'?' is asleep!':' is frozen solid!'));if(enemyStatus==='sleep'&&Math.random()<.34)setEnemyStatus('none');return;}
   if(enemyStatus==='paralysis'&&Math.random()<.25){setMessage(enemyName+' is paralysed and cannot attack!');return;}
   if(enemyStatus==='poison'||enemyStatus==='burn'){enemyRef.current=Math.max(0,enemyRef.current-(enemyStatus==='poison'?8:6));setEnemyHp(enemyRef.current);if(enemyRef.current<=0){setFinished('win');setMessage(enemyName+' was defeated by its status condition!');return;}}
   if(enemyFlinchRef.current){enemyFlinchRef.current=false;setMessage(enemyName+' flinched and could not attack!');return;}
   let statusChip=0;if(playerStatus==='poison'||playerStatus==='burn'){statusChip=Math.max(1,Math.floor(active.maxHp*(playerStatus==='poison'?.08:.06)));setMessage(active.name+' is hurt by '+playerStatus+'!');}
   if(playerStatus==='confusion'&&Math.random()<.33){const selfDamage=Math.max(1,Math.floor(playerStats.attack/7));updateActive({hp:Math.max(0,active.hp-selfDamage)});setMessage(active.name+' hurt itself in its confusion!');return;}
   const enemyMoves=getMovesForLevel(enemyName,enemyLevel).filter(move=>move.power>0);const enemyMove=enemyMoves[Math.floor(Math.random()*enemyMoves.length)]??MOVE_DATA.Tackle;
   const incomingStab=enemySpecies.types.includes(enemyMove.type)?1.5:1;const incomingEffect=typeMultiplier(enemyMove.type,playerSpecies.types);const enemyAbilityBoost=enemyAbility==='Sheer Force'&&['Bite','Sand Tomb','Crunch','Astonish'].includes(enemyMove.name)?1.3:1;const enemyAttack=enemyMove.category==='Physical'?enemyStats.attack:enemyStats.specialAttack;const playerDefence=enemyMove.category==='Physical'?playerStats.defense:playerStats.specialDefense;const formula=enemyMove.power?(((2*enemyLevel/5+2)*enemyMove.power*enemyAttack/Math.max(1,playerDefence))/50+2):7;let damage=enemyMove.power?Math.max(1,Math.round(formula*.72*incomingStab*incomingEffect*enemyAbilityBoost*(enemyAlpha?1.35:1))):7;if(playerStatus==='burn'&&enemyMove.category==='Physical')damage=Math.ceil(damage*.5);let absorbHeal=0;if((active.ability==='Levitate'&&enemyMove.type==='Ground')||incomingEffect===0)damage=0;
   damage+=statusChip;if(attackDownRef.current)damage=Math.round(damage*.8);if(enemyAccuracyDownRef.current&&Math.random()<.25)damage=0;
   if(dodgeRef.current){damage=0;dodgeRef.current=false;setDodging(false);setMessage('Perfect dodge! '+enemyMove.name+' missed.');}
   else if(guardRef.current){damage=Math.ceil(damage*.35);guardRef.current=false;setMessage('Your guard reduced the incoming damage.');}
   else if(damage===0&&enemyAccuracyDownRef.current)setMessage(enemyName+' missed after its accuracy was reduced.');
   else if(active.ability==='Water Absorb'&&enemyMove.type==='Water'){damage=0;absorbHeal=Math.round(active.maxHp*.25);setMessage('Water Absorb restored '+active.name+'’s HP!');}
   else setMessage(enemyName+' used '+enemyMove.name+'.');
   if(enemyMove.name==='Poison Sting'&&Math.random()<.3&&playerStatus==='none'){setPlayerStatus('poison');updateActive({status:'poison'});setMessage(active.name+' was poisoned!');}else if(enemyMove.name==='Ember'&&Math.random()<.1&&playerStatus==='none'){setPlayerStatus('burn');updateActive({status:'burn'});setMessage(active.name+' was burned!');}else updateActive({status:playerStatus});
   const nextHp=Math.min(active.maxHp,Math.max(0,active.hp-damage)+absorbHeal);updateActive({hp:nextHp,status:playerStatus});
   if(nextHp<=0){const remaining=party.filter((member,index)=>index!==activeIndex&&member.hp>0);if(remaining.length){const nextIndex=party.findIndex((member,index)=>index!==activeIndex&&member.hp>0);setActiveIndex(nextIndex);setMessage(active.name+' is unable to battle. Go, '+party[nextIndex].name+'!');}else setFinished('lost');}
  }
 },100);return()=>window.clearInterval(timer);},[finished,active,activeIndex,enemySpecies,enemyLevel,enemyAlpha,enemyName,party,playerStatus,enemyStatus,enemyStats,playerStats]);
 const useMove=(move:MoveData)=>{if(finished||(cooldowns[move.name]??0)>0)return;if(playerStatus==='sleep'||playerStatus==='freeze'){setMessage(active.name+(playerStatus==='sleep'?' is asleep and cannot act!':' is frozen solid!'));if(playerStatus==='sleep'&&Math.random()<.34){setPlayerStatus('none');updateActive({status:'none'});}return;}if(playerStatus==='paralysis'&&Math.random()<.25){setMessage(active.name+' is paralysed and cannot move!');return;}if(playerStatus==='confusion'&&Math.random()<.33){const selfDamage=Math.max(1,Math.floor(playerStats.attack/7));updateActive({hp:Math.max(0,active.hp-selfDamage)});setMessage(active.name+' hurt itself in its confusion!');return;}setCooldowns(old=>({...old,[move.name]:move.cooldown}));if(move.category==='Status'){if(move.name==='Dust Veil')guardRef.current=true;else if(move.name==='Leer'||move.name==='Tail Whip')enemyDefenseDownRef.current=true;else if(move.name==='Sand Attack')enemyAccuracyDownRef.current=true;else if(move.name==='Growl')attackDownRef.current=true;setMessage(active.name+' used '+move.name+'! '+(move.name==='Leer'||move.name==='Tail Whip'?'The target’s Defence fell.':move.name==='Sand Attack'?'The target’s accuracy fell.':move.name==='Growl'?'The target’s Attack fell.':'The next hit will be reduced.'));return;}
  const stab=playerSpecies.types.includes(move.type)?1.5:1;
  let effectiveness=typeMultiplier(move.type,enemySpecies.types);if(active.ability==='Scrappy'&&(move.type==='Normal'||move.type==='Fighting')&&enemySpecies.types.includes('Ghost'))effectiveness=1;
  const hasSecondaryEffect=['Bite','Sand Tomb','Crunch','Poison Sting','Astonish','Headbutt'].includes(move.name);const abilityBoost=active.ability==='Sheer Force'&&hasSecondaryEffect?1.3:1;
  const attackStat=move.category==='Physical'?playerStats.attack:playerStats.specialAttack;const defenceStat=move.category==='Physical'?enemyStats.defense:enemyStats.specialDefense;const formula=((2*active.level/5+2)*move.power*attackStat/Math.max(1,defenceStat))/50+2;const critical=Math.random()<(criticalRef.current?.5:.125);const raw=Math.round(formula*2.4*stab*abilityBoost*(critical?1.5:1)*(playerAttackDownRef.current&&!['Hyper Cutter','Scrappy','Inner Focus'].includes(active.ability)?.8:1)*(enemyDefenseDownRef.current?1.25:1)*(playerStatus==='burn'&&move.category==='Physical'?.5:1));if(critical)criticalRef.current=false;
  const damage=Math.max(effectiveness===0?0:1,Math.round(raw/(enemyAlpha?1.25:1)));
  enemyRef.current=Math.max(0,enemyRef.current-damage);setEnemyHp(enemyRef.current);
  if(move.name==='Poison Sting'&&Math.random()<.3&&enemyStatus==='none')setEnemyStatus('poison');
  if(move.name==='Ember'&&Math.random()<.1&&enemyStatus==='none')setEnemyStatus('burn');
  if(move.name==='Bite'&&Math.random()<.1)enemyFlinchRef.current=true;
  setMessage(active.name+' used '+move.name+'! '+(effectiveness===0?'It had no effect.':effectiveness>1?'It was super effective! ':effectiveness<1?'It was not very effective. ':'')+(damage?' '+damage+' damage.':''));
  if(enemyRef.current<=0){setFinished('win');setMessage(enemyName+' was defeated!');}
 };
 const capture=()=>{if(finished||enemyHp<=0||enemyHp>35||capsules<=0)return;if(onCapture(enemyHp,enemyStatus)){setFinished('capture');setMessage(enemyName+' was caught!');}else setMessage(enemyName+' broke free! It is still weakened.');};
 const dodge=()=>{if(finished)return;dodgeRef.current=true;setDodging(true);setMessage('Dodge ready. Time it before '+enemyName+' attacks.');window.setTimeout(()=>{if(dodgeRef.current){dodgeRef.current=false;setDodging(false);}},1250);};
 const switchPartner=(i:number)=>{if(i===activeIndex||finished||party[i].hp<=0)return;setActiveIndex(i);attackDownRef.current=party[i].ability==='Intimidate';setPlayerStatus(party[i].status??'none');setMessage('Go, '+party[i].name+'! '+(party[i].ability==='Intimidate'?'Intimidate lowered the opponent’s Attack.':'Your partner switched in.'));};
 const close=(result:Result)=>{const xp=result==='win'?xpReward:result==='capture'?Math.round(xpReward*.6):0;const next=party.map((member,index)=>{if(index!==activeIndex||xp===0)return member;const total=member.xp+xp;const levelUps=Math.floor(total/100);const level=member.level+levelUps;const trained=result==='win'?awardEffortValues(member,enemyName):member;const updated={...trained,level,xp:total%100};const stats=calculateStats(updated);return evolveMember({...updated,maxHp:stats.hp,hp:Math.min(stats.hp,member.hp+Math.max(0,stats.hp-member.maxHp))});});onClose(result,next,xp,activeIndex);};
 const canRun=enemyAbility!=='Arena Trap';
 return <div className="battle-screen"><div className="battle-arena">
  <div className="battle-topline"><span>{enemyShiny?'SHINY ENCOUNTER':enemyAlpha?'ALPHA ENCOUNTER':'WILD ENCOUNTER'} · {enemyRarity.toUpperCase()} · RED CENTRE</span><button onClick={()=>canRun?close('run'):setMessage('Arena Trap prevents escape!')} aria-label="Leave battle"><X size={20}/></button></div>
  <div className="battle-creatures"><div className="battle-monster enemy"><div className="battle-aura enemy-aura"/><div className="monster-shape dustimp"><i/><b/><em/></div><strong>{enemyName.toUpperCase()}</strong><small>{enemyShiny?'SHINY · ':''}{enemyAlpha?'ALPHA · ':''}Lv. {enemyLevel} · {enemySpecies.types.join('/')}</small><small>Ability: {enemyAbility}</small>{enemyStatus!=='none'&&<small className="battle-status">STATUS · {enemyStatus.toUpperCase()}</small>}<div className="battle-hp"><i style={{width:enemyHp+'%'}}/></div><small>{enemyHp} / 100 HP</small></div><div className="battle-vs">VS</div><div className="battle-monster ally"><div className="battle-aura ally-aura"/><div className="monster-shape wattle"><i/><b/><em/></div><strong>{active.name.toUpperCase()}</strong><small>Lv. {active.level} · {playerSpecies.types.join('/')}</small><small>Ability: {active.ability}</small>{playerStatus!=='none'&&<small className="battle-status">STATUS · {playerStatus.toUpperCase()}</small>}<div className="battle-hp"><i style={{width:(active.hp/active.maxHp*100)+'%'}}/></div><small>{active.hp} / {active.maxHp} HP</small></div></div>
  <div className="battle-warning">{warning?'⚠ '+enemyName.toUpperCase()+' IS ATTACKING':'NEXT ATTACK IN '+clock.toFixed(1)+'s'}</div><div className="battle-message">{message}</div>
  {enemyHp>0&&enemyHp<=35&&!finished&&<button className="battle-capture" onClick={capture} disabled={capsules<=0}>THROW {captureBall.toUpperCase()} · {capsules}</button>}
  <div className="battle-actions"><div className="battle-moves">{moves.map(move=><button key={move.name} disabled={!!finished||(cooldowns[move.name]??0)>0} onClick={()=>useMove(move)} className={'battle-move move-'+move.type.toLowerCase()}>{icon(move.type)}<span><b>{move.name}</b><small>{move.type} · {move.category==='Status'?'STATUS':move.power+' POWER'}</small></span><strong>{(cooldowns[move.name]??0)>0?(cooldowns[move.name]).toFixed(1)+'s':'USE'}</strong></button>)}</div><button className={'battle-dodge'+(dodging?' ready':'')} onClick={dodge} disabled={!!finished}><Wind size={18}/> DODGE</button></div>
  <div className="battle-party"><span>YOUR PARTY</span>{party.map((member,i)=><button key={member.name+i} disabled={member.hp<=0||!!finished} className={i===activeIndex?'selected':''} onClick={()=>switchPartner(i)}>{member.name} · Lv{member.level} · {member.hp}/{member.maxHp}</button>)}</div>
  {finished&&<div className="battle-result"><strong>{finished==='win'?'VICTORY!':finished==='capture'?'CAPTURE SUCCESSFUL!':'PARTNER DOWN'}</strong><p>{finished==='win'?enemyName+' was defeated. '+active.name+' earns '+xpReward+' XP.':finished==='capture'?enemyName+' has joined your collection.':finished==='lost'?'Your whole party is exhausted. Return to the field and heal.':'You left the encounter.'}</p><button onClick={()=>close(finished)}>RETURN TO FIELD</button></div>}
 </div></div>;
}
