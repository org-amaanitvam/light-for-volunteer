function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };

    return entities[char] ?? char;
  });
}

export function organisationInformationRequestedTemplate(
  organisationName: string,
  reason: string,
) {
  const safeName = escapeHtml(organisationName);
  const safeReason = escapeHtml(reason);

  return {
    subject: 'Additional Information Required | Light for Volunteer',

    text: `
Hello,

Our administration team has reviewed your organisation "${organisationName}".

We require some additional information or documents before we can complete the verification process.

Required information:
${reason}

Please provide the requested information so that we can continue reviewing your organisation.

Your organisation verification status remains pending.

Regards,
Light for Volunteer Team
    `.trim(),

    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px; color: #333;">
        <h2 style="color: #0d6efd;">Additional Information Required</h2>

        <p>Hello,</p>

        <p>Our administration team has reviewed your organisation
          <strong>${safeName}</strong>.
        </p>

        <p>We require some additional information or documents before completing the verification process.</p>

        <div style="background: #e7f1ff; padding: 16px; border-radius: 6px; margin: 20px 0;">
          <strong>Required information:</strong>
          <p>${safeReason}</p>
        </div>

        <p>Please provide the requested information so that we can continue reviewing your organisation.</p>

        <p><strong>Your organisation verification status remains pending.</strong></p>

        <p>Regards,<br/><strong>Light for Volunteer Team</strong></p>
      </div>
    `,
  };
}