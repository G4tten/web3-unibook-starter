import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { ConfirmationService, MessageService } from 'primeng/api';

import { AuthService } from '../../core/auth/auth.service';
import { extractHttpErrorMessage } from '../../core/http/extract-http-error-message';

@Component({
  selector: 'app-protected-layout',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, ButtonModule],
  templateUrl: './protected-layout.html',
  styleUrl: './protected-layout.css',
})
export class ProtectedLayout {
  private readonly authService = inject(AuthService);
  private readonly confirmationService = inject(ConfirmationService);
  private readonly messageService = inject(MessageService);

  protected readonly currentUser = this.authService.currentUser;

  protected confirmLogout(): void {
    this.confirmationService.confirm({
      header: 'Conferma logout',
      message: 'Sei sicuro di voler uscire dal tuo account?',
      acceptLabel: 'Esci',
      rejectLabel: 'Annulla',
      acceptButtonProps: { severity: 'danger' },
      rejectButtonProps: { severity: 'secondary', outlined: true },
      accept: () => void this.logout(),
    });
  }

  private async logout(): Promise<void> {
    try {
      await this.authService.logout();
    } catch (error: unknown) {
      this.messageService.add({
        severity: 'error',
        summary: 'Logout non riuscito',
        detail: extractHttpErrorMessage(error, 'Impossibile completare il logout.'),
      });
    }
  }
}
