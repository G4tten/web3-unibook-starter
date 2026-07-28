import { computed, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom, EMPTY } from 'rxjs';
import { catchError, finalize } from 'rxjs/operators';

import { UsersApiService } from '../../core/api/users-api.service';
import { UpdateProfileRequest, UserPrivate } from '../../core/api/models/user.types';
import { extractHttpErrorMessage } from '../../core/http/extract-http-error-message';

@Injectable({ providedIn: 'root' })
export class ProfileService {
  private readonly usersApiService = inject(UsersApiService);
  private readonly profileState = signal<UserPrivate | null>(null);
  private readonly loadingState = signal(false);
  private readonly errorState = signal<string | null>(null);

  readonly profile = this.profileState.asReadonly();
  readonly isLoading = this.loadingState.asReadonly();
  readonly error = this.errorState.asReadonly();
  readonly isEmpty = computed(
    () => !this.isLoading() && this.error() === null && this.profileState() === null,
  );

  loadProfile(): void {
    this.loadingState.set(true);
    this.errorState.set(null);

    this.usersApiService
      .getMe()
      .pipe(
        catchError((error: unknown) => {
          this.errorState.set(extractHttpErrorMessage(error, 'Impossibile caricare il profilo.'));
          return EMPTY;
        }),
        finalize(() => {
          this.loadingState.set(false);
        }),
      )
      .subscribe((user) => {
        this.profileState.set(user);
      });
  }

  async updateProfile(payload: UpdateProfileRequest): Promise<void> {
    const updated = await firstValueFrom(this.usersApiService.updateMe(payload));
    this.profileState.set(updated);
  }
}
