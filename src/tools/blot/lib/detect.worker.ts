import { detect, type Finding } from './detect';

export interface DetectRequest { text: string; terms: string[] }
export type DetectResult = Finding[];

onmessage = ({ data }: MessageEvent<DetectRequest>) => postMessage(detect(data.text, data.terms) satisfies DetectResult);
