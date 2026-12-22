import { alertsEnabled, sendRecentAlerts } from '@/lib/alerts/server';
export async function POST(request: Request) {
  if (!alertsEnabled() || !process.env.CRON_SECRET || request.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return Response.json({ error: 'Non autorisé.' }, { status: 401 });
  }
  return Response.json(await sendRecentAlerts());
}
