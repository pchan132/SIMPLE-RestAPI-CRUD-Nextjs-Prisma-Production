// =============================================================================
// API Route: GET /api/posts   → ดึงรายการ posts (with pagination)
// API Route: POST /api/posts  → สร้าง post ใหม่
// =============================================================================
//
// ทำไมใช้ Route Handlers (app/api/.../route.ts)?
// -----------------------------------------------------------------------
// 1. Next.js App Router ใช้ไฟล์ route.ts สำหรับ REST API
// 2. ชื่อ function = HTTP method (GET, POST, PUT, DELETE)
// 3. ใช้ Web Standard Request/Response → portable, ไม่ผูกกับ framework
// 4. แยก collection route (/api/posts) กับ item route (/api/posts/[id])
//    ตาม RESTful convention
//
// RESTful API Design:
// GET    /api/posts      → ดึงรายการทั้งหมด (List)
// POST   /api/posts      → สร้างใหม่ (Create)
// GET    /api/posts/:id  → ดึงตัวเดียว (Read)
// PUT    /api/posts/:id  → แก้ไข (Update)
// DELETE /api/posts/:id  → ลบ (Delete)
// =============================================================================

import { prisma } from "@/lib/prisma";
import {
  successResponse,
  validationErrorResponse,
  handleApiError,
} from "@/lib/api-response";
import { createPostSchema, queryPostSchema } from "@/lib/validations/post";

// =============================================================================
// GET /api/posts - ดึงรายการ posts พร้อม pagination
// =============================================================================
//
// Pagination คืออะไร? ทำไมต้องมี?
// - แทนที่จะดึงข้อมูลทั้งหมด 10,000 rows มาทีเดียว
// - เราดึงทีละ 10-20 rows (1 หน้า) → เร็วกว่า, ประหยัด memory
// - ใช้ query params: ?page=1&limit=10&published=true
//
// ตัวอย่างการเรียก:
// GET /api/posts?page=1&limit=10              → หน้าแรก 10 รายการ
// GET /api/posts?page=2&limit=20              → หน้าสอง 20 รายการ
// GET /api/posts?published=true               → เฉพาะที่เผยแพร่แล้ว
// =============================================================================
export async function GET(request: Request) {
  try {
    // 1. ดึง query parameters จาก URL
    const { searchParams } = new URL(request.url);
    const rawQuery = {
      page: searchParams.get("page") ?? undefined,
      limit: searchParams.get("limit") ?? undefined,
      published: searchParams.get("published") ?? undefined,
    };

    // 2. Validate query params ด้วย Zod
    const parseResult = queryPostSchema.safeParse(rawQuery);
    if (!parseResult.success) {
      return validationErrorResponse(parseResult.error);
    }

    const { page, limit, published } = parseResult.data;

    // 3. สร้าง where condition (filter)
    // ถ้าส่ง published มา → filter ตาม published
    // ถ้าไม่ส่ง → ดึงทั้งหมด (where เป็น {})
    const where = published !== undefined ? { published } : {};

    // 4. ดึงข้อมูลจาก DB พร้อมนับจำนวนทั้งหมด
    // ทำพร้อมกัน 2 query ด้วย Promise.all → เร็วกว่าทำทีละอัน
    //
    // skip: ข้ามกี่ rows (หน้า 2, limit 10 → skip 10 rows)
    // take: ดึงกี่ rows
    // orderBy: เรียงตาม createdAt ล่าสุดก่อน
    const [posts, total] = await Promise.all([
      prisma.post.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
      prisma.post.count({ where }),
    ]);

    // 5. ส่ง response พร้อม pagination meta
    return successResponse(posts, 200, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

// =============================================================================
// POST /api/posts - สร้าง post ใหม่
// =============================================================================
//
// ขั้นตอนการทำงาน:
// 1. รับ JSON body จาก request
// 2. Validate ข้อมูลด้วย Zod schema
// 3. ถ้าผ่าน → บันทึกลง DB
// 4. ส่งข้อมูลที่สร้างกลับไป (status 201 = Created)
//
// ทำไมใช้ safeParse แทน parse?
// - parse: throw error ถ้าไม่ผ่าน → ต้อง try-catch
// - safeParse: return { success, data, error } → จัดการ error ได้สวยกว่า
// =============================================================================
export async function POST(request: Request) {
  try {
    // 1. อ่าน JSON body
    const body = await request.json();

    // 2. Validate ด้วย Zod
    const parseResult = createPostSchema.safeParse(body);
    if (!parseResult.success) {
      return validationErrorResponse(parseResult.error);
    }

    // 3. สร้าง Post ใน DB
    const post = await prisma.post.create({
      data: parseResult.data,
    });

    // 4. ส่งกลับ status 201 (Created)
    // 201 หมายถึง "สร้างสำเร็จ" (ไม่ใช่ 200 ธรรมดา)
    return successResponse(post, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
