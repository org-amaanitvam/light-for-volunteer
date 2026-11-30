export function otpTemplate(code: string) {
  return {
    subject: 'Your Light for Volunteer verification code',
    text: `Your OTP is ${code}. It expires in 5 minutes.`,
    html: `
      <div style="font-family: Arial; padding: 20px;">
        <h2>Email Verification</h2>
        <p>Your verification code is:</p>
        <h1>${code}</h1>
        <p>This code expires in 5 minutes.</p>
        <p>Do not share this code with anyone.</p>
      </div>
    `,
  };
}