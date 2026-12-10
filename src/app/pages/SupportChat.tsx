import { useEffect } from 'react';
import { ChatWidget } from '../components/ChatWidget';

/**
 * Support page that the KaviPay apps embed: an iframe on web, a WebView on mobile.
 *
 * Widget scripts get full access to whatever document loads them, so the apps
 * never load them directly: they embed this page instead, which keeps the
 * widget on this origin and away from the app's session. The apps draw their
 * own entry points, so the widget's bubble is hidden here and the chat window
 * opens as soon as it is ready.
 *
 * Both of the apps' entry points land here: `/support-chat` ("Chat with us")
 * and `/support-chat?channel=form` ("Send us a message"). Both open Chatwoot,
 * which also takes messages while no one is online, so the query is ignored;
 * installed apps keep sending it.
 */

export const SUPPORT_CHAT_CLOSE_MESSAGE = 'kavipay:support-chat:close';

declare global {
  interface Window {
    ReactNativeWebView?: { postMessage: (message: string) => void };
  }
}

// The payload carries nothing sensitive, so any embedding origin may receive
// it; the app checks the sender's origin on its side.
function notifyClosed() {
  const message = { type: SUPPORT_CHAT_CLOSE_MESSAGE };
  window.parent.postMessage(message, '*');
  window.ReactNativeWebView?.postMessage(JSON.stringify(message));
}

/**
 * Opens the Chatwoot window once the widget has loaded, and tells the app when
 * the visitor closes it (Chatwoot fires `chatwoot:closed` on window, also for
 * the close button inside the widget).
 */
function openLiveChat() {
  const open = () => window.$chatwoot?.toggle('open');

  window.addEventListener('chatwoot:ready', open);
  window.addEventListener('chatwoot:closed', notifyClosed);
  if (window.$chatwoot?.hasLoaded) open();

  return () => {
    window.removeEventListener('chatwoot:ready', open);
    window.removeEventListener('chatwoot:closed', notifyClosed);
  };
}

// The apps frame this page themselves, so the Chatwoot window fills it.
// `body` outranks the widget's own rules, which are single-class.
const CHAT_STYLES = `
  body .woot-widget-holder {
    inset: 0 !important;
    width: 100% !important;
    height: 100% !important;
    min-height: 0 !important;
    max-height: none !important;
    border-radius: 0 !important;
    box-shadow: none !important;
  }
`;

export default function SupportChat() {
  useEffect(openLiveChat, []);

  return (
    <>
      <style>{`
        html, body { background: transparent !important; }
        ${CHAT_STYLES}
      `}</style>
      <ChatWidget hideBubble />
    </>
  );
}
