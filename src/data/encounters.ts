export type AustralianRegion = 'Red Centre' | 'Outback' | 'Tropical North' | 'East Coast' | 'Southern Australia' | 'Great Barrier Reef' | 'Tasmania';
export type EncounterRarity = 'Common' | 'Uncommon' | 'Rare';
export type EncounterBehaviour = 'curious' | 'patrol' | 'burrow' | 'forage' | 'roam' | 'shoreline' | 'flock';
export type EncounterWeather = 'Clear' | 'Overcast' | 'Rain' | 'Dust';
export type EncounterDefinition = {
  species: string;
  region: AustralianRegion;
  habitat: string;
  weight: number;
  minLevel: number;
  maxLevel: number;
  rarity: EncounterRarity;
  activePeriods: Array<'day' | 'night' | 'dawn' | 'dusk' | 'any'>;
  weather?: EncounterWeather[];
  behaviour: EncounterBehaviour;
  alphaChance?: number;
};

export const REGIONAL_ENCOUNTERS: Record<AustralianRegion, EncounterDefinition[]> = {
  'Red Centre': [
    { species:'Wattlekit', region:'Red Centre', habitat:'Spinifex and open red-earth scrub', weight:28, minLevel:2, maxLevel:5, rarity:'Common', activePeriods:['any'], behaviour:'curious' },
    { species:'Sandile', region:'Red Centre', habitat:'Sun-warmed dry creek beds', weight:24, minLevel:4, maxLevel:8, rarity:'Uncommon', activePeriods:['day','dawn','dusk'], behaviour:'patrol' },
    { species:'Trapinch', region:'Red Centre', habitat:'Loose red sand and dune edges', weight:22, minLevel:3, maxLevel:7, rarity:'Common', activePeriods:['night','dusk'], weather:['Clear','Overcast','Dust'], behaviour:'burrow' },
    { species:'Cacnea', region:'Red Centre', habitat:'Dry thorn scrub and stony flats', weight:18, minLevel:3, maxLevel:7, rarity:'Common', activePeriods:['day','dawn'], weather:['Clear','Dust'], behaviour:'forage' },
    { species:'Kangaskhan', region:'Red Centre', habitat:'Open woodland and waterhole margins', weight:8, minLevel:6, maxLevel:10, rarity:'Rare', activePeriods:['dawn','dusk'], behaviour:'roam', alphaChance:0.035 },
    { species:'Cyndaquil', region:'Red Centre', habitat:'Warm rocky scrub and sheltered red-earth slopes', weight:8, minLevel:3, maxLevel:7, rarity:'Uncommon', activePeriods:['day','dawn'], weather:['Clear','Overcast','Dust'], behaviour:'forage' },
    { species:'Sandshrew', region:'Red Centre', habitat:'Loose red sand and dry creek banks', weight:22, minLevel:3, maxLevel:7, rarity:'Common', activePeriods:['day','dawn','dusk'], weather:['Clear','Overcast','Dust'], behaviour:'burrow' },
    { species:'Sandslash', region:'Red Centre', habitat:'Rocky desert ridges and stony gullies', weight:4, minLevel:12, maxLevel:17, rarity:'Rare', activePeriods:['dusk','night'], weather:['Clear','Dust'], behaviour:'patrol', alphaChance:0.035 },
  ],
  Outback: [
    { species:'Krookodile', region:'Outback', habitat:'Dry river channels and rocky gorges', weight:18, minLevel:16, maxLevel:25, rarity:'Rare', activePeriods:['day','dusk'], behaviour:'patrol' },
    { species:'Cacnea', region:'Outback', habitat:'Arid scrubland', weight:25, minLevel:8, maxLevel:15, rarity:'Common', activePeriods:['day'], weather:['Clear','Dust'], behaviour:'forage' },
    { species:'Camerupt', region:'Outback', habitat:'Volcanic ranges and hot rock fields', weight:12, minLevel:18, maxLevel:27, rarity:'Rare', activePeriods:['day','dusk'], weather:['Clear','Dust'], behaviour:'roam' },
    { species:'Flygon', region:'Outback', habitat:'Remote desert dunes', weight:5, minLevel:28, maxLevel:38, rarity:'Rare', activePeriods:['day','night'], weather:['Clear','Dust'], behaviour:'roam', alphaChance:0.04 },
    { species:'Sandile', region:'Outback', habitat:'Dry creek beds', weight:25, minLevel:9, maxLevel:16, rarity:'Uncommon', activePeriods:['day','dawn'], behaviour:'patrol' },
    { species:'Trapinch', region:'Outback', habitat:'Deep sand pockets', weight:15, minLevel:8, maxLevel:14, rarity:'Uncommon', activePeriods:['night','dusk'], behaviour:'burrow' },
    { species:'Cyndaquil', region:'Outback', habitat:'Warm volcanic rock fields and dry woodland', weight:9, minLevel:9, maxLevel:15, rarity:'Uncommon', activePeriods:['day','dawn'], weather:['Clear','Dust'], behaviour:'forage' },
    { species:'Sandshrew', region:'Outback', habitat:'Deep sandy creek beds', weight:22, minLevel:9, maxLevel:15, rarity:'Common', activePeriods:['day','dusk'], weather:['Clear','Dust'], behaviour:'burrow' },
    { species:'Sandslash', region:'Outback', habitat:'Rocky gorge slopes and desert ridges', weight:8, minLevel:17, maxLevel:24, rarity:'Rare', activePeriods:['dusk','night'], behaviour:'patrol', alphaChance:0.04 },
  ],
  'Tropical North': [
    { species:'Tropius', region:'Tropical North', habitat:'Rainforest canopy clearings', weight:12, minLevel:15, maxLevel:23, rarity:'Rare', activePeriods:['day'], weather:['Clear','Overcast','Rain'], behaviour:'roam' },
    { species:'Croagunk', region:'Tropical North', habitat:'Muddy rainforest pools', weight:24, minLevel:10, maxLevel:18, rarity:'Common', activePeriods:['night','dusk'], weather:['Rain','Overcast'], behaviour:'forage' },
    { species:'Pelipper', region:'Tropical North', habitat:'Estuaries and mangrove waterways', weight:22, minLevel:12, maxLevel:20, rarity:'Uncommon', activePeriods:['day'], weather:['Clear','Overcast','Rain'], behaviour:'flock' },
    { species:'Psyduck', region:'Tropical North', habitat:'Creeks and shaded billabongs', weight:28, minLevel:8, maxLevel:16, rarity:'Common', activePeriods:['any'], behaviour:'shoreline' },
    { species:'Wailmer', region:'Tropical North', habitat:'Coastal bays', weight:8, minLevel:18, maxLevel:26, rarity:'Rare', activePeriods:['day'], behaviour:'shoreline' },
  ],
  'East Coast': [
    { species:'Komala', region:'East Coast', habitat:'Eucalyptus forest canopy', weight:16, minLevel:12, maxLevel:20, rarity:'Uncommon', activePeriods:['day'], behaviour:'forage' },
    { species:'Psyduck', region:'East Coast', habitat:'Forest creeks and lagoons', weight:24, minLevel:7, maxLevel:14, rarity:'Common', activePeriods:['any'], behaviour:'shoreline' },
    { species:'Shroomish', region:'East Coast', habitat:'Damp leaf litter and shaded forest floor', weight:22, minLevel:8, maxLevel:15, rarity:'Common', activePeriods:['night','dawn'], weather:['Overcast','Rain'], behaviour:'forage' },
    { species:'Pelipper', region:'East Coast', habitat:'Coastal wetlands', weight:15, minLevel:12, maxLevel:20, rarity:'Uncommon', activePeriods:['day'], behaviour:'flock' },
    { species:'Kangaskhan', region:'East Coast', habitat:'Open forest and woodland edges', weight:7, minLevel:18, maxLevel:26, rarity:'Rare', activePeriods:['dawn','dusk'], behaviour:'roam' },
    { species:'Wooloo', region:'East Coast', habitat:'Pastureland and grassy clearings', weight:16, minLevel:6, maxLevel:13, rarity:'Common', activePeriods:['day'], behaviour:'forage' },
  ],
  'Southern Australia': [
    { species:'Mareep', region:'Southern Australia', habitat:'Open pasture and grassy hills', weight:26, minLevel:8, maxLevel:16, rarity:'Common', activePeriods:['day'], behaviour:'forage' },
    { species:'Wooloo', region:'Southern Australia', habitat:'Rolling farmland', weight:28, minLevel:7, maxLevel:15, rarity:'Common', activePeriods:['day','dawn'], behaviour:'roam' },
    { species:'Ampharos', region:'Southern Australia', habitat:'Rocky grassland ridges', weight:5, minLevel:24, maxLevel:32, rarity:'Rare', activePeriods:['night'], behaviour:'roam' },
    { species:'Shroomish', region:'Southern Australia', habitat:'Damp gullies and forest floor', weight:15, minLevel:9, maxLevel:16, rarity:'Uncommon', activePeriods:['night','dawn'], weather:['Rain','Overcast'], behaviour:'forage' },
    { species:'Komala', region:'Southern Australia', habitat:'Sheltered eucalyptus groves', weight:12, minLevel:13, maxLevel:21, rarity:'Uncommon', activePeriods:['day'], behaviour:'forage' },
    { species:'Corsola', region:'Southern Australia', habitat:'Sheltered southern coves', weight:8, minLevel:18, maxLevel:26, rarity:'Rare', activePeriods:['day'], behaviour:'shoreline' },
  ],
  'Great Barrier Reef': [
    { species:'Corsola', region:'Great Barrier Reef', habitat:'Shallow coral gardens', weight:30, minLevel:12, maxLevel:20, rarity:'Common', activePeriods:['day'], weather:['Clear','Overcast'], behaviour:'shoreline' },
    { species:'Wailmer', region:'Great Barrier Reef', habitat:'Outer reef and open water', weight:18, minLevel:16, maxLevel:25, rarity:'Uncommon', activePeriods:['day','dusk'], behaviour:'shoreline' },
    { species:'Lapras', region:'Great Barrier Reef', habitat:'Deep channels and offshore reef edges', weight:5, minLevel:28, maxLevel:38, rarity:'Rare', activePeriods:['dawn','dusk'], behaviour:'shoreline', alphaChance:0.035 },
    { species:'Pelipper', region:'Great Barrier Reef', habitat:'Islands and coastal lagoons', weight:22, minLevel:12, maxLevel:20, rarity:'Common', activePeriods:['day'], behaviour:'flock' },
    { species:'Psyduck', region:'Great Barrier Reef', habitat:'Mangrove inlets', weight:25, minLevel:9, maxLevel:16, rarity:'Common', activePeriods:['any'], behaviour:'shoreline' },
  ],
  Tasmania: [
    { species:'Lapras', region:'Tasmania', habitat:'Cold coastal waters', weight:8, minLevel:25, maxLevel:36, rarity:'Rare', activePeriods:['dawn','day'], behaviour:'shoreline' },
    { species:'Wooloo', region:'Tasmania', habitat:'Cool green pastures', weight:28, minLevel:10, maxLevel:18, rarity:'Common', activePeriods:['day'], behaviour:'roam' },
    { species:'Mareep', region:'Tasmania', habitat:'Open upland grassland', weight:22, minLevel:10, maxLevel:18, rarity:'Common', activePeriods:['day'], behaviour:'forage' },
    { species:'Komala', region:'Tasmania', habitat:'Eucalyptus woodland', weight:16, minLevel:14, maxLevel:22, rarity:'Uncommon', activePeriods:['day'], behaviour:'forage' },
    { species:'Corsola', region:'Tasmania', habitat:'Sheltered rocky coves', weight:10, minLevel:20, maxLevel:28, rarity:'Uncommon', activePeriods:['day'], behaviour:'shoreline' },
  ],
};

