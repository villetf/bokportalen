import { Component, ElementRef, input, output, signal, ViewChild } from '@angular/core';
import { finalize } from 'rxjs';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormActions } from '../../../../shared/components/form-actions/form-actions';
import { HotToastService } from '@ngxpert/hot-toast';
import { HttpErrorResponse } from '@angular/common/http';
import { LanguagesService } from '../../../../services/languagesService';
import { Language } from '../../../../types/Language.model';

@Component({
   selector: 'app-add-language',
   imports: [ReactiveFormsModule, FormActions],
   templateUrl: './add-language.html',
   styles: ''
})
export class AddLanguage {
   readonly cancel = input<(() => void) | null>(null);
   readonly created = output<Language>();
   readonly saving = signal(false);

   @ViewChild('languageInput') languageInput!: ElementRef<HTMLInputElement>;
   form!: FormGroup;
   formIsSubmitted = false;

   constructor(
      private fb: FormBuilder,
      private toast: HotToastService,
      private languagesService: LanguagesService
   ) {}

   ngOnInit(): void {
      this.form = this.fb.group({
         name: [[], [Validators.required]]
      });
   }

   ngAfterViewInit() {
      if (!this.cancel()) {
         this.focusTitle();
      }
   }

   resetForm() {
      this.form.reset({
         name: []
      });
      setTimeout(() => this.focusTitle(), 0);
      this.formIsSubmitted = false;
   }

   save() {
      if (this.saving()) {
         return;
      }

      this.formIsSubmitted = true;
      if (this.form.valid) {
         const newLanguage: Language = this.form.value;

         this.saving.set(true);
         this.languagesService.addLanguage(newLanguage)
            .pipe(
               this.toast.observe({
                  loading: 'Lägger till språk...',
                  success: (res) => {
                     return `Lade till språket ${(res as Language).name}!`;
                  },
                  error: (err) => {
                     if ((err as HttpErrorResponse).status == 409) {
                        return 'Detta språk finns redan.';
                     }

                     return 'Något gick fel vid skapande av språk.';
                  }
               }),
               finalize(() => this.saving.set(false))
            )
            .subscribe({
               next: result => {
                  if (!this.cancel()) {
                     this.resetForm();
                  }
                  this.created.emit(result as Language);
               },
               error: () => {
                  // The toast displays the error.
               }
            });
      } else {
         this.toast.error('Formuläret är inte giltigt. Kontrollera att allt är rätt och försök igen.');
      }
   }

   private focusTitle() {
      if (window.matchMedia('(min-width: 64rem)').matches) {
         this.languageInput.nativeElement.focus();
      }
   }
}
