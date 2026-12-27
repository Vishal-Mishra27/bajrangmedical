export type AdminTab = 'dashboard' | 'stock' | 'import' | 'history' | 'settings' | 'poster';

export const ADMIN_TABS: Array<{
  id: AdminTab;
  label: string;
  shortLabel: string;
  inBottomNav: boolean;
}> = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', inBottomNav: true },
  { id: 'stock', label: 'Stock manager', shortLabel: 'Stock', inBottomNav: true },
  { id: 'import', label: 'Import file', shortLabel: 'Import', inBottomNav: true },
  { id: 'history', label: 'Publish history', shortLabel: 'History', inBottomNav: true },
  { id: 'settings', label: 'Shop settings', shortLabel: 'Settings', inBottomNav: true },
  { id: 'poster', label: 'QR counter poster', shortLabel: 'QR poster', inBottomNav: false },
];
