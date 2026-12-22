import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export const DOSSIER_PRICE_CENTS = 3900;
export const DOSSIER_CURRENCY = 'eur';

export interface ProjectAnswers {
  email: string;
  contactName: string;
  organizationName: string;
  organizationType: string;
  siret?: string;
  territory: string;
  projectTitle: string;
  projectSummary: string;
  objectives: string;
  timeline: string;
  budgetEuros: number;
  requestedAmountEuros?: number;
  expenses: string;
  existingDocuments: string;
  consentTerms: boolean;
  consentImmediateDelivery: boolean;
  website?: string; // honeypot, must stay empty
}

export interface AideSnapshot {
  id: number;
  slug: string;
  titre_seo: string;
  region: string;
  secteur: string;
  montant_resume: string;
  contenu_markdown: string;
  lien_officiel: string;
  financeurs: string;
  statut: string | null;
  date_ouverture: string | null;
  date_limite: string | null;
  date_verification: string | null;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function text(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function amount(value: unknown): number | undefined {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) && n > 0 && n <= 100_000_000 ? Math.round(n * 100) / 100 : undefined;
}

export function validateProjectAnswers(input: unknown):
  | { ok: true; value: ProjectAnswers }
  | { ok: false; errors: string[] } {
  const raw = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const value: ProjectAnswers = {
    email: text(raw.email, 254).toLowerCase(),
    contactName: text(raw.contactName, 120),
    organizationName: text(raw.organizationName, 180),
    organizationType: text(raw.organizationType, 120),
    siret: text(raw.siret, 20).replace(/\s/g, '') || undefined,
    territory: text(raw.territory, 160),
    projectTitle: text(raw.projectTitle, 180),
    projectSummary: text(raw.projectSummary, 4000),
    objectives: text(raw.objectives, 3000),
    timeline: text(raw.timeline, 1000),
    budgetEuros: amount(raw.budgetEuros) ?? 0,
    requestedAmountEuros: amount(raw.requestedAmountEuros),
    expenses: text(raw.expenses, 3000),
    existingDocuments: text(raw.existingDocuments, 2000),
    consentTerms: raw.consentTerms === true,
    consentImmediateDelivery: raw.consentImmediateDelivery === true,
    website: text(raw.website, 200),
  };
  const errors: string[] = [];
  if (value.website) errors.push('Requête rejetée.');
  if (!EMAIL_RE.test(value.email)) errors.push('Adresse e-mail invalide.');
  for (const [field, label, min] of [
    ['contactName', 'Nom du contact', 2],
    ['organizationName', 'Nom de la structure', 2],
    ['organizationType', 'Type de structure', 2],
    ['territory', 'Territoire du projet', 2],
    ['projectTitle', 'Titre du projet', 5],
    ['projectSummary', 'Description du projet', 80],
    ['objectives', 'Objectifs', 30],
    ['timeline', 'Calendrier', 10],
    ['expenses', 'Principales dépenses', 20],
  ] as const) {
    if (value[field].length < min) errors.push(`${label} : réponse trop courte.`);
  }
  if (!value.budgetEuros) errors.push('Budget total invalide.');
  if (value.requestedAmountEuros && value.requestedAmountEuros > value.budgetEuros) {
    errors.push('Le montant demandé ne peut pas dépasser le budget total déclaré.');
  }
  if (value.siret && !/^\d{14}$/.test(value.siret)) errors.push('SIRET invalide (14 chiffres attendus).');
  if (!value.consentTerms) errors.push('Acceptation des conditions de vente requise.');
  if (!value.consentImmediateDelivery) {
    errors.push('Accord pour la livraison numérique immédiate requis.');
  }
  return errors.length ? { ok: false, errors } : { ok: true, value };
}

export function verifyStripeSignature(
  payload: string,
  signatureHeader: string | null,
  secret: string,
  nowSeconds = Math.floor(Date.now() / 1000),
  toleranceSeconds = 300,
): boolean {
  if (!signatureHeader || !secret) return false;
  const parts = new Map<string, string[]>();
  for (const item of signatureHeader.split(',')) {
    const [key, val] = item.split('=', 2);
    if (key && val) parts.set(key, [...(parts.get(key) ?? []), val]);
  }
  const timestamp = Number(parts.get('t')?.[0]);
  const signatures = parts.get('v1') ?? [];
  if (!Number.isFinite(timestamp) || Math.abs(nowSeconds - timestamp) > toleranceSeconds) return false;
  const expected = createHmac('sha256', secret).update(`${timestamp}.${payload}`).digest();
  return signatures.some((signature) => {
    try {
      const candidate = Buffer.from(signature, 'hex');
      return candidate.length === expected.length && timingSafeEqual(candidate, expected);
    } catch {
      return false;
    }
  });
}

export function makeDownloadToken(): { token: string; tokenHash: string } {
  const token = randomBytes(32).toString('base64url');
  return { token, tokenHash: hashDownloadToken(token) };
}

export function hashDownloadToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function clean(value: string | null | undefined, fallback = 'Non renseigné'): string {
  const result = (value ?? '').replace(/\s+/g, ' ').trim();
  return result || fallback;
}

function euros(value?: number): string {
  return value === undefined
    ? 'Non renseigné'
    : new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(value);
}

export function buildDossierSections(aide: AideSnapshot, answers: ProjectAnswers): { title: string; lines: string[] }[] {
  const remaining = Math.max(0, answers.budgetEuros - (answers.requestedAmountEuros ?? 0));
  return [
    {
      title: 'Avertissement important',
      lines: [
        'Ce document est une trame de travail préparée à partir des informations fournies par le client et de la fiche Radar Aides indiquée ci-dessous.',
        "Il ne garantit ni l'éligibilité du projet, ni l'obtention de l'aide. Les conditions, pièces et dates doivent être vérifiées sur le site officiel de l'organisme avant tout dépôt.",
        `Site officiel gratuit : ${clean(aide.lien_officiel)}`,
      ],
    },
    {
      title: 'Dispositif visé',
      lines: [
        `Titre : ${clean(aide.titre_seo)}`,
        `Organisme(s) financeur(s) : ${clean(aide.financeurs)}`,
        `Territoire indiqué sur la fiche : ${clean(aide.region)}`,
        `Secteur : ${clean(aide.secteur)}`,
        `Montant résumé sur la fiche : ${clean(aide.montant_resume)}`,
        `Statut connu : ${clean(aide.statut, 'Non vérifié')}`,
        `Date limite connue : ${clean(aide.date_limite, 'Non publiée ou non vérifiée')}`,
        `Dernière vérification Radar Aides : ${clean(aide.date_verification, 'Non renseignée')}`,
      ],
    },
    {
      title: 'Présentation du porteur de projet',
      lines: [
        `Structure : ${answers.organizationName}`,
        `Type de structure : ${answers.organizationType}`,
        `SIRET : ${answers.siret ?? 'Non renseigné'}`,
        `Territoire du projet : ${answers.territory}`,
        `Contact : ${answers.contactName} (${answers.email})`,
      ],
    },
    {
      title: 'Note de présentation du projet',
      lines: [`Titre : ${answers.projectTitle}`, answers.projectSummary],
    },
    { title: 'Objectifs et résultats attendus', lines: [answers.objectives] },
    { title: 'Calendrier prévisionnel', lines: [answers.timeline] },
    {
      title: 'Budget prévisionnel déclaré',
      lines: [
        `Budget total déclaré : ${euros(answers.budgetEuros)}`,
        `Montant d'aide envisagé par le client : ${euros(answers.requestedAmountEuros)}`,
        `Reste à financer arithmétique : ${euros(remaining)}`,
        `Principales dépenses : ${answers.expenses}`,
        "Ces montants sont déclaratifs : ils doivent être rapprochés des dépenses éligibles et des plafonds publiés par l'organisme.",
      ],
    },
    {
      title: 'Pièces et éléments déjà disponibles',
      lines: [answers.existingDocuments || 'Aucun élément déclaré.'],
    },
    {
      title: 'Checklist avant dépôt officiel',
      lines: [
        "1. Relire les critères d'éligibilité sur le site officiel.",
        '2. Vérifier la date limite et le calendrier de dépôt.',
        '3. Confirmer que les dépenses ne sont pas engagées trop tôt si le règlement l’interdit.',
        '4. Rassembler les justificatifs demandés par l’organisme (identité de la structure, devis, budget, RIB et attestations selon le dispositif).',
        '5. Adapter cette trame aux champs exacts du formulaire officiel.',
        '6. Conserver l’accusé de dépôt et les échanges avec l’organisme instructeur.',
      ],
    },
    {
      title: 'Contenu de référence de la fiche Radar Aides',
      lines: [
        'Le texte ci-dessous est reproduit comme aide-mémoire. En cas de différence, le site officiel prévaut.',
        aide.contenu_markdown.slice(0, 30000),
      ],
    },
  ];
}

function xmlEscape(value: string): string {
  return value.replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c]!);
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buffer: Buffer): number {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function zipStored(files: { name: string; data: Buffer }[]): Buffer {
  const chunks: Buffer[] = [];
  const central: Buffer[] = [];
  let offset = 0;
  for (const file of files) {
    const name = Buffer.from(file.name);
    const crc = crc32(file.data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4);
    local.writeUInt32LE(crc, 14); local.writeUInt32LE(file.data.length, 18);
    local.writeUInt32LE(file.data.length, 22); local.writeUInt16LE(name.length, 26);
    chunks.push(local, name, file.data);
    const header = Buffer.alloc(46);
    header.writeUInt32LE(0x02014b50, 0); header.writeUInt16LE(20, 4); header.writeUInt16LE(20, 6);
    header.writeUInt32LE(crc, 16); header.writeUInt32LE(file.data.length, 20);
    header.writeUInt32LE(file.data.length, 24); header.writeUInt16LE(name.length, 28);
    header.writeUInt32LE(offset, 42);
    central.push(header, name);
    offset += local.length + name.length + file.data.length;
  }
  const centralSize = central.reduce((sum, b) => sum + b.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10); end.writeUInt32LE(centralSize, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...chunks, ...central, end]);
}

