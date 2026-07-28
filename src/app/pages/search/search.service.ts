import { computed, inject, Injectable, signal } from '@angular/core';
import { EMPTY, Subject } from 'rxjs';
import { catchError, debounceTime, distinctUntilChanged, finalize, switchMap } from 'rxjs/operators';

import { UsersApiService } from '../../core/api/users-api.service';
import { UserSearchResult } from '../../core/api/models/user.types';
import { extractHttpErrorMessage } from '../../core/http/extract-http-error-message';

@Injectable({ providedIn: 'root' })
export class UserSearchService {
  private readonly usersApiService = inject(UsersApiService);

  private readonly queryState = signal('');
  private readonly resultsState = signal<UserSearchResult[]>([]);
  private readonly loadingState = signal(false);
  private readonly errorState = signal<string | null>(null);

  private readonly queryInput$ = new Subject<string>();

  readonly query = this.queryState.asReadonly();
  readonly results = this.resultsState.asReadonly();
  readonly isLoading = this.loadingState.asReadonly();
  readonly error = this.errorState.asReadonly();
  readonly isEmpty = computed(
    () =>
      !this.isLoading() &&
      this.error() === null &&
      this.queryState().trim().length > 0 &&
      this.results().length === 0,
  );

  constructor() {
    this.queryInput$
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        switchMap((query) => {
          const trimmed = query.trim();
          if (!trimmed) {
            this.loadingState.set(false);
            this.errorState.set(null);
            this.resultsState.set([]);
            return EMPTY;
          }

          this.loadingState.set(true);
          this.errorState.set(null);

          return this.usersApiService.search(trimmed).pipe(
            catchError((error: unknown) => {
              this.errorState.set(extractHttpErrorMessage(error, 'Impossibile completare la ricerca.'));
              this.resultsState.set([]);
              return EMPTY;
            }),
            finalize(() => {
              this.loadingState.set(false);
            }),
          );
        }),
      )
      .subscribe((results) => {
        this.resultsState.set(results);
      });
  }

  search(query: string): void {
    this.queryState.set(query);
    this.queryInput$.next(query);
  }
}
