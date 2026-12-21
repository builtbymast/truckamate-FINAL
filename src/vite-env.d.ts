/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Optional. Free CARTO basemaps key (carto.com/basemaps/apikey). Public, safe in the browser. */
  readonly VITE_CARTO_BASEMAPS_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
