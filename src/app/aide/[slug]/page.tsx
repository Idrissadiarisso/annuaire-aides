import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import ReactMarkdown from 'react-markdown';
import { Metadata } from 'next';
import { cacheLife } from 'next/cache';
import { supabase, Aide } from '@/lib/supabase';
import { toCategorySlug } from '@/lib/taxonomy';

type PageParams = Promise<{ slug: string }>;

export async function generateStaticParams() {
  const { data: aides } = await supabase.from('aides').select('slug');

  if (!aides || aides.length === 0) {
    return [{ slug: 'exemple' }];
  }

  return aides.map((aide) => ({
    slug: aide.slug,
  }));
}

async function getAideBySlug(slug: string): Promise<Aide | null> {
  'use cache';
  cacheLife({ revalidate: 300 });

  const { data } = await supabase
    .from('aides')
    .select('*')
    .eq('slug', slug)
    .single();

  return (data as Aide | null) ?? null;
}

export async function generateMetadata({
  params,
}: {
  params: PageParams;
}): Promise<Metadata> {
  const { slug } = await params;
  const aide = await getAideBySlug(slug);

  if (!aide) return { title: 'Aide introuvable' };

  return {
    title: aide.titre_seo,
    description: aide.meta_description,
  };
}

function FicheSkeleton() {
  return (
    <div className="max-w-5xl mx-auto py-10 px-4 sm:px-6">
      <div className="h-4 w-48 bg-slate-200 rounded mb-6 animate-pulse" />
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-10 space-y-6 animate-pulse">
        <div className="h-6 w-40 bg-slate-100 rounded-full" />
        <div className="h-10 w-3/4 bg-slate-200 rounded-xl" />
        <div className="h-24 bg-slate-100 rounded-2xl" />
        <div className="space-y-3">
          <div className="h-4 bg-slate-100 rounded" />
          <div className="h-4 bg-slate-100 rounded" />
          <div className="h-4 w-5/6 bg-slate-100 rounded" />
        </div>
      </div>
    </div>
  );
}

async function AideDetailContent({ params }: { params: PageParams }) {
  const { slug } = await params;
  const currentAide = await getAideBySlug(slug);

  if (!currentAide) notFound();

  const { data: similaires } = await supabase
    .from('aides')
    .select('id, titre_seo, slug, region, secteur')
    .neq('id', currentAide.id)
    .limit(4);

  return (
    <main className="max-w-5xl mx-auto py-10 px-4 sm:px-6">
      <nav className="text-xs font-medium text-slate-500 mb-6 flex flex-wrap items-center gap-1.5">
        <Link href="/" className="hover:text-blue-600">
          Accueil
        </Link>
        <span>/</span>
        <Link
          href={`/region/${toCategorySlug(currentAide.region)}`}
          className="hover:text-blue-600"
        >
          {currentAide.region}
        </Link>
        <span>/</span>
        <Link
          href={`/secteur/${toCategorySlug(currentAide.secteur)}`}
          className="hover:text-blue-600 text-slate-800"
        >
          {currentAide.secteur}
        </Link>
      </nav>

      <article className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-10 shadow-xs">
        <div className="flex flex-wrap gap-2 mb-4">
          <Link
            href={`/region/${toCategorySlug(currentAide.region)}`}
            className="text-xs font-semibold bg-slate-100 hover:bg-slate-200/80 text-slate-700 px-3 py-1 rounded-full transition"
          >
            {currentAide.region}
          </Link>
          <Link
            href={`/secteur/${toCategorySlug(currentAide.secteur)}`}
            className="text-xs font-semibold bg-blue-50 hover:bg-blue-100/80 text-blue-700 px-3 py-1 rounded-full transition"
          >
            {currentAide.secteur}
          </Link>
        </div>

        <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 leading-tight mb-8">
          {currentAide.titre_seo}
        </h1>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 border border-slate-200/80 rounded-2xl p-5 mb-8">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700 mb-1">
              Montant &amp; modalités
            </p>
            <p className="text-sm text-slate-800 leading-relaxed">
              {currentAide.montant_resume || 'Selon projet et barème en vigueur'}
            </p>
          </div>

          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Organisme(s) financeur(s)
            </p>
            <p className="text-sm text-slate-800 leading-relaxed">
              {currentAide.financeurs || 'Non précisé'}
            </p>
          </div>
        </div>

        <div className="prose prose-slate max-w-none prose-headings:font-bold prose-headings:tracking-tight prose-h2:text-xl prose-h2:mt-8 prose-h2:mb-3 prose-p:leading-relaxed">
          <ReactMarkdown>{currentAide.contenu_markdown}</ReactMarkdown>
        </div>

        {currentAide.lien_officiel && (
          <div className="mt-10 pt-6 border-t border-slate-200/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-blue-50/50 p-5 rounded-2xl">
            <div>
              <p className="font-semibold text-slate-900 text-sm">
                Déposer ou consulter le dossier officiel
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Ouverture sur le site de l&apos;organisme gestionnaire
              </p>
            </div>
            <a
              href={currentAide.lien_officiel}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="inline-flex items-center justify-center bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm px-5 py-3 rounded-xl shadow-sm transition w-full sm:w-auto"
            >
              Accéder au dossier officiel ↗
            </a>
          </div>
        )}
      </article>

      {similaires && similaires.length > 0 && (
        <section className="mt-12">
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 mb-4">
            Autres aides qui pourraient vous intéresser
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {similaires.map((item) => (
              <Link
                key={item.id}
                href={`/aide/${item.slug}`}
                className="group bg-white p-5 rounded-2xl border border-slate-200/80 hover:border-blue-300 shadow-2xs hover:shadow-sm transition"
              >
                <span className="text-[11px] font-semibold text-blue-600">
                  {item.region} • {item.secteur}
                </span>
                <h3 className="font-bold text-slate-900 group-hover:text-blue-600 transition mt-1 text-sm sm:text-base">
                  {item.titre_seo}
                </h3>
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

export default function AideDetailPage({ params }: { params: PageParams }) {
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      <header className="bg-white border-b border-slate-200/80">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-blue-600 transition"
          >
            <span>← Retour à l&apos;annuaire</span>
          </Link>
          <span className="text-xs font-medium text-slate-400 hidden sm:inline">
            Fiche dispositif
          </span>
        </div>
      </header>

      <Suspense fallback={<FicheSkeleton />}>
        <AideDetailContent params={params} />
      </Suspense>
    </div>
  );
}