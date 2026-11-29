/* Native Firebase push registration for JOS Pelanggan APK only. */
(function () {
  'use strict';
  if (window.__josCustomerFcmInit) return;
  window.__josCustomerFcmInit = true;
  const APP_ID = 'id.jos.pelanggan';
  let activeUser = null, plugin = null, listenersReady = false, registering = false, initialized = false;
  function log(message, error) { console[error ? 'warn' : 'info']('[JOS FCM pelanggan]', message, error || ''); }
  function getPlugin() {
    const cap = window.Capacitor;
    if (!cap) return null;
    if (cap.Plugins && cap.Plugins.PushNotifications) return cap.Plugins.PushNotifications;
    // The site is not bundled with an ESM import, so register the native bridge proxy directly.
    if (typeof cap.registerPlugin === 'function') {
      try { return cap.registerPlugin('PushNotifications'); } catch (_) {}
    }
    return null;
  }
  async function saveToken(value) {
    const db = window.josDb, user = activeUser;
    if (!db || !user || !value) return;
    const { error } = await db.from('jos_customer_fcm_tokens').upsert({
      user_id:user.id, token:value, platform:'android', app_id:APP_ID,
      source_app:'JOS', updated_at:new Date().toISOString()
    }, { onConflict:'user_id,token' });
    if (error) log('Token belum berhasil disimpan.', error.message);
    else log('Token push pelanggan berhasil didaftarkan.');
  }
  async function setupListeners() {
    if (listenersReady) return;
    plugin = getPlugin();
    if (!plugin) return;
    listenersReady = true;
    await plugin.addListener('registration', event => saveToken(event && event.value));
    await plugin.addListener('registrationError', event => log('Registrasi Firebase gagal.', event));
    await plugin.addListener('pushNotificationActionPerformed', event => {
      const data = event && event.notification && event.notification.data || {};
      const target = typeof data.url === 'string' && data.url.startsWith('/') ? data.url : '/';
      window.location.href = target;
    });
  }
  async function registerForUser(user) {
    if (!user || user.is_anonymous || registering) return;
    if (user.user_metadata && user.user_metadata.app_brand && user.user_metadata.app_brand !== 'JOS') return;
    plugin = getPlugin();
    if (!plugin) { log('Plugin Firebase Push belum tersedia di APK ini.'); return; }
    activeUser = user; registering = true;
    try {
      await setupListeners();
      if (plugin.createChannel) await plugin.createChannel({
        id:'jos_customer_updates_v1', name:'Notifikasi JOS',
        description:'Notifikasi pesanan dan pesan dari mitra JOS',
        importance:5, visibility:1, sound:'default', vibration:true
      });
      let permission = await plugin.checkPermissions();
      if (!permission || permission.receive !== 'granted') permission = await plugin.requestPermissions();
      if (!permission || permission.receive !== 'granted') { log('Izin notifikasi belum diberikan.'); return; }
      await plugin.register();
    } catch (error) { log('Gagal mengaktifkan notifikasi push.', error && (error.message || error)); }
    finally { registering = false; }
  }
  function initWhenReady() {
    if (initialized) return true;
    const db = window.josDb;
    if (!db || !db.auth || !getPlugin()) return false;
    initialized = true;
    setupListeners().catch(error => log('Gagal memasang listener.', error));
    db.auth.getSession().then(({data}) => {
      const session = data && data.session;
      if (session && session.user) registerForUser(session.user);
    }).catch(error => log('Gagal membaca sesi pelanggan.', error));
    db.auth.onAuthStateChange((_event, session) => {
      const user = session && session.user;
      if (!user) { activeUser = null; return; }
      if (!activeUser || activeUser.id !== user.id) registerForUser(user);
    });
    return true;
  }
  let attempts = 0;
  const timer = window.setInterval(() => { attempts++; if (initWhenReady() || attempts >= 120) clearInterval(timer); }, 1000);
  if (document.readyState === 'complete') initWhenReady();
  else window.addEventListener('load', initWhenReady, {once:true});
})();
