import { NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

export interface RecipeCardData {
  name: string;
  image: string | null;
  meta?: string;
  link: string | readonly unknown[];
  /** Language of the recipe name. TheMealDB names are English. */
  lang?: string;
}

@Component({
  selector: 'zk-recipe-card',
  imports: [NgOptimizedImage, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a class="card" [routerLink]="recipe().link">
      <span class="photo">
        @if (recipe().image; as src) {
          <img
            [ngSrc]="src"
            alt=""
            fill
            [priority]="priority()"
            sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
          />
        } @else {
          <span class="photo-fallback" aria-hidden="true">{{ initial() }}</span>
        }
      </span>
      <span class="body">
        <strong class="name" [attr.lang]="recipe().lang ?? null">{{
          recipe().name
        }}</strong>
        @if (recipe().meta) {
          <span class="meta">{{ recipe().meta }}</span>
        }
      </span>
    </a>
  `,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }
    .card {
      display: flex;
      flex-direction: column;
      gap: 10px;
      color: var(--zk-text);
      text-decoration: none;
      border-radius: var(--zk-radius-card);
    }
    .card:hover .name {
      color: var(--zk-accent);
    }
    .photo {
      position: relative;
      display: block;
      aspect-ratio: 4 / 3;
      overflow: hidden;
      border-radius: var(--zk-radius-card);
      background: var(--zk-bg-subtle);
    }
    .photo img {
      object-fit: cover;
      transition: transform var(--zk-duration) var(--zk-ease);
    }
    .card:hover .photo img {
      transform: scale(1.02);
    }
    .photo-fallback {
      position: absolute;
      inset: 0;
      display: grid;
      place-items: center;
      color: var(--zk-text-muted);
      font-size: var(--zk-text-3xl);
      font-weight: 700;
    }
    .body {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }
    .name {
      font-size: 1.0625rem;
      line-height: 1.35;
      font-weight: 600;
      overflow-wrap: anywhere;
      transition: color var(--zk-duration) var(--zk-ease);
    }
    .meta {
      color: var(--zk-text-muted);
      font-size: var(--zk-text-sm);
    }
  `,
})
export class RecipeCard {
  readonly recipe = input.required<RecipeCardData>();
  readonly priority = input(false);
  protected initial(): string {
    return this.recipe().name.trim().charAt(0).toUpperCase();
  }
}
