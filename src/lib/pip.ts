interface DocumentPictureInPicture {
  requestWindow(options?: {
    width?: number;
    height?: number;
    disallowReturnToOpener?: boolean;
  }): Promise<Window>;
  window: Window | null;
}

export function pipSupported(): boolean {
  return typeof window !== 'undefined' && 'documentPictureInPicture' in window;
}

/**
 * Opens a real always-on-top window (Chromium's Document Picture-in-Picture)
 * and copies the app's styles and theme variables into it.
 */
export async function openPopout(): Promise<Window | null> {
  const dpip = (window as unknown as { documentPictureInPicture?: DocumentPictureInPicture })
    .documentPictureInPicture;
  if (!dpip) return null;

  const win = await dpip.requestWindow({
    width: 460,
    height: 190,
    disallowReturnToOpener: false,
  });

  const doc = win.document;
  doc.title = 'Tempo';

  // Theme variables and font/motion flags live on <html>.
  doc.documentElement.style.cssText = document.documentElement.style.cssText;
  doc.documentElement.dataset.font = document.documentElement.dataset.font ?? 'sans';
  doc.documentElement.dataset.motion = document.documentElement.dataset.motion ?? 'full';

  document.querySelectorAll('style, link[rel="stylesheet"]').forEach((node) => {
    const clone = node.cloneNode(true) as HTMLElement;
    if (clone.tagName === 'LINK') {
      const href = clone.getAttribute('href');
      if (href) clone.setAttribute('href', new URL(href, document.baseURI).href);
    }
    doc.head.appendChild(clone);
  });

  doc.body.classList.add('pip-body');

  const style = doc.createElement('style');
  style.textContent = `
    html, body { margin: 0; height: 100%; overflow: hidden; background: #06070a; }
    body { display: flex; align-items: stretch; justify-content: stretch; }
    #tempo-pip { width: 100%; height: 100%; }
  `;
  doc.head.appendChild(style);

  return win;
}
