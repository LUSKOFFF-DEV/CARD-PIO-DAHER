import {ceiaCatalog} from './ceia-catalogo.mjs?v=1';
import {days, fruitFamilies, menuRows} from './frutas-analise.mjs?v=revisao-nutri-1';
import {rows as juiceRows} from './sucos-analise.mjs?v=rotacao-sucos-1';

export {days};
export const ceiaDiets = [
  {id:'normal', label:'7 – Normal', group:'normal', fruit:['7 - Normal'], snack:['Sem restrição'], dessert:'normal'},
  {id:'dm', label:'DM / Controle glicêmico', group:'dm', fruit:['DM/CG','DM'], snack:['DM / Controle glicêmico','DM','Controle glicêmico']},
  {id:'hps', label:'Hipossódica (HPS)', group:'normal', fruit:['HPS'], snack:['Hipossódica'], dessert:'hps'},
  {id:'irc-nhd', label:'IRC não dialítico', group:'irc-nhd', fruit:['IRC não dialítico'], snack:['IRC não dialítica','DRC não dialítica']},
  {id:'irc-hd', label:'IRC dialítico', group:'normal', snack:['IRC dialítica']},
  {id:'laxante', label:'Laxante', group:'normal', fruit:['Laxante'], juice:'lax', snack:['Laxante'], dessert:'laxante'},
  {id:'constipante', label:'Constipante', group:'constipante', fruit:['Constipante'], juice:'obstip', snack:['Constipante']},
  {id:'hipograxa', label:'Hipograxa', group:'normal', snack:['Hipograxa']},
  {id:'sem-lactose', label:'Sem lactose', group:'sem-lactose', fruit:['Sem lactose / APLV'], snack:['Sem lactose']},
  {id:'aplv', label:'APLV', group:'aplv', fruit:['Sem lactose / APLV'], snack:['APLV']},
  {id:'sem-irritantes', label:'Sem irritantes gástricos', group:'sem-irritantes', fruit:['Sem irritantes'], snack:['Sem irritantes gástricos']},
  {id:'pastosa', label:'Pastosa – 6', group:'pastosa', fruit:['6','Pastosa'], snack:['Pastosa – 6'], dessert:'pastosa'},
  {id:'liq-past', label:'Líquida-pastosa (5, 4 e 3)', group:'liq-past', fruit:['Alimentos (5, 4 e 3)']},
  {id:'low-fodmaps', label:'Low FODMAPs', group:null},
  {id:'minima-residuos', label:'Mínima em resíduos', group:null}
];

const cycleDays = 28;
const norm = text => text.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
const offset = (day,n) => (day+n+cycleDays)%cycleDays;
const intersect = (a,b) => a.filter(item=>b.includes(item));
const unique = array => [...new Set(array)];

const basePatterns = {
  Abóbora:/\babobora\b/, Abobrinha:/\babobrinha\b/, Amido:/\bamido(?! de milho)\b/,
  Arroz:/\barroz\b/, Aveia:/\baveia\b/, Batata:/\bbatata(?![ -]doce)\b/, Baunilha:/\bbaunilha\b/,
  Cacau:/\b(?:cacau|chocolate)\b/, Cenoura:/\bcenoura\b/, 'Farinha láctea':/\bfarinha lactea\b/,
  Geleia:/\bgeleia\b/, Mandioca:/\bmandioca\b/, Mandioquinha:/\bmandioquinha\b/,
  Milho:/\b(?:milho|fuba)\b/, Queijo:/\bqueijo\b/, 'Bebida de soja':/\b(?:bebida|leite) de soja\b/
};

function describedBases(title) {
  const key = norm(title);
  return unique([...fruitFamilies(title),
    ...Object.entries(basePatterns).flatMap(([label,rule])=>rule.test(key)?[label]:[])]);
}

function identity(title) {
  return norm(title).replace(/^mini /,'').replace(/ batida na massa\b| sem grumos\b/g,'')
    .replace(/ sem leite$| diet$/g,'').replace(/\bcarne bovina\b/g,'carne');
}

