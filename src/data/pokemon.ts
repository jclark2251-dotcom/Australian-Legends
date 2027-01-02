export type PokemonType='Normal'|'Fire'|'Water'|'Electric'|'Grass'|'Ice'|'Fighting'|'Poison'|'Ground'|'Flying'|'Psychic'|'Bug'|'Rock'|'Ghost'|'Dragon'|'Dark'|'Steel'|'Fairy'|'Original';
export type MoveData={name:string;type:PokemonType;power:number;category:'Physical'|'Special'|'Status';cooldown:number;description:string;accuracy?:number};
export type SpeciesData={name:string;height?:number;types:PokemonType[];abilities:string[];hiddenAbility?:string;moves:MoveData[];learnset?:{name:string;level:number}[];evolution?:{name:string;level:number};habitat:string};
export type StatName='hp'|'attack'|'defense'|'specialAttack'|'specialDefense'|'speed';
export type StatValues=Record<StatName,number>;
export type StatusCondition='none'|'poison'|'burn'|'paralysis'|'sleep'|'freeze'|'confusion';
export type NatureName='Hardy'|'Lonely'|'Brave'|'Adamant'|'Naughty'|'Bold'|'Docile'|'Relaxed'|'Impish'|'Lax'|'Timid'|'Hasty'|'Serious'|'Jolly'|'Naive'|'Modest'|'Mild'|'Quiet'|'Bashful'|'Rash'|'Calm'|'Gentle'|'Sassy'|'Careful'|'Quirky';
export type PartyMember={name:string;level:number;xp:number;totalXp?:number;hp:number;maxHp:number;ability:string;moves:string[];id?:string;ivs?:StatValues;evs?:StatValues;nature?:NatureName;status?:StatusCondition;heldItem?:string;shiny?:boolean};
const move=(name:string,type:PokemonType,power:number,category:'Physical'|'Special'|'Status',cooldown:number,description:string):MoveData=>({name,type,power,category,cooldown,description});
export const MOVE_DATA:Record<string,MoveData>=Object.fromEntries([
 move('Tackle','Normal',40,'Physical',2.8,'A physical charge.'),
 move('Leer','Normal',0,'Status',4.5,'Lowers the target’s Defence.'),
 move('Tail Whip','Normal',0,'Status',4.5,'Lowers the target’s Defence.'),
 move('Growl','Normal',0,'Status',4.5,'Lowers the target’s Attack.'),
 move('Focus Energy','Normal',0,'Status',5,'Raises the chance of a critical hit.'),
 move('Sand Tomb','Ground',35,'Physical',4.8,'Traps the target in swirling sand.'),
 move('Bite','Dark',60,'Physical',4.2,'A biting attack that may flinch.'),
 move('Dig','Ground',80,'Physical',5.5,'Burrows underground before striking.'),
 move('Bulldoze','Ground',60,'Physical',4.8,'Attacks with a ground-shaking stomp.'),
 move('Mud-Slap','Ground',20,'Special',3.2,'Hurls mud to hinder the target.'),
 move('Quick Attack','Normal',40,'Physical',2.1,'A fast priority strike.'),
 move('Needle Arm','Grass',60,'Physical',4.5,'Strikes with thorny arms.'),
 move('Power-Up Punch','Fighting',40,'Physical',4.3,'A punch that builds attack power.'),
 move('Take Down','Normal',90,'Physical',5.5,'A powerful charge that causes recoil.'),
 move('Crunch','Dark',80,'Physical',4.8,'A crushing bite.'),
 move('Iron Tail','Steel',100,'Physical',5.8,'A hard tail strike.'),
 move('Earthquake','Ground',100,'Physical',6,'A powerful ground attack.'),
 move('Double-Edge','Normal',120,'Physical',6,'A reckless charge that causes recoil.'),
 move('Sand Attack','Ground',0,'Status',4,'Throws sand to reduce accuracy.'),
 move('Astonish','Ghost',30,'Physical',3.2,'A startling attack.'),
 move('Mud-Slap','Ground',20,'Special',3.2,'Hurls mud to hinder the target.'),
 move('Bulldoze','Ground',60,'Physical',4.8,'Attacks with a ground-shaking stomp.'),
 move('Sandstorm','Rock',0,'Status',6,'Summons a sandstorm.'),
 move('Earth Power','Ground',90,'Special',5.5,'A burst of ground energy.'),
 move('Superpower','Fighting',120,'Physical',6,'A powerful fighting attack.'),
 move('Poison Sting','Poison',15,'Physical',2.8,'A poisonous sting.'),
 move('Absorb','Grass',20,'Special',4.2,'Drains health from the target.'),
 move('Growth','Normal',0,'Status',5,'Raises offensive stats.'),
 move('Leech Seed','Grass',0,'Status',5,'Drains the target’s health over time.'),
 move('Bullet Seed','Grass',25,'Physical',3.4,'Fires a burst of seeds.'),
 move('Power Trip','Dark',20,'Physical',3.5,'Power increases with stat boosts.'),
 move('Ingrain','Grass',0,'Status',5,'Roots the user to restore health.'),
 move('Payback','Dark',50,'Physical',4.2,'A retaliatory dark strike.'),
 move('Spikes','Ground',0,'Status',5,'Scatters hazards around the target.'),
 move('Needle Arm','Grass',60,'Physical',4.5,'Strikes with thorny arms.'),
 move('Headbutt','Normal',70,'Physical',4.5,'A head-first charge.'),
 move('Endure','Normal',0,'Status',5,'Endures a hit with at least 1 HP.'),
 move('Outrage','Dragon',120,'Physical',6,'A furious dragon attack.'),
 move('Hone Claws','Dark',0,'Status',5,'Raises Attack and accuracy.'),
 move('Scary Face','Normal',0,'Status',5,'Lowers the target’s Speed.'),
 move('Torment','Dark',0,'Status',5,'Disrupts repeated move use.'),
 move('Swagger','Normal',0,'Status',5,'Confuses and raises the target’s Attack.'),
 move('Ember','Fire',40,'Special',3.8,'A small fire attack.'),
 move('Quick Attack','Normal',40,'Physical',2.1,'A fast priority strike.'),
 move('Mega Punch','Normal',80,'Physical',5.2,'A powerful punch.'),
 move('Power-Up Punch','Fighting',40,'Physical',4.3,'A punch that builds attack power.'),
 move('Dust Veil','Original',0,'Status',7,'Reduces the next incoming hit.'),
 move('Bush Rush','Original',25,'Physical',3.4,'A quick close-range rush.'),
 move('Wattle Peck','Original',19,'Physical',2.5,'A quick pecking strike.'),
 move('Scratch','Normal',40,'Physical',2.8,'Scratches the target with sharp claws.'),
 move('Defense Curl','Normal',0,'Status',4.5,'Curls up to raise Defence.'),
 move('Rollout','Rock',30,'Physical',3.8,'Rolls into the target with increasing force.'),
 move('Swift','Normal',60,'Special',3.4,'Fires star-shaped rays that do not miss.'),
 move('Fury Swipes','Normal',18,'Physical',3.5,'Rakes the target with repeated claws.'),
 move('Slash','Normal',70,'Physical',4.2,'Slashes with sharp claws.'),
 move('Flame Wheel','Fire',60,'Physical',4,'Wraps the user in fire and charges.'),
 move('Flame Charge','Fire',50,'Physical',3.8,'Attacks in a burst of flame and builds Speed.'),
 move('Lava Plume','Fire',80,'Special',4.8,'Sends out a burst of scorching lava.'),
 move('Flamethrower','Fire',90,'Special',4.8,'A strong stream of fire.')
].map(entry=>[entry.name,entry]));
// Species types, abilities and level-up move data are checked against Serebii's Pokédex.
// Where Legends: Z-A has its own move list, that list is used for this game's cooldown-based battles.
export const SPECIES_DATA:Record<string,SpeciesData>={
 Wattlekit:{name:'Wattlekit',types:['Original'],abilities:['Bushrunner'],moves:[MOVE_DATA['Wattle Peck'],MOVE_DATA['Bush Rush'],MOVE_DATA.Tackle,MOVE_DATA['Dust Veil']],habitat:'Red Centre bushland'},
 Dustimp:{name:'Dustimp',types:['Original'],abilities:['Dust Veil'],moves:[MOVE_DATA.Tackle,MOVE_DATA['Sand Tomb'],MOVE_DATA['Leer'],MOVE_DATA['Mud-Slap']],habitat:'Rocky outcrops'},
 Sandile:{name:'Sandile',types:['Ground','Dark'],abilities:['Intimidate','Moxie'],hiddenAbility:'Anger Point',moves:[MOVE_DATA.Tackle,MOVE_DATA['Leer'],MOVE_DATA['Sand Tomb'],MOVE_DATA.Bite,MOVE_DATA.Dig,MOVE_DATA['Take Down'],MOVE_DATA.Crunch,MOVE_DATA['Iron Tail'],MOVE_DATA.Earthquake,MOVE_DATA['Double-Edge']],learnset:[{name:'Tackle',level:1},{name:'Leer',level:1},{name:'Sand Tomb',level:9},{name:'Bite',level:15},{name:'Dig',level:21},{name:'Take Down',level:24},{name:'Crunch',level:27},{name:'Iron Tail',level:36},{name:'Earthquake',level:42},{name:'Double-Edge',level:50}],evolution:{name:'Krokorok',level:29},habitat:'Desert scrub'},
 Krokorok:{name:'Krokorok',types:['Ground','Dark'],abilities:['Intimidate','Moxie','Anger Point'],moves:[MOVE_DATA.Bite,MOVE_DATA['Sand Tomb'],MOVE_DATA.Bulldoze,MOVE_DATA['Tail Whip']],evolution:{name:'Krookodile',level:40},habitat:'Dry riverbeds'},
 Krookodile:{name:'Krookodile',types:['Ground','Dark'],abilities:['Intimidate','Moxie','Anger Point'],moves:[MOVE_DATA.Bite,MOVE_DATA.Bulldoze,MOVE_DATA['Sand Tomb'],MOVE_DATA['Power-Up Punch']],habitat:'Dry riverbeds'},
 Trapinch:{name:'Trapinch',types:['Ground'],abilities:['Hyper Cutter','Arena Trap'],hiddenAbility:'Sheer Force',moves:[MOVE_DATA['Sand Attack'],MOVE_DATA.Astonish,MOVE_DATA.Bite,MOVE_DATA['Mud-Slap'],MOVE_DATA['Sand Tomb'],MOVE_DATA.Bulldoze,MOVE_DATA.Dig,MOVE_DATA.Crunch,MOVE_DATA.Sandstorm,MOVE_DATA['Earth Power'],MOVE_DATA.Earthquake,MOVE_DATA.Superpower],learnset:[{name:'Sand Attack',level:1},{name:'Astonish',level:1},{name:'Bite',level:8},{name:'Mud-Slap',level:12},{name:'Sand Tomb',level:16},{name:'Bulldoze',level:20},{name:'Dig',level:24},{name:'Crunch',level:28},{name:'Sandstorm',level:32},{name:'Earth Power',level:36},{name:'Earthquake',level:40},{name:'Superpower',level:44}],evolution:{name:'Vibrava',level:35},habitat:'Red sand country'},
 Vibrava:{name:'Vibrava',types:['Ground','Dragon'],abilities:['Levitate'],moves:[MOVE_DATA.Bite,MOVE_DATA.Bulldoze,MOVE_DATA['Sand Tomb'],MOVE_DATA['Quick Attack']],evolution:{name:'Flygon',level:45},habitat:'Desert dunes'},
 Flygon:{name:'Flygon',types:['Ground','Dragon'],abilities:['Levitate'],moves:[MOVE_DATA.Bulldoze,MOVE_DATA.Bite,MOVE_DATA['Quick Attack'],MOVE_DATA['Sand Tomb']],habitat:'Desert dunes'},
 Cacnea:{name:'Cacnea',types:['Grass'],abilities:['Sand Veil'],hiddenAbility:'Water Absorb',moves:[MOVE_DATA['Poison Sting'],MOVE_DATA['Leer'],MOVE_DATA.Absorb,MOVE_DATA.Growth,MOVE_DATA['Leech Seed'],MOVE_DATA['Sand Attack'],MOVE_DATA['Bullet Seed'],MOVE_DATA['Power Trip'],MOVE_DATA.Ingrain,MOVE_DATA.Payback,MOVE_DATA.Spikes],learnset:[{name:'Poison Sting',level:1},{name:'Leer',level:1},{name:'Absorb',level:4},{name:'Growth',level:7},{name:'Leech Seed',level:10},{name:'Sand Attack',level:13},{name:'Bullet Seed',level:16},{name:'Power Trip',level:19},{name:'Ingrain',level:22},{name:'Payback',level:26},{name:'Spikes',level:30}],evolution:{name:'Cacturne',level:32},habitat:'Arid scrubland'},
 Cacturne:{name:'Cacturne',types:['Grass','Dark'],abilities:['Sand Veil','Water Absorb'],moves:[MOVE_DATA.Absorb,MOVE_DATA['Needle Arm'],MOVE_DATA.Bite,MOVE_DATA['Sand Tomb']],habitat:'Arid scrubland'},
 Kangaskhan:{name:'Kangaskhan',types:['Normal'],abilities:['Early Bird','Scrappy'],hiddenAbility:'Inner Focus',moves:[MOVE_DATA.Tackle,MOVE_DATA['Tail Whip'],MOVE_DATA.Growl,MOVE_DATA.Bite,MOVE_DATA['Focus Energy'],MOVE_DATA.Headbutt,MOVE_DATA['Take Down'],MOVE_DATA.Crunch,MOVE_DATA.Endure,MOVE_DATA.Outrage],learnset:[{name:'Tackle',level:1},{name:'Tail Whip',level:1},{name:'Growl',level:4},{name:'Bite',level:12},{name:'Focus Energy',level:20},{name:'Headbutt',level:24},{name:'Take Down',level:32},{name:'Crunch',level:36},{name:'Endure',level:40},{name:'Outrage',level:48}],habitat:'Open woodland'},
 Cyndaquil:{name:'Cyndaquil',height:0.5,types:['Fire'],abilities:['Blaze'],hiddenAbility:'Flash Fire',moves:[MOVE_DATA.Tackle,MOVE_DATA.Leer,MOVE_DATA.Ember,MOVE_DATA['Quick Attack'],MOVE_DATA['Flame Wheel'],MOVE_DATA.Swift,MOVE_DATA['Flame Charge'],MOVE_DATA['Lava Plume'],MOVE_DATA.Flamethrower],learnset:[{name:'Tackle',level:1},{name:'Leer',level:1},{name:'Ember',level:6},{name:'Quick Attack',level:10},{name:'Flame Wheel',level:13},{name:'Swift',level:19},{name:'Flame Charge',level:22},{name:'Lava Plume',level:28},{name:'Flamethrower',level:31}],evolution:{name:'Quilava',level:14},habitat:'Warm rocky scrub'},
 Quilava:{name:'Quilava',types:['Fire'],abilities:['Blaze'],hiddenAbility:'Flash Fire',moves:[MOVE_DATA.Ember,MOVE_DATA['Quick Attack'],MOVE_DATA['Flame Wheel'],MOVE_DATA.Swift,MOVE_DATA['Flame Charge'],MOVE_DATA['Lava Plume'],MOVE_DATA.Flamethrower],evolution:{name:'Typhlosion',level:36},habitat:'Warm rocky scrub'},
 Typhlosion:{name:'Typhlosion',types:['Fire'],abilities:['Blaze'],hiddenAbility:'Flash Fire',moves:[MOVE_DATA['Flame Wheel'],MOVE_DATA['Flame Charge'],MOVE_DATA['Lava Plume'],MOVE_DATA.Flamethrower],habitat:'Volcanic slopes'},
 Sandshrew:{name:'Sandshrew',height:0.6,types:['Ground'],abilities:['Sand Veil'],hiddenAbility:'Sand Rush',moves:[MOVE_DATA.Scratch,MOVE_DATA['Defense Curl'],MOVE_DATA['Sand Attack'],MOVE_DATA.Rollout,MOVE_DATA.Swift,MOVE_DATA['Fury Swipes'],MOVE_DATA.Slash,MOVE_DATA.Dig],learnset:[{name:'Scratch',level:1},{name:'Defense Curl',level:1},{name:'Sand Attack',level:3},{name:'Rollout',level:6},{name:'Swift',level:9},{name:'Fury Swipes',level:12},{name:'Slash',level:15},{name:'Dig',level:18}],evolution:{name:'Sandslash',level:22},habitat:'Loose red sand'},
 Sandslash:{name:'Sandslash',height:1.0,types:['Ground'],abilities:['Sand Veil'],hiddenAbility:'Sand Rush',moves:[MOVE_DATA.Scratch,MOVE_DATA['Defense Curl'],MOVE_DATA.Rollout,MOVE_DATA.Swift,MOVE_DATA['Fury Swipes'],MOVE_DATA.Slash,MOVE_DATA.Dig],habitat:'Rocky desert ridges'}
};
export const TYPE_EFFECTIVENESS:Record<string,Record<string,number>>={
 Normal:{Rock:.5,Ghost:0,Steel:.5},Fire:{Fire:.5,Water:.5,Grass:2,Ice:2,Bug:2,Rock:.5,Dragon:.5,Steel:2},Water:{Fire:2,Water:.5,Grass:.5,Ground:2,Rock:2,Dragon:.5},Electric:{Water:2,Electric:.5,Grass:.5,Ground:0,Flying:2,Dragon:.5},Grass:{Fire:.5,Water:2,Grass:.5,Poison:.5,Ground:2,Flying:.5,Bug:.5,Rock:2,Dragon:.5,Steel:.5},Ice:{Fire:.5,Water:.5,Grass:2,Ground:2,Flying:2,Dragon:2,Steel:.5},Fighting:{Normal:2,Ice:2,Rock:2,Dark:2,Steel:2,Poison:.5,Flying:.5,Psychic:.5,Bug:.5,Ghost:0,Fairy:.5},Poison:{Grass:2,Poison:.5,Ground:.5,Rock:.5,Ghost:.5,Steel:0,Fairy:2},Ground:{Fire:2,Electric:2,Grass:.5,Poison:2,Flying:0,Bug:.5,Rock:2,Steel:2},Flying:{Grass:2,Fighting:2,Bug:2,Electric:.5,Rock:.5,Steel:.5},Psychic:{Fighting:2,Poison:2,Psychic:.5,Dark:0,Steel:.5},Bug:{Grass:2,Psychic:2,Dark:2,Fire:.5,Fighting:.5,Poison:.5,Flying:.5,Ghost:.5,Steel:.5,Fairy:.5},Rock:{Fire:2,Ice:2,Fighting:.5,Ground:.5,Flying:2,Bug:2,Steel:.5},Ghost:{Normal:0,Psychic:2,Ghost:2,Dark:.5},Dragon:{Dragon:2,Steel:.5,Fairy:0},Dark:{Fighting:.5,Psychic:2,Ghost:2,Dark:.5,Fairy:.5},Steel:{Fire:.5,Water:.5,Electric:.5,Ice:2,Rock:2,Fairy:2,Steel:.5},Fairy:{Fire:.5,Fighting:2,Poison:.5,Dragon:2,Dark:2,Steel:.5}
};
export const typeMultiplier=(attack:PokemonType,defenders:PokemonType[])=>defenders.reduce((total,type)=>total*(TYPE_EFFECTIVENESS[attack]?.[type]??1),1);
// Accuracy values reflect the standard main-series move data where available.
MOVE_DATA['Sand Tomb'].accuracy=85;MOVE_DATA['Iron Tail'].accuracy=75;MOVE_DATA['Take Down'].accuracy=85;MOVE_DATA['Double-Edge'].accuracy=100;MOVE_DATA['Poison Sting'].accuracy=100;MOVE_DATA['Earth Power'].accuracy=100;MOVE_DATA['Superpower'].accuracy=100;MOVE_DATA['Headbutt'].accuracy=100;MOVE_DATA['Crunch'].accuracy=100;MOVE_DATA['Bite'].accuracy=100;
export const getMovesForLevel=(name:string,level:number):MoveData[]=>{const species=SPECIES_DATA[name]??SPECIES_DATA.Wattlekit;const learned=species.learnset?species.learnset.filter(entry=>entry.level<=level).map(entry=>MOVE_DATA[entry.name]).filter(Boolean):species.moves;return learned.slice(-4);};
export const createPartyMember=(name:string,level=3):PartyMember=>{const species=SPECIES_DATA[name]??SPECIES_DATA.Wattlekit;const values=createIndividualValues();const member:PartyMember={name,level,xp:0,totalXp:experienceForLevel(level),hp:1,maxHp:1,ability:species.abilities[0],moves:getMovesForLevel(name,level).map(entry=>entry.name),...values,status:'none'};const stats=calculateStats(member);return {...member,maxHp:stats.hp,hp:stats.hp};};
export const evolveMember=(member:PartyMember):PartyMember=>{const species=SPECIES_DATA[member.name];if(!species?.evolution||member.level<species.evolution.level)return member;const next={...ensureIndividualData(member),name:species.evolution.name,ability:(SPECIES_DATA[species.evolution.name]?.abilities[0]??member.ability),moves:getMovesForLevel(species.evolution.name,member.level).map(move=>move.name)};const stats=calculateStats(next);return {...next,maxHp:stats.hp,hp:Math.min(stats.hp,member.hp+(stats.hp-member.maxHp))};};


