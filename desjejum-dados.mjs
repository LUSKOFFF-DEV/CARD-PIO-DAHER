const milks = 'Leite zero lactose';
const soy = 'Bebida de soja conforme ficha';
const coffee = 'Café sem açúcar';
const tea = 'Chá ou suco conforme ficha';
const minas = 'Queijo minas zero lactose';
const egg = 'Ovo mexido';
const butter = 'Manteiga zero lactose · 1 sachê';
const jam = 'Geleia · 1 sachê';
const dietJam = 'Geleia diet · 1 sachê';
const noButter = 'Pão sem manteiga';
const combos = (...items) => items;
const fixedPair = (cup,alternate,first,second) => combos([cup,first],[alternate,second]);
const standard = (one = butter,two = jam) => fixedPair(coffee,milks,one,two);
const lowResidue = 'Confira a fruta planejada e a apresentação prescrita.';
const solid = 'Fruta do dia';

export const breakfastTracks = {
  tradicional:{label:'Pães tradicionais',pool:['Pão francês','Pão brioche','Pão de forma']},
  integral:{label:'Pães integrais · DM e laxante',pool:['Pão francês integral','Pão de forma integral']},
  macio:{label:'Pães · 7C e nível 6',pool:['Pão brioche','Pão de forma']},
  semManteiga:{label:'Pães sem manteiga',pool:['Pão francês sem manteiga','Pão de forma sem manteiga']},
  mingau:{label:'Mingau · níveis 5, 4 e 3',pool:['Mingau de aveia','Mingau de amido de milho','Mingau de fubá']}
};

const diet = (id,label,base,protein,variants,fruit,fruitHint=solid,note='') => ({
  id,label,base,protein,variants,fruit,fruitHint,note
});

export const breakfastDiets = [
  diet('normal','Sem restrição','tradicional',minas,standard(),'7 - Normal'),
  diet('dm','Diabetes','integral',minas,standard(butter,dietJam),'DM/CG'),
  diet('cg','Controle glicêmico','tradicional',minas,standard(butter,dietJam),'DM/CG'),
  diet('hps','Hipossódica (HPS)','Pão francês sem sal',minas,standard('Manteiga sem sal zero lactose · 1 sachê',jam),'HPS',
    solid,'Confira os produtos padronizados para HPS.'),
  diet('drc','DRC não dialítico','Pão francês sem sal',egg,combos([tea,'Geleia · 2 sachês']),'IRC não dialítico',solid,
    'Use a fruta e a bebida previstas para a dieta na ficha do SND.'),
  diet('laxante','Laxante','integral',minas,standard(),'Laxante'),
  diet('constipante','Constipante','semManteiga','',combos([tea,'Geleia · 2 sachês']),'Constipante'),
  diet('sem-lactose','Sem lactose','semManteiga',egg,fixedPair(coffee,milks,'Geleia · 2 sachês','Geleia · 2 sachês'),'Sem lactose / APLV'),
  diet('aplv','APLV','semManteiga',egg,fixedPair(coffee,tea,'Geleia · 2 sachês','Geleia · 2 sachês'),'Sem lactose / APLV',solid,
    'Use pão, geleia e insumos homologados para APLV. Confira a advertência de leite e controle o contato cruzado.'),
  diet('sem-irritantes','Sem irritantes gástricos','semManteiga',egg,fixedPair(tea,soy,'Geleia diet · 2 sachês','Geleia diet · 2 sachês'),'Sem irritantes','Fruta macia conforme ficha'),
  diet('hpgr','Hipograxa','tradicional',minas,standard('Geleia diet · 2 sachês','Geleia diet · 2 sachês'),'HPGX'),
  diet('fodmap','Low FODMAPs','Tapioca ou cuscuz conforme ficha',egg,standard('Geleia · 2 sachês','Geleia · 2 sachês'),'Low FODMAPs',solid,
    'Confira o tipo de cuscuz, a geleia e a porção previstos pelo SND.'),
  diet('residuos','Mínima em resíduos','semManteiga',egg,fixedPair('Chá conforme ficha',soy,'Geleia diet · 2 sachês','Geleia diet · 2 sachês'),'Mínima em resíduos',solid,lowResidue),
  diet('7c','Alimentos · 7C','macio',minas,standard(),'7C','Fruta macia conforme ficha'),
  diet('6','Alimentos · Nível 6','macio',minas,standard(),'6','Fruta macia conforme ficha'),
  diet('345','Alimentos · Níveis 5, 4 e 3','mingau','',standard('',''),null,'Papa de fruta conforme ficha'),
  diet('liquida','Líquida completa','Mingau conforme ficha','',standard('',''),null,'Vitamina de frutas conforme ficha'),
  diet('prova','Líquida de prova','','',combos(['Chá claro conforme ficha','']),null,'')
];

const weekdays = 7;
const total = 28;
const indexes = Array.from({length:total},(_,i)=>i);
const keys = Object.keys(breakfastTracks);
const wrap = index => (total+index)%total;
const seeded = () => {
  let value=48197;
  return () => {
    value=(Math.imul(value,1664525)+1013904223)>>>0;
    return value/4294967296;
  };
};

