// =============================================================================
// หน้าหลัก - CRUD Posts Demo
// =============================================================================
//
// โครงสร้าง Component:
// -----------------------------------------------------------------------
// page.tsx (หน้านี้)
//   ├── PostForm      → ฟอร์มสร้าง/แก้ไข Post
//   └── PostCard      → แสดง Post แต่ละตัว (edit/delete)
//
// State Management:
// - ใช้ usePostsCRUD hook จัดการ data + API calls
// - showForm: แสดง/ซ่อน form
// - editingPost: Post ที่กำลังแก้ไข (null = create mode)
// - currentPage: หน้าปัจจุบัน (สำหรับ pagination)
//
// ทำไมไม่ใช้ State Management Library (Redux, Zustand)?
// - สำหรับ CRUD แบบง่าย React state + custom hook เพียงพอแล้ว
// - ไม่ over-engineer: เพิ่ม library เมื่อจำเป็นจริงๆ เท่านั้น
// =============================================================================

"use client";

import { useEffect, useState } from "react";
import { usePostsCRUD, type Post } from "@/hooks/use-posts-crud";
import { PostForm } from "@/components/post-form";
import { PostCard } from "@/components/post-card";

export default function Home() {
  const {
    posts,
    meta,
    loading,
    error,
    fetchPosts,
    createPost,
    updatePost,
    deletePost,
    setError,
  } = usePostsCRUD();

  const [showForm, setShowForm] = useState(false);
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  // โหลดข้อมูลตอนเปิดหน้า + เมื่อเปลี่ยนหน้า
  useEffect(() => {
    fetchPosts(currentPage);
  }, [currentPage, fetchPosts]);

  // ===== Event Handlers =====

  const handleCreate = () => {
    setEditingPost(null);
    setShowForm(true);
    setError(null);
  };

  const handleEdit = (post: Post) => {
    setEditingPost(post);
    setShowForm(true);
    setError(null);
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingPost(null);
    setError(null);
  };

  const handleSubmit = async (data: {
    title: string;
    content?: string | null;
    published?: boolean;
  }) => {
    let success: boolean;
    if (editingPost) {
      success = await updatePost(editingPost.id, data);
    } else {
      success = await createPost(data);
    }
    if (success) {
      setShowForm(false);
      setEditingPost(null);
    }
    return success;
  };

  const handleDelete = async (id: string) => {
    // ยืนยันก่อนลบ (ป้องกันลบโดยไม่ตั้งใจ)
    if (!window.confirm("ต้องการลบ Post นี้หรือไม่?")) return;
    await deletePost(id);
  };

  // ===== Render =====

  return (
    <main className="max-w-3xl mx-auto px-4 py-8">
      {/* ===== Header ===== */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            CRUD Posts Demo
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            ตัวอย่าง REST API + Prisma + Next.js
          </p>
        </div>
        {!showForm && (
          <button
            onClick={handleCreate}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg
                       hover:bg-blue-700 transition-colors font-medium text-sm"
          >
            + สร้าง Post
          </button>
        )}
      </div>

      {/* ===== Error Alert ===== */}
      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm flex items-center justify-between">
          <span>{error}</span>
          <button
            onClick={() => setError(null)}
            className="text-red-500 hover:text-red-700 font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {/* ===== Form (Create / Edit) ===== */}
      {showForm && (
        <div className="mb-6 p-4 border border-gray-200 rounded-lg bg-gray-50">
          <h2 className="text-lg font-semibold text-gray-900 mb-3">
            {editingPost ? "แก้ไข Post" : "สร้าง Post ใหม่"}
          </h2>
          <PostForm
            initialData={editingPost}
            onSubmit={handleSubmit}
            onCancel={handleCancel}
            loading={loading}
          />
        </div>
      )}

      {/* ===== Loading State ===== */}
      {loading && posts.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          กำลังโหลดข้อมูล...
        </div>
      )}

      {/* ===== Empty State ===== */}
      {!loading && posts.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500 mb-2">ยังไม่มี Post</p>
          <button
            onClick={handleCreate}
            className="text-blue-600 hover:underline text-sm"
          >
            สร้าง Post แรกของคุณ
          </button>
        </div>
      )}

      {/* ===== Posts List ===== */}
      <div className="space-y-3">
        {posts.map((post) => (
          <PostCard
            key={post.id}
            post={post}
            onEdit={handleEdit}
            onDelete={handleDelete}
            loading={loading}
          />
        ))}
      </div>

      {/* ===== Pagination ===== */}
      {meta && meta.totalPages > 1 && (
        <div className="flex items-center justify-center gap-4 mt-6 pt-4 border-t border-gray-200">
          <button
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="px-3 py-1 text-sm border border-gray-300 rounded-md
                       hover:bg-gray-100 disabled:opacity-50
                       disabled:cursor-not-allowed transition-colors"
          >
            ← ก่อนหน้า
          </button>
          <span className="text-sm text-gray-600">
            หน้า {meta.page} / {meta.totalPages} (ทั้งหมด {meta.total} รายการ)
          </span>
          <button
            onClick={() =>
              setCurrentPage((p) => Math.min(meta.totalPages, p + 1))
            }
            disabled={currentPage === meta.totalPages}
            className="px-3 py-1 text-sm border border-gray-300 rounded-md
                       hover:bg-gray-100 disabled:opacity-50
                       disabled:cursor-not-allowed transition-colors"
          >
            ถัดไป →
          </button>
        </div>
      )}
    </main>
  );
}
