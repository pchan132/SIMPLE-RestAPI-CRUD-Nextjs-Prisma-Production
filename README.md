# CRUD Posts — Next.js + Prisma + PostgreSQL

ตัวอย่าง Production-Ready CRUD REST API สำหรับใช้เป็น base โปรเจคอื่นๆ

**Tech Stack:** Next.js 16 (App Router) · React 19 · Prisma 7 · PostgreSQL (Supabase) · Zod · Tailwind CSS 4

---

## สารบัญ

- [โครงสร้างไฟล์](#โครงสร้างไฟล์)
- [สถาปัตยกรรม (ทำไมออกแบบแบบนี้)](#สถาปัตยกรรม)
- [วิธีเริ่มใช้งาน](#วิธีเริ่มใช้งาน)
- [API Reference](#api-reference)
- [นำไปใช้กับโปรเจคอื่น](#นำไปใช้กับโปรเจคอื่น)

---

## โครงสร้างไฟล์

```
📁 prisma/
  └── schema.prisma              ← กำหนดโครงสร้าง DB (Post model + index)

📁 lib/                          ← Shared utilities (ใช้ร่วมกันทั้งโปรเจค)
  ├── prisma.ts                  ← Prisma Client Singleton (เชื่อมต่อ DB)
  ├── api-response.ts            ← Helper สร้าง Response รูปแบบมาตรฐาน
  └── validations/
      └── post.ts                ← Zod schemas สำหรับ validate ข้อมูล

📁 app/api/posts/                ← REST API endpoints
  ├── route.ts                   ← GET (list + pagination) / POST (create)
  └── [id]/
      └── route.ts               ← GET (read) / PUT (update) / DELETE

📁 hooks/
  └── use-posts-crud.ts          ← Custom Hook จัดการ CRUD + state

📁 components/
  ├── post-form.tsx              ← ฟอร์มสร้าง/แก้ไข Post (reusable)
  └── post-card.tsx              ← Card แสดง Post แต่ละตัว

📄 app/page.tsx                  ← หน้าหลัก (รวม components ทั้งหมด)
📄 .env                          ← เก็บ DATABASE_URL (ห้าม push Git)
```

### หลักการตั้งชื่อโฟลเดอร์

| โฟลเดอร์ | หน้าที่ | ทำไมต้องแยก |
|-----------|---------|-------------|
| `lib/` | utility functions, DB client | โค้ดที่ใช้ร่วมกันทั้ง server + client |
| `lib/validations/` | Zod schemas | แยก validation rules ออกจาก API routes ให้ reuse ได้ |
| `app/api/` | REST API endpoints | Next.js convention สำหรับ Route Handlers |
| `hooks/` | React custom hooks | แยก business logic ออกจาก UI components |
| `components/` | React UI components | แยก UI ย่อยเป็น component เล็กๆ ที่ reuse ได้ |

---

## สถาปัตยกรรม

### ภาพรวม: Request Flow (ข้อมูลไหลอย่างไร)

```
Client (Browser)
    │
    ├── 1. User คลิกปุ่ม "สร้าง Post"
    │
    ▼
Custom Hook (use-posts-crud.ts)
    │
    ├── 2. เรียก fetch("/api/posts", { method: "POST", body: {...} })
    │
    ▼
API Route (app/api/posts/route.ts)
    │
    ├── 3. Validate ข้อมูลด้วย Zod
    ├── 4. ถ้าไม่ผ่าน → ส่ง 422 + error details กลับ
    │
    ▼
Prisma Client (lib/prisma.ts)
    │
    ├── 5. prisma.post.create({ data }) → INSERT INTO posts ...
    │
    ▼
PostgreSQL / Supabase
    │
    ├── 6. บันทึกข้อมูล → return row
    │
    ▼
API Route → ส่ง JSON response กลับ (รูปแบบมาตรฐาน)
    │
    ▼
Custom Hook → อัปเดต React state
    │
    ▼
Component → re-render แสดงผลใหม่
```

### ทำไมออกแบบแบบนี้?

#### 1. Prisma Client Singleton (`lib/prisma.ts`)

```
ปัญหา: Next.js dev mode hot-reload → สร้าง DB connection ใหม่ทุกครั้ง → connection pool เต็ม
วิธีแก้: เก็บ instance ไว้ใน globalThis → ใช้ซ้ำได้ ไม่สร้างใหม่
```

- **Development:** ใช้ instance เดิม ไม่ว่าจะ hot-reload กี่ครั้ง
- **Production:** สร้างครั้งเดียว ใช้ตลอดอายุ process
- ใส่ log level ต่างกันตาม environment (dev แสดง query, production แสดงเฉพาะ error)

#### 2. Zod Validation (`lib/validations/post.ts`)

```
หลักการ: "Never trust user input" (OWASP Top 10)
ข้อมูลจาก client ต้องตรวจสอบทุกครั้งก่อนเข้า DB
```

- **Runtime validation:** TypeScript ตรวจแค่ตอน compile, Zod ตรวจจริงตอน runtime
- **Type inference:** `z.infer<typeof schema>` ได้ TypeScript type ที่ sync กับ validation เสมอ
- **Readable errors:** ส่ง error message ที่ละเอียด (field + message) → frontend แสดง error ใต้ input ได้
- **แยก schema ออกจาก route:** reuse ได้ทั้ง server + client side

#### 3. Standardized API Response (`lib/api-response.ts`)

```
สำเร็จ: { success: true,  data: ..., meta?: { page, limit, total, totalPages } }
ผิดพลาด: { success: false, error: { message: "...", details?: [...] } }
```

- **Consistency:** ทุก endpoint ส่ง response format เดียวกัน → client จัดการง่าย
- **Security:** production ซ่อน error details (ป้องกัน Information Disclosure)
- **Pagination meta:** ส่งข้อมูลหน้า/จำนวนทั้งหมด → client ทำ pagination ได้

#### 4. RESTful API Routes (`app/api/posts/`)

```
GET    /api/posts         → list (+ pagination + filter)
POST   /api/posts         → create
GET    /api/posts/:id     → read one
PUT    /api/posts/:id     → update
DELETE /api/posts/:id     → delete
```

- แยก **collection** (`/posts`) กับ **item** (`/posts/[id]`) ตาม REST convention
- ใช้ HTTP method ที่ถูกต้อง (POST=สร้าง, PUT=แก้ไข, DELETE=ลบ)
- Status code ที่ถูกต้อง (201=Created, 404=Not Found, 422=Validation Error)

#### 5. Custom Hook Pattern (`hooks/use-posts-crud.ts`)

```
Component → จัดการ UI (แสดงผล, รับ input)
Hook      → จัดการ data (fetch, state, error)
```

- **Separation of Concerns:** แยก logic ออกจาก UI → โค้ดสั้น อ่านง่าย
- **Reusable:** ใช้ hook เดียวกันได้หลาย component
- **Optimistic update:** อัปเดต state ทันทีหลัง API สำเร็จ ไม่ต้อง refetch ทั้งหมด

#### 6. Component Composition (`components/`)

- `PostForm` → ใช้ได้ทั้ง create/edit mode (ส่ง `initialData` เปลี่ยน mode)
- `PostCard` → แสดง Post + ปุ่มจัดการ แยกออกมาเพื่อ re-render เฉพาะ card ที่เปลี่ยน

---

## วิธีเริ่มใช้งาน

### ขั้นตอนที่ 1: ตั้งค่า Database

แก้ไขไฟล์ `.env` — ใส่ connection string ของ database:

**สำหรับ Supabase (แนะนำสำหรับมือใหม่):**

1. สมัครที่ [supabase.com](https://supabase.com) → สร้าง Project ใหม่
2. ไปที่ **Project Settings → Database → Connection String → URI**
3. คัดลอก URI มาใส่:

```env
DATABASE_URL="postgresql://postgres.[project-ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres"
```

**สำหรับ Local PostgreSQL:**

```env
DATABASE_URL="postgresql://username:password@localhost:5432/reportcallcenter?schema=public"
```

### ขั้นตอนที่ 2: สร้างตาราง (Migration)

```bash
npx prisma migrate dev --name init
```

คำสั่งนี้จะ:
- สร้างตาราง `Post` ใน database
- สร้าง migration file ใน `prisma/migrations/` (เวอร์ชันของ DB)
- Generate Prisma Client ให้อัตโนมัติ

### ขั้นตอนที่ 3: รันโปรเจค

```bash
npm run dev
```

เปิด [http://localhost:3000](http://localhost:3000) — จะเห็นหน้า CRUD Posts Demo

### ขั้นตอนที่ 4: ทดสอบ API (ไม่จำเป็น — แต่ช่วยเข้าใจ)

ทดสอบด้วย curl, [Postman](https://www.postman.com/), หรือ extension VS Code อย่าง REST Client:

```bash
# สร้าง Post ใหม่
curl -X POST http://localhost:3000/api/posts \
  -H "Content-Type: application/json" \
  -d '{"title": "Hello World", "content": "เนื้อหาทดสอบ", "published": true}'

# ดึงรายการ (หน้าแรก, 10 รายการ)
curl http://localhost:3000/api/posts?page=1&limit=10

# ดึง Post ตัวเดียว
curl http://localhost:3000/api/posts/<id>

# แก้ไข Post
curl -X PUT http://localhost:3000/api/posts/<id> \
  -H "Content-Type: application/json" \
  -d '{"title": "Updated Title", "published": false}'

# ลบ Post
curl -X DELETE http://localhost:3000/api/posts/<id>
```

### ดู Database ผ่าน GUI (Prisma Studio)

```bash
npx prisma studio
```

เปิด [http://localhost:5555](http://localhost:5555) — จัดการข้อมูลใน DB ผ่าน web interface

---

## API Reference

### Response Format

ทุก endpoint ส่ง response รูปแบบเดียวกัน:

```jsonc
// สำเร็จ
{
  "success": true,
  "data": { ... },
  "meta": { "page": 1, "limit": 10, "total": 25, "totalPages": 3 }  // เฉพาะ list
}

// ผิดพลาด
{
  "success": false,
  "error": {
    "message": "ข้อมูลไม่ถูกต้อง",
    "details": [
      { "field": "title", "message": "หัวข้อต้องมีอย่างน้อย 1 ตัวอักษร" }
    ]
  }
}
```

### Endpoints

| Method | URL | Body | คำอธิบาย |
|--------|-----|------|----------|
| `GET` | `/api/posts?page=1&limit=10&published=true` | — | ดึงรายการ + pagination + filter |
| `POST` | `/api/posts` | `{ title, content?, published? }` | สร้าง Post ใหม่ |
| `GET` | `/api/posts/:id` | — | ดึง Post ตัวเดียว |
| `PUT` | `/api/posts/:id` | `{ title?, content?, published? }` | แก้ไข Post (partial update) |
| `DELETE` | `/api/posts/:id` | — | ลบ Post |

### HTTP Status Codes

| Code | ความหมาย | ใช้เมื่อ |
|------|----------|----------|
| `200` | OK | ดึงข้อมูล/แก้ไข/ลบ สำเร็จ |
| `201` | Created | สร้างข้อมูลใหม่สำเร็จ |
| `404` | Not Found | ไม่พบข้อมูลตาม ID |
| `422` | Unprocessable Entity | ข้อมูลไม่ผ่าน validation |
| `500` | Internal Server Error | error ภายในระบบ |

---

## นำไปใช้กับโปรเจคอื่น

### เพิ่ม Model ใหม่ (เช่น User, Product)

1. **เพิ่ม model ใน `prisma/schema.prisma`**
2. **รัน `npx prisma migrate dev --name add_user`**
3. **สร้าง validation** → `lib/validations/user.ts`
4. **สร้าง API routes** → `app/api/users/route.ts` + `app/api/users/[id]/route.ts`
5. **สร้าง hook** → `hooks/use-users-crud.ts`
6. **สร้าง components** → `components/user-form.tsx` + `components/user-card.tsx`

### Checklist สำหรับ Production

- [ ] ตั้งค่า `DATABASE_URL` ใน environment variables ของ hosting (ไม่ใช่ `.env`)
- [ ] เพิ่ม Authentication (เช่น NextAuth.js, Clerk)
- [ ] เพิ่ม Authorization (ตรวจสิทธิ์ก่อน update/delete)
- [ ] เพิ่ม Rate Limiting (ป้องกัน API ถูกเรียกมากเกินไป)
- [ ] เปลี่ยน Hard Delete เป็น Soft Delete (`deletedAt` field)
- [ ] เพิ่ม Logging / Monitoring (เช่น Sentry, Axiom)
- [ ] ตั้งค่า CORS ถ้า frontend อยู่คนละ domain
