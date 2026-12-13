import { useEffect } from 'react';
import { checkAndTriggerScheduledNotifications, readNotificationSettings } from '../utils/notificationEngine';

export function useNotificationScheduler(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;

    const runCheck = () => {
      void checkAndTriggerScheduledNotifications(readNotificationSettings())
        .catch((error) => console.warn('Could not check reminders:', error));
    };

    runCheck();
    const interval = window.setInterval(runCheck, 60_000);
    window.addEventListener('focus', runCheck);
    document.addEventListener('visibilitychange', runCheck);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', runCheck);
      document.removeEventListener('visibilitychange', runCheck);
    };
  }, [enabled]);
}
