import { CdkTrapFocus } from '@angular/cdk/a11y';
import { Component, input, model, signal, viewChild } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { EditPanel } from '../../../../shared/components/edit-panel/edit-panel';
import { Author } from '../../../../types/Author.model';
import { Genre } from '../../../../types/Genre.model';
import { Language } from '../../../../types/Language.model';
import { AddAuthor } from '../../../authors/components/add-author/add-author';
import { AddGenre } from '../../../genres/components/add-genre/add-genre';
import { AddLanguage } from '../../../languages/components/add-language/add-language';

type MetadataField = 'authors' | 'genres' | 'language' | 'originalLanguage';

@Component({
   selector: 'app-book-metadata-dialog',
   imports: [AddAuthor, AddGenre, AddLanguage, CdkTrapFocus, EditPanel],
   templateUrl: './book-metadata-dialog.html'
})
export class BookMetadataDialog {
   readonly form = input.required<FormGroup>();
   readonly authors = model.required<Author[]>();
   readonly genres = model.required<Genre[]>();
   readonly languages = model.required<Language[]>();

   protected readonly field = signal<MetadataField | null>(null);
   protected readonly creator = viewChild<AddAuthor | AddGenre | AddLanguage>('creator');

   open(field: MetadataField) {
      this.field.set(field);
   }

   protected close = () => {
      if (!this.creator()?.saving()) {
         this.field.set(null);
      }
   };

   protected useAuthor(author: Author) {
      this.authors.update(authors => [...authors.filter(item => item.id !== author.id), author]
         .sort((a, b) => a.firstName.localeCompare(b.firstName)));
      this.addToSelection('authors', author);
      this.field.set(null);
   }

   protected useGenre(genre: Genre) {
      this.genres.update(genres => [...genres.filter(item => item.id !== genre.id), genre]
         .sort((a, b) => a.name.localeCompare(b.name)));
      this.addToSelection('genres', genre);
      this.field.set(null);
   }

   protected useLanguage(language: Language) {
      const field = this.field();
      if (field !== 'language' && field !== 'originalLanguage') {
         return;
      }

      this.languages.update(languages => [...languages.filter(item => item.id !== language.id), language]
         .sort((a, b) => a.name.localeCompare(b.name)));
      const control = this.form().get(field)!;
      control.setValue(language.id);
      control.markAsDirty();
      this.field.set(null);
   }

   private addToSelection(field: 'authors' | 'genres', item: Author | Genre) {
      const control = this.form().get(field)!;
      const selected: (Author | Genre)[] = control.value ?? [];
      if (selected.some(entry => entry.id === item.id)) {
         return;
      }

      const emptyRow = selected.findIndex(entry => entry.id == null);
      const next = [...selected];
      if (emptyRow === -1) {
         next.push(item);
      } else {
         next[emptyRow] = item;
      }
      control.setValue(next);
      control.markAsDirty();
   }
}
