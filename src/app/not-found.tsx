import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#f6f1e7] flex items-center justify-center px-4 text-slate-900">
      <div className="ra-card w-full max-w-md rounded-2xl p-8 text-center">
        <div className="inline-flex items-center justify-center h-12 w-12 rounded-xl bg-blue-50 text-blue-600 font-bold text-lg mb-4">
          404
        </div>
        <h1 className="ra-display mb-2 text-3xl font-bold">
          Cette page est introuvable
        </h1>
        <p className="text-slate-600 text-sm mb-6 leading-relaxed">
          Le dispositif recherché n&apos;existe pas ou son adresse a été
          modifiée.
        </p>
        <Link
          href="/"
          className="inline-flex items-center justify-center bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm px-5 py-3 rounded-xl transition w-full"
        >
          Retourner à l&apos;annuaire des aides
        </Link>
      </div>
    </div>
  );
}