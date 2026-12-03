import { Component, ElementRef, ViewChild, signal } from '@angular/core';
import { NgClass } from '@angular/common';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { ArrayInput } from '../../../../shared/components/array-input/array-input';
import { AuthorsService } from '../../../../services/authorsService';
import { BooksService } from '../../../../services/booksService';
import { GenresService } from '../../../../services/genresService';
import { LanguagesService } from '../../../../services/languagesService';
import { Author } from '../../../../types/Author.model';
import { Book } from '../../../../types/Book.model';
import { Genre } from '../../../../types/Genre.model';
import { Language } from '../../../../types/Language.model';
import { AddBookDTO } from '../../../../dtos/AddBookDTO';
import { ISBNLookupResponse } from '../../../../types/ISBNLookupResponse.model';
import { HotToastService } from '@ngxpert/hot-toast';
import { HttpErrorResponse } from '@angular/common/http';
import { BookCard } from '../../../books/components/book-card/book-card';
import { AddAuthorDTO } from '../../../../dtos/AddAuthorDTO';
import { EditPanel } from '../../../../shared/components/edit-panel/edit-panel';
import { Button } from '../../../../shared/components/button/button';
import { RefreshButton } from '../../../../shared/components/refresh-button/refresh-button';
import { MobileBarcodeScanner } from '../../components/mobile-barcode-scanner/mobile-barcode-scanner';

type ScanMode = 'idle' | 'choose-title' | 'editing' | 'new';

@Component({
   selector: 'app-scan-page',
   standalone: true,
   imports: [ReactiveFormsModule, ArrayInput, NgClass, BookCard, EditPanel, Button, RefreshButton, MobileBarcodeScanner],
   templateUrl: './scan-page.html',
   host: { class: 'block min-h-full bg-backgroundbeige' }
})
export class ScanPage {
   @ViewChild('searchIsbnInput') searchIsbnInput?: ElementRef<HTMLInputElement>;

   form: FormGroup;
   searchIsbn = signal('');
   searching = signal(false);
   saving = signal(false);
   lookup = signal<ISBNLookupResponse | null>(null);
   scanMode = signal<ScanMode>('idle');
   searchError = signal('');
   selectedBook = signal<Book | null>(null);
   titleMatches = signal<Book[]>([]);
   selectedTitleBookId = signal<number | null>(null);
   currentBookInShelf = signal(false);
   allAuthors = signal<Author[]>([]);
   allGenres = signal<Genre[]>([]);
   allLanguages = signal<Language[]>([]);
   unresolvedAuthors = signal<string[]>([]);
   currentUnresolvedAuthor = signal<string | null>(null);
   authorFormIsOpen = signal(false);
   savingAuthor = signal(false);
   apiAutofilledFields = signal<string[]>([]);
   formIsSubmitted = false;
   showBookChoices = signal<boolean>(false);
   allBooks: Book[] = [];
   searchedBooks: Book[] = [];

   displayAuthor = (author: Author) => `${author.lastName ? author.lastName + ', ' : ''}${author.firstName}`;
   displayGenre = (genre: Genre) => genre.name ?? '';

   constructor(
      private fb: FormBuilder,
      private booksService: BooksService,
      private authorsService: AuthorsService,
      private genresService: GenresService,
      private languagesService: LanguagesService,
      private toast: HotToastService
   ) {
      this.form = this.fb.group({
         title: [null, Validators.required],
         authors: [[] as Author[], this.atLeastOneAuthor()],
         yearWritten: [null, Validators.max(this.getCurrentYear())],
         editionPublishedYear: [null, Validators.max(this.getCurrentYear())],
         genres: [[] as Genre[]],
         language: [null],
         originalLanguage: [null],
         format: [null],
         isbn: [null, Validators.pattern('^[0-9-]+$')],
         coverLink: [null],
         addToShelf: [true]
      });
   }

   async ngOnInit() {
      await Promise.all([
         this.updateAuthorsList(),
         this.updateGenresList(),
         this.updateLanguagesList()
      ]);
   }

   ngAfterViewInit() {
      this.focusSearchInput();
   }

   protected updateIsbn(event: Event) {
      const input = event.target as HTMLInputElement | null;
      const digitsOnly = this.normalizeIsbn(input?.value);

      if (input && input.value !== digitsOnly) {
         input.value = digitsOnly;
      }

      this.searchIsbn.set(digitsOnly);
   }

   protected searchScannedIsbn(isbn: string) {
      if (this.searching()) {
         return;
      }

      this.searchIsbn.set(isbn);
      void this.search();
   }

