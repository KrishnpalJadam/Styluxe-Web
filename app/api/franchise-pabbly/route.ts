import { NextResponse } from "next/server";

const PABBLY_WEBHOOK_URL =
  process.env.PABBLY_FRANCHISE_WEBHOOK_URL ||
  "https://connect.pabbly.com/webhook-listener/webhook/IjU3NjYwNTY5MDYzNTA0MzE1MjZhNTUzNSI_3D_pc/IjU3NjcwNTZhMDYzNzA0MzA1MjZlNTUzMDUxMzEi_pc";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const phone = String(body?.phone || "").replace(/\D/g, "").slice(-10);
    const webhookPayload = {
      name: String(body?.name || "").trim(),
      email: String(body?.email || "").trim(),
      phone,
      whatsappNumber: phone ? `+91${phone}` : "",
      city: String(body?.city || "").trim(),
      state: String(body?.state || "").trim(),
      whenToStart: String(body?.whenToStart || body?.startDate || "").trim(),
      startDate: String(body?.startDate || "").trim(),
      hasSpace: String(body?.hasSpace || "").trim(),
      source: String(body?.source || "styluxe_franchise_website").trim(),
      submittedAt: new Date().toISOString(),
    };

    const pabblyRes = await fetch(PABBLY_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(webhookPayload),
      cache: "no-store",
    });

    const responseText = await pabblyRes.text().catch(() => "");
    let pabblyJson: any = {};
    try {
      pabblyJson = responseText ? JSON.parse(responseText) : {};
    } catch {
      pabblyJson = { raw: responseText };
    }

    if (!pabblyRes.ok) {
      return NextResponse.json(
        {
          ok: false,
          message: "Failed to forward enquiry to Pabbly webhook.",
          status: pabblyRes.status,
          pabbly: pabblyJson,
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      message: "Enquiry submitted successfully.",
      pabbly: pabblyJson,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        ok: false,
        message: error?.message || "Unable to submit your enquiry. Please try again.",
      },
      { status: 500 }
    );
  }
}
