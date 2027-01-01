import jsPDF from 'jspdf';

export const LETTERHEAD_IMAGE_PATH = '/assets/aistudio/BRAWL_BOXING_CAMP_316bc1ff.png';

interface CachedLetterhead {
  dataUrl: string;
  aspectRatio: number; // width / height
}

let cachedPromise: Promise<CachedLetterhead | null> | null = null;

export function loadLetterheadAsset(): Promise<CachedLetterhead | null> {
  if (cachedPromise) return cachedPromise;

  cachedPromise = new Promise<CachedLetterhead | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || 1200;
        canvas.height = img.naturalHeight || 260;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        // Paint solid white background so transparent PNGs always render crisply on PDF paper
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
        const dataUrl = canvas.toDataURL('image/png');
        resolve({
          dataUrl,
          aspectRatio: canvas.width / canvas.height,
        });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => {
      cachedPromise = null;
      resolve(null);
    };
    img.src = LETTERHEAD_IMAGE_PATH;
  });

  return cachedPromise;
}

/**
 * Draws the official BRAWL BOXING CAMP letterhead image across the top of a jsPDF page
 * preserving its exact natural aspect ratio. Returns the recommended Y position below the header.
 */
export async function drawLetterheadOnPdf(doc: jsPDF, marginX = 12, topY = 8): Promise<number> {
  const pageWidth = doc.internal.pageSize.getWidth();
  const asset = await loadLetterheadAsset();

  if (asset) {
    const targetWidth = pageWidth - marginX * 2;
    const targetHeight = targetWidth / asset.aspectRatio;
    // Cap height nicely in portrait/landscape so it never crowds content
    const maxH = 38;
    const finalHeight = Math.min(targetHeight, maxH);
    const finalWidth = finalHeight * asset.aspectRatio;
    const x = (pageWidth - finalWidth) / 2;

    doc.addImage(asset.dataUrl, 'PNG', x, topY, finalWidth, finalHeight);
    return topY + finalHeight + 6;
  }

  // Minimal fallback only if asset cannot load offline
  doc.setDrawColor(17, 19, 23);
  doc.setLineWidth(1.2);
  doc.line(marginX, topY + 20, pageWidth - marginX, topY + 20);
  doc.setLineWidth(0.4);
  doc.line(marginX, topY + 22, pageWidth - marginX, topY + 22);
  doc.setTextColor(17, 19, 23);
  doc.setFont('times', 'bold');
  doc.setFontSize(18);
  doc.text('BRAWL BOXING CAMP', pageWidth / 2, topY + 9, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('FPG5+M86, Cimulang, Kec. Ranca Bungur, Kabupaten Bogor, Jawa Barat 16310', pageWidth / 2, topY + 14, { align: 'center' });
  doc.text('hello@brawlboxingcamp.com / 0851-1104-6053', pageWidth / 2, topY + 18, { align: 'center' });
  return topY + 28;
}
