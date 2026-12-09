import { Component, input } from '@angular/core';

@Component({
  selector: 'app-logo',
  template: `
    <span class="logo" [style.font-size.px]="taille()">
      <svg viewBox="0 0 32 32" [attr.width]="taille() * 1.5" [attr.height]="taille() * 1.5" aria-hidden="true">
        <rect width="32" height="32" rx="10" fill="#0e2a22" />
        <path d="M9.5 16.5l4.2 4.2L22.5 11.8" fill="none" stroke="#f2b632" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
      <span class="mot">Ok<i>Post</i></span>
    </span>
  `,
  styles: `
    .logo { display: inline-flex; align-items: center; gap: 10px; color: var(--encre); }
    .mot { font-family: var(--serif); font-weight: 700; letter-spacing: -.03em; line-height: 1; }
    i { font-style: normal; font-weight: 500; color: var(--or-fonce); }
  `,
})
export class LogoComponent {
  taille = input(18);
}
