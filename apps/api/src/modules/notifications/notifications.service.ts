import { Injectable, Logger } from '@nestjs/common';

export interface Notification {
  userId: string;
  title: string;
  body: string;
  /** Ruta de la app a abrir al tocar la notificación, p. ej. /trees/:id */
  link?: string;
}

/**
 * Punto único para enviar avisos (correo y push).
 * Por ahora solo los registra en el log; conecta aquí tu proveedor
 * (p. ej. Resend/SES para correo y Web Push/Firebase para push).
 */
@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  async send(notification: Notification) {
    this.logger.log(`[aviso → ${notification.userId}] ${notification.title}: ${notification.body}`);
  }

  async sendMany(notifications: Notification[]) {
    await Promise.all(notifications.map((n) => this.send(n)));
  }
}
