import { Component, ElementRef, input, output, signal, ViewChild } from '@angular/core';
import { finalize } from 'rxjs';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormActions } from '../../../../shared/components/form-actions/form-actions';
import { HotToastService } from '@ngxpert/hot-toast';
import { Genre } from '../../../../types/Genre.model';
import { GenresService } from '../../../../services/genresService';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
   selector: 'app-add-genre',
   imports: [ReactiveFormsModule, FormActions],
   templateUrl: './add-genre.html',
   styles: ''
})
export class AddGenre {
   readonly cancel = input<(() => void) | null>(null);
   readonly created = output<Genre>();
   readonly saving = signal(false);

   @ViewChild('genreInput') genreInput!: ElementRef<HTMLInputElement>;
   form!: FormGroup;
   formIsSubmitted = false;

   constructor(
      private fb: FormBuilder,
      private toast: HotToastService,
      private genresService: GenresService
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
         const newGenre: Genre = this.form.value;

         this.saving.set(true);
         this.genresService.addGenre(newGenre)
            .pipe(
               this.toast.observe({
                  loading: 'Lägger till genre...',
                  success: (res) => {
                     return `Lade till genren ${(res as Genre).name}!`;
                  },
                  error: (err) => {
                     if ((err as HttpErrorResponse).status == 409) {
                        return 'Denna genre finns redan.';
                     }

                     return 'Något gick fel vid skapande av genre.';
                  }
               }),
               finalize(() => this.saving.set(false))
            )
            .subscribe({
               next: result => {
                  if (!this.cancel()) {
                     this.resetForm();
                  }
                  this.created.emit(result as Genre);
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
         this.genreInput.nativeElement.focus();
      }
   }
}
