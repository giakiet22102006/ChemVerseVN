import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const topics = await prisma.topic.findMany({
    include: {
      _count: { select: { questions: true, lessons: true } },
    },
    orderBy: [{ grade: "asc" }, { orderIndex: "asc" }],
  });

  console.log("=== TOPIC DETAILS ===");
  for (const t of topics) {
    console.log(`[Lớp ${t.grade}] Code: ${t.code} | ID: ${t.id} | Title: ${t.title} | Questions: ${t._count.questions} | Lessons: ${t._count.lessons}`);
  }
}

main().finally(() => prisma.$disconnect());
