import { NextRequest, NextResponse } from "next/server";
import { getSmtpConfig, getOtpSettings, generateOtp, sendEmail } from "@/lib/email";

/* ═══════════════════════════════════════════════════════════════
   Test Email API — Send a test OTP email to verify SMTP config

   POST /api/cpanel/test-email   { email: "recipient@example.com" }

   Auth is enforced by the cpanel login boundary (consistent with
   other /api/cpanel/* routes in this project).
   ═══════════════════════════════════════════════════════════════ */

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email } = body as { email?: string };

    if (!email) {
      return NextResponse.json(
        { success: false, error: "Recipient email is required" },
        { status: 400 }
      );
    }

    const smtp = await getSmtpConfig();
    if (!smtp) {
      return NextResponse.json(
        {
          success: false,
          error:
            "SMTP not configured. Please save SMTP host, user, and password first.",
        },
        { status: 400 }
      );
    }

    const otpSettings = await getOtpSettings();
    const testOtp = generateOtp(otpSettings.length);

    const subject = (otpSettings.subject || "Test Email from {app_name}").replace(
      /{app_name}/g,
      otpSettings.appName
    );

    const html = (otpSettings.body || "<p>Your test OTP: <strong>{otp}</strong></p>")
      .replace(/{app_name}/g, otpSettings.appName)
      .replace(/{otp}/g, testOtp)
      .replace(/{expiry}/g, String(otpSettings.expiryMinutes));

    const sent = await sendEmail(email, subject, html);

    if (sent) {
      return NextResponse.json({
        success: true,
        message: `Test email sent to ${email}`,
        otp: testOtp,
      });
    } else {
      return NextResponse.json(
        {
          success: false,
          error: "Failed to send email. Check SMTP credentials and network.",
        },
        { status: 500 }
      );
    }
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Internal server error";
    console.error("[TestEmail POST] Error:", error);
    return NextResponse.json(
      { success: false, error: msg },
      { status: 500 }
    );
  }
}
