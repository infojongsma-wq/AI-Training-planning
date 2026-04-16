import { Resend } from "resend";

interface ConfirmationEmailParams {
  to: string;
  name: string;
  trainingTitle: string;
  trainingDate: string;
  trainingTime: string;
  trainingDuration: string;
  trainingDescription?: string;
  trainingRequirements?: string;
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr + "T00:00:00");
  return date.toLocaleDateString("nl-NL", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export async function sendRegistrationConfirmation(params: ConfirmationEmailParams) {
  const apiKey = process.env.RESEND_API_KEY;
  const fromAddress = process.env.RESEND_FROM_EMAIL || "onboarding@resend.dev";

  if (!apiKey) {
    console.log("RESEND_API_KEY not set - skipping email confirmation");
    return { skipped: true };
  }

  const resend = new Resend(apiKey);

  const html = `
    <!DOCTYPE html>
    <html lang="nl">
    <head>
      <meta charset="utf-8">
      <title>Aanmeldingsbevestiging</title>
    </head>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; color: #1f2937;">
      <div style="background: #2563eb; color: white; padding: 24px; border-radius: 12px 12px 0 0;">
        <h1 style="margin: 0; font-size: 24px;">Aanmelding bevestigd</h1>
      </div>
      <div style="background: #f9fafb; padding: 24px; border-radius: 0 0 12px 12px; border: 1px solid #e5e7eb; border-top: none;">
        <p>Hallo ${params.name},</p>
        <p>Je bent succesvol aangemeld voor de volgende training:</p>

        <div style="background: white; border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px; margin: 16px 0;">
          <h2 style="margin: 0 0 12px 0; color: #2563eb; font-size: 18px;">${params.trainingTitle}</h2>
          <p style="margin: 4px 0;"><strong>Datum:</strong> ${formatDate(params.trainingDate)}</p>
          <p style="margin: 4px 0;"><strong>Tijdstip:</strong> ${params.trainingTime} uur</p>
          <p style="margin: 4px 0;"><strong>Duur:</strong> ${params.trainingDuration}</p>
          ${params.trainingDescription ? `
          <div style="margin-top: 12px; padding-top: 12px; border-top: 1px solid #f3f4f6;">
            <strong>Omschrijving:</strong>
            <p style="margin: 4px 0; color: #4b5563;">${params.trainingDescription}</p>
          </div>` : ""}
          ${params.trainingRequirements ? `
          <div style="margin-top: 12px; padding-top: 12px; border-top: 1px solid #f3f4f6;">
            <strong>Benodigdheden:</strong>
            <p style="margin: 4px 0; color: #4b5563;">${params.trainingRequirements}</p>
          </div>` : ""}
        </div>

        <p style="color: #6b7280; font-size: 14px;">
          Mocht je niet meer kunnen, meld je dan tijdig af via de website zodat een collega je plek kan innemen.
        </p>

        <p style="color: #9ca3af; font-size: 12px; margin-top: 24px; padding-top: 16px; border-top: 1px solid #e5e7eb;">
          Dit is een automatisch bericht van de Trainingsplanner.
        </p>
      </div>
    </body>
    </html>
  `;

  try {
    const result = await resend.emails.send({
      from: fromAddress,
      to: params.to,
      subject: `Bevestiging: ${params.trainingTitle} op ${formatDate(params.trainingDate)}`,
      html,
    });
    return { success: true, result };
  } catch (error) {
    console.error("Failed to send email:", error);
    return { success: false, error };
  }
}
