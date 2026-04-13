// =============================================================================
// Custom Hook: usePostsCRUD - จัดการ CRUD operations สำหรับ Posts
// =============================================================================
//
// ทำไมต้องแยก logic ออกมาเป็น Custom Hook?
// -----------------------------------------------------------------------
// 1. Separation of Concerns: แยก business logic ออกจาก UI
//    - Component → จัดการ UI (แสดงผล, รับ input)
//    - Hook → จัดการ data (fetch, create, update, delete)
// 2. Reusable: ใช้ hook เดียวกันได้หลาย component
// 3. Testable: test logic ได้แยกจาก UI
// 4. Clean Code: Component สั้น อ่านง่าย
//
// Pattern นี้เรียกว่า "Custom Hook Pattern" เป็น best practice ของ React
// =============================================================================

"use client"; // บอก Next.js ว่านี่คือ Client Component (ใช้ React hooks ได้)

import { useState, useCallback } from "react";

// ----- Type Definitions -----

// Type ตรงกับ Prisma model (ข้อมูลที่ได้จาก API)
export interface Post {
  id: string;
  title: string;
  content: string | null;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

// Type สำหรับส่งข้อมูลไป API
export interface PostFormData {
  title: string;
  content?: string | null;
  published?: boolean;
}

// Type สำหรับ pagination metadata
interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// Type สำหรับ API Response (ตรงกับ api-response.ts)
interface ApiResponse<T> {
  success: boolean;
  data: T;
  meta?: PaginationMeta;
  error?: {
    message: string;
    details?: { field: string; message: string }[];
  };
}

// ----- Custom Hook -----

export function usePostsCRUD() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ===== Helper: เรียก API =====
  // useCallback ป้องกันการสร้าง function ใหม่ทุกครั้งที่ re-render
  // → ลด unnecessary re-renders ของ child components
  const apiCall = useCallback(
    async <T>(url: string, options?: RequestInit): Promise<ApiResponse<T>> => {
      const res = await fetch(url, {
        headers: { "Content-Type": "application/json" },
        ...options,
      });
      return res.json();
    },
    []
  );

  // ===== READ: ดึงรายการ Posts (พร้อม pagination) =====
  const fetchPosts = useCallback(
    async (page = 1, limit = 10) => {
      setLoading(true);
      setError(null);
      try {
        const result = await apiCall<Post[]>(
          `/api/posts?page=${page}&limit=${limit}`
        );
        if (result.success) {
          setPosts(result.data);
          setMeta(result.meta ?? null);
        } else {
          setError(result.error?.message ?? "เกิดข้อผิดพลาด");
        }
      } catch {
        setError("ไม่สามารถเชื่อมต่อ API ได้");
      } finally {
        setLoading(false);
      }
    },
    [apiCall]
  );

  // ===== CREATE: สร้าง Post ใหม่ =====
  const createPost = useCallback(
    async (data: PostFormData): Promise<boolean> => {
      setLoading(true);
      setError(null);
      try {
        const result = await apiCall<Post>("/api/posts", {
          method: "POST",
          body: JSON.stringify(data),
        });
        if (result.success) {
          // เพิ่ม post ใหม่ที่หัวรายการ (ล่าสุดอยู่บน)
          setPosts((prev) => [result.data, ...prev]);
          return true;
        } else {
          setError(result.error?.message ?? "สร้าง Post ไม่สำเร็จ");
          return false;
        }
      } catch {
        setError("ไม่สามารถเชื่อมต่อ API ได้");
        return false;
      } finally {
        setLoading(false);
      }
    },
    [apiCall]
  );

  // ===== UPDATE: อัปเดต Post =====
  const updatePost = useCallback(
    async (id: string, data: Partial<PostFormData>): Promise<boolean> => {
      setLoading(true);
      setError(null);
      try {
        const result = await apiCall<Post>(`/api/posts/${id}`, {
          method: "PUT",
          body: JSON.stringify(data),
        });
        if (result.success) {
          // อัปเดตเฉพาะ post ที่แก้ไข (ไม่ต้อง fetch ใหม่ทั้งหมด)
          setPosts((prev) =>
            prev.map((p) => (p.id === id ? result.data : p))
          );
          return true;
        } else {
          setError(result.error?.message ?? "อัปเดต Post ไม่สำเร็จ");
          return false;
        }
      } catch {
        setError("ไม่สามารถเชื่อมต่อ API ได้");
        return false;
      } finally {
        setLoading(false);
      }
    },
    [apiCall]
  );

  // ===== DELETE: ลบ Post =====
  const deletePost = useCallback(
    async (id: string): Promise<boolean> => {
      setLoading(true);
      setError(null);
      try {
        const result = await apiCall<{ message: string }>(`/api/posts/${id}`, {
          method: "DELETE",
        });
        if (result.success) {
          // ลบ post ออกจาก state (ไม่ต้อง fetch ใหม่)
          setPosts((prev) => prev.filter((p) => p.id !== id));
          return true;
        } else {
          setError(result.error?.message ?? "ลบ Post ไม่สำเร็จ");
          return false;
        }
      } catch {
        setError("ไม่สามารถเชื่อมต่อ API ได้");
        return false;
      } finally {
        setLoading(false);
      }
    },
    [apiCall]
  );

  // ส่งคืน state และ functions ให้ component ใช้
  return {
    // State
    posts,
    meta,
    loading,
    error,
    // Actions
    fetchPosts,
    createPost,
    updatePost,
    deletePost,
    setError, // ให้ component clear error ได้
  };
}
