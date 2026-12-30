import type { Lang } from '@/site/i18n';

/** Invented people, with numbers reserved for examples where they exist. */
export const EXAMPLES: Record<Lang, string> = {
  en: `Dear Emma Brown,

Thank you for your call. As agreed, Emma will receive the refund this week.

Email: emma.brown@example.com
Phone: +44 7700 900123
Address: 221 Baker Street
Account: GB82 WEST 1234 5698 7654 32
Card: 4111 1111 1111 1111

If anything is wrong, write to help@example.com or to emma.brown@example.com, and ask for Oliver.`,
  es: `Hola, Noa Ruiz:

Gracias por tu llamada. Como acordamos, Noa recibirá la devolución esta semana.

Correo: noa.ruiz@example.com
Teléfono: 600 111 222
DNI: 12345678Z
Dirección: calle Mayor, 12, 3º B
Cuenta: ES91 2100 0418 4502 0005 1332

Si algo no es correcto, escribe a ayuda@example.com o a noa.ruiz@example.com, y pregunta por Óscar.`,
  fr: `Bonjour Chloé Martin,

Merci pour votre appel. Comme convenu, Chloé recevra le remboursement cette semaine.

E-mail : chloe.martin@example.com
Téléphone : 06 12 34 56 78
Sécurité sociale : 2 55 08 14 168 025 38
Adresse : 12 rue de la Paix, 75002 Paris
Compte : FR14 2004 1010 0505 0001 3M02 606

En cas d’erreur, écrivez à aide@example.com ou à chloe.martin@example.com, et demandez Hugo.`,
};
