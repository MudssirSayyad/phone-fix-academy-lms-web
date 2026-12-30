'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { KeyRound, LogOut, Save, User } from 'lucide-react';
import { toast } from 'sonner';
import { mockAppSettings } from '@/mock';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useAdminAuth } from '@/features/auth/AuthContext';
import { repositories } from '@/services/repositories';
import type { AppSettings } from '@/types';

import { getFriendlyErrorMessage } from '@/lib/errors';
export default function AdminSettingsPage() {
  const { admin, updateProfile, signOut } = useAdminAuth();
  const router = useRouter();

  const [displayNameDraft, setDisplayNameDraft] = useState<string | null>(null);
  const displayName = displayNameDraft ?? admin?.displayName ?? '';
  const [profileSaving, setProfileSaving] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);

  const [settings, setSettings] = useState<AppSettings>(mockAppSettings);
  const [settingsSaving, setSettingsSaving] = useState(false);

  useEffect(() => {
    repositories.settings
      .getSettings()
      .then((data) => setSettings(data))
      .catch(() => undefined);
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      toast.error('Display name cannot be empty.');
      return;
    }
    setProfileSaving(true);
    try {
      await updateProfile(displayName.trim());
      toast.success('Admin profile updated');
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Failed to update profile.'));
    } finally {
      setProfileSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('New password and confirmation do not match.');
      return;
    }
    setPasswordSaving(true);
    try {
      await repositories.auth.changePassword(currentPassword, newPassword);
      toast.success('Password updated successfully');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Password change failed.'));
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsSaving(true);
    try {
      const updated = await repositories.settings.updateSettings(settings);
      setSettings(updated);
      toast.success('Application settings saved');
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Failed to save settings.'));
    } finally {
      setSettingsSaving(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    router.replace('/admin/login');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Admin &amp; Application Settings
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage your admin profile, security credentials, and LMS platform rules.
          </p>
        </div>
        <Button variant="outline" onClick={handleSignOut} className="text-rose-600">
          <LogOut className="h-4 w-4" />
          Sign Out
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Admin Profile */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5 text-primary" />
              Admin Profile
            </CardTitle>
            <CardDescription>
              Signed in as {admin?.email} ({admin?.role})
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="admin-email">Email Address</Label>
                <Input id="admin-email" value={admin?.email || ''} disabled />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="admin-name">Display Name</Label>
                <Input
                  id="admin-name"
                  value={displayName}
                  onChange={(e) => setDisplayNameDraft(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={profileSaving}>
                <Save className="h-4 w-4" />
                {profileSaving ? 'Saving…' : 'Update Profile'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Change Password */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-primary" />
              Change Password
            </CardTitle>
            <CardDescription>
              Re-authenticates your session before updating your admin password.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleChangePassword} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="cur-pass">Current Password</Label>
                <Input
                  id="cur-pass"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="new-pass">New Password</Label>
                  <Input
                    id="new-pass"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="conf-pass">Confirm Password</Label>
                  <Input
                    id="conf-pass"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </div>
              </div>
              <Button type="submit" disabled={passwordSaving}>
                {passwordSaving ? 'Updating…' : 'Change Password'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* LMS & Mobile App Settings */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Application &amp; LMS Policy Settings</CardTitle>
            <CardDescription>
              Shared configuration synced with the student mobile app.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveSettings} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex items-center justify-between rounded-xl border border-border p-4">
                <div>
                  <p className="text-sm font-medium">Enforce Single-Device Binding</p>
                  <p className="text-xs text-muted-foreground">
                    Allow only one active Android device per student account
                  </p>
                </div>
                <Switch
                  checked={settings.enforceSingleDeviceBinding}
                  onCheckedChange={(v) =>
                    setSettings({ ...settings, enforceSingleDeviceBinding: v })
                  }
                />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-border p-4">
                <div>
                  <p className="text-sm font-medium">Sequential Lesson Unlocking</p>
                  <p className="text-xs text-muted-foreground">
                    Unlock Lesson N+1 only after Lesson N is marked completed
                  </p>
                </div>
                <Switch
                  checked={settings.sequentialLessonUnlocking}
                  onCheckedChange={(v) =>
                    setSettings({ ...settings, sequentialLessonUnlocking: v })
                  }
                />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-border p-4">
                <div>
                  <p className="text-sm font-medium">Allow New Student Onboarding</p>
                  <p className="text-xs text-muted-foreground">
                    Enable student account registration workflows
                  </p>
                </div>
                <Switch
                  checked={settings.allowNewStudentRegistrations}
                  onCheckedChange={(v) =>
                    setSettings({ ...settings, allowNewStudentRegistrations: v })
                  }
                />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-border p-4">
                <div>
                  <p className="text-sm font-medium">App Maintenance Mode</p>
                  <p className="text-xs text-muted-foreground">
                    Temporarily pause student app access during updates
                  </p>
                </div>
                <Switch
                  checked={settings.maintenanceMode}
                  onCheckedChange={(v) =>
                    setSettings({ ...settings, maintenanceMode: v })
                  }
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Support Phone</Label>
                <Input
                  value={settings.supportPhone}
                  onChange={(e) =>
                    setSettings({ ...settings, supportPhone: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Support Email</Label>
                <Input
                  value={settings.supportEmail}
                  onChange={(e) =>
                    setSettings({ ...settings, supportEmail: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Latest Flutter App Version</Label>
                <Input
                  value={settings.appLatestVersion}
                  onChange={(e) =>
                    setSettings({ ...settings, appLatestVersion: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Google Play Store URL</Label>
                <Input
                  value={settings.playStoreUrl}
                  onChange={(e) =>
                    setSettings({ ...settings, playStoreUrl: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <Button type="submit" disabled={settingsSaving}>
                <Save className="h-4 w-4" />
                {settingsSaving ? 'Saving Settings…' : 'Save Application Settings'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
