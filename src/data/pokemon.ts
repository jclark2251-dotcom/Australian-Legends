export type PokemonType='Normal'|'Fire'|'Water'|'Electric'|'Grass'|'Ice'|'Fighting'|'Poison'|'Ground'|'Flying'|'Psychic'|'Bug'|'Rock'|'Ghost'|'Dragon'|'Dark'|'Steel'|'Fairy'|'Original';
export type MoveData={name:string;type:PokemonType;power:number;category:'Physical'|'Special'|'Status';cooldown:number;description:string};
export type SpeciesData={name:string;types:PokemonType[];abilities:string[];hiddenAbility?:string;moves:MoveData[];learnset?:{name:string;level:number}[];evolution?:{name:string;level:number};habitat:string};
export type PartyMember={name:string;level:number;xp:number;hp:number;maxHp:number;ability:string;moves:string[]};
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
 move('Wattle Peck','Original',19,'Physical',2.5,'A quick pecking strike.')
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
 Kangaskhan:{name:'Kangaskhan',types:['Normal'],abilities:['Early Bird','Scrappy'],hiddenAbility:'Inner Focus',moves:[MOVE_DATA.Tackle,MOVE_DATA['Tail Whip'],MOVE_DATA.Growl,MOVE_DATA.Bite,MOVE_DATA['Focus Energy'],MOVE_DATA.Headbutt,MOVE_DATA['Take Down'],MOVE_DATA.Crunch,MOVE_DATA.Endure,MOVE_DATA.Outrage],learnset:[{name:'Tackle',level:1},{name:'Tail Whip',level:1},{name:'Growl',level:4},{name:'Bite',level:12},{name:'Focus Energy',level:20},{name:'Headbutt',level:24},{name:'Take Down',level:32},{name:'Crunch',level:36},{name:'Endure',level:40},{name:'Outrage',level:48}],habitat:'Open woodland'}
};
export const TYPE_EFFECTIVENESS:Record<string,Record<string,number>>={
 Normal:{Rock:.5,Ghost:0,Steel:.5},Fire:{Fire:.5,Water:.5,Grass:2,Ice:2,Bug:2,Rock:.5,Dragon:.5,Steel:2},Water:{Fire:2,Water:.5,Grass:.5,Ground:2,Rock:2,Dragon:.5},Electric:{Water:2,Electric:.5,Grass:.5,Ground:0,Flying:2,Dragon:.5},Grass:{Fire:.5,Water:2,Grass:.5,Poison:.5,Ground:2,Flying:.5,Bug:.5,Rock:2,Dragon:.5,Steel:.5},Ice:{Fire:.5,Water:.5,Grass:2,Ground:2,Flying:2,Dragon:2,Steel:.5},Fighting:{Normal:2,Ice:2,Rock:2,Dark:2,Steel:2,Poison:.5,Flying:.5,Psychic:.5,Bug:.5,Ghost:0,Fairy:.5},Poison:{Grass:2,Poison:.5,Ground:.5,Rock:.5,Ghost:.5,Steel:0,Fairy:2},Ground:{Fire:2,Electric:2,Grass:.5,Poison:2,Flying:0,Bug:.5,Rock:2,Steel:2},Flying:{Grass:2,Fighting:2,Bug:2,Electric:.5,Rock:.5,Steel:.5},Psychic:{Fighting:2,Poison:2,Psychic:.5,Dark:0,Steel:.5},Bug:{Grass:2,Psychic:2,Dark:2,Fire:.5,Fighting:.5,Poison:.5,Flying:.5,Ghost:.5,Steel:.5,Fairy:.5},Rock:{Fire:2,Ice:2,Fighting:.5,Ground:.5,Flying:2,Bug:2,Steel:.5},Ghost:{Normal:0,Psychic:2,Ghost:2,Dark:.5},Dragon:{Dragon:2,Steel:.5,Fairy:0},Dark:{Fighting:.5,Psychic:2,Ghost:2,Dark:.5,Fairy:.5},Steel:{Fire:.5,Water:.5,Electric:.5,Ice:2,Rock:2,Fairy:2,Steel:.5},Fairy:{Fire:.5,Fighting:2,Poison:.5,Dragon:2,Dark:2,Steel:.5}
};
export const typeMultiplier=(attack:PokemonType,defenders:PokemonType[])=>defenders.reduce((total,type)=>total*(TYPE_EFFECTIVENESS[attack]?.[type]??1),1);
export const getMovesForLevel=(name:string,level:number):MoveData[]=>{const species=SPECIES_DATA[name]??SPECIES_DATA.Wattlekit;const learned=species.learnset?species.learnset.filter(entry=>entry.level<=level).map(entry=>MOVE_DATA[entry.name]).filter(Boolean):species.moves;return learned.slice(-4);};
export const createPartyMember=(name:string,level=3):PartyMember=>{const species=SPECIES_DATA[name]??SPECIES_DATA.Wattlekit;const maxHp=Math.round(70+level*5+(name==='Kangaskhan'?12:0));return {name,level,xp:0,hp:maxHp,maxHp,ability:species.abilities[0],moves:getMovesForLevel(name,level).map(entry=>entry.name)};};
export const evolveMember=(member:PartyMember):PartyMember=>{const species=SPECIES_DATA[member.name];if(!species?.evolution||member.level<species.evolution.level)return member;const next=createPartyMember(species.evolution.name,member.level);return {...next,xp:member.xp,hp:Math.min(next.maxHp,member.hp+(next.maxHp-member.maxHp)),ability:next.ability};};
