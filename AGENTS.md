# Bokportalen

Gäller hela repot. Svara på svenska. Skriv gränssnittstext, felmeddelanden till användaren och tillgängliga namn på svenska. Använd engelska identifierare i koden.

## Arbetssätt

- Läs den närmaste motsvarande vyn och dess delade komponenter först. Välj den enklaste läsbara lösningen. Återanvänd befintlig kod och undvik specialfall per skärmstorlek.
- Håll dig till uppgiften. Bevara funktion och utseende vid refaktorering. Vid mobilanpassning ska befintligt desktoputseende vara referens för typsnitt, vikter, färger och symboler. Layout och storlekar får skilja sig.
- Följ respektive `eslint.config.js`. Använd tre mellanslags indrag, enkla citattecken i TypeScript, semikolon och klamrar runt villkorsblock. Undvik att formatera om orelaterad kod.
- Ändra källfilerna, aldrig byggresultatet i `dist/`. Håll `.env`, `firebase-service-account.json`, nycklar och token utanför Git och loggar.

## Grafisk profil

Använd Tailwind 4 direkt i Angular-mallarna. Skapa inga CSS- eller SCSS-filer och lägg inga stildeklarationer i TypeScript. Använd responsiva klasser för layout och reservera dynamiska stilbindningar för värden som måste mätas vid körning.

Färger och typsnittsklasser finns i `frontend/src/styles.css`. Typsnitten laddas i `frontend/src/index.html`. Följ profilen nedan för nya vyer. Äldre vyer har undantag, bland annat bruna etiketter i `.book-properties` och bruna inloggningsrubriker. Stäm av innan du ändrar ett befintligt desktoputseende utanför uppgiften.

### Färger

| Tailwind-namn | Färg | Användning |
| --- | --- | --- |
| `backgroundbeige` | `#F5EFDB` | Sidbakgrund hela vägen ner till menyn, redigeringspaneler och ljus text i navigationen. |
| `headerbrown` | `#4A1810` | Bakgrund i sidhuvud och bottenmeny. Undvik som textfärg i nya vyer. |
| `bookolive` | `#5A6140` | Rubriker, primärknappar, ikoner, aktiva val samt text och kant på sekundärknappar. |
| `bookolive-dark` | `#3F452C` | Primärknappens hovringsfärg och mörkare rubriker, exempelvis FAQ-frågor. |
| `black`, `gray-700`, `gray-900` | Svart och grått | Svart brödtext och bokdata, grå sekundärtext och mörk text i formulärfält. |
| `white` | `#FFFFFF` | Fält, FAQ-kort och text på fyllda knappar. |

Använd namnen med `bg-`, `text-` och `border-`. Återanvänd sökfältens befintliga `bg-[#EEE7D3]` för bok- och ISBN-sökning. Behåll blå fokusmarkering i `.form-text-input` och använd `text-red-500` för valideringsfel.

### Typografi

Använd `cabin-font`, `amiri-font` och `alumni-font`. **Cabin är ett rubriktypsnitt. Sätt brödtext i Amiri.** Globalt får `h1`–`h3` och `div` Cabin, `h4`, `h5` och `a` Alumni Sans och `h6` Amiri. Välj rubriknivå efter innehållet och sätt vid behov klassen direkt på texten, särskilt inuti länkar.

| Text | Typsnitt och vikt | Storlek och utförande |
| --- | --- | --- |
| Sidtitel i galleri, Lägg till och Skanna | Cabin 700, `font-bold` | `text-3xl sm:text-4xl lg:text-5xl text-bookolive`, versaler |
| Sidtitel i FAQ och inställningar | Cabin 600, `font-semibold` | `text-3xl sm:text-4xl text-bookolive` i FAQ, `text-4xl` i inställningar |
| Avsnittsrubrik och FAQ-fråga | Cabin 600, `font-semibold` | `text-xl text-bookolive` för avsnitt, `text-lg text-bookolive-dark` för frågor |
| Brödtext och FAQ-svar | Amiri 400, `amiri-font font-normal` | `text-lg leading-relaxed` för längre text |
| Boktitel på bokkort | Amiri 700, `amiri-font font-bold` | `text-xs sm:text-sm lg:text-base leading-tight` |
| Författare och år på bokkort | Amiri 400, `amiri-font` | Samma storlek som titeln. Visa året från `lg`. |
| Boktitel på detaljsidan | Cabin 700, `font-bold text-bookolive` | `text-xl sm:text-3xl` på mobil. Behåll `getTitleClass()` för långa titlar på desktop. |
| Egenskaper på detaljsidor | Alumni Sans 600, `alumni-font font-semibold uppercase` för namn. Amiri 400 för värden. | `text-2xl` på stor desktop. På mobilboksidan börjar namn på `text-sm` och värden på `text-lg`. |
| Huvudmeny och mobil sidtitel | Alumni Sans 400, `alumni-font` | `text-3xl uppercase text-backgroundbeige`. Diskret FAQ-länk utan aktiv understrykning. |
| Flikar i Lägg till | Cabin 500, `font-medium`. Aktiv flik 600, `font-semibold`. | `text-sm text-bookolive/70`, aktiv flik `text-bookolive` |
| Fältetiketter i Lägg till | Cabin 400, ärvd från formulärets behållare | `text-base`, svart, normal meningsstil. Behåll samma stil på mobil. |
| Sortering och filtrering i galleriet | Alumni Sans 500, `alumni-font font-medium` | `text-2xl lg:text-3xl`. Behåll samma vikt i filtrets båda valsteg. |
| Knapptext | Alumni Sans 400, `alumni-font font-normal` | `text-xl leading-6 uppercase` via `app-button` |

### Komponenter och formulär

