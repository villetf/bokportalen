import { HttpBackend, HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, of } from 'rxjs';

interface FaqEntry {
   question: string;
   answer: string;
}

@Component({
   selector: 'app-faq-page',
   templateUrl: './faq-page.html',
   changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FaqPage {
   private readonly publicHttp = new HttpClient(inject(HttpBackend));

   protected readonly expandedEntries = signal<ReadonlySet<number>>(new Set());

   protected readonly entries = toSignal(
      this.publicHttp.get<FaqEntry[]>('faq.json').pipe(catchError(() => of(null))),
   );

   protected toggleEntry(index: number): void {
      this.expandedEntries.update(current => {
         const next = new Set(current);
         if (current.has(index)) {
            next.delete(index);
         } else {
            next.add(index);
         }
         return next;
      });
   }
}
