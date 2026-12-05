import { toCategorySlug } from '@/lib/taxonomy';

export interface DepartementInfo {
  code: string;
  name: string;
  slug: string;
  region: string;
  chefLieu: string;
}

const RAW_DEPARTEMENTS: Array<{
  code: string;
  name: string;
  region: string;
  chefLieu: string;
}> = [
  { code: '01', name: 'Ain', region: 'Auvergne-Rhône-Alpes', chefLieu: 'Bourg-en-Bresse' },
  { code: '02', name: 'Aisne', region: 'Hauts-de-France', chefLieu: 'Laon' },
  { code: '03', name: 'Allier', region: 'Auvergne-Rhône-Alpes', chefLieu: 'Moulins' },
  { code: '04', name: 'Alpes-de-Haute-Provence', region: "Provence-Alpes-Côte d'Azur", chefLieu: 'Digne-les-Bains' },
  { code: '05', name: 'Hautes-Alpes', region: "Provence-Alpes-Côte d'Azur", chefLieu: 'Gap' },
  { code: '06', name: 'Alpes-Maritimes', region: "Provence-Alpes-Côte d'Azur", chefLieu: 'Nice' },
  { code: '07', name: 'Ardèche', region: 'Auvergne-Rhône-Alpes', chefLieu: 'Privas' },
  { code: '08', name: 'Ardennes', region: 'Grand Est', chefLieu: 'Charleville-Mézières' },
  { code: '09', name: 'Ariège', region: 'Occitanie', chefLieu: 'Foix' },
  { code: '10', name: 'Aube', region: 'Grand Est', chefLieu: 'Troyes' },
  { code: '11', name: 'Aude', region: 'Occitanie', chefLieu: 'Carcassonne' },
  { code: '12', name: 'Aveyron', region: 'Occitanie', chefLieu: 'Rodez' },
  { code: '13', name: 'Bouches-du-Rhône', region: "Provence-Alpes-Côte d'Azur", chefLieu: 'Marseille' },
  { code: '14', name: 'Calvados', region: 'Normandie', chefLieu: 'Caen' },
  { code: '15', name: 'Cantal', region: 'Auvergne-Rhône-Alpes', chefLieu: 'Aurillac' },
  { code: '16', name: 'Charente', region: 'Nouvelle-Aquitaine', chefLieu: 'Angoulême' },
  { code: '17', name: 'Charente-Maritime', region: 'Nouvelle-Aquitaine', chefLieu: 'La Rochelle' },
  { code: '18', name: 'Cher', region: 'Centre-Val de Loire', chefLieu: 'Bourges' },
  { code: '19', name: 'Corrèze', region: 'Nouvelle-Aquitaine', chefLieu: 'Tulle' },
  { code: '2A', name: 'Corse-du-Sud', region: 'Corse', chefLieu: 'Ajaccio' },
  { code: '2B', name: 'Haute-Corse', region: 'Corse', chefLieu: 'Bastia' },
  { code: '21', name: "Côte-d'Or", region: 'Bourgogne-Franche-Comté', chefLieu: 'Dijon' },
  { code: '22', name: "Côtes-d'Armor", region: 'Bretagne', chefLieu: 'Saint-Brieuc' },
  { code: '23', name: 'Creuse', region: 'Nouvelle-Aquitaine', chefLieu: 'Guéret' },
  { code: '24', name: 'Dordogne', region: 'Nouvelle-Aquitaine', chefLieu: 'Périgueux' },
  { code: '25', name: 'Doubs', region: 'Bourgogne-Franche-Comté', chefLieu: 'Besançon' },
  { code: '26', name: 'Drôme', region: 'Auvergne-Rhône-Alpes', chefLieu: 'Valence' },
  { code: '27', name: 'Eure', region: 'Normandie', chefLieu: 'Évreux' },
  { code: '28', name: 'Eure-et-Loir', region: 'Centre-Val de Loire', chefLieu: 'Chartres' },
  { code: '29', name: 'Finistère', region: 'Bretagne', chefLieu: 'Quimper' },
  { code: '30', name: 'Gard', region: 'Occitanie', chefLieu: 'Nîmes' },
  { code: '31', name: 'Haute-Garonne', region: 'Occitanie', chefLieu: 'Toulouse' },
  { code: '32', name: 'Gers', region: 'Occitanie', chefLieu: 'Auch' },
  { code: '33', name: 'Gironde', region: 'Nouvelle-Aquitaine', chefLieu: 'Bordeaux' },
  { code: '34', name: 'Hérault', region: 'Occitanie', chefLieu: 'Montpellier' },
  { code: '35', name: 'Ille-et-Vilaine', region: 'Bretagne', chefLieu: 'Rennes' },
  { code: '36', name: 'Indre', region: 'Centre-Val de Loire', chefLieu: 'Châteauroux' },
  { code: '37', name: 'Indre-et-Loire', region: 'Centre-Val de Loire', chefLieu: 'Tours' },
  { code: '38', name: 'Isère', region: 'Auvergne-Rhône-Alpes', chefLieu: 'Grenoble' },
  { code: '39', name: 'Jura', region: 'Bourgogne-Franche-Comté', chefLieu: 'Lons-le-Saunier' },
  { code: '40', name: 'Landes', region: 'Nouvelle-Aquitaine', chefLieu: 'Mont-de-Marsan' },
  { code: '41', name: 'Loir-et-Cher', region: 'Centre-Val de Loire', chefLieu: 'Blois' },
  { code: '42', name: 'Loire', region: 'Auvergne-Rhône-Alpes', chefLieu: 'Saint-Étienne' },
  { code: '43', name: 'Haute-Loire', region: 'Auvergne-Rhône-Alpes', chefLieu: 'Le Puy-en-Velay' },
  { code: '44', name: 'Loire-Atlantique', region: 'Pays de la Loire', chefLieu: 'Nantes' },
  { code: '45', name: 'Loiret', region: 'Centre-Val de Loire', chefLieu: 'Orléans' },
  { code: '46', name: 'Lot', region: 'Occitanie', chefLieu: 'Cahors' },
  { code: '47', name: 'Lot-et-Garonne', region: 'Nouvelle-Aquitaine', chefLieu: 'Agen' },
  { code: '48', name: 'Lozère', region: 'Occitanie', chefLieu: 'Mende' },
  { code: '49', name: 'Maine-et-Loire', region: 'Pays de la Loire', chefLieu: 'Angers' },
  { code: '50', name: 'Manche', region: 'Normandie', chefLieu: 'Saint-Lô' },
  { code: '51', name: 'Marne', region: 'Grand Est', chefLieu: "Châlons-en-Champagne" },
  { code: '52', name: 'Haute-Marne', region: 'Grand Est', chefLieu: 'Chaumont' },
  { code: '53', name: 'Mayenne', region: 'Pays de la Loire', chefLieu: 'Laval' },
  { code: '54', name: 'Meurthe-et-Moselle', region: 'Grand Est', chefLieu: 'Nancy' },
  { code: '55', name: 'Meuse', region: 'Grand Est', chefLieu: 'Bar-le-Duc' },
  { code: '56', name: 'Morbihan', region: 'Bretagne', chefLieu: 'Vannes' },
  { code: '57', name: 'Moselle', region: 'Grand Est', chefLieu: 'Metz' },
  { code: '58', name: 'Nièvre', region: 'Bourgogne-Franche-Comté', chefLieu: 'Nevers' },
  { code: '59', name: 'Nord', region: 'Hauts-de-France', chefLieu: 'Lille' },
  { code: '60', name: 'Oise', region: 'Hauts-de-France', chefLieu: 'Beauvais' },
  { code: '61', name: 'Orne', region: 'Normandie', chefLieu: 'Alençon' },
  { code: '62', name: 'Pas-de-Calais', region: 'Hauts-de-France', chefLieu: 'Arras' },
  { code: '63', name: 'Puy-de-Dôme', region: 'Auvergne-Rhône-Alpes', chefLieu: 'Clermont-Ferrand' },
  { code: '64', name: 'Pyrénées-Atlantiques', region: 'Nouvelle-Aquitaine', chefLieu: 'Pau' },
  { code: '65', name: 'Hautes-Pyrénées', region: 'Occitanie', chefLieu: 'Tarbes' },
  { code: '66', name: 'Pyrénées-Orientales', region: 'Occitanie', chefLieu: 'Perpignan' },
  { code: '67', name: 'Bas-Rhin', region: 'Grand Est', chefLieu: 'Strasbourg' },
  { code: '68', name: 'Haut-Rhin', region: 'Grand Est', chefLieu: 'Colmar' },
  { code: '69', name: 'Rhône', region: 'Auvergne-Rhône-Alpes', chefLieu: 'Lyon' },
  { code: '70', name: 'Haute-Saône', region: 'Bourgogne-Franche-Comté', chefLieu: 'Vesoul' },
  { code: '71', name: 'Saône-et-Loire', region: 'Bourgogne-Franche-Comté', chefLieu: 'Mâcon' },
  { code: '72', name: 'Sarthe', region: 'Pays de la Loire', chefLieu: 'Le Mans' },
  { code: '73', name: 'Savoie', region: 'Auvergne-Rhône-Alpes', chefLieu: 'Chambéry' },
  { code: '74', name: 'Haute-Savoie', region: 'Auvergne-Rhône-Alpes', chefLieu: 'Annecy' },
  { code: '75', name: 'Paris', region: 'Île-de-France', chefLieu: 'Paris' },
  { code: '76', name: 'Seine-Maritime', region: 'Normandie', chefLieu: 'Rouen' },
  { code: '77', name: 'Seine-et-Marne', region: 'Île-de-France', chefLieu: 'Melun' },
  { code: '78', name: 'Yvelines', region: 'Île-de-France', chefLieu: 'Versailles' },
  { code: '79', name: 'Deux-Sèvres', region: 'Nouvelle-Aquitaine', chefLieu: 'Niort' },
  { code: '80', name: 'Somme', region: 'Hauts-de-France', chefLieu: 'Amiens' },
  { code: '81', name: 'Tarn', region: 'Occitanie', chefLieu: 'Albi' },
  { code: '82', name: 'Tarn-et-Garonne', region: 'Occitanie', chefLieu: 'Montauban' },
  { code: '83', name: 'Var', region: "Provence-Alpes-Côte d'Azur", chefLieu: 'Toulon' },
  { code: '84', name: 'Vaucluse', region: "Provence-Alpes-Côte d'Azur", chefLieu: 'Avignon' },
  { code: '85', name: 'Vendée', region: 'Pays de la Loire', chefLieu: 'La Roche-sur-Yon' },
  { code: '86', name: 'Vienne', region: 'Nouvelle-Aquitaine', chefLieu: 'Poitiers' },
  { code: '87', name: 'Haute-Vienne', region: 'Nouvelle-Aquitaine', chefLieu: 'Limoges' },
  { code: '88', name: 'Vosges', region: 'Grand Est', chefLieu: 'Épinal' },
  { code: '89', name: 'Yonne', region: 'Bourgogne-Franche-Comté', chefLieu: 'Auxerre' },
  { code: '90', name: 'Territoire de Belfort', region: 'Bourgogne-Franche-Comté', chefLieu: 'Belfort' },
  { code: '91', name: 'Essonne', region: 'Île-de-France', chefLieu: 'Évry-Courcouronnes' },
  { code: '92', name: 'Hauts-de-Seine', region: 'Île-de-France', chefLieu: 'Nanterre' },
  { code: '93', name: 'Seine-Saint-Denis', region: 'Île-de-France', chefLieu: 'Bobigny' },
  { code: '94', name: 'Val-de-Marne', region: 'Île-de-France', chefLieu: 'Créteil' },
  { code: '95', name: "Val-d'Oise", region: 'Île-de-France', chefLieu: 'Cergy' },
  { code: '971', name: 'Guadeloupe', region: 'Guadeloupe', chefLieu: 'Basse-Terre' },
  { code: '972', name: 'Martinique', region: 'Martinique', chefLieu: 'Fort-de-France' },
  { code: '973', name: 'Guyane', region: 'Guyane', chefLieu: 'Cayenne' },
  { code: '974', name: 'La Réunion', region: 'La Réunion', chefLieu: 'Saint-Denis' },
  { code: '976', name: 'Mayotte', region: 'Mayotte', chefLieu: 'Mamoudzou' },
];

export const DEPARTEMENTS: DepartementInfo[] = RAW_DEPARTEMENTS.map((dept) => ({
  ...dept,
  slug: `${toCategorySlug(dept.name)}-${dept.code.toLowerCase()}`,
}));

export function resolveDepartementFromSlug(slug: string): DepartementInfo | null {
  const clean = decodeURIComponent(slug).toLowerCase().trim();
  const exact = DEPARTEMENTS.find((d) => d.slug === clean);
  if (exact) return exact;

  // Fallback si quelqu'un tape juste le code (ex: "69") ou le nom sans code (ex: "rhone")
  const byCode = DEPARTEMENTS.find((d) => d.code.toLowerCase() === clean);
  if (byCode) return byCode;

  return DEPARTEMENTS.find((d) => toCategorySlug(d.name) === clean) || null;
}