export const getTimePeriod = (hour:number):'day'|'night'|'dawn'|'dusk' => {
  if (hour >= 5 && hour < 7) return 'dawn';
  if (hour >= 17 && hour < 20) return 'dusk';
  if (hour >= 7 && hour < 17) return 'day';
  return 'night';
};

export const getAvailableEncounters = (region:AustralianRegion,hour:number,weather:EncounterWeather) => {
  const period=getTimePeriod(hour);
  return REGIONAL_ENCOUNTERS[region].filter(entry =>
    (entry.activePeriods.includes('any') || entry.activePeriods.includes(period)) &&
    (!entry.weather || entry.weather.includes(weather))
  );
};

export const rollEncounter = (region:AustralianRegion,hour:number,weather:EncounterWeather,random=Math.random) => {
  const pool=getAvailableEncounters(region,hour,weather);
  if(!pool.length)return null;
  const total=pool.reduce((sum,entry)=>sum+entry.weight,0);
  let roll=random()*total;
  const selected=pool.find(entry=>{roll-=entry.weight;return roll<0;})??pool[pool.length-1];
  const level=selected.minLevel+Math.floor(random()*(selected.maxLevel-selected.minLevel+1));
  const alphaChance=selected.alphaChance??0.018;
  return {
    ...selected,
    level,
    alpha:random()<alphaChance,
    shiny:random()<1/1024,
  };
};
