export declare const calculatorEngine: Record<string, (...args: any[]) => any>;
export declare const converterEngine: Record<string, (...args: any[]) => any>;
export declare const generatorEngine: Record<string, (...args: any[]) => any>;
export declare const validatorEngine: Record<string, (...args: any[]) => any>;
export declare const formatterEngine: Record<string, (...args: any[]) => any>;
export declare const analyzerEngine: Record<string, (...args: any[]) => any>;
export declare const fileEngine: {
  readFileAsText(file: Blob): Promise<string>;
  readFileAsDataUrl(file: Blob): Promise<string>;
  readFileAsArrayBuffer(file: Blob): Promise<ArrayBuffer>;
  detectMimeType(arrayBuffer: ArrayBuffer | null | undefined): string;
  downloadBlob(blob: Blob, filename?: string): void;
  downloadText(text: string, filename?: string, mimeType?: string): void;
  createZip(files: Array<{ name: string; data: Blob | string | ArrayBuffer }>): Promise<Blob>;
};
export declare const mediaEngine: {
  loadImage(srcOrBlob: string | Blob): Promise<HTMLImageElement>;
  getAspectDimensions(
    origWidth: number,
    origHeight: number,
    maxWidth: number,
    maxHeight: number
  ): { width: number; height: number; aspectRatio: number };
  resizeImage(
    img: CanvasImageSource,
    targetWidth: number,
    targetHeight: number,
    format?: string,
    quality?: number
  ): Promise<Blob>;
  cropImage(
    img: CanvasImageSource,
    cropX: number,
    cropY: number,
    cropWidth: number,
    cropHeight: number,
    format?: string,
    quality?: number
  ): Promise<Blob>;
  calculateBpm(timestamps: number[]): number;
  msPerBeat(bpm: number): number;
  frequencyToNote(freqHz: number): { note: string; cents: number; midiNumber: number };
  [key: string]: any;
};
export declare const localeEngine: Record<string, (...args: any[]) => any>;
export declare const formulaRulesEngine: Record<string, (...args: any[]) => any>;
export declare const liveDataEngine: {
  cache: Map<string, { data: any; timestamp: number }>;
  ttlMs: number;
  fetchWithCache<T = any>(
    key: string,
    fetcher: () => Promise<T>,
    ttl?: number | null
  ): Promise<{
    data: T;
    cached: boolean;
    isStale?: boolean;
    timestamp: number;
    error?: string;
  }>;
  getRateStatus(providerType?: 'live' | 'manual' | 'benchmark' | string): {
    badgeClass: string;
    label: string;
    description: string;
  };
  isOnline(): boolean;
};
export declare const seoPageEngine: {
  topicClusters: Record<string, { name: string; rootSlug: string; relatedTools: string[] }>;
  getClusterForTool(toolId: string): { key: string; name: string; rootSlug: string; relatedTools: string[] } | null;
  buildSnippetAnswerBox(input: {
    title: string;
    formula: string;
    summary: string;
    calculationSteps?: string[];
  }): { title: string; formula: string; summary: string; steps: string[] };
  getToolStructuredData(tool: Record<string, any>, canonicalUrl?: string): Record<string, any>;
};

export declare const engines: {
  calculator: typeof calculatorEngine;
  converter: typeof converterEngine;
  generator: typeof generatorEngine;
  validator: typeof validatorEngine;
  formatter: typeof formatterEngine;
  analyzer: typeof analyzerEngine;
  file: typeof fileEngine;
  media: typeof mediaEngine;
  locale: typeof localeEngine;
  formulaRules: typeof formulaRulesEngine;
  liveData: typeof liveDataEngine;
  seoPage: typeof seoPageEngine;
};

export default engines;
