import { EmailCodePurpose } from '../email-codes/email-code.service';
import type { MailLanguage } from './mail-language';

type CodeTexts = {
  subject: string;
  title: string;
  /** Stands right before the code and names it a code: mail programs look for that word to offer the code for autofill. */
  intro: string;
  outro: string;
};

type EmailTexts = {
  codes: Record<EmailCodePurpose, CodeTexts>;
  expires: (minutes: number) => string;
  changed: {
    subject: string;
    title: string;
    intro: string;
    /** Before the link to the privacy policy, which holds our address. */
    outro: string;
    link: string;
  };
  companyInvitation: {
    subject: string;
    title: string;
    intro: string;
    /** On the button. */
    open: string;
    outro: string;
  };
};

export const EMAIL_TEXTS: Record<MailLanguage, EmailTexts> = {
  en: {
    codes: {
      VERIFY_EMAIL: {
        subject: 'Your CVKeeper verification code',
        title: 'Confirm your email',
        intro: 'Use this code to confirm your email address:',
        outro: 'If you did not sign up for CVKeeper, ignore this email.',
      },
      RESET_PASSWORD: {
        subject: 'Your CVKeeper password reset code',
        title: 'Set a new password',
        intro: 'Use this code to set a new password:',
        outro:
          'If you did not ask to reset your password, ignore this email: your password stays the same.',
      },
      CHANGE_EMAIL: {
        subject: 'Your CVKeeper email change code',
        title: 'Confirm your new email',
        intro: 'Use this code to make this the email address of your account:',
        outro:
          'If you did not ask to change your email, ignore this email: nothing changes without the code.',
      },
    },
    expires: (minutes) => `The code expires in ${minutes} minutes.`,
    changed: {
      subject: 'Your CVKeeper email address was changed',
      title: 'Your email address was changed',
      intro:
        'Your CVKeeper account now uses another email address. Sign in with the new one; this address no longer works.',
      outro: 'If this was not you, contact us at once. Our address is in the',
      link: 'privacy policy',
    },
    companyInvitation: {
      subject: 'You are invited to a company account in CVKeeper',
      title: 'A company invites you',
      intro:
        'A company keeps your resume in CVKeeper and invites you to an account of your own there. Open the invitation to see which company it is and to choose a password. The link works for 7 days.',
      open: 'Open the invitation',
      outro:
        'If you do not expect this, ignore this email: no account is made until you accept.',
    },
  },
  es: {
    codes: {
      VERIFY_EMAIL: {
        subject: 'Tu código de verificación de CVKeeper',
        title: 'Confirma tu email',
        intro: 'Usa este código para confirmar tu dirección de email:',
        outro: 'Si no te has registrado en CVKeeper, ignora este mensaje.',
      },
      RESET_PASSWORD: {
        subject: 'Tu código para restablecer la contraseña de CVKeeper',
        title: 'Crea una contraseña nueva',
        intro: 'Usa este código para crear una contraseña nueva:',
        outro:
          'Si no has pedido restablecer la contraseña, ignora este mensaje: tu contraseña no cambiará.',
      },
      CHANGE_EMAIL: {
        subject: 'Tu código para cambiar el email de CVKeeper',
        title: 'Confirma tu nuevo email',
        intro: 'Usa este código para que esta sea la dirección de tu cuenta:',
        outro:
          'Si no has pedido cambiar el email, ignora este mensaje: sin el código no cambiará nada.',
      },
    },
    expires: (minutes) => `El código caduca en ${minutes} minutos.`,
    changed: {
      subject: 'Se ha cambiado el email de tu cuenta de CVKeeper',
      title: 'Se ha cambiado tu email',
      intro:
        'Tu cuenta de CVKeeper usa ahora otra dirección de email. Inicia sesión con la nueva; esta ya no sirve.',
      outro:
        'Si no has sido tú, escríbenos cuanto antes. Nuestra dirección está en la',
      link: 'política de privacidad',
    },
    companyInvitation: {
      subject: 'Te invitan a una cuenta de empresa en CVKeeper',
      title: 'Una empresa te invita',
      intro:
        'Una empresa guarda tu currículum en CVKeeper y te invita a tener allí tu propia cuenta. Abre la invitación para ver qué empresa es y elegir una contraseña. El enlace funciona durante 7 días.',
      open: 'Abrir la invitación',
      outro:
        'Si no esperabas este mensaje, ignóralo: no se crea ninguna cuenta hasta que aceptes.',
    },
  },
  fr: {
    codes: {
      VERIFY_EMAIL: {
        subject: 'Votre code de vérification CVKeeper',
        title: 'Confirmez votre e-mail',
        intro: 'Utilisez ce code pour confirmer votre adresse e-mail :',
        outro:
          'Si vous ne vous êtes pas inscrit sur CVKeeper, ignorez cet e-mail.',
      },
      RESET_PASSWORD: {
        subject: 'Votre code de réinitialisation du mot de passe CVKeeper',
        title: 'Choisissez un nouveau mot de passe',
        intro: 'Utilisez ce code pour choisir un nouveau mot de passe :',
        outro:
          'Si vous n’avez pas demandé à réinitialiser votre mot de passe, ignorez cet e-mail : il reste inchangé.',
      },
      CHANGE_EMAIL: {
        subject: 'Votre code de changement d’e-mail CVKeeper',
        title: 'Confirmez votre nouvel e-mail',
        intro:
          'Utilisez ce code pour faire de cette adresse celle de votre compte :',
        outro:
          'Si vous n’avez pas demandé à changer d’e-mail, ignorez ce message : rien ne change sans le code.',
      },
    },
    expires: (minutes) => `Le code expire dans ${minutes} minutes.`,
    changed: {
      subject: 'L’adresse e-mail de votre compte CVKeeper a changé',
      title: 'Votre adresse e-mail a changé',
      intro:
        'Votre compte CVKeeper utilise désormais une autre adresse e-mail. Connectez-vous avec la nouvelle ; celle-ci ne fonctionne plus.',
      outro:
        'Si ce n’était pas vous, contactez-nous au plus vite. Notre adresse figure dans la',
      link: 'politique de confidentialité',
    },
    companyInvitation: {
      subject: 'Vous êtes invité à un compte d’entreprise sur CVKeeper',
      title: 'Une entreprise vous invite',
      intro:
        'Une entreprise conserve votre CV dans CVKeeper et vous propose d’y avoir votre propre compte. Ouvrez l’invitation pour voir de quelle entreprise il s’agit et choisir un mot de passe. Le lien fonctionne pendant 7 jours.',
      open: 'Ouvrir l’invitation',
      outro:
        'Si vous n’attendiez pas ce message, ignorez-le : aucun compte n’est créé tant que vous n’acceptez pas.',
    },
  },
  pt: {
    codes: {
      VERIFY_EMAIL: {
        subject: 'Seu código de verificação do CVKeeper',
        title: 'Confirme seu e-mail',
        intro: 'Use este código para confirmar seu endereço de e-mail:',
        outro: 'Se você não se cadastrou no CVKeeper, ignore este e-mail.',
      },
      RESET_PASSWORD: {
        subject: 'Seu código para redefinir a senha do CVKeeper',
        title: 'Crie uma nova senha',
        intro: 'Use este código para criar uma nova senha:',
        outro:
          'Se você não pediu para redefinir a senha, ignore este e-mail: ela continua a mesma.',
      },
      CHANGE_EMAIL: {
        subject: 'Seu código para trocar o e-mail do CVKeeper',
        title: 'Confirme seu novo e-mail',
        intro: 'Use este código para que este seja o e-mail da sua conta:',
        outro:
          'Se você não pediu para trocar o e-mail, ignore esta mensagem: nada muda sem o código.',
      },
    },
    expires: (minutes) => `O código expira em ${minutes} minutos.`,
    changed: {
      subject: 'O e-mail da sua conta do CVKeeper foi alterado',
      title: 'Seu e-mail foi alterado',
      intro:
        'Sua conta do CVKeeper agora usa outro endereço de e-mail. Entre com o novo; este não funciona mais.',
      outro:
        'Se não foi você, fale conosco o quanto antes. Nosso endereço está na',
      link: 'política de privacidade',
    },
    companyInvitation: {
      subject: 'Convite para uma conta de empresa no CVKeeper',
      title: 'Uma empresa convida você',
      intro:
        'Uma empresa guarda seu currículo no CVKeeper e convida você a ter sua própria conta lá. Abra o convite para ver qual é a empresa e escolher uma senha. O link funciona por 7 dias.',
      open: 'Abrir o convite',
      outro:
        'Se você não esperava este e-mail, ignore-o: nenhuma conta é criada até você aceitar.',
    },
  },
  ru: {
    codes: {
      VERIFY_EMAIL: {
        subject: 'Ваш код подтверждения CVKeeper',
        title: 'Подтвердите email',
        intro: 'Используйте этот код, чтобы подтвердить свой email:',
        outro:
          'Если вы не регистрировались в CVKeeper, не обращайте внимания на это письмо.',
      },
      RESET_PASSWORD: {
        subject: 'Ваш код для сброса пароля CVKeeper',
        title: 'Задайте новый пароль',
        intro: 'Используйте этот код, чтобы задать новый пароль:',
        outro:
          'Если вы не просили сбросить пароль, не обращайте внимания на это письмо: пароль останется прежним.',
      },
      CHANGE_EMAIL: {
        subject: 'Ваш код для смены email в CVKeeper',
        title: 'Подтвердите новый email',
        intro:
          'Используйте этот код, чтобы привязать этот адрес к своему аккаунту:',
        outro:
          'Если вы не просили сменить email, не обращайте внимания на это письмо: без кода ничего не изменится.',
      },
    },
    expires: (minutes) => `Код действует ${minutes} минут.`,
    changed: {
      subject: 'Email вашего аккаунта CVKeeper изменён',
      title: 'Ваш email изменён',
      intro:
        'К вашему аккаунту CVKeeper теперь привязан другой email. Входите с новым адресом: этот больше не действует.',
      outro: 'Если это были не вы, сразу напишите нам. Наш адрес указан в',
      link: 'политике конфиденциальности',
    },
    companyInvitation: {
      subject: 'Вас приглашают в аккаунт компании в CVKeeper',
      title: 'Компания приглашает вас',
      intro:
        'Компания хранит ваше резюме в CVKeeper и приглашает вас завести там свой аккаунт. Откройте приглашение, чтобы увидеть, какая это компания, и выбрать пароль. Ссылка действует 7 дней.',
      open: 'Открыть приглашение',
      outro:
        'Если вы не ждали этого письма, не обращайте на него внимания: пока вы не согласитесь, аккаунт не создаётся.',
    },
  },
};
