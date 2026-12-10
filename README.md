# Gerador de Cardápio do SND

Site estático com quatro abas: Almoço e jantar, Frutas, Saladas e Lanche da tarde. Cada uma mantém a geração de quatro semanas, a análise do ciclo, a impressão e o download da planilha.

## Publicação

No repositório `CARD-PIO-DAHER`, coloque estes arquivos na raiz da branch `main`. No GitHub Pages, selecione a publicação pela branch `main` na pasta raiz. A página inicial é `index.html`.

## Ciclos já salvos

Ao abrir cada aba pela primeira vez, o gerador procura o ciclo já salvo no SND Noturno e cria uma cópia com uma chave própria. A cópia exige o mesmo navegador, o mesmo perfil e o mesmo domínio `luskofff-dev.github.io`. As mudanças feitas depois no novo site afetam a sua própria cópia.

## Apresentação

Abra **Modo apresentação** para mostrar o cardápio com a edição bloqueada. A navegação entre as quatro abas preserva esse modo. A consulta, a impressão e o download da planilha ficam disponíveis.

## Revisão de 10/12/2026

As quatro semanas do almoço e jantar, do lanche da tarde e da sobremesa foram revistas a partir das abas homônimas das planilhas do SND e de referências de alimentação hospitalar. A edição continua bloqueada na abertura. A revisão utiliza novas chaves locais para que versões anteriores desses três cardápios não reapareçam na impressão.

Referências do catálogo

- [Cadernos técnicos de alimentação hospitalar do Distrito Federal](https://cadtec.df.gov.br/wp-content/uploads/2022/07/Vol.-2-e-3-Alimentacao-Hospitalar-e-de-Empregados-versao-atualizada-17.05.22.pdf)
- [Cardápios dos hospitais Moriah e Municipal Alípio Corrêa Netto no repositório do Centro Paula Souza](https://ric.cps.sp.gov.br/bitstream/123456789/27700/1/mtecnutricaoedietetica_2024_2_%20larissadasilvacordeiro_%20analisecomparativaqualidadedietainstituicaopublicaeprivada.pdf)
- [Hospital Alcides Carneiro, exemplos de cortes, preparos e guarnições](https://alcidescarneiro.com/wp-content/uploads/2025/10/044-20-proc862-2020-SERVICOS-DE-ALIMENTACAO-PARA-AS-UPAS.pdf)
- [Universidade Estadual de Campinas, tabela e preparos de referência](https://nepa.unicamp.br/wp-content/uploads/sites/27/2023/10/taco_4_edicao_ampliada_e_revisada.pdf#page=150)

Execute `node scripts/verificar-variedade.mjs` para conferir as regras das quatro semanas.
