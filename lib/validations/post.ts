// =============================================================================
// Zod Validation Schemas - กฎการตรวจสอบข้อมูล
// =============================================================================
//
// ทำไมต้องใช้ Zod?
// -----------------------------------------------------------------------
// 1. Type-safe validation: ตรวจสอบข้อมูลและได้ TypeScript type พร้อมกัน
// 2. Runtime validation: ตรวจสอบข้อมูลจริงๆ ตอน runtime (TypeScript ตรวจแค่ตอน compile)
// 3. Error messages: ส่ง error message ที่เข้าใจง่ายกลับไปหา client
// 4. ป้องกัน injection: ไม่รับข้อมูลที่ไม่ตรงรูปแบบ
//
// หลักการสำคัญ: "Never trust user input"
// ข้อมูลที่มาจาก client ต้องตรวจสอบทุกครั้งก่อนบันทึกลง DB
//
// การใช้งาน:
// const result = createPostSchema.safeParse(body);
// if (!result.success) { /* handle error */ }
// const validData = result.data; // ข้อมูลที่ผ่านการตรวจสอบแล้ว
// =============================================================================

import { z } from "zod";

// Schema สำหรับสร้าง Post ใหม่
// .trim() → ตัด whitespace หัวท้าย
// .min(1) → ต้องมีอย่างน้อย 1 ตัวอักษร (ห้ามว่าง)
// .max(255) → จำกัดความยาว (ป้องกันข้อมูลใหญ่เกินไป)
// .optional() → ไม่จำเป็นต้องส่งมา (เป็น undefined ได้)
// .nullable() → ส่งเป็น null ได้
export const createPostSchema = z.object({
  title: z
    .string({ required_error: "กรุณาระบุหัวข้อ" })
    .trim()
    .min(1, "หัวข้อต้องมีอย่างน้อย 1 ตัวอักษร")
    .max(255, "หัวข้อต้องไม่เกิน 255 ตัวอักษร"),
  content: z
    .string()
    .trim()
    .max(10000, "เนื้อหาต้องไม่เกิน 10,000 ตัวอักษร")
    .optional()
    .nullable(),
  published: z.boolean().optional().default(false),
});

// Schema สำหรับอัปเดต Post
// .partial() → ทุก field เป็น optional (ส่งมาเฉพาะ field ที่ต้องการแก้)
// นี่คือ Partial Update pattern - ส่งมาเฉพาะสิ่งที่เปลี่ยน ไม่ต้องส่งทั้งหมด
export const updatePostSchema = createPostSchema.partial();

// Schema สำหรับ query parameters (ใช้กับ GET /api/posts?page=1&limit=10)
// .coerce → แปลง string เป็น number อัตโนมัติ (query params มาเป็น string เสมอ)
export const queryPostSchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(10),
  published: z
    .enum(["true", "false"])
    .optional()
    .transform((val) => (val === undefined ? undefined : val === "true")),
});

// Export TypeScript types จาก Schema
// ได้ type ที่ sync กับ validation rules เสมอ → ไม่มีทาง out of sync
export type CreatePostInput = z.infer<typeof createPostSchema>;
export type UpdatePostInput = z.infer<typeof updatePostSchema>;
export type QueryPostInput = z.infer<typeof queryPostSchema>;
