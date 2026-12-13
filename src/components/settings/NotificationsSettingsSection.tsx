import React, { useState, useEffect } from 'react';
import { Bell, Clock, Check, Sparkles } from 'lucide-react';
import {
  NotificationSettings,
  STORAGE_KEY_NOTIFS,
  readNotificationSettings,
  getNotificationPermission,
  requestNotificationPermission,
  showAppNotification,
} from '../../utils/notificationEngine';

const reminders = [
  { id: 'morning', label: 'שקילת בוקר', enabled: 'morningWeightEnabled', time: 'morningWeightTime' },
  { id: 'breakfast', label: 'דיווח ארוחת בוקר', enabled: 'breakfastEnabled', time: 'breakfastTime' },
  { id: 'lunch', label: 'דיווח ארוחת צהריים', enabled: 'lunchEnabled', time: 'lunchTime' },
  { id: 'evening', label: 'השלמת דיווחים בערב', enabled: 'eveningSummaryEnabled', time: 'eveningSummaryTime' },
] as const;

export const NotificationsSettingsSection: React.FC = () => {
  const [config, setConfig] = useState<NotificationSettings>(readNotificationSettings);

  const [permissionStatus, setPermissionStatus] = useState<NotificationPermission>(
    getNotificationPermission()
  );
  const [testStatus, setTestStatus] = useState<string>();
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_NOTIFS, JSON.stringify(config));
  }, [config]);

  const handleRequestPermission = async () => {
    const res = await requestNotificationPermission();
    setPermissionStatus(res);
  };

  const handleSendTestNotification = async () => {
    if (permissionStatus !== 'granted') {
      await handleRequestPermission();
    }
    const success = await showAppNotification('קלוריות — תזכורת יומית 🥗', {
      body: 'זה הזמן לרשום את הארוחה האחרונה שלך ולשמור על רצף המעקב!',
      tag: 'test-notification',
      url: '/?tab=today',
    });
    setTestStatus(success ? 'נשלחה התראת בדיקה' : 'לא הצלחנו להציג התראה בדפדפן הזה');
  };

  const handleUpdate = (updates: Partial<NotificationSettings>) => {
    setConfig((prev) => ({ ...prev, ...updates }));
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2000);
  };

  return (
    <section
      id="settings-notifications-section"
      aria-label="הגדרות תזכורות והתראות"
      className="p-5 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-4"
      dir="rtl"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-teal-50 flex items-center justify-center text-teal-600">
            <Bell className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-extrabold text-slate-900 text-sm">תזכורות והתראות יומיות</h3>
            <p className="text-[11px] text-slate-500">
              הודעות עדינות שיעזרו לך לשמור על עקביות בדיווח ובשקילה
            </p>
          </div>
        </div>

        {savedSuccess && (
          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-1 rounded-xl flex items-center gap-1 animate-in fade-in">
            <Check className="w-3.5 h-3.5" /> נשמר
          </span>
        )}
      </div>

      {/* Browser Permission Status Banner */}
      <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div
            className={`w-2.5 h-2.5 rounded-full ${
              permissionStatus === 'granted'
                ? 'bg-emerald-500 ring-2 ring-emerald-200'
                : permissionStatus === 'denied'
                ? 'bg-rose-500 ring-2 ring-rose-200'
                : 'bg-amber-500 ring-2 ring-amber-200'
            }`}
          />
          <div>
            <span className="text-xs font-bold text-slate-900 block">
              {permissionStatus === 'granted'
                ? 'התראות דפדפן פעילות'
                : permissionStatus === 'denied'
                ? 'התראות חסומות בדפדפן'
                : 'טרם אושרו התראות דפדפן'}
            </span>
            <span className="text-[10px] text-slate-500">
              {permissionStatus === 'granted'
                ? 'התזכורות נבדקות כל עוד האפליקציה פתוחה והדפדפן פעיל.'
                : 'לחץ על ״אשר התראות״ כדי לקבל תזכורות ישירות למכשיר.'}
            </span>
          </div>
        </div>

        {permissionStatus !== 'granted' ? (
          <button
            type="button"
            onClick={handleRequestPermission}
            className="py-1.5 px-3 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs active:scale-95 shrink-0"
          >
            אשר התראות
          </button>
        ) : (
          <button
            type="button"
            onClick={handleSendTestNotification}
            className="py-1.5 px-2.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-1"
          >
            <Sparkles className="w-3.5 h-3.5 text-teal-700" />
            <span>בדיקה</span>
          </button>
        )}
      </div>

      {testStatus && <p role="status" className="text-xs text-slate-600">{testStatus}</p>}

      <div className="space-y-2">
        {reminders.map(({ id, label, enabled, time }) => (
          <div key={id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 p-3">
            <label htmlFor={`notif-${id}-toggle`} className="flex items-center gap-2 text-xs font-semibold text-slate-900">
              <input id={`notif-${id}-toggle`} type="checkbox" checked={config[enabled]} onChange={(event) => handleUpdate({ [enabled]: event.target.checked })} className="size-4 accent-teal-700" />
              {label}
            </label>
            <div className="flex items-center gap-1">
              <Clock className="size-3.5 text-slate-500" aria-hidden="true" />
              <input
                type="time"
                aria-label={`שעה לתזכורת ${label}`}
                value={config[time]}
                disabled={!config[enabled]}
                onChange={(event) => {
                  if (event.target.value) handleUpdate({ [time]: event.target.value });
                }}
                className="min-h-8 rounded-lg border border-slate-200 bg-white px-1.5 text-xs text-slate-800 disabled:opacity-50"
              />
            </div>
          </div>
        ))}
        <label className="flex min-h-10 items-center gap-2 px-1 text-xs text-slate-700">
          <input type="checkbox" checked={config.foodRemindersOnSaturday} onChange={(event) => handleUpdate({ foodRemindersOnSaturday: event.target.checked })} className="size-4 accent-teal-700" />
          תזכורות אוכל בשבת
        </label>
      </div>
    </section>
  );
};
