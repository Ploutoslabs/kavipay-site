/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Chatwoot website inbox token; set it in .env.local and in the host's build settings. */
  readonly VITE_CHATWOOT_WEBSITE_TOKEN?: string;
  /** Chatwoot server. Defaults to https://support.kavipay.io */
  readonly VITE_CHATWOOT_BASE_URL?: string;
}

declare module '*.png' {
  const src: string;
  export default src;
}