export function generateDocx(aide: AideSnapshot, answers: ProjectAnswers): Buffer {
  const paragraphs: string[] = [];
  const add = (textValue: string, style?: string) => {
    for (const line of textValue.split(/\n+/)) {
      if (!line.trim()) continue;
      paragraphs.push(`<w:p>${style ? `<w:pPr><w:pStyle w:val="${style}"/></w:pPr>` : ''}<w:r><w:t xml:space="preserve">${xmlEscape(line)}</w:t></w:r></w:p>`);
    }
  };
  add(`Trame de dossier — ${aide.titre_seo}`, 'Title');
  for (const section of buildDossierSections(aide, answers)) {
    add(section.title, 'Heading1');
    section.lines.forEach((line) => add(line));
  }
  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${paragraphs.join('')}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/></w:sectPr></w:body></w:document>`;
  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:rPr><w:sz w:val="22"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:rPr><w:b/><w:sz w:val="36"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:rPr><w:b/><w:sz w:val="28"/></w:rPr></w:style></w:styles>`;
  return zipStored([
    { name: '[Content_Types].xml', data: Buffer.from(`<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>`) },
    { name: '_rels/.rels', data: Buffer.from(`<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`) },
    { name: 'word/_rels/document.xml.rels', data: Buffer.from(`<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`) },
    { name: 'word/document.xml', data: Buffer.from(documentXml) },
    { name: 'word/styles.xml', data: Buffer.from(stylesXml) },
  ]);
}

