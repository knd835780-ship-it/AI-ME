import React, { useRef, useState } from 'react';
import {
  Camera,
  Cloud,
  Download,
  LogOut,
  RotateCcw,
  Shield,
  Upload,
} from 'lucide-react';
import { useLifeOs } from '../context/LifeOsContext';
import type { CurrencyCode, LanguageCode, ThemeMode } from '../types/lifeOs';

export function ProfileSettingsView() {
  const {
    state,
    copy,
    authUser,
    syncStatus,
    syncError,
    signInGoogle,
    signOutGoogle,
    updateProfile,
    importBackup,
    resetDemoWorkspace,
  } = useLifeOs();

  const [displayName, setDisplayName] = useState(state.profile.displayName);
  const [bio, setBio] = useState(state.profile.bio);
  const [savedNotice, setSavedNotice] = useState('');
  const [authActionError, setAuthActionError] = useState('');
  const [pinInput, setPinInput] = useState(state.profile.appLockPin || '1234');
  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;
    await updateProfile({ displayName: displayName.trim(), bio: bio.trim() }, 'profile');
    setSavedNotice('Profile saved.');
    window.setTimeout(() => setSavedNotice(''), 2500);
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 160;
        canvas.height = 160;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, 160, 160);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.75);
          if (dataUrl.length <= 490) {
            void updateProfile({ avatarUrl: dataUrl }, 'profile');
          } else {
            // Keep locally in state if larger than Firestore avatarUrl field cap
            void updateProfile({ avatarUrl: state.profile.avatarUrl }, 'profile');
            setSavedNotice('Avatar image is too large for cloud profile field; using current portrait.');
          }
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `my-life-os-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = importBackup(String(reader.result || ''));
      setSavedNotice(ok ? 'Backup restored.' : 'Invalid backup JSON file.');
      window.setTimeout(() => setSavedNotice(''), 3000);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleGoogleSignIn = async () => {
    setAuthActionError('');
    try {
      await signInGoogle();
    } catch (err) {
      setAuthActionError(err instanceof Error ? err.message : 'Google sign-in failed.');
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
          {copy.profile.title}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {copy.profile.subtitle}
        </p>
      </header>

      {/* Profile Banner & Identity Form */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="h-36 w-full relative bg-slate-900">
          <img
            src="/src/assets/images/workspace_header_banner_1796735508735.jpg"
            alt="MY LIFE OS workspace banner"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
        </div>

        <div className="p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 -mt-12 relative z-10">
            <div className="flex items-end gap-4">
              <div className="relative w-20 h-20 rounded-2xl overflow-hidden border-2 border-white dark:border-slate-900 bg-slate-200 dark:bg-slate-800 shrink-0">
                <img
                  src={state.profile.avatarUrl}
                  alt={state.profile.displayName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  aria-label="Upload profile picture"
                  className="absolute bottom-1 right-1 p-1 rounded-md bg-slate-900/80 text-white hover:bg-slate-900"
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </div>
              <div className="pt-4">
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  {state.profile.displayName}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {authUser?.email || state.profile.email}
                </p>
              </div>
            </div>

            {/* Cloud Sync Control */}
            <div className="flex flex-wrap items-center gap-2 pt-2 sm:pt-0">
              {authUser ? (
                <button
                  type="button"
                  onClick={() => void signOutGoogle()}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  {copy.profile.signOut}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleGoogleSignIn()}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
                >
                  <Cloud className="w-3.5 h-3.5" />
                  {copy.profile.signInGoogle}
                </button>
              )}
            </div>
          </div>

          {(syncError || authActionError) && (
            <p className="text-xs text-red-600 dark:text-red-400" role="alert">
              {authActionError || syncError}
            </p>
          )}

          <form onSubmit={handleSaveProfile} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Full Name
              </label>
              <input
                id="prof-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="prof-tz" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Timezone
              </label>
              <input
                id="prof-tz"
                type="text"
                value={state.profile.timezone}
                onChange={(e) => void updateProfile({ timezone: e.target.value }, 'settings')}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="prof-bio" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Personal Bio
              </label>
              <textarea
                id="prof-bio"
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="md:col-span-2 flex items-center justify-between">
              <span className="text-xs text-emerald-600 dark:text-emerald-400">
                {savedNotice}
              </span>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
              >
                {copy.profile.saveProfile}
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Preferences Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {copy.profile.appearance} &amp; {copy.profile.language}
          </h2>

          <div className="space-y-2">
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              {copy.profile.appearance}
            </span>
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {(['light', 'dark', 'system'] as ThemeMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => void updateProfile({ theme: mode }, 'settings')}
                  className={`py-1.5 text-xs font-medium rounded-md capitalize ${
                    state.profile.theme === mode
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              {copy.profile.language}
            </span>
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {([
                { code: 'en', label: 'English' },
                { code: 'vi', label: 'Tiếng Việt' },
              ] as { code: LanguageCode; label: string }[]).map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => void updateProfile({ language: lang.code }, 'settings')}
                  className={`py-1.5 text-xs font-medium rounded-md ${
                    state.profile.language === lang.code
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="pref-currency" className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              {copy.profile.currency}
            </label>
            <select
              id="pref-currency"
              value={state.profile.currency}
              onChange={(e) =>
                void updateProfile({ currency: e.target.value as CurrencyCode }, 'settings')
              }
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
            >
              <option value="USD">USD ($)</option>
              <option value="VND">VND (₫)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
            </select>
          </div>
        </div>

        {/* Security, Notifications & Data Backup */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Security &amp; Data
          </h2>

          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <span className="text-sm text-slate-700 dark:text-slate-200">
              Enable Workspace Reminders
            </span>
            <input
              type="checkbox"
              checked={state.profile.notificationsEnabled}
              onChange={(e) =>
                void updateProfile({ notificationsEnabled: e.target.checked }, 'settings')
              }
              className="w-4 h-4 accent-blue-600"
            />
          </label>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-sm text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-blue-600" />
                Session Lock PIN
              </span>
              <input
                type="checkbox"
                checked={Boolean(state.profile.appLockEnabled)}
                onChange={(e) =>
                  void updateProfile(
                    { appLockEnabled: e.target.checked, appLockPin: pinInput || '1234' },
                    'settings'
                  )
                }
                className="w-4 h-4 accent-blue-600"
              />
            </label>
            <div className="flex items-center gap-2">
              <input
                type="password"
                maxLength={6}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                aria-label="Workspace lock PIN"
                className="w-28 px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={() => void updateProfile({ appLockPin: pinInput || '1234' }, 'settings')}
                className="px-3 py-1.5 text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-lg"
              >
                Update PIN
              </button>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Sync Mode: {syncStatus === 'synced' ? 'Cloud Synced (Firestore)' : syncStatus === 'syncing' ? 'Syncing...' : 'Local Workspace'}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700"
              >
                <Download className="w-3.5 h-3.5" />
                {copy.profile.exportBackup}
              </button>
              <button
                type="button"
                onClick={() => backupInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700"
              >
                <Upload className="w-3.5 h-3.5" />
                {copy.profile.importBackup}
              </button>
              <input
                ref={backupInputRef}
                type="file"
                accept="application/json"
                onChange={handleImportJson}
                className="hidden"
              />
              <button
                type="button"
                onClick={resetDemoWorkspace}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 rounded-lg hover:bg-red-100 dark:hover:bg-red-950/50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {copy.profile.resetDemo}
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
