// =============================================================================
// PostCard Component - แสดง Post แต่ละตัว
// =============================================================================
//
// ทำไมแยกเป็น Component?
// -----------------------------------------------------------------------
// แต่ละ Post มี UI ซับซ้อน (ปุ่ม edit/delete, badge, format date)
// แยกออกมาเป็น component ทำให้:
// 1. อ่านง่าย: parent component สั้นลง
// 2. Optimize ได้: React re-render เฉพาะ card ที่เปลี่ยน
// 3. Reusable: ใช้แสดง Post ได้ทุกที่
// =============================================================================

"use client";

import type { Post } from "@/hooks/use-posts-crud";

interface PostCardProps {
  post: Post;
  onEdit: (post: Post) => void;
  onDelete: (id: string) => void;
  loading?: boolean;
}

export function PostCard({ post, onEdit, onDelete, loading }: PostCardProps) {
  // Format วันที่ให้อ่านง่าย (locale ไทย)
  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("th-TH", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="border border-gray-200 rounded-lg p-4 bg-white shadow-sm hover:shadow-md transition-shadow">
      {/* ===== Header: Title + Published Badge ===== */}
      <div className="flex items-start justify-between gap-2 mb-2">
        <h3 className="text-lg font-semibold text-gray-900 line-clamp-2">
          {post.title}
        </h3>
        <span
          className={`shrink-0 px-2 py-0.5 text-xs font-medium rounded-full ${
            post.published
              ? "bg-green-100 text-green-700"
              : "bg-yellow-100 text-yellow-700"
          }`}
        >
          {post.published ? "เผยแพร่แล้ว" : "แบบร่าง"}
        </span>
      </div>

      {/* ===== Content ===== */}
      {post.content && (
        <p className="text-gray-600 text-sm mb-3 line-clamp-3">
          {post.content}
        </p>
      )}

      {/* ===== Footer: Date + Actions ===== */}
      <div className="flex items-center justify-between pt-3 border-t border-gray-100">
        <span className="text-xs text-gray-400">
          {formatDate(post.createdAt)}
        </span>
        <div className="flex gap-2">
          <button
            onClick={() => onEdit(post)}
            disabled={loading}
            className="px-3 py-1 text-xs font-medium text-blue-600
                       bg-blue-50 rounded-md hover:bg-blue-100
                       disabled:opacity-50 transition-colors"
          >
            แก้ไข
          </button>
          <button
            onClick={() => onDelete(post.id)}
            disabled={loading}
            className="px-3 py-1 text-xs font-medium text-red-600
                       bg-red-50 rounded-md hover:bg-red-100
                       disabled:opacity-50 transition-colors"
          >
            ลบ
          </button>
        </div>
      </div>
    </div>
  );
}