   async search() {
      if (this.searching()) {
         return;
      }

      const isbn = this.searchIsbn();
      if (!isbn) {
         this.searchError.set('Skriv in ett ISBN först.');
         return;
      }

      this.searching.set(true);
      this.searchError.set('');
      this.lookup.set(null);
      this.scanMode.set('idle');
      this.titleMatches.set([]);
      this.selectedTitleBookId.set(null);
      this.selectedBook.set(null);
      this.showBookChoices.set(false);
      this.updateAuthorQueue([]);
      this.currentBookInShelf.set(false);
      this.apiAutofilledFields.set([]);
      this.formIsSubmitted = false;

      try {
         const [lookupResult, books] = await Promise.all([
            firstValueFrom(this.booksService.searchBookByIsbn(isbn)).catch(error => {
               console.error('Failed to look up ISBN metadata:', error);
               return null;
            }),
            firstValueFrom(this.booksService.getAllBooksWithShelfStatus())
         ]);

         this.allBooks = books;

         const lookup = lookupResult?.found ? lookupResult : {
            isbn,
            found: false,
            title: null,
            subtitle: null,
            authors: [],
            publishedYear: null,
            language: null,
            categories: [],
            coverLink: null,
            sources: { googleBooks: false, openLibrary: false }
         };

         this.lookup.set(lookup);
         this.updateAuthorQueue(this.collectUnresolvedAuthors(lookup.authors));

         const isbnMatch = books.find(book => this.normalizeIsbn(book.isbn) === isbn);
         if (isbnMatch) {
            this.openExistingBook(isbnMatch, lookup);
            return;
         }

         const titleMatches = lookup.title
            ? books.filter(book => this.normalizeTitle(book.title) === this.normalizeTitle(lookup.title ?? ''))
            : [];

         if (titleMatches.length > 0) {
            this.titleMatches.set(titleMatches);
            this.selectedTitleBookId.set(titleMatches[0].id);
            this.scanMode.set('choose-title');
            return;
         }

         this.openNewBook(lookup);
      } catch(error) {
         console.error('Failed to search book by ISBN:', error);
         this.searchError.set('Kunde inte hämta bokinformation just nu. Försök igen.');
      } finally {
         this.searching.set(false);
         this.searchIsbn.set('');
         this.focusSearchInput();
      }
   }

   useSelectedTitleBook() {
      const selectedBook = this.titleMatches().find(book => book.id === this.selectedTitleBookId());
      if (!selectedBook || !this.lookup()) {
         return;
      }

      this.openExistingBook(selectedBook, this.lookup()!);
   }

   createNewBookAnyway() {
      if (!this.lookup()) {
         return;
      }

      this.openNewBook(this.lookup()!);
   }

   openAuthorForm(authorName?: string) {
      const nextAuthorName = authorName ?? this.currentUnresolvedAuthor();
      if (!nextAuthorName) {
         return;
      }

      this.currentUnresolvedAuthor.set(nextAuthorName);
      this.authorFormIsOpen.set(true);
   }

   closeAuthorForm() {
      this.authorFormIsOpen.set(false);
   }

   async saveMissingAuthor(firstNameInput: HTMLInputElement, lastNameInput: HTMLInputElement) {
      const authorName = this.currentUnresolvedAuthor() || `${firstNameInput.value} ${lastNameInput.value}`;
      if (!authorName) {
         return;
      }

      const parsedName = this.parseAuthorName(authorName);
      const firstName = firstNameInput.value.trim() || parsedName.firstName;
      const lastName = lastNameInput.value.trim() || parsedName.lastName;

      if (!firstName) {
         this.toast.error('Författaren behöver minst ett förnamn.');
         return;
      }

      const payload: AddAuthorDTO = {
         firstName,
         lastName: lastName || null,
         gender: null,
         birthYear: null,
         deathYear: null,
         lifeStatus: 'unknown',
         country: null,
         imageLink: null
      };

      this.savingAuthor.set(true);
      this.authorsService.addAuthor(payload)
         .pipe(
            this.toast.observe({
               loading: 'Lägger till författare...',
               success: (res) => {
                  const createdAuthor = res as Author;
                  void this.updateAuthorsList();
                  this.attachAuthorToBook(createdAuthor);
                  this.advanceAuthorQueue();
                  firstNameInput.value = '';
                  lastNameInput.value = '';
                  return `Lade till ${createdAuthor.firstName}${createdAuthor.lastName ? ' ' + createdAuthor.lastName : ''}!`;
               },
               error: (err) => {
                  if ((err as HttpErrorResponse).status === 409) {
                     return 'Denna författare finns redan.';
                  }

                  return `Något gick fel vid skapande av författare: ${(err as HttpErrorResponse).message}`;
               }
            })
         )
         .subscribe({
            complete: () => this.savingAuthor.set(false),
            error: () => this.savingAuthor.set(false)
         });
   }

