// =============================================================================
// API Response Helper - ตัวช่วยสร้าง Response มาตรฐาน
// =============================================================================
//
// ทำไมต้องมี Response Helper?
// -----------------------------------------------------------------------
// 1. Consistency: ทุก API endpoint ส่ง response รูปแบบเดียวกัน
//    - Client รู้ว่า { success: true, data: ... } คือสำเร็จ
//    - Client รู้ว่า { success: false, error: ... } คือ error
// 2. DRY (Don't Repeat Yourself): ไม่ต้องเขียนโค้ดซ้ำๆ ทุก endpoint
// 3. Type-safe: TypeScript ช่วยตรวจสอบว่า response ถูกรูปแบบ
// 4. Maintainable: แก้ format ที่เดียว มีผลทั้งระบบ
//
// รูปแบบ Response มาตรฐาน:
// สำเร็จ: { success: true, data: ..., meta?: { page, limit, total } }
// ผิดพลาด: { success: false, error: { message: "...", details?: [...] } }
// =============================================================================

import { NextResponse } from "next/server";
import { ZodError } from "zod";

// ----- Type Definitions -----

// Meta สำหรับ pagination (การแบ่งหน้า)
interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// Response สำเร็จ
interface SuccessResponse<T> {
  success: true;
  data: T;
  meta?: PaginationMeta;
}

// Response ผิดพลาด
interface ErrorResponse {
  success: false;
  error: {
    message: string;
    details?: { field: string; message: string }[];
  };
}

// ----- Helper Functions -----

/**
 * สร้าง Success Response
 * @param data - ข้อมูลที่จะส่งกลับ
 * @param status - HTTP status code (default: 200)
 * @param meta - ข้อมูล pagination (ถ้ามี)
 */
export function successResponse<T>(
  data: T,
  status: number = 200,
  meta?: PaginationMeta
) {
  const body: SuccessResponse<T> = { success: true, data };
  if (meta) body.meta = meta;

  return NextResponse.json(body, { status });
}

/**
 * สร้าง Error Response
 * @param message - ข้อความ error
 * @param status - HTTP status code (default: 400)
 * @param details - รายละเอียด error ของแต่ละ field (ถ้ามี)
 */
export function errorResponse(
  message: string,
  status: number = 400,
  details?: { field: string; message: string }[]
) {
  const body: ErrorResponse = {
    success: false,
    error: { message },
  };
  if (details) body.error.details = details;

  return NextResponse.json(body, { status });
}

/**
 * จัดการ Zod Validation Error
 * แปลง ZodError ให้เป็น format ที่อ่านง่าย
 *
 * ทำไมต้องแยก function นี้?
 * - ZodError มี format ซับซ้อน ต้องแปลงก่อนส่งให้ client
 * - Client เห็น field + message ชัดเจน → แสดง error ใต้ input ได้
 */
export function validationErrorResponse(error: ZodError) {
  const details = error.errors.map((err) => ({
    field: err.path.join("."),
    message: err.message,
  }));

  return errorResponse("ข้อมูลไม่ถูกต้อง", 422, details);
}

/**
 * จัดการ Error ทั่วไป (catch-all)
 *
 * ทำไมต้องซ่อน error message ใน production?
 * - ป้องกัน Information Disclosure (OWASP Top 10)
 * - Hacker อาจใช้ error message เพื่อหาช่องโหว่
 * - ใน development แสดง error จริงเพื่อช่วย debug
 */
export function handleApiError(error: unknown) {
  console.error("[API Error]:", error);

  // ใน production: ซ่อนรายละเอียด error
  const message =
    process.env.NODE_ENV === "development" && error instanceof Error
      ? error.message
      : "เกิดข้อผิดพลาดภายในระบบ";

  return errorResponse(message, 500);
}
