import {ceiaRecipe} from './receitas-ceia.mjs';

export function breakfastRecipe(title) {
  if (title.startsWith('Mingau de ')) return ceiaRecipe(title);
  if (title==='Ovo mexido') return {
    ingredients:['Ovos','Óleo vegetal ou insumo previsto na ficha'],
    method:'Prepare os ovos mexidos conforme a ficha da dieta. Para APLV, utilize insumos homologados e utensílios que atendam ao protocolo de alergênicos.'
  };
  if (title.startsWith('Tapioca')) return {
    ingredients:['Goma de tapioca homologada','Flocão de milho homologado (para o cuscuz)','Água (para o cuscuz)'],
    method:'Para tapioca, aqueça a goma em frigideira conforme a ficha. Para cuscuz, hidrate o flocão e cozinhe no vapor. Use a opção indicada para a dieta.'
  };
  return {
    ingredients:[title+' da padronização do SND'],
    method:'Conferir embalagem, rótulo e porcionamento. Para APLV, usar apenas o pão homologado para a dieta e seguir o protocolo de controle de contato cruzado.'
  };
}
