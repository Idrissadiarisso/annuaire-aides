/**
 * Titres différenciés des fiches aide (title SEO + H1), règle déterministe.
 *
 * Audit du 2026-12-25 sur les 859 fiches vivantes : 1 seul doublon exact,
 * mais 15 groupes quasi identiques (31 fiches, similarité de mots ≥ 0,7),
 * des titres tous longs (62 à 134 caractères, médiane 84, avant le
 * suffixe « | Radar Aides » du template) et 178 queues purement
 * génériques après « : » (« montant et conditions » ×36,
 * « conditions et dossier » ×23…). La région n'apparaît que dans
 * 307 titres sur 859.
 *
 * Règle, sans toucher aux URLs ni à la base, sans rien inventer :
 * 1. Retirer la queue générique après le dernier « : » quand elle ne
 *    porte aucune information (« montant et conditions », « tout
 *    savoir »…). Une queue informative (année, organisme, montant,
 *    public visé) est toujours conservée : les têtes seules se
 *    ressemblent beaucoup (124 fiches en têtes identiques).
 * 2. Ajouter UN différenciateur réel absent du titre, dans cet ordre :
 *    région (hors « France entière » / « Multi-régions »), organisme
 *    financeur court, montant « jusqu'à X € » (X ≥ 1 000, pour éviter
 *    les montants unitaires trompeurs type « 45 €/MWh »). Seulement si
 *    le titre final reste ≤ 82 caractères : on différencie, on
 *    n'allonge pas des titres déjà trop longs.
 * 3. Départage catalogue : si deux fiches vivantes aboutissent quand
 *    même au même titre exact, on ajoute le premier champ réel qui
 *    diffère entre elles (montant, date limite, organisme, région).
 *    Si rien de réel ne les distingue, le titre est laissé tel quel :
 *    ce sont des doublons probables du même programme (ex. campings
 *    Nouvelle-Aquitaine id 149/851), à fusionner/rediriger dans un
 *    chantier séparé, pas à maquiller avec le secteur interne.
 *
 * Résultat mesuré sur les 859 fiches vivantes (fonction réelle) :
 * 190 titres modifiés, 58 différenciateurs ajoutés (39 région,
 * 17 organisme, 2 montant) + 1 départage de collision exacte,
 * longueur médiane 84 → 80, 167 titres raccourcis, 23 allongés
 * (max +15), aucun titre créé au-delà de 82 caractères par l'étape 2.
 * Il reste 1 groupe de titres exacts identiques : le doublon probable
 * campings Nouvelle-Aquitaine (id 149/851), sans champ réel distinctif.
 */

export interface AideTitre {
  id: number;
  titre_seo: string;
  region: string;
  financeurs: string;
  montant_resume: string;
  date_limite: string | null;
  statut: string | null;
}

const LONGUEUR_MAX_DIFFERENCIATEUR = 82;
const LONGUEUR_MAX_DEPARTAGE = 90;

function clean(value?: string | null): string {
  return value ? value.replace(/\s+/g, ' ').trim() : '';
}

