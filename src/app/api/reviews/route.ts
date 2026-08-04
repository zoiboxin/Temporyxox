import { NextResponse } from "next/server";

export interface Review {
  id: string;
  authorName: string;
  companyName: string;
  content: string;
  rating: number;
  position: string;
  status: "approved" | "pending";
  createdAt?: string;
}

const reviews: Review[] = [
  {
    id: "1",
    authorName: "Sarah Chen",
    companyName: "TechFlow Inc.",
    content:
      "ORYXOS transformed how we manage operations. Everything from HR to finance now lives in one place, and our team finally stopped fighting with spreadsheets.",
    rating: 5,
    position: "COO",
    status: "approved",
    createdAt: "2025-01-12T10:00:00Z",
  },
  {
    id: "2",
    authorName: "James Whitfield",
    companyName: "NorthPeak Logistics",
    content:
      "We replaced four separate tools with OryxOS and cut our software spend by 38%. The ERP module alone paid for the entire platform.",
    rating: 5,
    position: "VP Operations",
    status: "approved",
    createdAt: "2025-01-05T14:30:00Z",
  },
  {
    id: "3",
    authorName: "Amara Diallo",
    companyName: "Brightwave Studio",
    content:
      "The collaboration module is the best Slack-alternative I've used inside a business suite. Real-time messaging plus shared dashboards changed our standups.",
    rating: 4,
    position: "Head of Product",
    status: "approved",
    createdAt: "2024-12-22T09:15:00Z",
  },
  {
    id: "4",
    authorName: "Liu Wei",
    companyName: "Zenith Capital",
    content:
      "The finance module gave us board-ready P&L reports in minutes, not days. Audit trail is impeccable — our auditors actually thanked us.",
    rating: 5,
    position: "CFO",
    status: "approved",
    createdAt: "2024-12-15T11:45:00Z",
  },
  {
    id: "5",
    authorName: "Elena Rossi",
    companyName: "Atlas Manufacturing",
    content:
      "Implementation took three days, not three months. The team was responsive and the platform is genuinely intuitive for non-technical staff.",
    rating: 5,
    position: "Operations Director",
    status: "approved",
    createdAt: "2024-12-03T16:20:00Z",
  },
  {
    id: "6",
    authorName: "Rajesh Patel",
    companyName: "Skyline Retail Group",
    content:
      "We rolled out OryxOS to 240 stores in under a week. The CRM gave our regional managers real-time visibility they'd been asking for years.",
    rating: 4,
    position: "CTO",
    status: "approved",
    createdAt: "2024-11-20T13:05:00Z",
  },
];

export async function GET() {
  return NextResponse.json({
    success: true,
    reviews: reviews.filter((r) => r.status === "approved"),
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const newReview: Review = {
      id: Date.now().toString(),
      authorName: body?.authorName ?? "Anonymous",
      companyName: body?.companyName ?? "",
      content: body?.content ?? "",
      rating: Number(body?.rating) || 5,
      position: body?.position ?? "",
      status: "pending",
      createdAt: new Date().toISOString(),
    };
    return NextResponse.json({ success: true, review: newReview });
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid request body" },
      { status: 400 }
    );
  }
}