   addCurrentBookToShelf() {
      const book = this.selectedBook();
      if (!book || this.currentBookInShelf()) {
         return;
      }

      this.booksService.addToShelf({ bookId: book.id, copies: 1 })
         .pipe(
            this.toast.observe({
               loading: 'Lägger till i bokhyllan...',
               success: (res) => {
                  this.currentBookInShelf.set(true);
                  return `Lade till ${(res as Book).title} i bokhyllan!`;
               },
               error: (err) => `Något gick fel vid tillägg i bokhyllan: ${(err as HttpErrorResponse).message}`
            })
         )
         .subscribe();
   }

   save() {
      this.formIsSubmitted = true;

      if (this.form.invalid) {
         this.toast.error('Formuläret är inte giltigt. Kontrollera att allt är rätt och försök igen.');
         return;
      }

      const rawValue = this.form.value;
      const authors = Array.isArray(rawValue.authors)
         ? rawValue.authors.filter((author: Author) => author && author.id != null)
         : [];

      if (this.selectedBook()) {
         const updatedBook = {
            id: this.selectedBook()?.id,
            title: rawValue.title,
            authors,
            yearWritten: this.toNumberOrNull(rawValue.yearWritten),
            editionPublishedYear: this.toNumberOrNull(rawValue.editionPublishedYear),
            genres: rawValue.genres,
            language: rawValue.language,
            originalLanguage: rawValue.originalLanguage,
            format: rawValue.format,
            isbn: this.toIsbnNumberOrNull(rawValue.isbn),
            coverLink: rawValue.coverLink,
            addedWithScanner: this.selectedBook()!.addedWithScanner,
            isDeleted: this.selectedBook()!.isDeleted
         } as Book;


         this.saving.set(true);
         this.booksService.editBook(updatedBook)
            .pipe(
               this.toast.observe({
                  loading: 'Uppdaterar bok...',
                  success: (res) => {
                     this.selectedBook.set(res as Book);
                     this.currentBookInShelf.set(this.currentBookInShelf());
                     this.scanMode.set('idle');
                     this.lookup.set(null);
                     this.focusSearchInput();
                     return `Uppdaterade ${(res as Book).title}!`;
                  },
                  error: (err) => `Något gick fel vid uppdatering av bok: ${(err as HttpErrorResponse).message}`
               })
            )
            .subscribe({
               complete: () => this.saving.set(false),
               error: () => this.saving.set(false)
            });
         return;
      }

      const newBook: AddBookDTO = {
         title: rawValue.title,
         authors: authors.map((author: Author) => author.id),
         yearWritten: this.toNumberOrNull(rawValue.yearWritten),
         editionPublishedYear: this.toNumberOrNull(rawValue.editionPublishedYear),
         genres: Array.isArray(rawValue.genres)
            ? rawValue.genres.filter((genre: Genre) => genre && genre.id != null).map((genre: Genre) => genre.id)
            : [],
         language: rawValue.language ?? undefined,
         originalLanguage: rawValue.originalLanguage ?? undefined,
         format: rawValue.format ?? undefined,
         isbn: this.toIsbnNumberOrNull(rawValue.isbn),
         coverLink: rawValue.coverLink ?? undefined,
         addedWithScanner: true
      };

      this.saving.set(true);
      this.booksService.addBook(newBook)
         .pipe(
            this.toast.observe({
               loading: 'Lägger till bok...',
               success: (res) => {
                  const createdBook = res as Book;
                  if (rawValue.addToShelf) {
                     this.booksService.addToShelf({ bookId: createdBook.id, copies: 1 }).subscribe();
                  }

                  this.scanMode.set('idle');
                  this.lookup.set(null);
                  this.focusSearchInput();
                  return `Lade till ${createdBook.title}!`;
               },
               error: (err) => {
                  if ((err as HttpErrorResponse).status === 409) {
                     return 'En bok med detta ISBN finns redan.';
                  }

                  return `Något gick fel vid skapande av bok: ${(err as HttpErrorResponse).message}`;
               }
            })
         )
         .subscribe({
            complete: () => this.saving.set(false),
            error: () => this.saving.set(false)
         });
   }

   getCurrentYear() {
      return new Date().getFullYear();
   }

   async updateAuthorsList() {
      this.allAuthors.set(await this.authorsService.getAllAuthors());
   }

