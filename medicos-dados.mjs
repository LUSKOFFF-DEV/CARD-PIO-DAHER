export const medicalDishes = {
  feijoada:{sides:["Farofa de bacon", "Ratatouille"],title:'Feijoada',family:'Suína',cut:'Costelinha, pé, rabo, orelha e lombo suínos, calabresa e bacon',
    ingredients:['Feijão-preto','Costelinha suína','Pé suíno','Rabo suíno','Orelha suína','Lombo suíno','Linguiça calabresa','Bacon','Cebola','Alho','Louro','Água'],
    method:'Prepare as carnes da ficha e dessalgue as que vierem salgadas. Cozinhe o feijão com o louro, acrescente as carnes no tempo indicado para cada corte e finalize com cebola e alho refogados.',
    source:['Panelinha · Técnica de feijoada','https://panelinha.com.br/receita/feijoada-na-pressao']},
  carneSol:{sides:["Chuchu acebolado", "Mandioca na manteiga zero lactose"],title:'Carne de sol acebolada',family:'Bovina',cut:'Carne de sol em cubos',
    ingredients:['Carne de sol em cubos','Cebola','Alho','Óleo vegetal','Água','Cheiro-verde'],
    method:'Dessalgue conforme a ficha. Cozinhe a carne em cubos até ficar macia e finalize com cebola refogada e cheiro-verde.'},
  costelinha:{sides:["Brócolis à portuguesa (pimentões e azeitona)", "Quibebe de mandioca"],title:'Costelinha suína acebolada',family:'Suína',cut:'Costelinha suína',
    ingredients:['Costelinha suína','Cebola','Alho','Óleo vegetal','Limão','Água','Sal'],
    method:'Tempere a costelinha e doure. Termine a cocção conforme a ficha e finalize com a cebola fatiada no caldo da carne.'},
  rabada:{sides:["Vagem à moda caipira (milho e cheiro-verde)", "Farofa de cebola"],title:'Rabada com agrião',family:'Bovina',cut:'Rabo bovino',
    ingredients:['Rabo bovino','Agrião','Tomate','Cebola','Alho','Louro','Óleo vegetal','Água','Sal'],
    method:'Doure o rabo bovino. Junte cebola, alho, tomate e louro e cozinhe até amaciar. Retire o excesso de gordura do caldo e acrescente o agrião no final.'},
  lombo:{sides:["Quibebe de mandioca", ""],title:'Lombo suíno ao molho barbecue',family:'Suína',cut:'Lombo suíno',
    ingredients:['Lombo suíno','Alho','Óleo vegetal','Molho barbecue homologado (conferir rótulo)','Sal'],
    method:'Tempere e asse o lombo conforme a ficha. Fatie e finalize com o molho barbecue indicado pelo SND.'},
  costela:{sides:["Brócolis à portuguesa (azeitona preta, pimentão amarelo e vermelho)", "Chuchu com tomate e alecrim"],title:'Costela bovina com mandioca',family:'Bovina',cut:'Costela bovina',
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
