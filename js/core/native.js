// native.js: the iPhone and Android apps (native/, a Capacitor shell round this web app). In a browser nothing here is on.

const cap = () => (typeof window !== 'undefined' ? window.Capacitor : null);
/** 'ios', 'android' or null on the web. */
export const platform = () => { const c = cap(); const p = c?.isNativePlatform?.() ? c.getPlatform() : null; return p === 'ios' || p === 'android' ? p : null; };
export const isNative = () => !!platform();

/** The web app's own address: links in e-mails and to our pages go there, since the app has no address of its own. */
export const SITE = 'https://suneson.github.io/triquest/';
/** Where this copy is for the outside world. */
export const siteUrl = () => (isNative() ? SITE : location.origin + location.pathname);

/** Call a native plugin: native('Haptics', 'impact', { style: 'LIGHT' }). Rejects on the web. */
export const native = (plugin, method, options = {}) => (isNative() && cap().nativePromise
  ? cap().nativePromise(plugin, method, options) : Promise.reject(new Error('not native')));

/** Open a page outside the game: the phone's own browser sheet in the app, this tab on the web. */
export const openOutside = (url) => (isNative() ? native('Browser', 'open', { url }) : Promise.resolve(void (location.href = url)));