function recipe(title,amount) {
  const kind = norm(title).split(' ')[0];
  const category = {bolo:'Bolos',mingau:'Mingaus',pao:'Pães',mini:'Pães',minirrosca:'Roscas',
    torta:'Tortas',torrada:'Torradas',pastel:'Pastéis',curau:'Curau',iogurte:'Iogurtes',
    esfiha:'Esfihas',vitamina:'Vitaminas'}[kind] ?? 'Outros preparos';
  return {id:title,title,amount,identity:identity(title),category,bases:describedBases(title)};
}

const pools = Object.fromEntries(Object.entries(ceiaCatalog).map(([id,options])=>[id,options.map(item=>recipe(...item))]));
const groupIds = Object.keys(pools);
export const poolSizes = Object.fromEntries(groupIds.map(id=>[id,new Set(pools[id].map(item=>item.identity)).size]));
const lookups = Object.fromEntries(groupIds.map(group=>[group,new Map(pools[group].map(item=>[item.id,item]))]));

export const formatDay = day => `Semana ${Math.floor(day/7)+1}, ${days[day%7].toLowerCase()}`;
export const encodeCeia = cycle => groupIds.map(group=>cycle[group].map(item=>item.id));
export function decodeCeia(snapshot) {
  if (!Array.isArray(snapshot)||snapshot.length!==groupIds.length) return null;
  const cycle = Object.fromEntries(groupIds.map((group,index)=>[group,Array.isArray(snapshot[index]) ?
    Array.from(snapshot[index],id=>lookups[group].get(id)) : []]));
  return groupIds.every(group=>cycle[group].length===cycleDays&&cycle[group].every((item,day)=>
    item&&item.identity!==cycle[group][offset(day,-1)]?.identity)) ? cycle : null;
}

export function ceiaReferences({fruits=[],juices=null,snacks=null,desserts=null}={}) {
  const references = Object.fromEntries(ceiaDiets.filter(diet=>diet.group).map(diet=>
    [diet.id,Array.from({length:cycleDays},()=>[])]));
  for (const diet of ceiaDiets.filter(diet=>diet.group)) {
    for (let day=0;day<cycleDays;day++) {
      const refs=references[diet.id][day];
      const plan=fruits[Math.floor(day/7)];
      if (plan && diet.fruit) for (const [meal,label] of [[0,'Fruta do desjejum'],[1,'Fruta do jantar'],[2,'Fruta da colação/almoço']]) {
        for (const row of menuRows(plan,meal).filter(row=>diet.fruit.includes(row[0]))) {
          const bases=fruitFamilies(row[1][day%7]??'');
          if (bases.length) refs.push({label,bases});
        }
      }
      if (juices&&diet.juice) juiceRows.forEach((row,index)=>{
        if (row.track!==diet.juice) return;
        const item=juices[index][day];
        const bases=unique([...item.bases,...describedBases(item.name)]);
        refs.push({label:`Sucos e bebidas · ${row.meal.toLowerCase()}`,bases,identity:identity(item.name)});
      });
      if (snacks&&diet.snack) for(const name of diet.snack) {
        const item=snacks[day].entries.get(name);
        if(item&&!item.pending) refs.push({label:'Lanche da tarde',bases:describedBases(item.title),identity:identity(item.title)});
      }
      if (desserts&&diet.dessert) {
        const item=desserts[day];
        refs.push({label:'Sobremesa do almoço',bases:item.flavors,identity:identity(item.label)});
      }
    }
  }
  return references;
}

function sharedWith(item,ref) {
  const result = intersect(item.bases,ref.bases);
  if (!result.length&&item.identity===ref.identity) return [item.title];
  return result;
}

function nearPenalty(item,other,gap,primary) {
  if (!other) return 0;
  if (gap===1&&item.identity===other.identity) return Infinity;
  if (primary&&gap===1&&item.category===other.category) return Infinity;
  const repeated = intersect(item.bases,other.bases).length;
  return (item.identity===other.identity ? 18 : 0) + repeated*(gap===1?10:3) +
    (item.category===other.category ? (gap===1?6:1) : 0);
}