/** Minuscules sans accents ni ponctuation, pour comparer sans faux négatifs. */
function normaliser(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const QUEUE_GENERIQUE =
  /^(montants?|conditions?|aides?|financement|subventions?|demarches|criteres|eligibilite|tout savoir.*)( et (montants?|conditions?|aides?|financement|subventions?|demarches|criteres|eligibilite|dossier))*$/;

function sansQueueGenerique(titre: string): string {
  const index = titre.lastIndexOf(' : ');
  if (index < 0) return titre;
  const tete = titre.slice(0, index).trim();
  const queue = titre.slice(index + 3).trim();
  if (tete.length >= 25 && QUEUE_GENERIQUE.test(normaliser(queue))) {
    return tete;
  }
  return titre;
}

/**
 * Régions officielles (mêmes libellés que taxonomy.ts, dupliqués ici pour
 * garder ce module autonome et testable sous node --test). Seule une
 * région brute exactement officielle sert de différenciateur : un bassin
 * (« Loire-Bretagne »), une zone composite ou un département (« Charente »)
 * n'en sont pas, l'organisme prend alors le relais.
 */
const REGIONS_OFFICIELLES = [
  'Auvergne-Rhône-Alpes',
  'Bourgogne-Franche-Comté',
  'Bretagne',
  'Centre-Val de Loire',
  'Corse',
  'Grand Est',
  'Hauts-de-France',
  'Île-de-France',
  'Normandie',
  'Nouvelle-Aquitaine',
  'Occitanie',
  'Pays de la Loire',
  "Provence-Alpes-Côte d'Azur",
  'Guadeloupe',
  'Martinique',
  'Guyane',
  'La Réunion',
  'Mayotte',
];

function regionOfficielle(regionBrute: string): string | null {
  const normalisee = normaliser(clean(regionBrute));
  return (
    REGIONS_OFFICIELLES.find((region) => normaliser(region) === normalisee) ??
    null
  );
}

function presentDansTitre(valeur: string, titreNormalise: string): boolean {
  const valeurNormalisee = normaliser(valeur);
  return valeurNormalisee.length > 0 && titreNormalise.includes(valeurNormalisee);
}

function organismeCourt(financeurs: string): string | null {
  const premier = clean(financeurs).split(',')[0].trim();
  if (!premier || premier.length > 42) return null;
  const normalise = normaliser(premier);
  // « Conseil régional de X » est redondant avec le différenciateur région.
  if (
    normalise.startsWith('conseil regional') ||
    normalise.startsWith('region ') ||
    normalise === 'organisme public' ||
    normalise === 'non precise'
  ) {
    return null;
  }
  return premier;
}

function organismePresent(organisme: string, titreNormalise: string): boolean {
  if (presentDansTitre(organisme, titreNormalise)) return true;
  // Sigle entre parenthèses déjà dans le titre : « … (ADEME) ».
  const sigle = organisme.match(/\(([A-Za-z]{2,})\)/);
  return Boolean(
    sigle && titreNormalise.split(' ').includes(normaliser(sigle[1])),
  );
}

/** Montant « jusqu'à X € » ≥ 1 000 €, seul format assez sûr pour un titre. */
function montantCourt(montantResume: string): string | null {
  const match = clean(montantResume).match(
    /jusqu['’]à\s*([\d\s.,]+)\s*(€|euros?|M€|k€)/i,
  );
  if (!match) return null;
  const valeur = Number(match[1].replace(/[^\d]/g, ''));
  const unite = match[2].toLowerCase();
  const euros = unite === 'm€' ? valeur * 1_000_000 : unite === 'k€' ? valeur * 1_000 : valeur;
  if (!Number.isFinite(euros) || euros < 1_000) return null;
  return `jusqu'à ${clean(match[1])} ${match[2]}`;
}

/** Variante départage : un pourcentage « jusqu'à X % » peut distinguer deux fiches. */
function montantDepartage(montantResume: string): string | null {
  const euros = montantCourt(montantResume);
  if (euros) return euros;
  const match = clean(montantResume).match(/jusqu['’]à\s*(\d[\d\s.,]*)\s*%/i);
  return match ? `jusqu'à ${clean(match[1])} %` : null;
}

function dateLimiteCourte(dateLimite: string | null): string | null {
  if (!dateLimite) return null;
  const date = new Date(dateLimite);
  if (Number.isNaN(date.getTime())) return null;
  const label = new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
  return `jusqu'au ${label}`;
}

/** Différenciateurs réels candidats, dans l'ordre de préférence. */
function differenciateurs(aide: AideTitre, titre: string): string[] {
  const titreNormalise = normaliser(titre);
  const candidats: string[] = [];

  const region = regionOfficielle(aide.region);
  if (region && !presentDansTitre(region, titreNormalise)) {
    candidats.push(region);
  }

  const organisme = organismeCourt(aide.financeurs);
  if (organisme && !organismePresent(organisme, titreNormalise)) {
    candidats.push(organisme);
  }

  const montant = montantCourt(aide.montant_resume);
  if (montant && !presentDansTitre(montant, titreNormalise)) {
    candidats.push(montant);
  }

  return candidats;
}

/** Titre affiché d'une fiche isolée (étapes 1 et 2 de la règle). */
export function titreDifferencie(aide: AideTitre): string {
  const base = sansQueueGenerique(clean(aide.titre_seo));
  for (const candidat of differenciateurs(aide, base)) {
    const titre = `${base} — ${candidat}`;
    if (titre.length <= LONGUEUR_MAX_DIFFERENCIATEUR) return titre;
  }
  return base;
}

/**
 * Titres de tout le catalogue (étapes 1 à 3) : le départage des
 * collisions exactes restantes n'est possible qu'en voyant les autres
 * fiches. Seules les fiches vivantes comptent pour une collision :
 * une fiche introuvable/clôturée est en noindex, elle ne cannibalise pas.
 */
export function titresDifferencies(aides: AideTitre[]): Map<number, string> {
  const titres = new Map<number, string>();
  for (const aide of aides) titres.set(aide.id, titreDifferencie(aide));

  const groupes = new Map<string, AideTitre[]>();
  for (const aide of aides) {
    if (aide.statut === 'introuvable' || aide.statut === 'cloturee') continue;
    const cle = normaliser(titres.get(aide.id) ?? '');
    const groupe = groupes.get(cle) ?? [];
    groupe.push(aide);
    groupes.set(cle, groupe);
  }

  for (const groupe of groupes.values()) {
    if (groupe.length < 2) continue;
    // Champs réels susceptibles de distinguer les fiches du groupe.
    const champs: Array<(aide: AideTitre) => string | null> = [
      (aide) => montantDepartage(aide.montant_resume),
      (aide) => dateLimiteCourte(aide.date_limite),
      (aide) => organismeCourt(aide.financeurs),
      (aide) => regionOfficielle(aide.region),
    ];
    for (const aide of groupe) {
      const titre = titres.get(aide.id) ?? '';
      const titreNormalise = normaliser(titre);
      for (const champ of champs) {
        const valeur = champ(aide);
        if (!valeur || presentDansTitre(valeur, titreNormalise)) continue;
        // Le champ ne départage que s'il diffère au sein du groupe.
        const differe = groupe.some(
          (autre) => autre.id !== aide.id && champ(autre) !== valeur,
        );
        if (!differe) continue;
        const departage = `${titre} — ${valeur}`;
        if (departage.length <= LONGUEUR_MAX_DEPARTAGE) {
          titres.set(aide.id, departage);
        }
        break;
      }
    }
  }

  return titres;
}
