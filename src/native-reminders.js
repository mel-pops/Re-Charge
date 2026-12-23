import { LocalNotifications } from '@capacitor/local-notifications';
import { Capacitor } from '@capacitor/core';

const isNative = Capacitor.isNativePlatform();
const status = (message) => {
  const el = document.getElementById('notificationStatus');
  if (el) el.textContent = message;
};

async function syncReminders(times, askPermission = false) {
  if (!isNative) {
    status('Les notifications programmées sont disponibles dans la version Android installée.');
    return;
  }
  try {
    let permission = await LocalNotifications.checkPermissions();
    if (permission.display !== 'granted' && askPermission) {
      permission = await LocalNotifications.requestPermissions();
    }
    if (permission.display !== 'granted') {
      status('Autorise les notifications Re:Charge dans les paramètres Android.');
      return;
    }

    if (typeof LocalNotifications.checkExactNotificationSetting === 'function') {
      const exact = await LocalNotifications.checkExactNotificationSetting();
      if (!exact.exact_alarm && askPermission &&
          typeof LocalNotifications.changeExactNotificationSetting === 'function') {
        await LocalNotifications.changeExactNotificationSetting();
      }
    }

    const pending = await LocalNotifications.getPending();
    const ids = pending.notifications
      .filter(n => n.id >= 41000 && n.id < 42000)
      .map(n => n.id);
    if (ids.length) {
      await LocalNotifications.cancel({ notifications: ids.map(id => ({ id })) });
    }

    const notifications = (Array.isArray(times) ? times : []).map((time, index) => {
      const [hour, minute] = time.split(':').map(Number);
      return {
        id: 41000 + index,
        title: 'Re:Charge 🔋',
        body: 'Petit point avec toi-même : comment vont tes batteries ? 💜',
        schedule: { on: { hour, minute }, repeats: true, allowWhileIdle: true },
        channelId: 'recharge-reminders'
      };
    });

    await LocalNotifications.createChannel({
      id: 'recharge-reminders',
      name: 'Rappels Re:Charge',
      description: 'Rappels pour faire le point sur tes batteries',
      importance: 4,
      visibility: 1,
      vibration: true
    });
    if (notifications.length) {
      await LocalNotifications.schedule({ notifications });
    }
    status(notifications.length
      ? notifications.length + ' rappel(s) programmé(s) sur cet appareil.'
      : 'Aucun rappel programmé.');
  } catch (error) {
    console.error('Re:Charge notifications:', error);
    status('Impossible de programmer les rappels. Vérifie les autorisations Android.');
  }
}

window.addEventListener('recharge-reminders-changed', event => {
  const detail = event.detail || {};
  syncReminders(detail.times || [], Boolean(detail.askPermission));
});

window.addEventListener('load', async () => {
  if (!isNative) return;
  try {
    const db = await new Promise((resolve, reject) => {
      const req = indexedDB.open('recharge-local-v1', 1);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    const tx = db.transaction('prefs', 'readonly');
    const req = tx.objectStore('prefs').get('reminders');
    req.onsuccess = () => syncReminders(req.result?.value || ['11:00', '22:00'], false);
  } catch (error) {
    console.error(error);
    status('Les rappels Android seront disponibles après autorisation.');
  }
});
