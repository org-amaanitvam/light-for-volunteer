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

export function organisationApprovedTemplate(
  organisationName: string,
) {
  const safeName = escapeHtml(organisationName);

  return {
    subject: 'Your Organisation Has Been Approved | Light for Volunteer',

    text: `
Hello,

Congratulations!

Your organisation "${organisationName}" has been successfully verified by the Light for Volunteer administration team.

You can now access the organisation features and start using the platform.

Thank you for joining Light for Volunteer.

Regards,
Light for Volunteer Team
    `.trim(),

    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px; color: #333;">
        <h2 style="color: #198754;">Organisation Approved!</h2>

        <p>Hello,</p>

        <p>Congratulations! Your organisation
          <strong>${safeName}</strong>
          has been successfully verified by our administration team.
        </p>

        <p>You can now access the organisation features and start using the platform.</p>

        <p>Thank you for joining Light for Volunteer.</p>

        <p>Regards,<br/><strong>Light for Volunteer Team</strong></p>
      </div>
    `,
  };
}