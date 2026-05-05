/**
 * Hardware integration utilities (browser-based, no install needed).
 * - Web Serial API for USB scales (Chrome 89+)
 * - Keyboard-emulating barcode scanners (most common type)
 * - Browser print API for label/badge printers
 */

// --- USB Scale via Web Serial ---
export class USBScale {
  private port: any = null;
  private reader: any = null;
  private decoder = new TextDecoder();
  private buffer = '';
  public weight = $state<number | null>(null);
  public connected = $state(false);

  async connect(baudRate = 9600): Promise<void> {
    if (!('serial' in navigator)) {
      throw new Error('Web Serial API no disponible. Usa Chrome/Edge en HTTPS o localhost');
    }

    const serial = (navigator as any).serial;
    this.port = await serial.requestPort();
    await this.port.open({ baudRate, dataBits: 8, stopBits: 1, parity: 'none' });
    this.connected = true;

    this.read();
  }

  private async read() {
    while (this.port?.readable && this.connected) {
      this.reader = this.port.readable.getReader();
      try {
        while (true) {
          const { value, done } = await this.reader.read();
          if (done) break;
          this.buffer += this.decoder.decode(value);
          this.parseBuffer();
        }
      } catch (e) {
        console.error('Scale read error:', e);
      } finally {
        this.reader.releaseLock();
      }
    }
  }

  private parseBuffer() {
    const lines = this.buffer.split(/[\r\n]+/);
    this.buffer = lines.pop() || '';
    for (const line of lines) {
      // Most scales send like "ST,GS, 65.45, kg" or just "65.45"
      const match = line.match(/(-?\d+(?:\.\d+)?)/);
      if (match) {
        const w = parseFloat(match[1]);
        if (!isNaN(w) && w > 0 && w < 300) this.weight = w;
      }
    }
  }

  async disconnect() {
    this.connected = false;
    if (this.reader) await this.reader.cancel().catch(() => {});
    if (this.port) await this.port.close().catch(() => {});
    this.port = null;
  }
}

// --- Barcode scanner (keyboard wedge) ---
export class BarcodeScanner {
  private buffer = '';
  private lastKeyTime = 0;
  private timeout: ReturnType<typeof setTimeout> | null = null;
  private listeners = new Set<(code: string) => void>();
  private readonly MIN_LENGTH = 4;
  private readonly MAX_INTERVAL_MS = 50; // Scanner types fast (<50ms between keys)

  start() {
    window.addEventListener('keydown', this.handleKey);
  }

  stop() {
    window.removeEventListener('keydown', this.handleKey);
  }

  onScan(callback: (code: string) => void) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  private handleKey = (e: KeyboardEvent) => {
    // Ignore if user is typing in input
    if ((e.target as HTMLElement)?.tagName === 'INPUT' ||
        (e.target as HTMLElement)?.tagName === 'TEXTAREA') return;

    const now = Date.now();
    const elapsed = now - this.lastKeyTime;

    if (elapsed > this.MAX_INTERVAL_MS && this.buffer.length > 0) {
      this.buffer = '';
    }

    if (e.key === 'Enter') {
      if (this.buffer.length >= this.MIN_LENGTH) {
        const code = this.buffer;
        this.buffer = '';
        for (const cb of this.listeners) cb(code);
        e.preventDefault();
      }
      return;
    }

    if (e.key.length === 1) {
      this.buffer += e.key;
      this.lastKeyTime = now;
      if (this.timeout) clearTimeout(this.timeout);
      this.timeout = setTimeout(() => { this.buffer = ''; }, 200);
    }
  };
}

// --- Thermal/badge printer via window.print ---
export function printHtml(html: string) {
  const w = window.open('', '_blank', 'width=400,height=600');
  if (!w) return;
  w.document.write(html);
  w.document.close();
  w.onload = () => {
    w.focus();
    w.print();
    setTimeout(() => w.close(), 1000);
  };
}

// --- Auto-print badges ---
export async function printAccreditation(accreditationId: string) {
  const res = await fetch(`/api/accreditations/print/${accreditationId}`);
  const html = await res.text();
  printHtml(html);
}