// Modern individual-Pokemon stat system. IVs are generated once per individual; EVs are earned through battle.
export const BASE_STATS:Record<string,StatValues>={
 Wattlekit:{hp:45,attack:55,defense:45,specialAttack:45,specialDefense:50,speed:65},
 Dustimp:{hp:48,attack:52,defense:58,specialAttack:48,specialDefense:58,speed:42},
 Sandile:{hp:50,attack:72,defense:35,specialAttack:35,specialDefense:35,speed:65},
 Krokorok:{hp:60,attack:82,defense:45,specialAttack:45,specialDefense:45,speed:74},
 Krookodile:{hp:95,attack:117,defense:80,specialAttack:65,specialDefense:70,speed:92},
 Trapinch:{hp:45,attack:100,defense:45,specialAttack:45,specialDefense:45,speed:10},
 Vibrava:{hp:50,attack:70,defense:50,specialAttack:50,specialDefense:50,speed:70},
 Flygon:{hp:80,attack:100,defense:80,specialAttack:80,specialDefense:80,speed:100},
 Cacnea:{hp:50,attack:85,defense:40,specialAttack:85,specialDefense:40,speed:35},
 Cacturne:{hp:70,attack:115,defense:60,specialAttack:115,specialDefense:60,speed:55},
 Kangaskhan:{hp:105,attack:95,defense:80,specialAttack:40,specialDefense:80,speed:90},
 Cyndaquil:{hp:39,attack:52,defense:43,specialAttack:60,specialDefense:50,speed:65},
 Quilava:{hp:58,attack:64,defense:58,specialAttack:80,specialDefense:65,speed:80},
 Typhlosion:{hp:78,attack:84,defense:78,specialAttack:109,specialDefense:85,speed:100},
 Sandshrew:{hp:50,attack:75,defense:85,specialAttack:20,specialDefense:30,speed:40},
 Sandslash:{hp:75,attack:100,defense:110,specialAttack:45,specialDefense:55,speed:65}
};
export const NATURES:NatureName[]=['Hardy','Lonely','Brave','Adamant','Naughty','Bold','Docile','Relaxed','Impish','Lax','Timid','Hasty','Serious','Jolly','Naive','Modest','Mild','Quiet','Bashful','Rash','Calm','Gentle','Sassy','Careful','Quirky'];
const NATURE_MODIFIERS:Partial<Record<NatureName,{up:StatName;down:StatName}>>={
 Lonely:{up:'attack',down:'defense'},Brave:{up:'attack',down:'speed'},Adamant:{up:'attack',down:'specialAttack'},Naughty:{up:'attack',down:'specialDefense'},
 Bold:{up:'defense',down:'attack'},Relaxed:{up:'defense',down:'speed'},Impish:{up:'defense',down:'specialAttack'},Lax:{up:'defense',down:'specialDefense'},
 Timid:{up:'speed',down:'attack'},Hasty:{up:'speed',down:'defense'},Jolly:{up:'speed',down:'specialAttack'},Naive:{up:'speed',down:'specialDefense'},
 Modest:{up:'specialAttack',down:'attack'},Mild:{up:'specialAttack',down:'defense'},Quiet:{up:'specialAttack',down:'speed'},Rash:{up:'specialAttack',down:'specialDefense'},
 Calm:{up:'specialDefense',down:'attack'},Gentle:{up:'specialDefense',down:'defense'},Sassy:{up:'specialDefense',down:'speed'},Careful:{up:'specialDefense',down:'specialAttack'}
};
const randomId=()=>typeof crypto!=='undefined'&&'randomUUID'in crypto?crypto.randomUUID():'mon-'+Math.random().toString(36).slice(2,12);
export const createIndividualValues=()=>({ivs:{hp:rand31(),attack:rand31(),defense:rand31(),specialAttack:rand31(),specialDefense:rand31(),speed:rand31()} as StatValues,evs:{hp:0,attack:0,defense:0,specialAttack:0,specialDefense:0,speed:0} as StatValues,nature:NATURES[Math.floor(Math.random()*NATURES.length)],id:randomId()});
function rand31(){return Math.floor(Math.random()*32);}
export const ensureIndividualData=(member:PartyMember):PartyMember=>{const totalXp=Math.min(1000000,member.totalXp??experienceForLevel(member.level)+member.xp);const generated=member.ivs&&member.evs&&member.nature&&member.id?{}:createIndividualValues();let level=member.level;while(level<100&&totalXp>=experienceForLevel(level+1))level++;const xp=Math.max(0,totalXp-experienceForLevel(level));let name=member.name;let species=SPECIES_DATA[name];while(species?.evolution&&level>=species.evolution.level){name=species.evolution.name;species=SPECIES_DATA[name];}const ability=species?.abilities.includes(member.ability)?member.ability:(species?.abilities[0]??member.ability);const next={...member,...generated,name,level,xp,totalXp,ability,moves:getMovesForLevel(name,level).map(entry=>entry.name),status:member.status??'none'};const stats=calculateStats(next);const ratio=member.maxHp>0?member.hp/member.maxHp:1;return {...next,maxHp:stats.hp,hp:Math.max(0,Math.min(stats.hp,Math.round(stats.hp*ratio)))};};
export const calculateStats=(member:PartyMember):StatValues=>{
 const base=BASE_STATS[member.name]??BASE_STATS.Wattlekit,ivs=member.ivs??{hp:15,attack:15,defense:15,specialAttack:15,specialDefense:15,speed:15},evs=member.evs??{hp:0,attack:0,defense:0,specialAttack:0,specialDefense:0,speed:0},nature=member.nature??'Hardy',modifier=NATURE_MODIFIERS[nature];
 const result={} as StatValues;
 (['hp','attack','defense','specialAttack','specialDefense','speed'] as StatName[]).forEach(stat=>{const core=Math.floor(((2*base[stat]+ivs[stat]+Math.floor(evs[stat]/4))*member.level)/100);const raw=stat==='hp'?core+member.level+10:core+5;result[stat]=Math.floor(raw*(modifier?.up===stat ? 1.1 : modifier?.down===stat ? 0.9 : 1));});
 return result;
};
export const awardEffortValues=(member:PartyMember,defeatedSpecies:string):PartyMember=>{
 const yieldStats:Record<string,Partial<StatValues>>={Sandile:{attack:1},Krokorok:{attack:2},Krookodile:{attack:2,speed:1},Trapinch:{attack:1},Vibrava:{attack:1,speed:1},Flygon:{attack:1,speed:2},Cacnea:{specialAttack:1},Cacturne:{attack:1,specialAttack:1},Kangaskhan:{hp:2},Cyndaquil:{specialAttack:1},Quilava:{specialAttack:1},Typhlosion:{specialAttack:3},Sandshrew:{defense:1},Sandslash:{defense:2}};
 const earned=yieldStats[defeatedSpecies]??{hp:1};const evs={...(member.evs??{hp:0,attack:0,defense:0,specialAttack:0,specialDefense:0,speed:0})};let total=Object.values(evs).reduce((a,b)=>a+b,0);
 Object.entries(earned).forEach(([key,value])=>{const stat=key as StatName;const amount=Math.min(value??0,Math.max(0,252-evs[stat]),Math.max(0,510-total));evs[stat]+=amount;total+=amount;});
 return {...member,evs};
};
export const experienceForLevel=(level:number)=>{const bounded=Math.max(1,Math.min(100,level));return bounded===1?0:Math.pow(bounded,3);};
export const experienceToNextLevel=(level:number)=>Math.max(0,experienceForLevel(Math.min(100,level+1))-experienceForLevel(level));
export const experienceProgress=(member:PartyMember)=>{const current=member.totalXp??experienceForLevel(member.level)+member.xp;const start=experienceForLevel(member.level);const needed=experienceToNextLevel(member.level);return {current,totalForLevel:needed,progress:Math.max(0,Math.min(100,needed?((current-start)/needed)*100:100)),remaining:Math.max(0,experienceForLevel(Math.min(100,member.level+1))-current)};};


