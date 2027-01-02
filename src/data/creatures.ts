export type FieldSpecies = { name:string; habitat:string; type:string; region:string; status:'planned'|'prototype' };

// Initial Australian regional roster shortlist. These are catalogue entries; individual wild spawns are being added in later encounter passes.
export const FIELD_SPECIES:FieldSpecies[] = [
 {name:'Kangaskhan',habitat:'Open woodland',type:'Normal',region:'Red Centre',status:'planned'},
 {name:'Komala',habitat:'Eucalyptus forest',type:'Normal',region:'East Coast',status:'planned'},
 {name:'Flygon',habitat:'Desert dunes',type:'Ground / Dragon',region:'Red Centre',status:'planned'},
 {name:'Krookodile',habitat:'Dry riverbeds',type:'Ground / Dark',region:'Outback',status:'planned'},
 {name:'Tropius',habitat:'Tropical rainforest',type:'Grass / Flying',region:'Tropical North',status:'planned'},
 {name:'Camerupt',habitat:'Volcanic ranges',type:'Fire / Ground',region:'Outback',status:'planned'},
 {name:'Pelipper',habitat:'Coastal wetlands',type:'Water / Flying',region:'East Coast',status:'planned'},
 {name:'Ampharos',habitat:'Grassland and farms',type:'Electric',region:'Southern Australia',status:'planned'},
 {name:'Lapras',habitat:'Reefs and open water',type:'Water / Ice',region:'Great Barrier Reef',status:'planned'},
 {name:'Sandile',habitat:'Desert scrub',type:'Ground / Dark',region:'Red Centre',status:'planned'},
 {name:'Trapinch',habitat:'Red sand country',type:'Ground',region:'Red Centre',status:'planned'},
 {name:'Cacnea',habitat:'Arid scrubland',type:'Grass',region:'Outback',status:'planned'},
 {name:'Psyduck',habitat:'Creeks and billabongs',type:'Water',region:'East Coast',status:'planned'},
 {name:'Croagunk',habitat:'Muddy wetlands',type:'Poison / Fighting',region:'Tropical North',status:'planned'},
 {name:'Mareep',habitat:'Open pasture',type:'Electric',region:'Southern Australia',status:'planned'},
 {name:'Wooloo',habitat:'Rolling farmland',type:'Normal',region:'Southern Australia',status:'planned'},
 {name:'Shroomish',habitat:'Damp forest floor',type:'Grass',region:'East Coast',status:'planned'},
 {name:'Corsola',habitat:'Coral reefs',type:'Water / Rock',region:'Great Barrier Reef',status:'planned'},
 {name:'Wailmer',habitat:'Coastal waters',type:'Water',region:'Great Barrier Reef',status:'planned'},
 {name:'Cyndaquil',habitat:'Warm rocky scrub and sheltered volcanic slopes',type:'Fire',region:'Red Centre',status:'planned'},
 {name:'Sandshrew',habitat:'Loose red sand and dry creek banks',type:'Ground',region:'Red Centre',status:'planned'},
 {name:'Sandslash',habitat:'Rocky desert ridges and stony gullies',type:'Ground',region:'Outback',status:'planned'},
 {name:'Wattlekit',habitat:'Red Centre bushland',type:'Original prototype',region:'Red Centre',status:'prototype'},
 {name:'Dustimp',habitat:'Rocky outcrops',type:'Original prototype',region:'Red Centre',status:'prototype'},
];
