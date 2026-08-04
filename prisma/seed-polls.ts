// Seed Polls / Team Pulse data
import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();

async function main() {
  console.log("🌱 Seeding Polls / Team Pulse data...");
  const tenant = await db.tenant.findFirst({ where: { slug: "oryx-demo" } });
  if (!tenant) throw new Error("Tenant not found");
  const tid = tenant.id;
  const users = await db.user.findMany({ where: { tenantId: tid } });
  const owner = users[0];
  const manager = users[1];
  const member = users[2];

  // ---- Polls ----
  const poll1 = await db.poll.create({
    data: {
      tenantId: tid,
      question: "How satisfied are you with your current role and responsibilities?",
      description: "Weekly team pulse check — your feedback helps us improve",
      type: "pulse",
      status: "active",
      anonymous: true,
      createdBy: owner.id,
      closesAt: new Date(Date.now() + 3 * 86400000),
      options: {
        create: [
          { text: "Very satisfied 😊", color: "#107C10", order: 0 },
          { text: "Satisfied 🙂", color: "#0078D4", order: 1 },
          { text: "Neutral 😐", color: "#FFB900", order: 2 },
          { text: "Dissatisfied 😕", color: "#D83B01", order: 3 },
        ],
      },
    },
    include: { options: true },
  });

  const poll2 = await db.poll.create({
    data: {
      tenantId: tid,
      question: "Which feature should we prioritize for Q2?",
      description: "Vote for the feature you think will have the most impact",
      type: "poll",
      status: "active",
      anonymous: false,
      createdBy: manager.id,
      closesAt: new Date(Date.now() + 7 * 86400000),
      options: {
        create: [
          { text: "Mobile App (iOS + Android)", color: "#0078D4", order: 0 },
          { text: "Advanced Analytics Dashboard", color: "#5C2D91", order: 1 },
          { text: "Workflow Automation Builder", color: "#107C10", order: 2 },
          { text: "Third-party Integrations", color: "#D83B01", order: 3 },
        ],
      },
    },
    include: { options: true },
  });

  const poll3 = await db.poll.create({
    data: {
      tenantId: tid,
      question: "How would you rate the new onboarding experience?",
      description: "Help us improve the onboarding flow for new team members",
      type: "survey",
      status: "active",
      anonymous: true,
      createdBy: owner.id,
      options: {
        create: [
          { text: "Excellent (5/5)", color: "#107C10", order: 0 },
          { text: "Good (4/5)", color: "#0078D4", order: 1 },
          { text: "Average (3/5)", color: "#FFB900", order: 2 },
          { text: "Needs improvement (1-2/5)", color: "#A4262C", order: 3 },
        ],
      },
    },
    include: { options: true },
  });

  const poll4 = await db.poll.create({
    data: {
      tenantId: tid,
      question: "What's your preferred time for the weekly team sync?",
      type: "poll",
      status: "active",
      anonymous: false,
      createdBy: manager.id,
      options: {
        create: [
          { text: "Monday 9:00 AM", color: "#0078D4", order: 0 },
          { text: "Tuesday 10:00 AM", color: "#107C10", order: 1 },
          { text: "Wednesday 2:00 PM", color: "#5C2D91", order: 2 },
          { text: "Thursday 11:00 AM", color: "#D83B01", order: 3 },
        ],
      },
    },
    include: { options: true },
  });

  const poll5 = await db.poll.create({
    data: {
      tenantId: tid,
      question: "Do you feel your workload is manageable?",
      description: "Monthly workload assessment",
      type: "pulse",
      status: "closed",
      anonymous: true,
      createdBy: owner.id,
      options: {
        create: [
          { text: "Yes, perfectly balanced", color: "#107C10", order: 0 },
          { text: "Mostly manageable", color: "#0078D4", order: 1 },
          { text: "Sometimes overwhelming", color: "#FFB900", order: 2 },
          { text: "Frequently overwhelmed", color: "#A4262C", order: 3 },
        ],
      },
    },
    include: { options: true },
  });

  // Add votes
  const allUsers = [owner, manager, member];
  // Poll 1: pulse satisfaction
  await db.pollVote.create({ data: { optionId: poll1.options[0].id, userId: owner.id } });
  await db.pollVote.create({ data: { optionId: poll1.options[1].id, userId: manager.id } });
  await db.pollVote.create({ data: { optionId: poll1.options[0].id, userId: member.id } });

  // Poll 2: feature priority
  await db.pollVote.create({ data: { optionId: poll2.options[0].id, userId: owner.id } });
  await db.pollVote.create({ data: { optionId: poll2.options[2].id, userId: manager.id } });
  await db.pollVote.create({ data: { optionId: poll2.options[0].id, userId: member.id } });

  // Poll 3: onboarding rating
  await db.pollVote.create({ data: { optionId: poll3.options[1].id, userId: owner.id } });
  await db.pollVote.create({ data: { optionId: poll3.options[0].id, userId: manager.id } });

  // Poll 4: meeting time
  await db.pollVote.create({ data: { optionId: poll4.options[1].id, userId: owner.id } });
  await db.pollVote.create({ data: { optionId: poll4.options[1].id, userId: manager.id } });
  await db.pollVote.create({ data: { optionId: poll4.options[2].id, userId: member.id } });

  // Poll 5: workload (closed)
  await db.pollVote.create({ data: { optionId: poll5.options[1].id, userId: owner.id } });
  await db.pollVote.create({ data: { optionId: poll5.options[0].id, userId: manager.id } });
  await db.pollVote.create({ data: { optionId: poll5.options[1].id, userId: member.id } });

  console.log(`✅ Seeded 5 polls with ${5 * 3} votes`);
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(async () => { await db.$disconnect(); });