export const SPECIES_CATCH_RATE:Record<string,number>={Wattlekit:180,Dustimp:140,Sandile:180,Krokorok:90,Krookodile:45,Trapinch:255,Vibrava:120,Flygon:45,Cacnea:190,Cacturne:60,Kangaskhan:45,Cyndaquil:45,Quilava:45,Typhlosion:45,Sandshrew:255,Sandslash:90};
export type CaptureBall='Poke Ball'|'Great Ball'|'Ultra Ball'|'Dusk Ball';
export const CAPTURE_BALLS:CaptureBall[]=['Poke Ball','Great Ball','Ultra Ball','Dusk Ball'];
export const STAT_STAGE_MULTIPLIER=(stage:number)=>stage>=0?(3+Math.min(6,stage))/3:3/(3+Math.max(-6,stage));
export const BALL_MULTIPLIER:Record<CaptureBall,number>={'Poke Ball':1,'Great Ball':1.5,'Ultra Ball':2,'Dusk Ball':2.5};
export const calculateCaptureChance=(name:string,currentHp:number,maxHp:number,ball:CaptureBall='Poke Ball',status:StatusCondition='none',alpha=false)=>{
 const catchRate=SPECIES_CATCH_RATE[name]??120;
 const hpFactor=Math.max(.05,1-(2/3)*Math.max(0,Math.min(1,currentHp/Math.max(1,maxHp))));
 const statusFactor=status==='sleep'||status==='freeze'?2:['paralysis','poison','burn'].includes(status)?1.5:1;
 const alphaFactor=alpha ? 0.55 : 1;
 const modified=Math.min(255,catchRate*hpFactor*BALL_MULTIPLIER[ball]*statusFactor*alphaFactor);
 return modified>=255?1:Math.max(.01,Math.min(.99,(modified+1)/256));
};
