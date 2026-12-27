/* Native Firebase Cloud Messaging registration for JOS Pelanggan APK. */
(function () {
  'use strict';
  if (window.__josCustomerNativeFcmInit) return;
  window.__josCustomerNativeFcmInit = true;
  const APP_ID = 'id.jos.app';
  let db = null, activeUser = null, lastSavedToken = '', timer = null;

  function log(message, error) {
    if (error) console.warn('[JOS customer FCM]', message, error);
    else console.info('[JOS customer FCM]', message);
  }
  function nativeToken() {
    try {
      if (window.JosAndroid && typeof window.JosAndroid.getFcmToken === 'function') {
        return String(window.JosAndroid.getFcmToken() || '');
      }
    } catch (error) { log('Tidak dapat membaca token native.', error); }
    return '';
  }
  async function saveToken() {
    if (!db || !activeUser || activeUser.is_anonymous) return;
    const token = nativeToken();
    if (!token || token === lastSavedToken) return;
    const { error } = await db.from('jos_customer_fcm_tokens').upsert({
      user_id: activeUser.id,
      token,
      platform: 'android',
      app_id: APP_ID,
      source_app: 'JOS',
      updated_at: new Date().toISOString()
    }, { onConflict: 'user_id,token' });
    if (error) {
      log('Token perangkat belum berhasil disimpan.', error.message);
      return;
    }
    lastSavedToken = token;
    log('Token push pelanggan berhasil didaftarkan.');
  }
  function startPolling() {
    if (timer) clearInterval(timer);
    saveToken().catch(error => log('Pendaftaran token gagal.', error));
    timer = setInterval(() => {
      if (activeUser) saveToken().catch(error => log('Pendaftaran token gagal.', error));
    }, 5000);
  }
  async function handleSession(session) {
    const user = session && session.user;
    if (!user || user.is_anonymous ||
        (user.user_metadata && user.user_metadata.app_brand && user.user_metadata.app_brand !== 'JOS')) {
      activeUser = null;
      lastSavedToken = '';
      if (timer) clearInterval(timer);
      timer = null;
      return;
    }
    if (!activeUser || activeUser.id !== user.id) lastSavedToken = '';
    activeUser = user;
    startPolling();
  }
  function init() {
    if (!window.JosAndroid || typeof josDb === 'undefined' || !josDb || !josDb.auth) return false;
    db = josDb;
    db.auth.getSession().then(({ data }) => handleSession(data && data.session))
      .catch(error => log('Gagal membaca sesi pelanggan.', error));
    db.auth.onAuthStateChange((_event, session) => {
      Promise.resolve().then(() => handleSession(session));
    });
    return true;
  }
  let attempts = 0;
  const wait = setInterval(() => {
    attempts++;
    if (init() || attempts >= 120) clearInterval(wait);
  }, 1000);
  if (document.readyState === 'complete') init();
  else window.addEventListener('load', init, { once: true });
})();