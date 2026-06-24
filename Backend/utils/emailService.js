const nodemailer = require('nodemailer');

// Create reusable transporter
const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
    },
});

// Verify connection on startup
transporter.verify((error) => {
    if (error) {
        console.error('❌ SMTP connection failed:', error.message);
    } else {
        console.log('✅ SMTP server ready to send emails');
    }
});

/**
 * Send contract expiry notification to vendor
 */
const sendContractExpiryEmail = async ({ toEmail, vendorName, contractNumber, contractTitle, endDate, daysLeft }) => {
    const formattedDate = new Date(endDate).toLocaleDateString('en-IN', {
        day: '2-digit', month: 'long', year: 'numeric'
    });

    const urgencyColor = daysLeft <= 7 ? '#dc2626' : daysLeft <= 15 ? '#d97706' : '#2563eb';
    const urgencyLabel = daysLeft <= 7 ? 'URGENT' : daysLeft <= 15 ? 'ACTION REQUIRED' : 'REMINDER';

    const htmlBody = `
    <!DOCTYPE html>
    <html>
    <head><meta charset="UTF-8"></head>
    <body style="font-family: Arial, sans-serif; background: #f4f4f4; padding: 20px;">
      <div style="max-width: 600px; margin: 0 auto; background: #fff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
        
        <!-- Header -->
        <div style="background: #1e3a5f; padding: 24px; text-align: center;">
          <h1 style="color: #fff; margin: 0; font-size: 20px;">RSMML Contract Management System</h1>
          <p style="color: #a0b4c8; margin: 4px 0 0;">Contract Expiry Notification</p>
        </div>

        <!-- Urgency Banner -->
        <div style="background: ${urgencyColor}; padding: 10px; text-align: center;">
          <span style="color: #fff; font-weight: bold; font-size: 14px; letter-spacing: 1px;">⚠ ${urgencyLabel} — ${daysLeft} DAY${daysLeft === 1 ? '' : 'S'} REMAINING</span>
        </div>

        <!-- Body -->
        <div style="padding: 30px;">
          <p style="color: #374151; font-size: 15px;">Dear <strong>${vendorName}</strong>,</p>
          <p style="color: #374151;">This is a formal notification that your contract with RSMML is approaching its expiry date. Please review the details below and take necessary action.</p>

          <!-- Contract Details Box -->
          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 20px; margin: 20px 0;">
            <h3 style="margin: 0 0 16px; color: #1e3a5f; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px;">Contract Details</h3>
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 6px 0; color: #6b7280; width: 45%;">Contract Number</td>
                <td style="padding: 6px 0; color: #111827; font-weight: 600;">${contractNumber}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #6b7280;">Contract Title</td>
                <td style="padding: 6px 0; color: #111827; font-weight: 600;">${contractTitle}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #6b7280;">Expiry Date</td>
                <td style="padding: 6px 0; color: ${urgencyColor}; font-weight: 700;">${formattedDate}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #6b7280;">Days Remaining</td>
                <td style="padding: 6px 0; color: ${urgencyColor}; font-weight: 700;">${daysLeft} day${daysLeft === 1 ? '' : 's'}</td>
              </tr>
            </table>
          </div>

          <!-- Action Required -->
          <div style="background: #fffbeb; border-left: 4px solid #f59e0b; padding: 16px; border-radius: 4px; margin: 20px 0;">
            <p style="margin: 0; color: #92400e; font-weight: 600;">Action Required</p>
            <p style="margin: 8px 0 0; color: #78350f; font-size: 14px;">
              Please contact RSMML at the earliest to either <strong>renew</strong> your contract or 
              initiate the <strong>closure/handover</strong> process before the expiry date.
            </p>
          </div>

          <p style="color: #6b7280; font-size: 13px;">If you have already taken action regarding this contract, please disregard this notification.</p>
        </div>

        <!-- Footer -->
        <div style="background: #f8fafc; padding: 16px; text-align: center; border-top: 1px solid #e2e8f0;">
          <p style="color: #9ca3af; font-size: 12px; margin: 0;">
            This is an automated notification from RSMML Contract Management System.<br>
            Do not reply to this email. Contact your RSMML project officer for queries.
          </p>
        </div>

      </div>
    </body>
    </html>
  `;

    await transporter.sendMail({
        from: process.env.SMTP_FROM,
        to: toEmail,
        subject: `[${urgencyLabel}] Contract ${contractNumber} Expires in ${daysLeft} Day${daysLeft === 1 ? '' : 's'} — ${contractTitle}`,
        html: htmlBody,
    });
};

module.exports = { sendContractExpiryEmail, transporter };