function buildRow(group,refs,previous,week,rng) {
  const first=week===null?0:week*7,end=week===null?cycleDays:first+7,primary=group==='normal';
  let best=null,bestCost=Infinity;
  for(let attempt=0;attempt<18;attempt++) {
    const row=Array.from({length:cycleDays},(_,day)=>day>=first&&day<end?null:previous[day]);
    const uses=new Map();
    const categories=new Map();
    const add=(item,delta)=>{
      uses.set(item.identity,(uses.get(item.identity)??0)+delta);
      categories.set(item.category,(categories.get(item.category)??0)+delta);
    };
    row.filter(Boolean).forEach(item=>add(item,1));
    let score=0,remaining=900;
    const place=day=>{
      if(day===end) return !previous||row.some((item,i)=>item.id!==previous[i].id);
      if(--remaining<0)return false;
      const options=pools[group].flatMap(item=>{
        const repeats=uses.get(item.identity)??0;
        const cross=refs[day].reduce((n,ref)=>n+sharedWith(item,ref).length,0);
        if((attempt<13&&cross)||(primary&&attempt<8&&repeats))return [];
        const recent=[-3,-2,-1,1,2,3].reduce((n,gap)=>
          n+nearPenalty(item,row[offset(day,gap)],Math.abs(gap),primary),0);
        if(!Number.isFinite(recent))return [];
        const cost=cross*180+repeats*(primary?72:13)+recent+(categories.get(item.category)??0)*0.8;
        return [{item,cost,rank:cost+rng()*9}];
      }).sort((a,b)=>a.rank-b.rank);
      for(const {item,cost} of options){
        row[day]=item;
        add(item,1);
        score+=cost;
        if(place(day+1))return true;
        score-=cost;
        add(item,-1);
        row[day]=null;
        if(remaining<0)return false;
      }
      return false;
    };
    if(place(first)&&score<bestCost){best=row;bestCost=score;}
  }
  return best;
}

function seeded() {
  let seed=20261207;
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
}

function build(references,previous,week,rng) {
  const cycle={};
  for (const group of groupIds) {
    const related=ceiaDiets.filter(diet=>diet.group===group);
    const refs=Array.from({length:cycleDays},(_,day)=>related.flatMap(diet=>references[diet.id][day]));
    const row=buildRow(group,refs,previous?.[group],week,rng);
    if (!row&&!previous) return null;
    cycle[group]=row??previous[group];
  }
  if (previous&&groupIds.every(group=>cycle[group].every((item,day)=>item.id===previous[group][day].id))) return null;
  return cycle;
}

export const createCeia = (references,previous=null) => build(references,previous,null,previous?Math.random:seeded());
export const replaceCeiaWeek = (cycle,week,references) => build(references,cycle,week,Math.random);

function counts(values) {
  const tally=new Map();
  values.forEach(label=>tally.set(label,(tally.get(label)??0)+1));
  return [...tally].map(([label,count])=>({label,count})).sort((a,b)=>b.count-a.count||a.label.localeCompare(b.label,'pt-BR'));
}

export function analyzeCeia(cycle,references,dietId,week=null) {
  const diet=ceiaDiets.find(item=>item.id===dietId);
  const row=cycle[diet.group];
  const period=week===null?Array.from({length:cycleDays},(_,day)=>day):Array.from({length:7},(_,i)=>week*7+i);
  const adjacent=[],nearby=[],sameDay=[];
  let covered=0,consecutive=0;
  for (const day of period) {
    const item=row[day];
    for (let gap=1;gap<=3;gap++){
      const before=offset(day,-gap);
      if(!period.includes(before))continue;
      const other=row[before];
      const shared=intersect(item.bases,other.bases);
      const repeat=item.identity===other.identity;
      if(gap===1&&repeat)consecutive++;
      if(shared.length||repeat)(gap===1?adjacent:nearby).push({day,before,shared,repeat,title:item.title});
    }
    const refs=references[diet.id][day];
    if(refs.length)covered++;
    for(const ref of refs){
      const shared=sharedWith(item,ref);
      if(shared.length)sameDay.push({day,label:ref.label,shared});
    }
  }
  const offers=period.map(day=>row[day]);
  return {days:period.length,distinct:new Set(offers.map(item=>item.identity)).size,
    consecutive,adjacent,nearby,covered,sameDay,preparations:counts(offers.map(item=>item.title)),
    ingredients:counts(offers.flatMap(item=>item.bases)),types:counts(offers.map(item=>item.category))};
}
