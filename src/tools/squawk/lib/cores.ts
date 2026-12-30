/**
 * Whether the model may use several cores. WebKit, the engine of Safari and of every browser on iPhone, sometimes
 * crashes while it compiles WebAssembly that shares memory, and takes the whole page with it (seen in WebKit 27.2).
 */
export const severalCores = (userAgent: string) => !/AppleWebKit/.test(userAgent) || /Chrom(e|ium)\//.test(userAgent);
