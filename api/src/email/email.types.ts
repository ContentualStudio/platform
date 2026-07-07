export interface EmailTemplate {
  subject: string;
  html: string;
  text: string;
}

export interface SendTransactionalEmailInput {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
}

export type EmailSendResult =
  | {
      ok: true;
      id: string;
    }
  | {
      ok: false;
      error: string;
      statusCode?: number;
    };

export interface SendLoginCodeInput {
  to: string;
  code: string;
  expiresInMinutes: number;
}
