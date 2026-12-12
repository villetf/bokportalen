import { Component, input, output } from '@angular/core';
import { Button } from '../button/button';

@Component({
   selector: 'app-form-actions',
   imports: [Button],
   templateUrl: './form-actions.html'
})
export class FormActions {
   readonly saving = input(false);
   readonly cancel = input<(() => void) | null>(null);
   readonly resetRequested = output<void>();
}
