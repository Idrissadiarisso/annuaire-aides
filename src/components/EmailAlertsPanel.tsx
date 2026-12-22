import EmailAlertsForm from '@/components/EmailAlertsForm';
import { alertsEnabled } from '@/lib/alerts/server';

interface EmailAlertsPanelProps {
  defaultProfile?: 'artisan_commercant' | 'createur_repreneur' | 'autre';
  defaultSecteur?: string;
  defaultRegion?: string;
}

export default function EmailAlertsPanel(props: EmailAlertsPanelProps) {
  if (!alertsEnabled()) {
    return (
      <div className="space-y-3" role="status">
        <p className="text-sm font-bold text-slate-900">Alertes e-mail en préparation</p>
        <p className="text-sm leading-relaxed text-slate-600">
          Les inscriptions ne sont pas encore ouvertes : aucune adresse n’est
          collectée ici pour le moment. En attendant, consultez les fiches et
          les liens officiels gratuits.
        </p>
        <button
          type="button"
          disabled
          className="w-full cursor-not-allowed rounded-xl bg-slate-300 px-5 py-3 text-sm font-bold text-slate-600 sm:w-auto"
        >
          Inscriptions bientôt ouvertes
        </button>
      </div>
    );
  }

  return <EmailAlertsForm {...props} />;
}
