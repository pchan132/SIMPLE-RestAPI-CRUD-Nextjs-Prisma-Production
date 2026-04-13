// =============================================================================
// Prisma Client Singleton - ตัวเชื่อมต่อฐานข้อมูลแบบ Singleton
// =============================================================================
//
// ทำไมต้องใช้ Singleton Pattern?
// -----------------------------------------------------------------------
// ใน development mode, Next.js จะ hot-reload (โหลดโค้ดใหม่) ทุกครั้งที่แก้ไฟล์
// ถ้าสร้าง PrismaClient ใหม่ทุกครั้ง จะเกิดปัญหา:
// - Connection pool เต็ม (DB มี limit จำนวน connection)
// - Error: "Too many database connections"
//
// วิธีแก้: เก็บ instance ไว้ใน globalThis (ตัวแปร global ของ Node.js)
// - ใน development: ใช้ instance เดิมซ้ำ ไม่สร้างใหม่
// - ใน production: สร้างครั้งเดียว ใช้ตลอด (ไม่มี hot-reload)
//
// การใช้งาน:
// import { prisma } from "@/lib/prisma";
// const posts = await prisma.post.findMany();
// =============================================================================

import { PrismaClient } from "@/app/generated/prisma";

// สร้าง function เพื่อสร้าง PrismaClient instance
// ใส่ log option เพื่อช่วย debug ใน development
const createPrismaClient = () =>
  new PrismaClient({
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "error", "warn"] // dev: แสดง query, error, warning
        : ["error"],                  // production: แสดงเฉพาะ error
  });

// ประกาศ type สำหรับ global variable
const globalForPrisma = globalThis as unknown as {
  prisma: ReturnType<typeof createPrismaClient> | undefined;
};

// ถ้ามี instance เดิมอยู่แล้ว → ใช้ตัวเดิม, ถ้าไม่มี → สร้างใหม่
export const prisma = globalForPrisma.prisma ?? createPrismaClient();

// ใน development: เก็บ instance ไว้ใน global เพื่อใช้ซ้ำ
if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
