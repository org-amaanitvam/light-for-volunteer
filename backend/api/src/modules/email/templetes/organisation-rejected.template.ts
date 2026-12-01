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

export function organisationRejectedTemplate(
  organisationName: string,
  reason: string,
) {
  const safeName = escapeHtml(organisationName);
  const safeReason = escapeHtml(reason);

  return {
    subject: 'Organisation Verification Update | Light for Volunteer',

    text: `
Hello,

We regret to inform you that your organisation "${organisationName}" could not be approved by the Light for Volunteer administration team.

Reason for rejection:
${reason}

Please review the reason and make the necessary corrections before submitting another request, if resubmission is permitted.

Regards,
Light for Volunteer Team
    `.trim(),

    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px; color: #333;">
        <h2 style="color: #dc3545;">Organisation Verification Update</h2>

        <p>Hello,</p>

        <p>We regret to inform you that your organisation
          <strong>${safeName}</strong>
          could not be approved by our administration team.
        </p>

        <div style="background: #f8d7da; padding: 16px; border-radius: 6px; margin: 20px 0;">
          <strong>Reason for rejection:</strong>
          <p>${safeReason}</p>
        </div>

        <p>Please review the reason and make the necessary corrections before submitting another request, if resubmission is permitted.</p>

        <p>Regards,<br/><strong>Light for Volunteer Team</strong></p>
      </div>
    `,
  };
}