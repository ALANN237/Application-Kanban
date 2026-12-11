import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const adminPassword = await bcrypt.hash("Admin123!", 12);
  const managerPassword = await bcrypt.hash("Manager123!", 12);
  const memberPassword = await bcrypt.hash("Member123!", 12);

  const admin = await prisma.user.upsert({
    where: { email: "admin@kanban.local" },
    update: {},
    create: {
      email: "admin@kanban.local",
      name: "Alice Admin",
      passwordHash: adminPassword,
      role: "ADMIN",
    },
  });

  const manager = await prisma.user.upsert({
    where: { email: "manager@kanban.local" },
    update: {},
    create: {
      email: "manager@kanban.local",
      name: "Marc Manager",
      passwordHash: managerPassword,
      role: "MANAGER",
    },
  });

  const member = await prisma.user.upsert({
    where: { email: "member@kanban.local" },
    update: {},
    create: {
      email: "member@kanban.local",
      name: "Mia Membre",
      passwordHash: memberPassword,
      role: "MEMBER",
    },
  });

  const existing = await prisma.project.findFirst({
    where: { name: "Lancement Produit" },
  });
  if (existing) {
    console.log("[seed] Demo project already exists, skipping.");
    return;
  }

  const now = new Date();
  const inDays = (days: number) => new Date(now.getTime() + days * 86_400_000);

  const project = await prisma.project.create({
    data: {
      name: "Lancement Produit",
      description: "Projet de démonstration : préparation du lancement de la nouvelle offre.",
      visibility: "PRIVATE",
      ownerId: admin.id,
      members: {
        create: [
          { userId: manager.id, role: "MANAGER" },
          { userId: member.id, role: "MEMBER" },
        ],
      },
      boards: {
        create: {
          name: "Roadmap Q1",
          columns: {
            create: [
              { name: "Backlog", position: 0, wipLimit: null, isDone: false },
              { name: "À faire", position: 1, wipLimit: null, isDone: false },
              { name: "En cours", position: 2, wipLimit: 3, isDone: false },
              { name: "En revue", position: 3, wipLimit: 3, isDone: false },
              { name: "Terminé", position: 4, wipLimit: null, isDone: true },
            ],
          },
        },
      },
    },
    include: {
      boards: { include: { columns: { orderBy: { position: "asc" } } } },
    },
  });

  const board = project.boards[0];
  const [backlog, todo, doing, review, done] = board.columns;

  const cards = [
    {
      columnId: backlog.id,
      title: "Définir la stratégie de lancement",
      description: "Positionnement, cibles, canaux et calendrier de communication.",
      priority: "HIGH" as const,
      assigneeId: manager.id,
      dueDate: inDays(7),
      tags: ["stratégie"],
      position: 0,
    },
    {
      columnId: backlog.id,
      title: "Veille concurrentielle",
      description: "Analyser les offres concurrentes et les prix du marché.",
      priority: "LOW" as const,
      assigneeId: member.id,
      dueDate: inDays(14),
      tags: ["recherche"],
      position: 1,
    },
    {
      columnId: todo.id,
      title: "Rédiger les spécifications fonctionnelles",
      description: "Périmètre MVP, user stories et critères d'acceptation.",
      priority: "URGENT" as const,
      assigneeId: manager.id,
      dueDate: inDays(3),
      tags: ["spécifications"],
      position: 0,
    },
    {
      columnId: doing.id,
      title: "Maquetter le tableau de bord",
      description: "Wireframes des widgets burndown et charge par membre.",
      priority: "HIGH" as const,
      assigneeId: member.id,
      dueDate: inDays(5),
      tags: ["design"],
      position: 0,
    },
    {
      columnId: doing.id,
      title: "Mettre en place le pipeline CI/CD",
      description: "Build, tests, image Docker et déploiement staging.",
      priority: "MEDIUM" as const,
      assigneeId: admin.id,
      dueDate: inDays(6),
      tags: ["devops"],
      position: 1,
    },
    {
      columnId: review.id,
      title: "Ajouter l'authentification OAuth",
      description: "Connexion via Google et Microsoft, gestion des rôles.",
      priority: "HIGH" as const,
      assigneeId: admin.id,
      dueDate: inDays(2),
      tags: ["sécurité"],
      position: 0,
    },
    {
      columnId: done.id,
      title: "Cadrage du projet",
      description: "Ateliers de cadrage avec les parties prenantes.",
      priority: "LOW" as const,
      assigneeId: manager.id,
      completedAt: inDays(-1),
      tags: ["projet"],
      position: 0,
    },
  ];

  for (const card of cards) {
    const created = await prisma.card.create({
      data: { ...card, createdById: admin.id },
    });

    if (card.title.startsWith("Définir")) {
      await prisma.checklistItem.createMany({
        data: [
          { cardId: created.id, text: "Analyser le marché", done: true, position: 0 },
          { cardId: created.id, text: "Définir les personas", done: false, position: 1 },
          { cardId: created.id, text: "Valider le calendrier", done: false, position: 2 },
        ],
      });
    }

    if (card.title.startsWith("Maquetter")) {
      await prisma.comment.create({
        data: {
          cardId: created.id,
          authorId: manager.id,
          body: "Peux-tu prévoir une version mobile des widgets ?",
        },
      });
      await prisma.comment.create({
        data: {
          cardId: created.id,
          authorId: member.id,
          body: "Oui, je pars sur une grille responsive dès la première itération.",
        },
      });
    }
  }

  await prisma.notification.createMany({
    data: [
      {
        userId: member.id,
        type: "card.assigned",
        message: "Une carte vous a été assignée : « Maquetter le tableau de bord »",
        link: `/boards/${board.id}`,
      },
      {
        userId: manager.id,
        type: "comment.created",
        message: "Mia Membre a commenté une carte assignée",
        link: `/boards/${board.id}`,
      },
    ],
  });

  console.log("[seed] Demo data created.");
  console.log("  admin@kanban.local / Admin123!");
  console.log("  manager@kanban.local / Manager123!");
  console.log("  member@kanban.local / Member123!");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
