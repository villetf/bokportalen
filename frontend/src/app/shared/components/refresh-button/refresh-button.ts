import { Component } from '@angular/core';

@Component({
   selector: 'button[appRefreshButton]',
   template: '<i class="fa-solid fa-rotate" aria-hidden="true"></i>',
   host: {
      type: 'button',
      class: 'ml-2 shrink-0 cursor-pointer p-2 active:rotate-180 active:transition-all'
   }
})
export class RefreshButton {}
