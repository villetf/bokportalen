import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Book } from '../../../../types/Book.model';
import { UserBook } from '../../../../types/UserBook.model';

export type RowSize = 'compact' | 'small' | 'large';

@Component({
   selector: 'app-book-table',
   imports: [NgTemplateOutlet, RouterLink],
   templateUrl: './book-table.html',
   changeDetection: ChangeDetectionStrategy.OnPush
})
export class BookTable {
   readonly books = input.required<(Book | UserBook)[]>();
   readonly mode = input.required<'shelf' | 'archive'>();
   readonly rowSize = input.required<RowSize>();
   readonly showRealCovers = input.required<boolean>();
   readonly addToShelf = output<number>();

   protected shelfDetails(book: Book | UserBook) {
      return 'copies' in book ? book : null;
   }
}