   async updateGenresList() {
      this.allGenres.set(await this.genresService.getAllGenres());
   }

   async updateLanguagesList() {
      this.allLanguages.set(await this.languagesService.getAllLanguages());
   }

   openBookChoices() {
      this.searchedBooks = this.allBooks;
      this.showBookChoices.set(true);
   }

   closeBookChoices = () => this.showBookChoices.set(false);

   searchBooks(searchString: string) {
      const query = this.normalizeString(searchString);
      this.searchedBooks = this.allBooks.filter(book => this.normalizeTitle(book.title).includes(query) ||
         book.authors.some(author => this.normalizeString(`${author.firstName} ${author.lastName ?? ''}`).includes(query)
         )
      );
   }

   get searchSummary() {
      if (this.selectedBook()) {
         return `Befintlig bok${this.currentBookInShelf() ? ' i bokhyllan' : ''}`;
      }

      if (this.scanMode() === 'new') {
         return 'Ny bok';
      }

      return 'Bokdata';
   }

   get coverPreview() {
      return this.form.get('coverLink')?.value || this.lookup()?.coverLink || null;
   }

   get pendingAuthorName() {
      return this.currentUnresolvedAuthor() ?? this.unresolvedAuthors()[0] ?? null;
   }

   fieldWasAutofilled(field: string) {
      return this.apiAutofilledFields().includes(field);
   }

   selectExistingBook(book: Book) {
      const lookup = this.lookup();
      if (lookup) {
         this.openExistingBook(book, lookup);
         this.closeBookChoices();
      }
   }

   private openExistingBook(book: Book, lookup: ISBNLookupResponse) {
      this.selectedBook.set(book);
      this.currentBookInShelf.set(Boolean(book.inShelf));
      this.apiAutofilledFields.set(this.detectAutofilledFields(book, lookup));
      this.scanMode.set('editing');
      this.titleMatches.set([]);
      this.selectedTitleBookId.set(null);
      this.formIsSubmitted = false;
      this.form.reset(this.buildFormValues(book, lookup));
   }

   private openNewBook(lookup: ISBNLookupResponse) {
      this.selectedBook.set(null);
      this.currentBookInShelf.set(false);
      this.apiAutofilledFields.set([]);
      this.scanMode.set('new');
      this.titleMatches.set([]);
      this.selectedTitleBookId.set(null);
      this.form.reset(this.buildFormValues(null, lookup));
   }

   private detectAutofilledFields(baseBook: Book, lookup: ISBNLookupResponse) {
      const fields: string[] = [];

      if (!this.hasText(baseBook.title) && this.hasText(lookup.title)) {
         fields.push('titel');
      }

      if ((!baseBook.authors || baseBook.authors.length === 0) && this.matchAuthors(lookup.authors).length > 0) {
         fields.push('författare');
      }

      if (baseBook.editionPublishedYear == null && lookup.publishedYear != null) {
         fields.push('upplagans utgivningsår');
      }

      if (!baseBook.language && this.matchLanguageId(lookup.language) != null) {
         fields.push('språk');
      }

      if ((!baseBook.genres || baseBook.genres.length === 0) && this.matchGenres(lookup.categories).length > 0) {
         fields.push('genre');
      }

      if (baseBook.isbn == null && lookup.isbn) {
         fields.push('ISBN');
      }

      if (!this.hasText(baseBook.coverLink) && this.hasText(lookup.coverLink)) {
         fields.push('omslag');
      }

      return fields;
   }

   private buildFormValues(baseBook: Book | null, lookup: ISBNLookupResponse) {
      return {
         title: baseBook?.title?.trim() ? baseBook.title : lookup.title ?? '',
         authors: baseBook?.authors?.length ? baseBook.authors : this.matchAuthors(lookup.authors),
         yearWritten: baseBook?.yearWritten ?? null,
         editionPublishedYear: baseBook?.editionPublishedYear ?? lookup.publishedYear ?? null,
         genres: baseBook?.genres?.length ? baseBook.genres : this.matchGenres(lookup.categories),
         language: baseBook?.language?.id ?? this.matchLanguageId(lookup.language),
         originalLanguage: baseBook?.originalLanguage?.id ?? null,
         format: baseBook?.format ?? null,
         isbn: baseBook?.isbn ?? lookup.isbn,
         coverLink: baseBook?.coverLink || lookup.coverLink || null,
         addToShelf: baseBook ? false : true
      };
   }

