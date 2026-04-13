// =============================================================================
// API Route: GET    /api/posts/[id] → ดึง post ตัวเดียว
// API Route: PUT    /api/posts/[id] → อัปเดต post
// API Route: DELETE /api/posts/[id] → ลบ post
// =============================================================================
//
// Dynamic Route Segments ([id]):
// -----------------------------------------------------------------------
// Next.js ใช้ [id] ใน folder name เพื่อรับ parameter จาก URL
// เช่น /api/posts/abc-123 → id = "abc-123"
//
// params เป็น Promise (Next.js 16+):
// const { id } = await params;
//
// ทำไมแยกไฟล์จาก /api/posts/route.ts?
// - RESTful convention: collection vs item
// - /api/posts       → จัดการกลุ่ม (list, create)
// - /api/posts/[id]  → จัดการตัวเดียว (read, update, delete)
// =============================================================================

import { prisma } from "@/lib/prisma";
import {
  successResponse,
  errorResponse,
  validationErrorResponse,
  handleApiError,
} from "@/lib/api-response";
import { updatePostSchema } from "@/lib/validations/post";

// Type สำหรับ dynamic route params
type Params = { params: Promise<{ id: string }> };

// =============================================================================
// GET /api/posts/[id] - ดึง post ตัวเดียวตาม ID
// =============================================================================
//
// ทำไมใช้ findUnique แทน findFirst?
// - findUnique: ค้นหาด้วย unique field (เช่น @id, @unique) → optimize ดีกว่า
// - findFirst: ค้นหาด้วย field ทั่วไป → ช้ากว่าเล็กน้อย
//
// ถ้าไม่เจอข้อมูล → ส่ง 404 (Not Found)
// =============================================================================
export async function GET(_request: Request, { params }: Params) {
  try {
    const { id } = await params;

    const post = await prisma.post.findUnique({
      where: { id },
    });

    if (!post) {
      return errorResponse("ไม่พบข้อมูล Post", 404);
    }

    return successResponse(post);
  } catch (error) {
    return handleApiError(error);
  }
}

// =============================================================================
// PUT /api/posts/[id] - อัปเดต post
// =============================================================================
//
// ทำไมใช้ PUT ไม่ใช้ PATCH?
// - PUT = แทนที่ทั้งหมด (แต่เราใช้ partial schema → ส่งมาเฉพาะ field ที่เปลี่ยนได้)
// - PATCH = แก้ไขบางส่วน
// - ในทางปฏิบัติ PUT กับ PATCH ใช้แทนกันได้ ขึ้นกับ convention ของทีม
//
// ขั้นตอน:
// 1. ตรวจว่า Post มีอยู่จริง (ถ้าไม่มี → 404)
// 2. Validate ข้อมูลใหม่
// 3. อัปเดตใน DB
// 4. ส่งข้อมูลที่อัปเดตแล้วกลับไป
// =============================================================================
export async function PUT(request: Request, { params }: Params) {
  try {
    const { id } = await params;

    // 1. ตรวจว่ามี Post นี้อยู่จริง
    const existing = await prisma.post.findUnique({ where: { id } });
    if (!existing) {
      return errorResponse("ไม่พบข้อมูล Post", 404);
    }

    // 2. Validate body
    const body = await request.json();
    const parseResult = updatePostSchema.safeParse(body);
    if (!parseResult.success) {
      return validationErrorResponse(parseResult.error);
    }

    // 3. อัปเดตใน DB
    // Prisma จะอัปเดตเฉพาะ field ที่ส่งมา (ตัวอื่นไม่เปลี่ยน)
    // updatedAt จะอัปเดตอัตโนมัติ (เพราะใช้ @updatedAt ใน schema)
    const post = await prisma.post.update({
      where: { id },
      data: parseResult.data,
    });

    return successResponse(post);
  } catch (error) {
    return handleApiError(error);
  }
}

// =============================================================================
// DELETE /api/posts/[id] - ลบ post
// =============================================================================
//
// ข้อควรระวังใน Production:
// - ควรทำ Soft Delete (เปลี่ยน flag เช่น deletedAt) แทน Hard Delete
//   เพื่อกู้คืนข้อมูลได้ แต่ตัวอย่างนี้ใช้ Hard Delete เพื่อความเรียบง่าย
// - ควรตรวจสิทธิ์ (Authorization) ก่อนลบ
// - ควร log การลบไว้สำหรับ audit trail
// =============================================================================
export async function DELETE(_request: Request, { params }: Params) {
  try {
    const { id } = await params;

    // ตรวจว่ามี Post นี้อยู่จริง
    const existing = await prisma.post.findUnique({ where: { id } });
    if (!existing) {
      return errorResponse("ไม่พบข้อมูล Post", 404);
    }

    // ลบจาก DB
    await prisma.post.delete({ where: { id } });

    // ส่ง response ว่าลบสำเร็จ (ส่ง data เป็น null)
    // บาง convention ใช้ 204 No Content แต่เราส่ง 200 พร้อม message
    // เพื่อให้ client รู้ว่าลบอะไรไป
    return successResponse({ message: "ลบ Post สำเร็จ", id });
  } catch (error) {
    return handleApiError(error);
  }
}
