export const MAX_REPORT_MEDIA_BYTES = 3 * 1024 * 1024;

export interface ReportMedia {
  kind: 'audio' | 'image';
  mimeType: string;
  data: string;
}

export function mediaBytesToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const data = dataUrl.split(',')[1];
      if (data) resolve(data);
      else reject(new Error('Could not read media'));
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