export function createBreakfast(previous=null, week=null, random=previous?Math.random:seeded()) {
  const targets = week===null?indexes:indexes.slice(week*weekdays,(week+1)*weekdays);
  return keys.map((id,track)=>{
    const {pool}=breakfastTracks[id];
    const row=previous?.[track].slice()??Array(total).fill(null);
    for (const day of targets) row[day]=null;
    for (const day of targets) {
      const candidates=pool.filter(value=>row[wrap(day-1)]!==value&&row[wrap(day+1)]!==value);
      const ranks=candidates.map(value=>({
        value,cost:row.filter(label=>label===value).length*2+
          (row[wrap(day-2)]===value?3:0)+(previous?.[track][day]===value?1:0)+random()
      })).sort((a,b)=>a.cost-b.cost);
      row[day]=ranks[0].value;
    }
    return row;
  });
}

export function decodeBreakfast(snapshot) {
  if (!Array.isArray(snapshot)||snapshot.length!==keys.length) return null;
  const valid=snapshot.every((row,index)=>Array.isArray(row)&&row.length===total&&indexes.every(day=>
    breakfastTracks[keys[index]].pool.includes(row[day])&&row[day]!==row[wrap(day-1)]));
  return valid?snapshot:null;
}

export const breadFor = (cycle, dietOrTrack, day) =>
  keys.includes(dietOrTrack) ? cycle[keys.indexOf(dietOrTrack)][day] : dietOrTrack;

export const medicalDishes = {
  feijoada:{title:'Feijoada',family:'Suína',cut:'Costelinha, pé, rabo, orelha e lombo suínos, calabresa e bacon',
    ingredients:['Feijão-preto','Costelinha suína','Pé suíno','Rabo suíno','Orelha suína','Lombo suíno','Linguiça calabresa','Bacon','Cebola','Alho','Louro','Água'],
    method:'Prepare as carnes da ficha e dessalgue as que vierem salgadas. Cozinhe o feijão com o louro, acrescente as carnes no tempo indicado para cada corte e finalize com cebola e alho refogados.',
    source:['Panelinha · Técnica de feijoada','https://panelinha.com.br/receita/feijoada-na-pressao']},
  carneSol:{title:'Carne de sol acebolada',family:'Bovina',cut:'Carne de sol em cubos',
    ingredients:['Carne de sol em cubos','Cebola','Alho','Óleo vegetal','Água','Cheiro-verde'],
    method:'Dessalgue conforme a ficha. Cozinhe a carne em cubos até ficar macia e finalize com cebola refogada e cheiro-verde.'},
  costelinha:{title:'Costelinha suína acebolada',family:'Suína',cut:'Costelinha suína',
    ingredients:['Costelinha suína','Cebola','Alho','Óleo vegetal','Limão','Água','Sal'],
    method:'Tempere a costelinha e doure. Termine a cocção conforme a ficha e finalize com a cebola fatiada no caldo da carne.'},
  rabada:{title:'Rabada com agrião',family:'Bovina',cut:'Rabo bovino',
    ingredients:['Rabo bovino','Agrião','Tomate','Cebola','Alho','Louro','Óleo vegetal','Água','Sal'],
    method:'Doure o rabo bovino. Junte cebola, alho, tomate e louro e cozinhe até amaciar. Retire o excesso de gordura do caldo e acrescente o agrião no final.'},
  lombo:{title:'Lombo suíno ao molho barbecue',family:'Suína',cut:'Lombo suíno',
    ingredients:['Lombo suíno','Alho','Óleo vegetal','Molho barbecue homologado (conferir rótulo)','Sal'],
    method:'Tempere e asse o lombo conforme a ficha. Fatie e finalize com o molho barbecue indicado pelo SND.'},
  costela:{title:'Costela bovina com mandioca',family:'Bovina',cut:'Costela bovina',
    ingredients:['Costela bovina','Mandioca','Tomate','Cebola','Alho','Louro','Óleo vegetal','Água','Cheiro-verde','Sal'],
    method:'Doure a costela e cozinhe com os temperos até ficar macia. Junte a mandioca e termine a cocção até formar um caldo encorpado.'}
};

export const defaultMedical = ['feijoada','carneSol','costelinha','rabada'];
const medicalKeys = Object.keys(medicalDishes);
export function decodeMedical(snapshot) {
  return Array.isArray(snapshot)&&snapshot.length===4&&new Set(snapshot).size===4&&
    snapshot.every((id,week)=>medicalKeys.includes(id)&&
      medicalDishes[id].family===(week%2===0?'Suína':'Bovina'))?snapshot:null;
}
export function createMedical(previous=defaultMedical, week=null, random=Math.random) {
  const cycle=previous.slice();
  for (const index of week===null?[0,1,2,3]:[week]) {
    const options=medicalKeys.filter(id=>!cycle.includes(id)&&medicalDishes[id].family===medicalDishes[previous[index]].family);
    cycle[index]=options[Math.floor(random()*options.length)];
  }
  return cycle;
}
