import { Component, input } from '@angular/core';

@Component({
  selector: 'app-logo',
  template: `
    <span class="logo" [style.font-size.px]="taille()">
      <svg viewBox="0 0 32 32" [attr.width]="taille() * 1.5" [attr.height]="taille() * 1.5" aria-hidden="true">
        <rect width="32" height="32" rx="10" fill="#17140f" />
        <path d="M9.5 16.5l4.2 4.2L22.5 11.8" fill="none" stroke="#faf8f4" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
      <span class="mot">Ok<i>Post</i></span>
    </span>
  `,
  styles: `
    .logo { display: inline-flex; align-items: center; gap: 10px; color: var(--encre); }
    .mot { font-family: var(--serif); font-weight: 600; letter-spacing: -.02em; line-height: 1; }
    i { font-style: italic; font-weight: 400; color: var(--vert); }
  `,
})
export class LogoComponent {
  taille = input(18);
}
