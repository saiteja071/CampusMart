const nodemailer = require('nodemailer');

const sendOTP = async (email, otp) => {
  if (!process.env.EMAIL_PASS) {
    console.log(`Verification OTP for ${email}: ${otp}`);
    return;
  }

  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  const mailOptions = {
    from: `"CampusMart" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: 'OTP for Email ID verification — CampusMart',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 40px 30px; background-color: #0f1621; color: #ffffff; border-radius: 10px;">

        <h2 style="color: #4f9cf9; margin: 0 0 8px 0;">CampusMart</h2>
        <p style="color: #8899aa; margin: 0 0 32px 0; font-size: 13px;">NIT Warangal Student Marketplace</p>

        <p style="font-size: 15px; color: #ffffff; margin: 0 0 8px 0;">Your verification code is:</p>

        <div style="font-size: 34px; font-weight: 700; letter-spacing: 8px; color: #4f9cf9; padding: 16px 0; border-top: 1px solid #2a3a4a; border-bottom: 1px solid #2a3a4a; margin: 16px 0;">
          ${otp}
        </div>

        <p style="color: #8899aa; font-size: 13px; margin: 20px 0 0 0;">This code expires in <strong style="color: #ffffff;">10 minutes</strong>. If you didn't request this, ignore this email.</p>

      </div>
    `,
  };

  await transporter.sendMail(mailOptions);
};

module.exports = sendOTP;
