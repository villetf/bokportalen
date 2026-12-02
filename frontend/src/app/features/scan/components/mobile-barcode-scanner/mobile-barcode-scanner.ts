import { Component, ElementRef, OnDestroy, input, output, signal, viewChild } from '@angular/core';
import type { Html5Qrcode } from 'html5-qrcode';

type CameraState = 'closed' | 'opening' | 'open' | 'closing';

const videoConstraints: MediaTrackConstraints = {
   facingMode: 'environment',
   width: { ideal: 1920 },
   height: { ideal: 1080 }
};

@Component({
   selector: 'app-mobile-barcode-scanner',
   standalone: true,
   templateUrl: './mobile-barcode-scanner.html'
})
export class MobileBarcodeScanner implements OnDestroy {
   readonly disabled = input(false);
   readonly isbnScanned = output<string>();

   protected readonly cameraState = signal<CameraState>('closed');
   protected readonly torchAvailable = signal(false);
   protected readonly torchEnabled = signal(false);
   protected readonly torchChanging = signal(false);
   protected readonly torchError = signal('');
   readonly cameraError = signal('');

   private readonly cameraDialog = viewChild.required<ElementRef<HTMLDialogElement>>('cameraDialog');
   private opening?: Promise<void>;
   private scanner?: Html5Qrcode;
   private destroyed = false;

   protected startScanner() {
      if (this.cameraState() !== 'closed' || this.disabled()) {
         return;
      }

      this.cameraError.set('');
      this.torchAvailable.set(false);
      this.torchEnabled.set(false);
      this.torchChanging.set(false);
      this.torchError.set('');
      this.cameraDialog().nativeElement.showModal();
      this.cameraState.set('opening');
      this.opening = this.openScanner();
   }

   private async openScanner() {
      try {
         const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import('html5-qrcode');
         if (this.cameraState() !== 'opening') {
            return;
         }

         const scanner = new Html5Qrcode('mobile-isbn-reader', {
            formatsToSupport: [Html5QrcodeSupportedFormats.EAN_13],
            verbose: false
         });

         await scanner.start(
            { facingMode: 'environment' },
            {
               fps: 50,
               qrbox: (width, height) => ({
                  width: Math.min(300, Math.floor(width * 0.9)),
                  height: Math.min(150, Math.floor(height * 0.6))
               }),

               videoConstraints
            },
            (isbn) => {
               if ((/^97[89][0-9]{10}$/).test(isbn)) {
                  void this.closeScanner(isbn);
               }
            },
            undefined
         );

         this.scanner = scanner;
         if (this.cameraState() === 'opening') {
            this.torchAvailable.set(this.supportsTorch(scanner));
            this.cameraState.set('open');
         }
      } catch(error) {
         if (this.cameraState() === 'opening') {
            console.error('Failed to start ISBN camera scanner:', error);
            this.cameraError.set('Kameran kunde inte öppnas. Kontrollera att webbläsaren har kamerabehörighet och försök igen.');
            void this.closeScanner();
         }
      }
   }

   private supportsTorch(scanner: Html5Qrcode) {
      try {
         const { torch } = scanner.getRunningTrackCapabilities() as MediaTrackCapabilities & { torch?: boolean | boolean[] };
         if (Array.isArray(torch)) {
            return torch.includes(true) && torch.includes(false);
         }
         return torch === true;
      } catch {
         return false;
      }
   }

   protected async toggleTorch() {
      const scanner = this.scanner;
      if (!scanner || this.cameraState() !== 'open' || !this.torchAvailable() || this.torchChanging()) {
         return;
      }

      const enabled = !this.torchEnabled();
      const torchConstraint: MediaTrackConstraintSet & { torch: boolean } = { torch: enabled };
      this.torchError.set('');
      this.torchChanging.set(true);

      try {
         await scanner.applyVideoConstraints({ ...videoConstraints, advanced: [torchConstraint] });
         if (this.scanner === scanner && this.cameraState() === 'open') {
            this.torchEnabled.set(enabled);
         }
      } catch(error) {
         if (this.scanner === scanner && this.cameraState() === 'open') {
            console.error('Failed to toggle ISBN camera torch:', error);
            this.torchError.set('Kunde inte ändra ficklampan.');
         }
      } finally {
         if (this.scanner === scanner) {
            this.torchChanging.set(false);
         }
      }
   }

   protected async closeScanner(isbn?: string) {
      if (this.cameraState() === 'closed' || this.cameraState() === 'closing') {
         return;
      }

      this.cameraState.set('closing');
      await this.opening;
      this.opening = undefined;
      await this.releaseScanner();
      if (!this.destroyed) {
         this.cameraDialog().nativeElement.close();
      }
      this.cameraState.set('closed');

      if (isbn && !this.destroyed) {
         this.isbnScanned.emit(isbn);
      }
   }

   private async releaseScanner() {
      const scanner = this.scanner;
      this.scanner = undefined;

      if (!scanner) {
         return;
      }

      try {
         await scanner.stop();
         if (!this.destroyed) {
            scanner.clear();
         }
      } catch(error) {
         console.error('Failed to close ISBN camera scanner:', error);
      }
   }

   ngOnDestroy() {
      this.destroyed = true;
      void this.closeScanner();
   }
}
