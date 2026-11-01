/**
 * SapCod Innovation Lab — Phase 5.3 SMTP TLS & Authentication Verification
 * Tests Hostinger SMTP connection and strict TLS certificate negotiation
 * WITHOUT printing, logging, or exposing credentials.
 */

import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

async function main() {
  console.log('========================================================================');
  console.log('🔒 SAPCOD PHASE 5.3: SMTP AUTHENTICATION & STRICT TLS VERIFICATION');
  console.log('========================================================================\n');

  // Load from .env.production if present, otherwise .env
  const prodEnvPath = path.join(process.cwd(), '.env.production');
  const envPath = fs.existsSync(prodEnvPath) ? prodEnvPath : path.join(process.cwd(), '.env');
  console.log(`Loading environment configuration from: ${path.basename(envPath)}`);
  const envConfig = dotenv.parse(fs.readFileSync(envPath, 'utf8'));

  const host = envConfig.SMTP_HOST || 'smtp.hostinger.com';
  const port = parseInt(envConfig.SMTP_PORT || '465', 10);
  const secure = envConfig.SMTP_SECURE !== 'false' && port === 465;
  const user = envConfig.SMTP_USER || 'info@sapcod.com';
  const pass = envConfig.SMTP_PASS || '';

  console.log(`• Host: ${host}`);
  console.log(`• Port: ${port} (${secure ? 'SSL/TLS' : 'STARTTLS'})`);
  console.log(`• User: ${user}`);
  console.log(`• Password Configured: ${pass && pass.length > 0 ? 'YES (Masked for Security)' : 'NO'}`);
  console.log(`• Strict TLS Verification: ENABLED (rejectUnauthorized: true, TLSv1.2+)\n`);

  if (!pass) {
    console.error('❌ FATAL: SMTP_PASS is empty or unpopulated.');
    process.exit(1);
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: {
      user,
      pass,
    },
    tls: {
      rejectUnauthorized: true,
      minVersion: 'TLSv1.2',
    },
  });

  console.log('⏳ 1. Testing SMTP Handshake and TLS Certificate Verification...');
  try {
    await transporter.verify();
    console.log('✅ [TLS & Auth Success] Hostinger SMTP server authenticated successfully over strict TLS v1.2+.\n');
  } catch (err: any) {
    console.error('❌ [SMTP Handshake Failed]:', err.message);
    if (err.code === 'EAUTH') {
      console.error('   Reason: Invalid credentials. Mailbox password in environment does not match Hostinger account.');
    } else if (err.code === 'ESOCKET' || err.code === 'CERT_HAS_EXPIRED') {
      console.error('   Reason: TLS certificate verification failure.');
    }
    process.exit(1);
  }

  console.log('⏳ 2. Testing Safe Transactional Delivery to Approved Recipient...');
  try {
    const info = await transporter.sendMail({
      from: `"SapCod System Verification" <${user}>`,
      to: user, // Safe self-test to info@sapcod.com
      subject: `[SMTP Verified] SapCod Phase 5.3 TLS Verification Ping [${Date.now()}]`,
      text: 'Automated SMTP authentication and strict TLS verification test completed successfully.',
      html: `
        <div style="font-family:sans-serif; background:#0b1528; color:#e2e8f0; padding:20px; border-radius:10px;">
          <h2 style="color:#0066ff;">SapCod SMTP Verification Success</h2>
          <p>This automated test confirms that Hostinger SMTP authentication and strict TLS certificate verification are fully operational.</p>
          <p><strong>Timestamp:</strong> ${new Date().toISOString()}</p>
        </div>
      `,
    });

    console.log(`✅ [Delivery Success] Test email dispatched. MessageId: ${info.messageId}`);
    console.log(`   Accepted by Hostinger: ${info.accepted.join(', ')}\n`);
    console.log('🎉 ALL SMTP TLS & AUTHENTICATION VERIFICATIONS PASSED!\n');
    process.exit(0);
  } catch (err: any) {
    console.error('❌ [Delivery Failed]:', err.message);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Unexpected verification error:', err);
  process.exit(1);
});

