import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { RouterLink } from '@angular/router';

import { UserSearchService } from './search.service';

@Component({
  selector: 'app-search',
  imports: [NgOptimizedImage, RouterLink],
  templateUrl: './search.html',
  styleUrl: './search.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Search {
  private readonly searchService = inject(UserSearchService);

  protected readonly query = this.searchService.query;
  protected readonly results = this.searchService.results;
  protected readonly isLoading = this.searchService.isLoading;
  protected readonly error = this.searchService.error;
  protected readonly isEmpty = this.searchService.isEmpty;

  protected onQueryInput(event: Event): void {
    this.searchService.search((event.target as HTMLInputElement).value);
  }
}