function pdfText(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x20-\x7e]/g, '?').replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function wrap(value: string, width = 92): string[] {
  const words = value.replace(/\s+/g, ' ').split(' ');
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    if ((line + ' ' + word).trim().length > width) { if (line) lines.push(line); line = word; }
    else line = (line + ' ' + word).trim();
  }
  if (line) lines.push(line);
  return lines;
}

export function generatePdf(aide: AideSnapshot, answers: ProjectAnswers): Buffer {
  const lines: { text: string; size: number }[] = [{ text: `Trame de dossier - ${aide.titre_seo}`, size: 16 }];
  for (const section of buildDossierSections(aide, answers)) {
    lines.push({ text: '', size: 11 }, { text: section.title, size: 14 });
    for (const paragraph of section.lines) wrap(paragraph).forEach((text) => lines.push({ text, size: 10 }));
  }
  const pages: string[] = [];
  for (let i = 0; i < lines.length; i += 48) {
    const pageLines = lines.slice(i, i + 48);
    let y = 800;
    const commands = pageLines.map(({ text, size }) => {
      const command = `BT /F1 ${size} Tf 48 ${y} Td (${pdfText(text)}) Tj ET`;
      y -= size + 5;
      return command;
    }).join('\n');
    pages.push(commands);
  }
  const objects: string[] = [];
  const pageIds = pages.map((_, i) => 4 + i * 2);
  objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objects[2] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>`;
  objects[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
  pages.forEach((content, i) => {
    objects[pageIds[i]] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${pageIds[i] + 1} 0 R >>`;
    objects[pageIds[i] + 1] = `<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}\nendstream`;
  });
  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (let id = 1; id < objects.length; id++) {
    offsets[id] = Buffer.byteLength(pdf);
    pdf += `${id} 0 obj\n${objects[id]}\nendobj\n`;
  }
  const xref = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
  for (let id = 1; id < objects.length; id++) pdf += `${String(offsets[id]).padStart(10, '0')} 00000 n \n`;
  pdf += `trailer << /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(pdf, 'ascii');
}