   private matchAuthors(apiAuthors: string[]) {
      const normalizedApiAuthors = apiAuthors.map(author => this.normalizeString(author));

      return this.allAuthors().filter(author => {
         const fullName = this.normalizeString(`${author.firstName} ${author.lastName}`);
         const reversedName = this.normalizeString(`${author.lastName}, ${author.firstName}`);
         return normalizedApiAuthors.includes(fullName) || normalizedApiAuthors.includes(reversedName);
      });
   }

   private collectUnresolvedAuthors(apiAuthors: string[]) {
      const localNames = this.allAuthors().map(author => this.normalizeString(`${author.firstName} ${author.lastName}`));

      return apiAuthors.filter(authorName => {
         const normalized = this.normalizeString(authorName);
         const parsed = this.parseAuthorName(authorName);
         const parsedFullName = this.normalizeString(`${parsed.firstName} ${parsed.lastName}`);
         return !localNames.includes(normalized) && !localNames.includes(parsedFullName);
      });
   }

   private updateAuthorQueue(authorNames: string[]) {
      this.unresolvedAuthors.set(authorNames);
      this.currentUnresolvedAuthor.set(authorNames[0] ?? null);
      this.authorFormIsOpen.set(authorNames.length > 0);
   }

   private advanceAuthorQueue() {
      const [, ...rest] = this.unresolvedAuthors();
      this.unresolvedAuthors.set(rest);
      this.currentUnresolvedAuthor.set(rest[0] ?? null);
      this.authorFormIsOpen.set(rest.length > 0);
   }

   private attachAuthorToBook(author: Author) {
      const currentAuthors = this.form.get('authors')?.value as Author[] | null;
      const nextAuthors = Array.isArray(currentAuthors) ? currentAuthors : [];

      if (!nextAuthors.some(existingAuthor => existingAuthor.id === author.id)) {
         this.form.patchValue({ authors: [...nextAuthors, author] });
      }
   }

   parseAuthorName(authorName: string) {
      if (!authorName) {
         return {
            firstName: '',
            lastName: ''
         };
      }
      const normalizedName = authorName.trim();

      if (normalizedName.includes(',')) {
         const [lastName, ...firstParts] = normalizedName.split(',').map(part => part.trim()).filter(Boolean);
         return {
            firstName: firstParts.join(' ') || lastName,
            lastName: firstParts.length ? lastName : null
         };
      }

      const parts = normalizedName.split(/\s+/).filter(Boolean);
      if (parts.length <= 1) {
         return { firstName: parts[0] ?? normalizedName, lastName: null };
      }

      return {
         firstName: parts.slice(0, -1).join(' '),
         lastName: parts.at(-1) ?? null
      };
   }

   private matchGenres(categories: string[]) {
      const normalizedCategories = categories.map(category => this.normalizeString(category));
      return this.allGenres().filter(genre => normalizedCategories.includes(this.normalizeString(genre.name)));
   }

   private matchLanguageId(language: string | null) {
      if (!language) {
         return null;
      }

      language = language === 'en' ? 'Engelska' : language === 'sv' ? 'Svenska' : language;

      const normalizedLanguage = this.normalizeString(language);
      return this.allLanguages().find(item => this.normalizeString(item.name) === normalizedLanguage)?.id ?? null;
   }

   private normalizeIsbn(value: number | string | null | undefined) {
      return String(value ?? '').replace(/[^0-9]/g, '');
   }

   private normalizeTitle(value: string | null | undefined) {
      return this.normalizeString(value ?? '');
   }

   private normalizeString(value: string) {
      return value.toLocaleLowerCase().trim().replace(/\s+/g, ' ');
   }

   private hasText(value: string | null | undefined) {
      return Boolean(value && value.trim().length > 0);
   }

   private toNumberOrNull(value: unknown) {
      if (value == null || value === '') {
         return null;
      }

      const parsed = Number(value);
      return Number.isFinite(parsed) ? parsed : null;
   }

   private toIsbnNumberOrNull(value: unknown) {
      if (value == null || value === '') {
         return null;
      }

      const parsed = Number(String(value).replace(/-/g, ''));
      return Number.isFinite(parsed) ? parsed : null;
   }

   private atLeastOneAuthor(): ValidatorFn {
      return (control: AbstractControl) => {
         const value = control.value;
         if (Array.isArray(value)) {
            const hasRealAuthor = value.some((author: Author) => author && author.id != null);
            return hasRealAuthor ? null : { required: true };
         }
         return { required: true };
      };
   }

   private focusSearchInput() {
      const input = this.searchIsbnInput?.nativeElement;
      if (!input || !window.matchMedia('(min-width: 64rem)').matches) {
         return;
      }

      input.focus();
      input.select();
   }
}
