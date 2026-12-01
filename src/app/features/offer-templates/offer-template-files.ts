export const OFFER_TEMPLATES = {
  slug: 'tilbudsskabelon',
  heading: 'Gratis tilbudsskabelon til håndværkere',
  title: 'Gratis tilbudsskabelon i Word og Excel | Hovedet på Sømmet',
  description: 'Download en gratis tilbudsskabelon til håndværkere i Word eller Excel. Få automatiske prisberegninger og se færdige tilbudseksempler. Ingen registrering.',
};

export const TEMPLATE_DIRECTORY = '/downloads/tilbudsskabeloner/';

export const TRADE_EXAMPLES = [
  { trade: 'toemrer', label: 'Tømrer', audience: 'tømrere', title: 'Etablering af træterrasse', icon: 'hammer' },
  { trade: 'murer', label: 'Murer', audience: 'murere', title: 'Fliselægning i entré', icon: 'layers' },
  { trade: 'maler', label: 'Maler', audience: 'malere', title: 'Maling af stue og entré', icon: 'paintRoller' },
  { trade: 'vvs', label: 'VVS', audience: 'VVS', title: 'Udskiftning af toilet og håndvask', icon: 'wrench' },
].map((example) => ({
  ...example,
  slug: 'tilbudsprogram-til-' + example.trade,
  fileName: 'Tilbudseksempel-' + example.trade + '.pdf',
}));

export const TEMPLATE_FORMATS = [
  {
    label: 'Word',
    fileType: 'word',
    extension: 'docx',
    icon: 'offers',
    description: 'En enkel og professionel tilbudsskabelon, som du selv kan tilpasse i Word.',
    features: [
      'Rediger tekst og priser.',
      'Indsæt eget firmalogo.',
      'Tilpas arbejdsopgaver og materialer.',
      'Gem det færdige tilbud som PDF.',
    ],
  },
  {
    label: 'Excel',
    fileType: 'excel',
    extension: 'xlsx',
    icon: 'calculator',
    description: 'En professionel tilbudsskabelon med automatiske beregninger af arbejdsløn, materialer og moms.',
    features: [
      'Automatisk beregning af arbejdsløn.',
      'Automatisk beregning af materialepriser.',
      'Automatisk beregning af moms og samlet tilbudspris.',
      'Redigerbare timer, antal og enhedspriser.',
    ],
  },
].map((format) => ({
  ...format,
  blank: 'Tilbudsskabelon-tom.' + format.extension,
  example: 'Tilbudsskabelon-terrasse-eksempel.' + format.extension,
}));
