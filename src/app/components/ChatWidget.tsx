import { useEffect } from 'react';

/**
 * Loads the Chatwoot live chat widget (support.kavipay.io).
 *
 * The website token comes from VITE_CHATWOOT_WEBSITE_TOKEN (see .env.example).
 * Vite writes it into the build, so it must be set where the site is built.
 *
 * The SDK is loaded once per page and stays for the life of the page: Chatwoot
 * has no teardown, so route changes keep the same widget and conversation.
 * For the same reason `hideBubble` is read only when the widget first loads.
 */

const BASE_URL = import.meta.env.VITE_CHATWOOT_BASE_URL || 'https://support.kavipay.io';
const WEBSITE_TOKEN = import.meta.env.VITE_CHATWOOT_WEBSITE_TOKEN;
const SCRIPT_ID = 'chatwoot-sdk';

interface ChatwootSettings {
  position?: 'left' | 'right';
  type?: 'standard' | 'expanded_bubble';
  launcherTitle?: string;
  hideMessageBubble?: boolean;
}

declare global {
  interface Window {
    chatwootSettings?: ChatwootSettings;
    chatwootSDK?: { run: (config: { websiteToken: string; baseUrl: string }) => void };
    $chatwoot?: { hasLoaded: boolean; toggle: (state?: 'open' | 'close') => void };
  }
}

export function ChatWidget({ hideBubble = false }: { hideBubble?: boolean }) {
  useEffect(() => {
    if (document.getElementById(SCRIPT_ID)) return;

    if (!WEBSITE_TOKEN) {
      console.error('Chat widget not loaded: VITE_CHATWOOT_WEBSITE_TOKEN is not set.');
      return;
    }

    window.chatwootSettings = {
      position: 'right',
      type: 'standard',
      launcherTitle: '',
      hideMessageBubble: hideBubble,
    };

    const script = document.createElement('script');
    script.id = SCRIPT_ID;
    script.src = `${BASE_URL}/packs/js/sdk.js`;
    script.async = true;
    script.onload = () => {
      window.chatwootSDK?.run({ websiteToken: WEBSITE_TOKEN, baseUrl: BASE_URL });
    };
    document.body.appendChild(script);
  }, [hideBubble]);

  return null;
}
