import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { supabase, estAideDisponible, type Aide } from '@/lib/supabase';
import DossierOrderForm from '@/components/DossierOrderForm';
import SiteHeader from '@/components/SiteHeader';
import { automationEnabled, missingAutomationConfig } from '@/lib/dossier/server';

export const instant = false;
export const metadata: Metadata = { title: 'Commander une trame de dossier', robots: { index: false, follow: false } };

export default async function DossierPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { data } = await supabase.from('aides').select('slug, titre_seo, lien_officiel, statut').eq('slug', slug).single();
  const aide = data as Aide | null;
  if (!aide || !estAideDisponible(aide)) notFound();
  const enabled = automationEnabled() && missingAutomationConfig().length === 0;
  return (
    <div className="min-h-screen bg-[#f6f1e7] text-slate-900"><SiteHeader widthClassName="max-w-3xl" /><main className="px-4 py-10">
      <div className="mx-auto max-w-3xl space-y-6">
        <Link href={`/aide/${aide.slug}`} className="text-sm font-semibold text-blue-700 hover:underline">← Retour à la fiche</Link>
        <section className="ra-radar ra-card rounded-2xl border-l-4 border-l-blue-600 p-5 sm:p-7">
          <h1 className="ra-display text-3xl font-bold leading-tight">Trame de dossier — {aide.titre_seo}</h1>
          <p className="mt-2 text-sm text-slate-700">Le dépôt officiel est gratuit. Consultez d’abord les conditions, pièces et dates sur le site de l’organisme.</p>
          {aide.lien_officiel && <a href={aide.lien_officiel} target="_blank" rel="noopener noreferrer nofollow" className="mt-4 inline-flex rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700">Accéder gratuitement au site officiel ↗</a>}
        </section>
        <section className="ra-card rounded-2xl p-5 sm:p-8">
          <h2 className="ra-display text-2xl font-bold">Option payante : trame personnalisée — 39 €</h2>
          <p className="mt-2 mb-6 text-sm leading-relaxed text-slate-600">Remplissez les informations de votre projet. Après paiement Stripe confirmé, vous recevez automatiquement une trame Word et PDF reprenant vos réponses, le budget déclaré et une checklist. Prix : 39 €, sans montant ajouté au paiement ; le traitement des taxes sera confirmé selon le statut du vendeur avant la première vente. Ce document ne garantit ni l’éligibilité ni l’obtention de l’aide.</p>
          <DossierOrderForm aideSlug={aide.slug} enabled={enabled} />
        </section>
      </div>
    </main></div>
  );
}
