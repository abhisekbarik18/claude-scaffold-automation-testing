import fs from 'node:fs';
import path from 'node:path';
import type { Download } from '@playwright/test';

/** Where downloaded files are kept (git-ignored run output). */
export const DOWNLOAD_DIR = 'reports/downloads';

/** Files larger than this are saved but not embedded in the report (a text note with the path is attached instead). */
export const MAX_ATTACH_BYTES = 20 * 1024 * 1024;

const MIME: Record<string, string> = {
  '.csv': 'text/csv', '.txt': 'text/plain', '.json': 'application/json', '.xml': 'application/xml',
  '.html': 'text/html', '.pdf': 'application/pdf', '.zip': 'application/zip',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.svg': 'image/svg+xml',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.xls': 'application/vnd.ms-excel',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

/** Media type from the file extension; unknown types fall back to application/octet-stream. */
export function mimeFor(fileName: string): string {
  return MIME[path.extname(fileName).toLowerCase()] ?? 'application/octet-stream';
}

export interface SavedDownload {
  /** Name the app suggested, e.g. "report.csv". */
  fileName: string;
  /** Saved location under reports/downloads/<scenario>/. */
  filePath: string;
  mediaType: string;
  bytes: number;
}

/** Saves a Playwright download under reports/downloads/<scenarioFolder>/ and returns its details. Fails if the download failed. */
export async function saveDownload(download: Download, scenarioFolder: string): Promise<SavedDownload> {
  const failure = await download.failure();
  if (failure) throw new Error(`Download "${download.suggestedFilename()}" failed: ${failure}`);
  const fileName = download.suggestedFilename();
  const safeFolder = scenarioFolder.replace(/[^\w-]+/g, '_').slice(0, 80);
  const filePath = path.join(DOWNLOAD_DIR, safeFolder, fileName);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  await download.saveAs(filePath);
  return { fileName, filePath, mediaType: mimeFor(fileName), bytes: fs.statSync(filePath).size };
}
