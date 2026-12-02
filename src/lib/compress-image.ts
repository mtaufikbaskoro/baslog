const maxImageBytes = 1024 * 1024;

export async function compressImage(file: File) {
  const sourceUrl = URL.createObjectURL(file);
  try {
    const image = new window.Image();
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('File gambar tidak dapat dibaca.'));
      image.src = sourceUrl;
    });
    if (image.naturalWidth > 12000 || image.naturalHeight > 12000) throw new Error('Dimensi gambar maksimal 12.000 × 12.000 piksel.');
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Gambar tidak dapat diproses di browser ini.');
    let width = image.naturalWidth;
    let height = image.naturalHeight;
    let quality = 0.9;
    for (let attempt = 0; attempt < 18; attempt++) {
      canvas.width = width;
      canvas.height = height;
      context.drawImage(image, 0, 0, width, height);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, file.type, quality));
      if (!blob || blob.type !== file.type) throw new Error('Format gambar ini tidak didukung untuk kompresi di browser.');
      if (blob.size <= maxImageBytes) {
        const extension = file.type === 'image/jpeg' ? 'jpg' : file.type === 'image/png' ? 'png' : 'webp';
        return { file: new File([blob], `${file.name.replace(/\.[^.]+$/, '')}.${extension}`, { type: file.type, lastModified: Date.now() }), width, height };
      }
      if (file.type !== 'image/png' && quality > 0.55) quality = Math.max(0.55, quality - 0.1);
      else { width = Math.floor(width * 0.8); height = Math.floor(height * 0.8); quality = 0.9; }
      if (width < 1 || height < 1) break;
    }
    throw new Error('Gambar tetap lebih dari 1 MB setelah dikompresi. Coba gambar dengan resolusi lebih rendah.');
  } finally {
    URL.revokeObjectURL(sourceUrl);
  }
}
