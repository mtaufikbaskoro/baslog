import { Suspense } from 'react';
import { requireAdmin } from '@/src/lib/session';
import { getSite } from '@/src/lib/site';
import { SettingsForm as SettingsClientForm } from './settings-form';

export default function SettingsPage() {
  return <Suspense fallback={<main className="p-10" aria-label="Memuat pengaturan" />}><SettingsForm /></Suspense>;
}

async function SettingsForm() {
  await requireAdmin();
  const site = await getSite();
  return <SettingsClientForm site={site} />;
}
