import { db } from "@/lib/db";

/* ═══════════════════════════════════════════════════════════════
   Email Utility — Sends emails using SMTP settings from cpanel

   NOTE: nodemailer is imported dynamically inside sendEmail() to
   avoid bundler/Turbopack issues with its native-ish dependencies.
   ═══════════════════════════════════════════════════════════════ */

interface SmtpConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  from: string;
}

/** Fetch SMTP settings from the database (tenant-prefixed overrides global) */
export async function getSmtpConfig(): Promise<SmtpConfig | null> {
  try {
    const settings = await db.cPanelSetting.findMany({
      where: {
        OR: [
          { settingKey: { contains: "smtp_host" } },
          { settingKey: { contains: "smtp_port" } },
          { settingKey: { contains: "smtp_user" } },
          { settingKey: { contains: "smtp_pass" } },
          { settingKey: { contains: "smtp_password" } },
          { settingKey: { contains: "smtp_from" } },
          { settingKey: { contains: "email_from" } },
        ],
      },
    });

    // Build map: prefer tenant-prefixed (t_*) over global, extract the base key
    const map: Record<string, string> = {};
    for (const s of settings) {
      const baseKey = s.settingKey.replace(/^t_[^_]+_/, "");
      if (s.settingKey.startsWith("t_") || !map[baseKey]) {
        map[baseKey] = s.settingValue;
      }
    }

    const host = map.smtp_host;
    const user = map.smtp_user;
    const password = map.smtp_pass || map.smtp_password;
    if (!host || !user || !password) return null;

    return {
      host,
      port: parseInt(map.smtp_port || "587"),
      user,
      password,
      from: map.email_from || map.smtp_from || user,
    };
  } catch {
    return null;
  }
}

/** Get OTP settings (length, expiry, template, delivery method) */
export async function getOtpSettings() {
  try {
    const settings = await db.cPanelSetting.findMany({
      where: {
        OR: [
          { settingKey: { contains: "otp_length" } },
          { settingKey: { contains: "otp_expiry" } },
          { settingKey: { contains: "otp_email_subject" } },
          { settingKey: { contains: "otp_email_body" } },
          { settingKey: { contains: "email_otp_length" } },
          { settingKey: { contains: "email_otp_expiry" } },
          { settingKey: { contains: "app_name" } },
          { settingKey: { contains: "otp_method" } },
        ],
      },
    });

    // Build map: prefer tenant-prefixed over global
    const map: Record<string, string> = {};
    for (const s of settings) {
      const baseKey = s.settingKey.replace(/^t_[^_]+_/, "");
      if (s.settingKey.startsWith("t_") || !map[baseKey]) {
        map[baseKey] = s.settingValue;
      }
    }

    const expiryMinutes = parseInt(
      map.email_otp_expiry || map.otp_expiry || "15"
    );
    // If value is small (<=60), treat as minutes; otherwise treat as seconds already
    const expirySeconds = expiryMinutes <= 60 ? expiryMinutes * 60 : expiryMinutes;

    return {
      length: parseInt(map.email_otp_length || map.otp_length || "6"),
      expiry: expirySeconds,
      expiryMinutes,
      method: map.otp_method || "email",
      subject:
        map.otp_email_subject || "Your {app_name} Verification Code",
      body:
        map.otp_email_body ||
        '<div style="font-family:Arial;max-width:480px;margin:0 auto;padding:24px;"><h2 style="color:#0078D4;">{app_name}</h2><p>Your verification code is:</p><div style="font-size:32px;font-weight:bold;letter-spacing:8px;color:#0078D4;padding:16px;background:#f5f5f5;border-radius:4px;text-align:center;">{otp}</div><p style="color:#666;font-size:13px;">This code expires in {expiry} minutes.</p></div>',
      appName: map.app_name || "ORYXOS",
    };
  } catch {
    return {
      length: 6,
      expiry: 900,
      expiryMinutes: 15,
      method: "email",
      subject: "Your ORYXOS Verification Code",
      body: "",
      appName: "ORYXOS",
    };
  }
}

/** Generate a numeric OTP of given length */
export function generateOtp(length: number = 6): string {
  let otp = "";
  for (let i = 0; i < length; i++) {
    otp += Math.floor(Math.random() * 10).toString();
  }
  return otp;
}

/** Send an email using SMTP settings. Returns false if not configured or failed. */
export async function sendEmail(
  to: string,
  subject: string,
  html: string
): Promise<boolean> {
  const smtp = await getSmtpConfig();
  if (!smtp) {
    console.warn("[Email] SMTP not configured — skipping email send");
    return false;
  }
  try {
    // Dynamic import keeps nodemailer out of the static bundle graph
    const nodemailer = (await import("nodemailer")).default;
    const transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.port === 465,
      auth: { user: smtp.user, pass: smtp.password },
    });
    await transporter.sendMail({ from: smtp.from, to, subject, html });
    return true;
  } catch (err) {
    console.error("[Email] Send failed:", err);
    return false;
  }
}

/** Send OTP verification email using configured template */
export async function sendOtpEmail(
  to: string,
  otp: string
): Promise<boolean> {
  const otpSettings = await getOtpSettings();
  const subject = otpSettings.subject.replace(
    /{app_name}/g,
    otpSettings.appName
  );
  const html = otpSettings.body
    .replace(/{app_name}/g, otpSettings.appName)
    .replace(/{otp}/g, otp)
    .replace(/{expiry}/g, String(otpSettings.expiryMinutes));
  return sendEmail(to, subject, html);
}
