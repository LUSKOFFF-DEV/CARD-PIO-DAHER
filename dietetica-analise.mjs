import {dieteticaCatalog as catalog, publishedDieteticaCycle} from './dietetica-catalogo.mjs?v=guarnicoes-dieta-1';
export {days} from './frutas-analise.mjs?v=revisao-nutri-1';

const cycleDays = 28;
const indexes = Array.from({length:cycleDays},(_,day)=>day);
const dayAt = (day,offset) => (day+offset+cycleDays)%cycleDays;
const weekOf = day => Math.floor(day/7);
const unique = values => [...new Set(values)];
const capital = text => text[0].toLocaleUpperCase('pt-BR')+text.slice(1);
const list = words => new Intl.ListFormat('pt-BR').format(words);
const seasonings = ['cheiro-verde','gengibre','hortelã'];

const ingredientFamily = ingredient => ingredient === 'abóbora japonesa' ? 'abóbora' : ingredient;
const vegFamilies = ingredients => unique(ingredients.map(ingredientFamily).filter(item=>!seasonings.includes(item)));
const intersects = (a,b) => a.some(item=>b.includes(item));
const signature = set => set.slice().sort().join('/');
const dish = (title, ingredients, kind, protein = null, finishing = null, extra = {}) => ({
  title, ingredients, kind, protein, finishing,
  families:vegFamilies(ingredients), ...extra
});

const vegetables = key => catalog[key].map(value => {
  const [ingredients,finishing] = Array.isArray(value[0]) ? value : [value,null];
  return dish(capital(list(ingredients))+(finishing?' '+finishing:''),ingredients,'guarnicao',null,finishing);
});

function soups(key, title, kind) {
  return catalog[key].map(value => {
    const [ingredients,protein] = key === 'sopa-batida' ? value : [value,null];
    return dish(title+list(ingredients)+(protein?' com '+protein:''),ingredients,kind,protein);
  });
}

const pures = catalog.pures.map(ingredients => dish('Purê de '+list(ingredients),ingredients,'pure'));
const meals = [
  {protein:'carne bovina',base:'Patinho moído',blend:'Patinho moído triturado',items:['Patinho moído'],sauce:'molho de tomate'},
  {protein:'carne bovina',base:'Carne bovina desfiada',blend:'Carne bovina triturada',items:['Carne bovina conforme a ficha'],sauce:'molho escuro'},
  {protein:'carne bovina',base:'Carne bovina desfiada',blend:'Carne bovina triturada',items:['Carne bovina conforme a ficha'],sauce:'molho ferrugem'},
  {protein:'carne bovina',base:'Carne bovina desfiada',blend:'Carne bovina triturada',items:['Carne bovina conforme a ficha'],sauce:'molho à campanha'},
  {protein:'carne bovina',base:'Patinho moído',blend:'Patinho liquidificado com batata inglesa',items:['Patinho moído'],binder:'batata inglesa'},
  {protein:'carne bovina',base:'Patinho moído',blend:'Patinho liquidificado com abóbora',items:['Patinho moído'],binder:'abóbora'},
  {protein:'frango',base:'Frango desfiado',blend:'Frango triturado',items:['Frango conforme a ficha'],sauce:'molho de maracujá'},
  {protein:'frango',base:'Frango desfiado',blend:'Frango triturado',items:['Frango conforme a ficha'],sauce:'molho de cebola'},
  {protein:'frango',base:'Sobrecoxa desfiada',blend:'Sobrecoxa triturada',items:['Sobrecoxa de frango'],sauce:'molho de shoyu e mel'},
  {protein:'frango',base:'Sobrecoxa desfiada',blend:'Sobrecoxa triturada',items:['Sobrecoxa de frango'],sauce:'molho de açafrão'},
  {protein:'frango',base:'Frango desfiado',blend:'Frango liquidificado com batata inglesa',items:['Frango conforme a ficha'],binder:'batata inglesa'},
  {protein:'frango',base:'Frango desfiado',blend:'Frango liquidificado com abóbora',items:['Frango conforme a ficha'],binder:'abóbora'},
  {protein:'tilápia',base:'Tilápia desfiada',blend:'Tilápia triturada',items:['Filé de tilápia'],sauce:'molho de tomate'},
  {protein:'tilápia',base:'Tilápia desfiada',blend:'Tilápia liquidificada com batata inglesa',items:['Filé de tilápia'],binder:'batata inglesa'}
].map(({protein,base,blend,items,sauce,binder}) => {
  const main = base+(sauce?' ao '+sauce:'');
  const adapted = blend+(sauce?' ao '+sauce:'');
  const ingredients = dish(main,items,'proteina',protein,null,{sauce});
  const texture = dish(adapted,binder?[...items,binder]:items,'proteina4',protein,null,{sauce});
  return {...ingredients, adapted:texture, id:main+' / '+adapted};
});