- Använd `app-button` för rundade åtgärdsknappar. Standard är `bg-bookolive text-white hover:bg-bookolive-dark`. Använd `[outlined]="true"` för sekundära val och `color="bg-red-700" hoverColor="hover:bg-red-900"` för destruktiva åtgärder.
- Välj `width="auto"`, `width="mobile-full"` eller `width="full"`. Låt komponenten styra höjden (`min-h-11 lg:min-h-9`). Lägg gemensamma storleksvarianter där. Ge rena ikonknappar ett svenskt `aria-label` och visa tydligt vilken knapp som har tangentbordsfokus.
- Följ `add-book.html` för vanliga fältetiketter och `.form-text-input` för textfält. Matcha höjden på textfält och select, även inne i `app-array-input`. Lägg till använder `h-11.5 lg:h-8.5` för bok och författare. Skanningsformulärets bokfält använder `h-11.5` även på desktop.
- Återanvänd `app-edit-panel`, `app-form-actions`, `app-book-metadata-dialog` och `appRefreshButton` där de passar. Låt dialoger rymmas inom skärmen och skrolla vid behov. Håll knapparna på samma rad när de får plats.
- Följ `faq-page.html` för utfällbara frågor. Använd vita `rounded-2xl`-kort utan skugga eller ytterkant, `aria-expanded` och mjuk övergång åt båda håll med `motion-safe:`. Frågor och svar hämtas från `frontend/public/faq.json`.

### Mobil, surfplatta och desktop

- Under `lg` (64 rem) finns fast sidhuvud och bottenmeny. Håll sidtiteln centrerad och lämna plats för menyer och enhetens säkra ytor. Bokdetaljen har en egen mobilvy. Från `lg` ligger huvudmenyn överst.
- Galleriet använder `grid-cols-3 sm:grid-cols-4 xl:grid-cols-5`. Bokkortets text ligger under omslaget och från `lg` till höger. Bevara inställningen `showRealCovers` och reservbilden för saknade omslag.
- På mobil skrollar fönstret (`window.scrollY`), på desktop galleriets behållare (`scrollTop`). Bevara verktygsfältets beteende och skrollpositionen när användaren går tillbaka från en bok.

## Kod och data

- **Frontend** finns i `frontend/src/app/`. Använd fristående Angular 21-komponenter med separat HTML, `@if` och `@for`. Lägg sidor i `features/<område>/pages`, lokala komponenter i `components` och gemensamma i `shared/components`. Registrera nya sidor med `headerTitle` och rätt åtkomst i `app.routes.ts`.
- Lägg API-anrop i `services/` via `environment.apiUrl`. Följ befintliga mönster med RxJS, signaler och reaktiva formulär. Kontrollera både `types/` och `dtos/` vid ändringar. Uppdatera eller töm berörda cachar i `BooksService` efter ändringar.
- **Backend** använder Express 5, TypeORM och MariaDB. Följ `backend/index.ts` → `routes/` → `controllers/` → `services/` och använd `.js` i relativa importer. Utgå från koden och DTO:erna för API-kontraktet under `/api/v1`. Delar av `README.md` är inaktuella.
- Behåll Firebase-kontrollen `authenticate`. Validera inkommande data med `validateDto`, `@Expose()` och `class-validator`. Skilj på utelämnade fält och uttryckligt `null` vid PATCH. Vanliga API-fel som 400 och 404 får inte utlösa omdirigering till inloggningen.
- Vid schemaändringar, håll `synchronize: false` och ange om en TypeORM-migration behövs. Skapa aldrig migrationsfiler, det gör användaren själv. Push till `main` startar driftsättning och kör backendmigrationer.

### Domänregler att bevara

- **Bokarkivet** är gemensamt (`Book`, API `/books`). **Min bokhylla** är personlig (`UserBook`, API `/users/me/books`). I gränssnittet visar `/books` den egna hyllan och `/books/archive` arkivet. En arkivbok ska gå att öppna utan en hyllpost.
- `status`, `rating` och `copies` tillhör användaren. Borttagning från hyllan sätter `copies` till 0. Global radering sätter `isDeleted` och ska gå att ångra.
- ISBN är valfritt och unikt när det finns. Dubblett ger HTTP 409. Samma titel och författare kan förekomma i flera upplagor. Håll isär verkets `yearWritten` och upplagans `editionPublishedYear`. Bevara stöd för flera författare och genrer.
- Skanning med kamera och fysisk skanner ska följa samma flöde. Prioritera ISBN-träff i arkivet. Föreslå titelträffar utan att blockera en ny upplaga. Vid utebliven extern träff ska användaren kunna fylla i uppgifterna med ISBN förifyllt eller välja en befintlig bok.
- Författarens `lifeStatus` skiljer på `unknown`, `alive` och `deceased`. Dödsår kräver `deceased` och får inte föregå födelseåret. Kontrollera båda fälten när något av dem ändras.

## Verifiering

- Kör npm-kommandon i respektive katalog. Båda har egen låsfil och använder `npm ci` vid installation. Starta frontend med `npm start` och backend med `npm run dev` (bygger och startar på port 3000).
- Kör `npm run build` i varje ändrad applikation och kör `npx eslint` med sökvägarna till ändrade TypeScript-filer från rätt katalog. Frontend har `npm test -- --watch=false` för Karma när det finns testfiler. Backendens `npm test` är en platshållare.
- Kontrollera relevanta flöden på smal mobil, stående och liggande iPad samt desktop. Prova långa titlar, tomma listor och återgång från detaljvyn. Vid skannerändringar, kontrollera även kameraknappen under `xl`, stängning och en ny skanning.
- Granska diffen. Sammanfatta ändringen, vilka kontroller som faktiskt kördes och vad som återstår att verifiera.
