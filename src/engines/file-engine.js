/**
 * Ripitoo File Engine
 * In-browser file reading, MIME magic-number detection, ZIP generation, and clean client-side file downloads.
 */

export const fileEngine = {
  // Safe Asynchronous File Reading
  readFileAsText(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Failed to read file as text'));
      reader.readAsText(file);
    });
  },

  readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Failed to read file as Data URL'));
      reader.readAsDataURL(file);
    });
  },

  readFileAsArrayBuffer(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Failed to read file as ArrayBuffer'));
      reader.readAsArrayBuffer(file);
    });
  },

  // Binary Magic Number MIME Type Detection
  detectMimeType(arrayBuffer) {
    if (!arrayBuffer || arrayBuffer.byteLength < 4) return 'application/octet-stream';
    const bytes = new Uint8Array(arrayBuffer.slice(0, 12));
    const hex = Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();

    if (hex.startsWith('89504E47')) return 'image/png';
    if (hex.startsWith('FFD8FF')) return 'image/jpeg';
    if (hex.startsWith('47494638')) return 'image/gif';
    if (hex.startsWith('25504446')) return 'application/pdf';
    if (hex.startsWith('504B0304')) return 'application/zip';
    if (hex.startsWith('52494646') && hex.substring(16, 24) === '57454250') return 'image/webp';

    return 'application/octet-stream';
  },

  // Client-Side Clean Downloads
  downloadBlob(blob, filename) {
    if (typeof window === 'undefined' || !blob) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename || 'download';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },

  downloadText(text, filename, mimeType = 'text/plain;charset=utf-8') {
    const blob = new Blob([text], { type: mimeType });
    this.downloadBlob(blob, filename);
  },

  // ZIP Creation Wrapper
  async createZip(files) {
    // files: Array of { name: string, data: Blob | string | ArrayBuffer }
    if (typeof window !== 'undefined' && window.JSZip) {
      const zip = new window.JSZip();
      files.forEach(f => zip.file(f.name, f.data));
      return await zip.generateAsync({ type: 'blob' });
    }
    throw new Error('ZIP generation engine unavailable in current context');
  }
};

export default fileEngine;
