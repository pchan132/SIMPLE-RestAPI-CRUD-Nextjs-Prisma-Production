// =============================================================================
// PostForm Component - ฟอร์มสร้าง/แก้ไข Post
// =============================================================================
//
// ทำไมแยกเป็น Component?
// -----------------------------------------------------------------------
// 1. Reusable: ใช้ทั้งสร้างใหม่ (mode="create") และแก้ไข (mode="edit")
// 2. Single Responsibility: component นี้จัดการเฉพาะ form
// 3. Controlled Form: ใช้ React state ควบคุม input values
//    - ข้อดี: ควบคุมได้ 100%, validate ได้ทันที, reset ได้ง่าย
//
// Props Pattern:
// - initialData: ข้อมูลเริ่มต้น (ถ้าเป็น edit mode)
// - onSubmit: callback function (parent บอกว่าจะทำอะไรเมื่อ submit)
// - onCancel: callback สำหรับยกเลิก
// =============================================================================

"use client";

import { useState, type FormEvent } from "react";
import type { Post, PostFormData } from "@/hooks/use-posts-crud";

interface PostFormProps {
  initialData?: Post | null;
  onSubmit: (data: PostFormData) => Promise<boolean>;
  onCancel: () => void;
  loading?: boolean;
}

export function PostForm({
  initialData,
  onSubmit,
  onCancel,
  loading,
}: PostFormProps) {
  // State สำหรับ form fields
  const [title, setTitle] = useState(initialData?.title ?? "");
  const [content, setContent] = useState(initialData?.content ?? "");
  const [published, setPublished] = useState(initialData?.published ?? false);

  const isEditMode = !!initialData;

  // จัดการ submit
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault(); // ป้องกัน page reload (default behavior ของ form)

    const success = await onSubmit({
      title: title.trim(),
      content: content.trim() || null,
      published,
    });

    // ถ้าสร้างสำเร็จ → reset form (เฉพาะ create mode)
    if (success && !isEditMode) {
      setTitle("");
      setContent("");
      setPublished(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* ===== Title Input ===== */}
      <div>
        <label
          htmlFor="title"
          className="block text-sm font-medium text-foreground mb-1"
        >
          หัวข้อ <span className="text-red-500">*</span>
        </label>
        <input
          id="title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="ระบุหัวข้อ..."
          required
          maxLength={255}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg
                     focus:ring-2 focus:ring-blue-500 focus:border-blue-500
                     bg-white text-gray-900 placeholder-gray-400
                     transition-colors"
        />
      </div>

      {/* ===== Content Textarea ===== */}
      <div>
        <label
          htmlFor="content"
          className="block text-sm font-medium text-foreground mb-1"
        >
          เนื้อหา
        </label>
        <textarea
          id="content"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="เขียนเนื้อหา... (ไม่จำเป็นต้องกรอก)"
          rows={4}
          maxLength={10000}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg
                     focus:ring-2 focus:ring-blue-500 focus:border-blue-500
                     bg-white text-gray-900 placeholder-gray-400
                     transition-colors resize-y"
        />
      </div>

      {/* ===== Published Checkbox ===== */}
      <div className="flex items-center gap-2">
        <input
          id="published"
          type="checkbox"
          checked={published}
          onChange={(e) => setPublished(e.target.checked)}
          className="h-4 w-4 rounded border-gray-300 text-blue-600
                     focus:ring-blue-500"
        />
        <label htmlFor="published" className="text-sm text-foreground">
          เผยแพร่
        </label>
      </div>

      {/* ===== Action Buttons ===== */}
      <div className="flex gap-2 pt-2">
        <button
          type="submit"
          disabled={loading || !title.trim()}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg
                     hover:bg-blue-700 disabled:opacity-50
                     disabled:cursor-not-allowed transition-colors
                     font-medium text-sm"
        >
          {loading
            ? "กำลังบันทึก..."
            : isEditMode
            ? "บันทึกการแก้ไข"
            : "สร้าง Post"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg
                     hover:bg-gray-300 transition-colors
                     font-medium text-sm"
        >
          ยกเลิก
        </button>
      </div>
    </form>
  );
}
