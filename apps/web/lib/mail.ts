import { Resend } from "resend";
import { getTranslations } from "next-intl/server";
import { defaultLocale } from "@/i18n/config";

const resend = new Resend(process.env.RESEND_API_KEY);
const fromEmail = process.env.EMAIL_FROM || "onboarding@resend.dev";

export async function sendWelcomeEmail(
  to: string,
  name: string,
  locale: string = defaultLocale,
) {
  try {
    const t = await getTranslations({ locale, namespace: "mail" });

    await resend.emails.send({
      from: fromEmail,
      to: to,
      subject: t("welcomeSubject"),
      html: `
        <div style="font-family: sans-serif; line-height: 1.5; color: #333;">
          <h1>${t("welcomeTitle", { name })}</h1>
          <p>${t("welcomeText")}</p>
          <br />
          <p style="color: #666;">${t("footer").replace("\n", "<br />")}</p>
        </div>
      `,
    });
  } catch (error) {
    console.error("Ошибка при отправке приветственного письма:", error);
  }
}
