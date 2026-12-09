import { useEffect } from 'react';
import { ChatWidget } from '../components/ChatWidget';
import { SiteButton } from '../components/SiteButton';

/**
 * Support page that the KaviPay apps embed: an iframe on web, a WebView on mobile.
 *
 * Widget scripts get full access to whatever document loads them, so the apps
 * never load them directly: they embed this page instead, which keeps the
 * widgets on this origin and away from the app's session. The apps draw their
 * own entry points, so the widget's bubble is hidden here and the requested
 * channel opens as soon as it is ready:
 *
 *   /support-chat               live chat (Chatwoot)
 *   /support-chat?channel=form  the "leave your contact info" form (Bitrix)
 */

export const SUPPORT_CHAT_CLOSE_MESSAGE = 'kavipay:support-chat:close';

const FORM_WIDGET_ID = 'crmform';
const POLL_MS = 250;

interface SiteButtonWidgetManager {
  showById: (id: string) => void;
  showedWidget: { id: string } | null;
}

declare global {
  interface Window {
    BX?: {
      SiteButton?: { wm?: SiteButtonWidgetManager };
    };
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

/**
 * The form widget has no close event of its own, so this watches the site
 * button's widget manager: the form is open while it is the shown widget, and
 * closed once nothing is.
 */
function openContactForm() {
  let formShown = false;

  const timer = window.setInterval(() => {
    const wm = window.BX?.SiteButton?.wm;
    if (!wm) return;

    if (!formShown) {
      wm.showById(FORM_WIDGET_ID);
      formShown = wm.showedWidget?.id === FORM_WIDGET_ID;
    } else if (!wm.showedWidget) {
      window.clearInterval(timer);
      notifyClosed();
    }
  }, POLL_MS);

  return () => window.clearInterval(timer);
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

// Only the Bitrix form shows here: hide its button and its live chat, which
// restores an open conversation on load.
const FORM_STYLES = `
  .b24-widget-button-wrapper,
  .bx-livechat-wrapper { display: none !important; }
`;

export default function SupportChat() {
  const isForm = new URLSearchParams(window.location.search).get('channel') === 'form';

  useEffect(() => (isForm ? openContactForm() : openLiveChat()), [isForm]);

  return (
    <>
      <style>{`
        html, body { background: transparent !important; }
        ${isForm ? FORM_STYLES : CHAT_STYLES}
      `}</style>
      {isForm ? <SiteButton /> : <ChatWidget hideBubble />}
    </>
  );
}