// Keys follow the order of the rows in the weekly menu.
const groups = [
  {ids:['constipante','laxante'], options:[
    vegetables('guarnicao-constipante'), vegetables('guarnicao-laxante')
  ], kind:'guarnicoes', mix:(a,b)=>!intersects(a.families,b.families)},
  {ids:['sopa-pedacos','sopa-batida','sopa-hps'], options:[
    soups('sopa-pedacos','Sopa em pedaços de ','sopa-pedacos'),
    soups('sopa-batida','Sopa batida de ','sopa-batida'),
    soups('sopa-hps','Sopa batida HPS de ','sopa-hps')
  ], kind:'sopas', mix:(a,b)=>signature(a.families)!==signature(b.families)},
  {ids:['pure1','pure2','pure3','pure4'], options:[pures,pures,pures,pures],
    kind:'pures', mix:(a,b)=>!intersects(a.families,b.families)},
  {ids:['proteina-almoco','proteina-jantar'], options:[meals,meals.filter(item=>item.protein!=='tilápia')],
    kind:'proteinas', mix:(a,b)=>(a.protein==='carne bovina')!==(b.protein==='carne bovina') && (!a.sauce || a.sauce!==b.sauce)}
];
const idFor = item => item.id ?? item.title;
const makeRow = (id,label,shortLabel = label,adapted = false) => ({id,label,shortLabel,adapted});
export const menuSections = [
  {title:'Guarnições e sopas', rows:[
    makeRow('constipante','Guarnição constipante'),makeRow('laxante','Guarnição laxante'),
    makeRow('sopa-pedacos','Sopa com pedaços'),makeRow('sopa-batida','Sopa batida · Nível 3'),
    makeRow('sopa-hps','Sopa batida HPS · Nível 3')
  ]},
  {title:'Almoço', rows:[
    makeRow('proteina-almoco','Proteína · Níveis 5 e 6','Almoço · Proteína 5 e 6'),
    makeRow('proteina-almoco','Proteína · Nível 4','Almoço · Proteína 4',true),
    makeRow('pure1','Purê 1 · Níveis 4 e 5','Almoço · Purê 1'),
    makeRow('pure2','Purê 2 · Níveis 4 e 5','Almoço · Purê 2')
  ]},
  {title:'Jantar', rows:[
    makeRow('proteina-jantar','Proteína · Níveis 5 e 6','Jantar · Proteína 5 e 6'),
    makeRow('proteina-jantar','Proteína · Nível 4','Jantar · Proteína 4',true),
    makeRow('pure3','Purê 3 · Níveis 4 e 5','Jantar · Purê 3'),
    makeRow('pure4','Purê 4 · Níveis 4 e 5','Jantar · Purê 4')
  ]}
];

const fixed = [
  dish('Arroz pastoso e feijão batido',['Arroz','Feijão'],'arroz-pastoso'),
  dish('Arroz batido e feijão batido',['Arroz','Feijão'],'arroz-batido')
];
export const fixedRows = fixed.map((item,index)=>({...makeRow('fixo-'+index,['Acompanhamentos · Níveis 5 e 6','Acompanhamentos · Nível 4'][index]),item}));
export const menuRows = [...menuSections.flatMap(section=>section.rows), ...fixedRows];
export const recipeRows = menuRows.map(row=>({...row,label:row.shortLabel}));
export const offer = (cycle,row,day) => row.item ?? (row.adapted ? cycle[row.id][day].adapted : cycle[row.id][day]);
const fields = groups.flatMap(group=>group.ids);
const isSameRecipe = (a,b) => idFor(a)===idFor(b);

