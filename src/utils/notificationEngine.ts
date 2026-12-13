import { getLocalDateString } from './dateUtils';

/**
 * Notification Engine & Local Scheduling
 */

export interface NotificationSettings {
  morningWeightEnabled: boolean;
  morningWeightTime: string; // "HH:MM"
  breakfastEnabled: boolean;
  breakfastTime: string;
  foodRemindersOnSaturday: boolean;
  lunchEnabled: boolean;
  lunchTime: string; // "HH:MM"
  eveningSummaryEnabled: boolean;
  eveningSummaryTime: string; // "HH:MM"
}

export const STORAGE_KEY_NOTIFS = 'calories_notification_settings_v1';
const STORAGE_KEY_LAST_SENT = 'calories_last_notifications_sent_v1';

export const defaultNotificationSettings: NotificationSettings = {
  morningWeightEnabled: true,
  morningWeightTime: '07:30',
  breakfastEnabled: true,
  breakfastTime: '09:30',
  foodRemindersOnSaturday: false,
  lunchEnabled: true,
  lunchTime: '14:00',
  eveningSummaryEnabled: true,
  eveningSummaryTime: '20:30',
};

export function readNotificationSettings(): NotificationSettings {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_NOTIFS);
    if (saved) return { ...defaultNotificationSettings, ...JSON.parse(saved) };
  } catch {
    // Use the defaults when storage is unavailable.
  }
  return { ...defaultNotificationSettings };
}

export function isNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getNotificationPermission(): NotificationPermission {
  if (!isNotificationSupported()) return 'denied';
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (!isNotificationSupported()) return 'denied';
  try {
    const permission = await Notification.requestPermission();
    return permission;
  } catch (error) {
    console.error('Error requesting notification permission:', error);
    return 'denied';
  }
}

/**
 * Dispatches a native or service-worker notification
 */
export async function showAppNotification(
  title: string,
  options: {
    body: string;
    tag?: string;
    url?: string;
    icon?: string;
  }
) {
  if (!isNotificationSupported() || Notification.permission !== 'granted') {
    return false;
  }

  const notificationOptions: NotificationOptions = {
    body: options.body,
    icon: options.icon || '/icon.svg',
    badge: '/icon.svg',
    tag: options.tag || 'calories-reminder',
    data: { url: options.url || '/' },
    dir: 'rtl',
    lang: 'he',
  };

  try {
    // Try service worker notification first (better on mobile PWA)
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.getRegistration();
      if (registration?.active && registration.showNotification) {
        await registration.showNotification(title, notificationOptions);
        return true;
      }
    }

    // Fallback to standard Notification API
    new Notification(title, notificationOptions);
    return true;
  } catch (err) {
    console.warn('Could not display notification:', err);
    return false;
  }
}

interface LastSentTracker {
  morningDate?: string;
  breakfastDate?: string;
  lunchDate?: string;
  eveningDate?: string;
}

function getLastSentTracker(): LastSentTracker {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_LAST_SENT);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return {};
}

function setLastSentTracker(tracker: LastSentTracker) {
  try {
    localStorage.setItem(STORAGE_KEY_LAST_SENT, JSON.stringify(tracker));
  } catch {
    // ignore
  }
}

const FOOD_REPORT_URL = '/?tab=today&action=report';
const CHECK_WINDOW_MINUTES = 60;

function isReminderDue(time: string, currentMinute: number): boolean {
  if (typeof time !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return false;
  const [hours, minutes] = time.split(':').map(Number);
  const start = hours * 60 + minutes;
  return currentMinute >= start && currentMinute < start + CHECK_WINDOW_MINUTES;
}

let checkInProgress = false;

export async function checkAndTriggerScheduledNotifications(settings: NotificationSettings, now = new Date()) {
  if (getNotificationPermission() !== 'granted' || checkInProgress) return;
  checkInProgress = true;

  async function sendDueReminders() {
    const today = getLocalDateString(now);
    const currentMinute = now.getHours() * 60 + now.getMinutes();
    const foodEnabled = now.getDay() !== 6 || settings.foodRemindersOnSaturday;
    const lastSent = getLastSentTracker();
    const reminders = [
      {
        key: 'morningDate', enabled: settings.morningWeightEnabled, time: settings.morningWeightTime,
        title: 'תזכורת לשקילת בוקר', body: 'אפשר לעדכן את המשקל ביומן.',
        tag: 'morning-weighin', url: '/?tab=weight',
      },
      {
        key: 'breakfastDate', enabled: foodEnabled && settings.breakfastEnabled, time: settings.breakfastTime,
        title: 'מה אכלת הבוקר?', body: 'אם עוד לא דיווחת, אפשר להוסיף את ארוחת הבוקר.',
        tag: 'breakfast-report', url: FOOD_REPORT_URL,
      },
      {
        key: 'lunchDate', enabled: foodEnabled && settings.lunchEnabled, time: settings.lunchTime,
        title: 'מה אכלת לצהריים?', body: 'אם עוד לא דיווחת, אפשר להוסיף את ארוחת הצהריים.',
        tag: 'lunch-report', url: FOOD_REPORT_URL,
      },
      {
        key: 'eveningDate', enabled: foodEnabled && settings.eveningSummaryEnabled, time: settings.eveningSummaryTime,
        title: 'עדכון יומן הערב', body: 'אפשר להשלים דיווחים ולראות כמה נשאר מהיעד היומי.',
        tag: 'evening-review', url: FOOD_REPORT_URL,
      },
    ] as const;

    for (const { key, enabled, time, title, body, tag, url } of reminders) {
      if (!enabled || lastSent[key] === today || !isReminderDue(time, currentMinute)) continue;
      if (await showAppNotification(title, { body, tag, url })) {
        lastSent[key] = today;
        setLastSentTracker(lastSent);
      }
    }
  }

  try {
    if (navigator.locks) {
      await navigator.locks.request('calories-reminder-check', sendDueReminders);
    } else {
      await sendDueReminders();
    }
  } finally {
    checkInProgress = false;
  }
}