function seeded(seed) {
  return () => {
    seed = (Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
}

function adjacentOK(group, item, neighbor, sameSlot) {
  if (group.kind === 'guarnicoes') return sameSlot ? !intersects(item.families,neighbor.families) : !isSameRecipe(item,neighbor);
  if (group.kind === 'proteinas') {
    if (sameSlot && (item.protein==='carne bovina')===(neighbor.protein==='carne bovina')) return false;
    return item.title!==neighbor.title && item.adapted.title!==neighbor.adapted.title;
  }
  if (group.kind === 'pures' && sameSlot) return !intersects(item.families,neighbor.families);
  if (group.kind === 'sopas' && sameSlot && item.protein && item.protein===neighbor.protein) return false;
  return !isSameRecipe(item,neighbor);
}

function respectsSlot(group, values, slot, day, candidate) {
  const row = values[slot];
  const span = indexes.slice(weekOf(day)*7,weekOf(day)*7+7);
  const duplicate = group.kind === 'proteinas'
    ? item => item.title === candidate.title || item.adapted.title === candidate.adapted.title
    : item => isSameRecipe(item,candidate);
  if (span.some(index=>index!==day&&row[index]&&duplicate(row[index]))) return false;
  if ([-3,-2,2,3].some(offset=>row[dayAt(day,offset)] && duplicate(row[dayAt(day,offset)]))) return false;
  return [-1,1].every(offset=>values.every((other,index)=>{
    const neighbor = other[dayAt(day,offset)];
    return !neighbor || adjacentOK(group,candidate,neighbor,index===slot);
  }));
}

function drawGroup(group, previous, daysToFill, random) {
  const targets = new Set(daysToFill);
  for (let attempt=0; attempt<32; attempt++) {
    const values = group.ids.map(id=>indexes.map(day=>targets.has(day)?null:previous?.[id][day]??null));
    let budget = 13000;
    function fill(step) {
      if (step===daysToFill.length*values.length) return true;
      if (budget--<=0) return false;
      const slot = step%values.length;
      const day = daysToFill[Math.floor(step/values.length)];
      const row = values[slot];
      const assigned = values.slice(0,slot).map(other=>other[day]);
      const options = group.options[slot].filter(candidate=>
        assigned.every(other=>group.mix(other,candidate)) && respectsSlot(group,values,slot,day,candidate));
      const rank = options.map(item=>{
        let cost = random()*3 + row.filter(other=>other&&isSameRecipe(item,other)).length*4;
        for (const offset of [-3,-2,-1,1,2,3]) {
          const neighbor = row[dayAt(day,offset)];
          if (!neighbor) continue;
          if (intersects(item.families,neighbor.families)) cost+=2/Math.abs(offset);
          if (item.protein && item.protein===neighbor.protein) cost+=7/Math.abs(offset);
        }
        for (const other of assigned) {
          if (group.kind==='sopas') cost+=item.families.filter(name=>other.families.includes(name)).length*5;
        }
        if (item.protein) cost += row.filter(other=>other?.protein===item.protein).length*(item.protein==='tilápia'?2.5:0.5);
        if (item.protein==='tilápia' && row.some((other,index)=>other?.protein==='tilápia'&&weekOf(index)===weekOf(day))) cost+=16;
        if (previous?.[group.ids[slot]][day] && isSameRecipe(previous[group.ids[slot]][day],item)) cost+=6;
        return {item,cost};
      }).sort((a,b)=>a.cost-b.cost);
      for (const {item} of rank) {
        row[day]=item;
        if (fill(step+1)) return true;
        row[day]=null;
        if (budget<=0) return false;
      }
      return false;
    }
    if (fill(0)) return Object.fromEntries(group.ids.map((id,index)=>[id,values[index]]));
  }
  return null;
}

function balanceSoups(group, cycle, daysToFill, random) {
  const values = group.ids.map(id=>cycle[id]);
  const common = ['batata inglesa','cenoura','chuchu'];
  const dayCost = day => {
    const meals = values.map(row=>row[day]);
    const occurrence = ingredient => meals.filter(item=>item.families.includes(ingredient)).length;
    const sameDay = common.reduce((sum,name)=>{
      const count = occurrence(name);
      return sum+(count ? 10+count : 0);
    },0);
    const consecutive = meals.reduce((sum,item,slot)=>
      sum+item.families.filter(name=>values[slot][dayAt(day,-1)].families.includes(name)).length,0);
    return sameDay+2*consecutive;
  };
  const valid = (slot,day) => respectsSlot(group,values,slot,day,values[slot][day]) &&
    values.every((row,index)=>index===slot||group.mix(row[day],values[slot][day]));
  const pick = list => list[Math.floor(random()*list.length)];
  const recurrenceCost = row => 3*(row.length-new Set(row.map(idFor)).size);
  for (let attempt=0; attempt<daysToFill.length*180; attempt++) {
    const slot = Math.floor(random()*values.length);
    const row = values[slot];
    const day = pick(daysToFill);
    const other = pick(daysToFill);
    const swapping = day!==other && random()<0.4;
    const old = row[day], oldOther = row[other];
    const candidate = swapping ? oldOther : pick(group.options[slot]);
    if (candidate===old) continue;
    const affected = unique([day,dayAt(day,1),...(swapping?[other,dayAt(other,1)]:[])]);
    const previousCost = affected.reduce((sum,index)=>sum+dayCost(index),0)+recurrenceCost(row);
    row[day] = candidate;
    if (swapping) row[other] = old;
    if (!valid(slot,day) || (swapping&&!valid(slot,other)) ||
        affected.reduce((sum,index)=>sum+dayCost(index),0)+recurrenceCost(row)>=previousCost) {
      row[day] = old;
      if (swapping) row[other] = oldOther;
    }
  }
}

export function makeCycle(previous = null, week = null, random) {
  if (!previous && week===null && !random) {
    const published = decodeCycle(publishedDieteticaCycle);
    if (published) return published;
  }
  random ??= previous ? Math.random : seeded(1427);
  const daysToFill = week===null ? indexes : indexes.slice(week*7,week*7+7);
  const cycle = {};
  for (const group of groups) {
    const result = drawGroup(group,previous,daysToFill,random);
    if (!result) return null;
    if (group.kind==='sopas') balanceSoups(group,result,daysToFill,random);
    Object.assign(cycle,result);
  }
  return cycle;
}
export const encodeCycle = cycle => fields.map(field=>cycle[field].map(idFor));
export function decodeCycle(snapshot) {
  if (!Array.isArray(snapshot)) return null;
  // Older saved and shared cycles start with the two retired garnish rows.
  const rows = snapshot.length===fields.length+2 ? snapshot.slice(2) : snapshot;
  if (rows.length!==fields.length) return null;
  const cycle = {};
  let field = 0;
  for (const group of groups) {
    const values = group.ids.map((id,slot)=>{
      const lookup = new Map(group.options[slot].map(item=>[idFor(item),item]));
      const encoded = rows[field++];
      const items = Array.isArray(encoded)?Array.from(encoded,value=>lookup.get(value)):[];
      cycle[id]=items;
      return items;
    });
    if (values.some(row=>row.length!==cycleDays||row.some(item=>!item))) return null;
    for (const day of indexes) {
      for (const [slot,row] of values.entries()) {
        const item=row[day];
        if (!respectsSlot(group,values,slot,day,item)||values.slice(0,slot).some(other=>!group.mix(other[day],item))) return null;
      }
    }
  }
  return cycle;
}

export const analysisGroups = {
  guarnicoes:'Guarnições',sopas:'Sopas',pures:'Purês',proteinas:'Proteínas'
};

export function reviewCycle(cycle, selected, period = null) {
  const days = period===null?indexes:indexes.slice(period*7,period*7+7);
  const group = groups.find(item=>item.kind===selected);
  const items = days.flatMap(day=>group.ids.map(id=>cycle[id][day]));
  const distinct = new Set(items.map(item=>item.title)).size;
  const ingredientCounts = new Map();
  const repeat = [];
  const consecutive = [];
  const duplicateDay = [];
  for (const day of days) {
    const entries = group.ids.map(id=>cycle[id][day]);
    const families = item => selected==='proteinas' ? [item.protein] : [...item.families,...(item.protein?[item.protein]:[])];
    const dayFamilies = unique(entries.flatMap(families));
    for (const name of dayFamilies) ingredientCounts.set(name,(ingredientCounts.get(name)??0)+1);
    const same = entries.some((item,index)=>entries.slice(0,index).some(other=>!group.mix(item,other)));
    if (same) duplicateDay.push(day);
    const prior = dayAt(day,-1);
    const overlap = unique(group.ids.flatMap(id=>families(cycle[id][day]).filter(name=>families(cycle[id][prior]).includes(name))));
    if (overlap.length) consecutive.push({day,prior,ingredients:overlap});
    for (const id of group.ids) {
      const slot = cycle[id][day];
      for (const offset of [1,2,3]) {
        const before = dayAt(day,-offset);
        if (slot.title===cycle[id][before].title) repeat.push({day,before,title:slot.title,id});
      }
    }
  }
  const counts = [...ingredientCounts].map(([name,count])=>({name,count})).sort((a,b)=>b.count-a.count || a.name.localeCompare(b.name,'pt-BR'));
  return {days:days.length, offers:items.length, distinct, counts, repeat, consecutive, duplicateDay};
}
