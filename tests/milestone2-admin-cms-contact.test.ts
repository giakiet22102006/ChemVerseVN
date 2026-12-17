import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { SESSION_COOKIE_NAME } from "../src/lib/auth-shared";
import { signChemSessionToken } from "../src/lib/auth";
import { prisma } from "../src/lib/prisma";
import { buildContactReplyEmailHtml } from "../src/lib/mailer-templates";
import { GET as adminTopicsGet, POST as adminTopicsPost } from "../src/app/api/admin/topics/route";
import {
  GET as adminTopicByIdGet,
  PATCH as adminTopicByIdPatch,
  DELETE as adminTopicByIdDelete,
} from "../src/app/api/admin/topics/[id]/route";
import {
  GET as adminLessonsGet,
  POST as adminLessonsPost,
} from "../src/app/api/admin/lessons/route";
import {
  GET as adminLessonByIdGet,
  PATCH as adminLessonByIdPatch,
  DELETE as adminLessonByIdDelete,
} from "../src/app/api/admin/lessons/[id]/route";
import { POST as contactPost } from "../src/app/api/contact/route";
import { GET as adminContactsGet } from "../src/app/api/admin/contacts/route";
import {
  PATCH as adminContactByIdPatch,
  DELETE as adminContactByIdDelete,
} from "../src/app/api/admin/contacts/[id]/route";
import { POST as adminContactReplyPost } from "../src/app/api/admin/contacts/[id]/reply/route";

type MockUserRole = "STUDENT" | "TEACHER" | "ADMIN";

function makePrismaConflictError(target: string) {
  return Object.assign(new Error(`Unique constraint failed on ${target}`), {
    code: "P2002",
    meta: { target: [target] },
  });
}

async function makeAuthedRequest(
  url: string,
  options: {
    method?: string;
    body?: unknown;
    role?: MockUserRole;
    userId?: string;
  } = {}
): Promise<NextRequest> {
  const method = options.method || "GET";
  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers["content-type"] = "application/json";
  }

  if (options.role) {
    const userId = options.userId || `user-${options.role.toLowerCase()}`;
    const token = await signChemSessionToken({
      userId,
      email: `${options.role.toLowerCase()}@gmail.com`,
      fullName: `Test ${options.role}`,
      role: options.role,
      grade: 12,
      sessionId: `sess-${userId}`,
      deviceFingerprint: "test-fp",
    });
    headers.cookie = `${SESSION_COOKIE_NAME}=${token}`;
  }

  return new NextRequest(url, {
    method,
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
}

function stubAuthUsers() {
  (prisma.user as unknown as Record<string, unknown>).findUnique = async ({
    where,
  }: {
    where: { id: string };
  }) => {
    const id = where.id;
    let role: MockUserRole = "STUDENT";
    if (id.includes("admin")) role = "ADMIN";
    else if (id.includes("teacher")) role = "TEACHER";
    return {
      id,
      email: `${role.toLowerCase()}@gmail.com`,
      fullName: `Test ${role}`,
      role,
      grade: 12,
      textbookSeries: "KNTT",
      isEmailVerified: true,
      isLocked: false,
      activeSessionId: `sess-${id}`,
      activeDeviceFingerprint: "test-fp",
    };
  };
}

describe("Milestone 2 — Admin Curriculum CMS & Contact Inbox", () => {
  const prevJwtSecret = process.env.JWT_SECRET;
  const prevSmtpPass = process.env.SMTP_PASS;

  const origUserFindUnique = prisma.user.findUnique;
  const origTopicFindMany = prisma.topic.findMany;
  const origTopicFindUnique = prisma.topic.findUnique;
  const origTopicCreate = prisma.topic.create;
  const origTopicUpdate = prisma.topic.update;
  const origTopicDelete = prisma.topic.delete;
  const origLessonFindMany = prisma.lesson.findMany;
  const origLessonFindUnique = prisma.lesson.findUnique;
  const origLessonCreate = prisma.lesson.create;
  const origLessonUpdate = prisma.lesson.update;
  const origLessonDelete = prisma.lesson.delete;
  const origContactCreate = prisma.contactInquiry.create;
  const origContactFindMany = prisma.contactInquiry.findMany;
  const origContactFindUnique = prisma.contactInquiry.findUnique;
  const origContactCount = prisma.contactInquiry.count;
  const origContactUpdate = prisma.contactInquiry.update;
  const origContactDelete = prisma.contactInquiry.delete;
  const origSimEmailCreate = prisma.simulatedEmail.create;
  const origSimEmailFindMany = prisma.simulatedEmail.findMany;

  beforeEach(() => {
    process.env.JWT_SECRET =
      "milestone2-admin-cms-test-secret-0123456789abcdef0123456789abcdef";
    process.env.SMTP_PASS = "";
    stubAuthUsers();
  });

  afterEach(() => {
    const env = process.env as Record<string, string | undefined>;
    if (prevJwtSecret === undefined) delete env.JWT_SECRET;
    else env.JWT_SECRET = prevJwtSecret;
    if (prevSmtpPass === undefined) delete env.SMTP_PASS;
    else env.SMTP_PASS = prevSmtpPass;

    (prisma.user as unknown as Record<string, unknown>).findUnique = origUserFindUnique;
    (prisma.topic as unknown as Record<string, unknown>).findMany = origTopicFindMany;
    (prisma.topic as unknown as Record<string, unknown>).findUnique = origTopicFindUnique;
    (prisma.topic as unknown as Record<string, unknown>).create = origTopicCreate;
    (prisma.topic as unknown as Record<string, unknown>).update = origTopicUpdate;
    (prisma.topic as unknown as Record<string, unknown>).delete = origTopicDelete;
    (prisma.lesson as unknown as Record<string, unknown>).findMany = origLessonFindMany;
    (prisma.lesson as unknown as Record<string, unknown>).findUnique = origLessonFindUnique;
    (prisma.lesson as unknown as Record<string, unknown>).create = origLessonCreate;
    (prisma.lesson as unknown as Record<string, unknown>).update = origLessonUpdate;
    (prisma.lesson as unknown as Record<string, unknown>).delete = origLessonDelete;
    (prisma.contactInquiry as unknown as Record<string, unknown>).create = origContactCreate;
    (prisma.contactInquiry as unknown as Record<string, unknown>).findMany = origContactFindMany;
    (prisma.contactInquiry as unknown as Record<string, unknown>).findUnique = origContactFindUnique;
    (prisma.contactInquiry as unknown as Record<string, unknown>).count = origContactCount;
    (prisma.contactInquiry as unknown as Record<string, unknown>).update = origContactUpdate;
    (prisma.contactInquiry as unknown as Record<string, unknown>).delete = origContactDelete;
    (prisma.simulatedEmail as unknown as Record<string, unknown>).create = origSimEmailCreate;
    (prisma.simulatedEmail as unknown as Record<string, unknown>).findMany = origSimEmailFindMany;
  });

  describe("1. ADMIN RBAC Enforcement (401/403)", () => {
    it("returns 401 when unauthenticated across all admin curriculum and contact routes", async () => {
      const checks = await Promise.all([
        adminTopicsGet(await makeAuthedRequest("http://localhost:3000/api/admin/topics")),
        adminTopicsPost(
          await makeAuthedRequest("http://localhost:3000/api/admin/topics", {
            method: "POST",
            body: {},
          })
        ),
        adminTopicByIdGet(
          await makeAuthedRequest("http://localhost:3000/api/admin/topics/t1"),
          { params: Promise.resolve({ id: "t1" }) }
        ),
        adminLessonsGet(await makeAuthedRequest("http://localhost:3000/api/admin/lessons")),
        adminLessonByIdDelete(
          await makeAuthedRequest("http://localhost:3000/api/admin/lessons/l1", {
            method: "DELETE",
          }),
          { params: Promise.resolve({ id: "l1" }) }
        ),
        adminContactsGet(await makeAuthedRequest("http://localhost:3000/api/admin/contacts")),
        adminContactByIdPatch(
          await makeAuthedRequest("http://localhost:3000/api/admin/contacts/c1", {
            method: "PATCH",
            body: { status: "RESOLVED" },
          }),
          { params: Promise.resolve({ id: "c1" }) }
        ),
        adminContactReplyPost(
          await makeAuthedRequest("http://localhost:3000/api/admin/contacts/c1/reply", {
            method: "POST",
            body: { replyMessage: "Xin chào bạn" },
          }),
          { params: Promise.resolve({ id: "c1" }) }
        ),
      ]);

      for (const res of checks) {
        assert.equal(res.status, 401);
      }
    });

    it("returns 403 for STUDENT and TEACHER on Admin CMS & Contact APIs", async () => {
      for (const role of ["STUDENT", "TEACHER"] as const) {
        const resTopics = await adminTopicsPost(
          await makeAuthedRequest("http://localhost:3000/api/admin/topics", {
            method: "POST",
            role,
            body: {},
          })
        );
        assert.equal(resTopics.status, 403);

        const resLessons = await adminLessonsPost(
          await makeAuthedRequest("http://localhost:3000/api/admin/lessons", {
            method: "POST",
            role,
            body: {},
          })
        );
        assert.equal(resLessons.status, 403);

        const resContacts = await adminContactsGet(
          await makeAuthedRequest("http://localhost:3000/api/admin/contacts", { role })
        );
        assert.equal(resContacts.status, 403);

        const resReply = await adminContactReplyPost(
          await makeAuthedRequest("http://localhost:3000/api/admin/contacts/c1/reply", {
            method: "POST",
            role,
            body: { replyMessage: "Phản hồi thử nghiệm" },
          }),
          { params: Promise.resolve({ id: "c1" }) }
        );
        assert.equal(resReply.status, 403);
      }
    });
  });

  describe("2. Admin Topics CRUD & Validation", () => {
    it("validates grade, textbookSeries, and iupacTermsJson on POST /api/admin/topics", async () => {
      const base = {
        code: "chem12-ester",
        title: "Ester - Lipid",
        grade: 12,
        textbookSeries: "KNTT",
        elementSymbol: "Es",
        atomicNumber: 12,
        atomicMass: "88.11 u",
        colorAccent: "#00F5D4",
        description: "Chuyên đề trọng tâm Hóa học 12.",
        iupacTermsJson: JSON.stringify([{ symbol: "-COO-", oldName: "Este", iupacName: "Ester" }]),
        orderIndex: 1,
      };

      const badGrade = await adminTopicsPost(
        await makeAuthedRequest("http://localhost:3000/api/admin/topics", {
          method: "POST",
          role: "ADMIN",
          body: { ...base, grade: 9 },
        })
      );
      assert.equal(badGrade.status, 400);

      const badSeries = await adminTopicsPost(
        await makeAuthedRequest("http://localhost:3000/api/admin/topics", {
          method: "POST",
          role: "ADMIN",
          body: { ...base, textbookSeries: "UNKNOWN" },
        })
      );
      assert.equal(badSeries.status, 400);

      const badJson = await adminTopicsPost(
        await makeAuthedRequest("http://localhost:3000/api/admin/topics", {
          method: "POST",
          role: "ADMIN",
          body: { ...base, iupacTermsJson: "{not-valid-json" },
        })
      );
      assert.equal(badJson.status, 400);

      let capturedCode = "";
      (prisma.topic as unknown as Record<string, unknown>).create = async ({
        data,
      }: {
        data: Record<string, unknown>;
      }) => {
        capturedCode = String(data.code);
        return {
          id: "topic-1",
          ...data,
          lessons: [],
          _count: { lessons: 0, questions: 0 },
        };
      };

      const okRes = await adminTopicsPost(
        await makeAuthedRequest("http://localhost:3000/api/admin/topics", {
          method: "POST",
          role: "ADMIN",
          body: { ...base, code: "  chem12-ester  " },
        })
      );
      assert.equal(okRes.status, 201);
      assert.equal(capturedCode, "CHEM12-ESTER");
    });

    it("maps Prisma P2002 to 409 Conflict on duplicate topic code", async () => {
      (prisma.topic as unknown as Record<string, unknown>).create = async () => {
        throw makePrismaConflictError("code");
      };

      const res = await adminTopicsPost(
        await makeAuthedRequest("http://localhost:3000/api/admin/topics", {
          method: "POST",
          role: "ADMIN",
          body: {
            code: "CHEM12-CH1-ESTER",
            title: "Ester - Lipid",
            grade: 12,
            textbookSeries: "KNTT",
            elementSymbol: "Es",
            atomicNumber: 12,
            atomicMass: "88.11 u",
            colorAccent: "#00F5D4",
            description: "Chuyên đề trùng mã.",
            iupacTermsJson: "[]",
          },
        })
      );
      assert.equal(res.status, 409);
    });

    it("supports GET (_count.lessons & questions), PATCH, DELETE and 404 on /api/admin/topics/[id]", async () => {
      (prisma.topic as unknown as Record<string, unknown>).findUnique = async () => null;
      const notFoundRes = await adminTopicByIdGet(
        await makeAuthedRequest("http://localhost:3000/api/admin/topics/missing", {
          role: "ADMIN",
        }),
        { params: Promise.resolve({ id: "missing" }) }
      );
      assert.equal(notFoundRes.status, 404);

      (prisma.topic as unknown as Record<string, unknown>).findUnique = async () => ({
        id: "t1",
        code: "CHEM12-CH1-ESTER",
        title: "Ester - Lipid",
        lessons: [],
        _count: { lessons: 3, questions: 14 },
      });
      const getRes = await adminTopicByIdGet(
        await makeAuthedRequest("http://localhost:3000/api/admin/topics/t1", { role: "ADMIN" }),
        { params: Promise.resolve({ id: "t1" }) }
      );
      assert.equal(getRes.status, 200);
      const getJson = await getRes.json();
      assert.equal(getJson.topic._count.lessons, 3);
      assert.equal(getJson.topic._count.questions, 14);

      (prisma.topic as unknown as Record<string, unknown>).update = async () => {
        throw makePrismaConflictError("code");
      };
      const patchConflict = await adminTopicByIdPatch(
        await makeAuthedRequest("http://localhost:3000/api/admin/topics/t1", {
          method: "PATCH",
          role: "ADMIN",
          body: { code: "CHEM10-CH1-ATOM" },
        }),
        { params: Promise.resolve({ id: "t1" }) }
      );
      assert.equal(patchConflict.status, 409);

      let deletedId = "";
      (prisma.topic as unknown as Record<string, unknown>).delete = async ({
        where,
      }: {
        where: { id: string };
      }) => {
        deletedId = where.id;
        return { id: where.id };
      };
      const delRes = await adminTopicByIdDelete(
        await makeAuthedRequest("http://localhost:3000/api/admin/topics/t1", {
          method: "DELETE",
          role: "ADMIN",
        }),
        { params: Promise.resolve({ id: "t1" }) }
      );
      assert.equal(delRes.status, 200);
      assert.equal(deletedId, "t1");
    });
  });

  describe("3. Admin Lessons CRUD, Slug Normalization & JSON Validation", () => {
    it("auto-generates ASCII kebab-case slug, validates JSON fields, and maps P2002 -> 409", async () => {
      (prisma.topic as unknown as Record<string, unknown>).findUnique = async ({
        where,
      }: {
        where: { id: string };
      }) => (where.id === "topic-12" ? { id: "topic-12" } : null);

      const missingTopicRes = await adminLessonsPost(
        await makeAuthedRequest("http://localhost:3000/api/admin/lessons", {
          method: "POST",
          role: "ADMIN",
          body: {
            topicId: "non-existent",
            title: "Bài 1: Ester",
            contentMarkdown: "Nội dung bài học",
          },
        })
      );
      assert.equal(missingTopicRes.status, 404);

      const badJsonRes = await adminLessonsPost(
        await makeAuthedRequest("http://localhost:3000/api/admin/lessons", {
          method: "POST",
          role: "ADMIN",
          body: {
            topicId: "topic-12",
            title: "Bài 1: Ester",
            contentMarkdown: "Nội dung bài học",
            keyEquationsJson: "not-json",
          },
        })
      );
      assert.equal(badJsonRes.status, 400);

      let capturedSlug = "";
      (prisma.lesson as unknown as Record<string, unknown>).create = async ({
        data,
      }: {
        data: Record<string, unknown>;
      }) => {
        capturedSlug = String(data.slug);
        return { id: "lesson-1", ...data };
      };

      const okRes = await adminLessonsPost(
        await makeAuthedRequest("http://localhost:3000/api/admin/lessons", {
          method: "POST",
          role: "ADMIN",
          body: {
            topicId: "topic-12",
            title: "Bài 1: Định luật Bảo toàn & Phản ứng Ester hóa",
            summary: "Tổng quan kiến thức",
            contentMarkdown: "### 1. Lý thuyết\n$\\ce{CH3COOH + C2H5OH <=> CH3COOC2H5 + H2O}$",
            keyEquationsJson: JSON.stringify(["\\ce{CH3COOH + C2H5OH <=> CH3COOC2H5 + H2O}"]),
            iupacGlossaryJson: JSON.stringify([{ old: "Este", iupac: "Ester" }]),
            conservationTipsJson: JSON.stringify(["Bảo toàn khối lượng"]),
          },
        })
      );
      assert.equal(okRes.status, 201);
      assert.equal(capturedSlug, "bai-1-dinh-luat-bao-toan-phan-ung-ester-hoa");

      (prisma.lesson as unknown as Record<string, unknown>).create = async () => {
        throw makePrismaConflictError("slug");
      };
      const conflictRes = await adminLessonsPost(
        await makeAuthedRequest("http://localhost:3000/api/admin/lessons", {
          method: "POST",
          role: "ADMIN",
          body: {
            topicId: "topic-12",
            title: "Bài trùng slug",
            slug: capturedSlug,
            contentMarkdown: "Nội dung trùng",
          },
        })
      );
      assert.equal(conflictRes.status, 409);
    });

    it("filters GET /api/admin/lessons by topicId and handles GET/PATCH/DELETE /api/admin/lessons/[id]", async () => {
      let capturedWhere: unknown = null;
      (prisma.lesson as unknown as Record<string, unknown>).findMany = async (args: {
        where?: unknown;
      }) => {
        capturedWhere = args.where;
        return [{ id: "l1", topicId: "topic-12", title: "Bài 1", slug: "bai-1" }];
      };

      const listRes = await adminLessonsGet(
        await makeAuthedRequest("http://localhost:3000/api/admin/lessons?topicId=topic-12", {
          role: "ADMIN",
        })
      );
      assert.equal(listRes.status, 200);
      assert.deepEqual(capturedWhere, { topicId: "topic-12" });

      (prisma.lesson as unknown as Record<string, unknown>).findUnique = async () => null;
      const missingRes = await adminLessonByIdGet(
        await makeAuthedRequest("http://localhost:3000/api/admin/lessons/nope", { role: "ADMIN" }),
        { params: Promise.resolve({ id: "nope" }) }
      );
      assert.equal(missingRes.status, 404);

      (prisma.lesson as unknown as Record<string, unknown>).findUnique = async () => ({
        id: "l1",
        title: "Bài 1",
        slug: "bai-1",
      });
      (prisma.lesson as unknown as Record<string, unknown>).update = async ({
        data,
      }: {
        data: Record<string, unknown>;
      }) => ({ id: "l1", ...data });
      const patchRes = await adminLessonByIdPatch(
        await makeAuthedRequest("http://localhost:3000/api/admin/lessons/l1", {
          method: "PATCH",
          role: "ADMIN",
          body: { title: "Bài 1 (Cập nhật)", slug: "Bài 1 Mới!" },
        }),
        { params: Promise.resolve({ id: "l1" }) }
      );
      assert.equal(patchRes.status, 200);
      const patchJson = await patchRes.json();
      assert.equal(patchJson.lesson.slug, "bai-1-moi");

      (prisma.lesson as unknown as Record<string, unknown>).delete = async () => ({ id: "l1" });
      const delRes = await adminLessonByIdDelete(
        await makeAuthedRequest("http://localhost:3000/api/admin/lessons/l1", {
          method: "DELETE",
          role: "ADMIN",
        }),
        { params: Promise.resolve({ id: "l1" }) }
      );
      assert.equal(delRes.status, 200);
    });
  });

  describe("4. Contact Storage & Admin Contact Inbox Workflow", () => {
    it("persists POST /api/contact into ContactInquiry (not SimulatedEmail) and returns 200 even without SMTP", async () => {
      let simulatedCreateCalled = false;
      const savedInquiries: Array<Record<string, unknown>> = [];

      (prisma.simulatedEmail as unknown as Record<string, unknown>).create = async () => {
        simulatedCreateCalled = true;
        return { id: "sim-1" };
      };
      (prisma.contactInquiry as unknown as Record<string, unknown>).create = async ({
        data,
      }: {
        data: Record<string, unknown>;
      }) => {
        savedInquiries.push(data);
        return { id: "inq-001", ...data };
      };

      const res = await contactPost(
        new NextRequest("http://localhost:3000/api/contact", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            fullName: "Nguyễn Văn An",
            email: "An.Student@Gmail.com",
            subject: "Hỏi về tài khoản lớp 12",
            message: "Em muốn nhờ thầy cô hỗ trợ kích hoạt tài khoản lớp 12A1 ạ.",
          }),
        })
      );

      assert.equal(res.status, 200);
      const json = await res.json();
      assert.equal(json.ok, true);
      assert.equal(json.id, "inq-001");
      assert.equal(simulatedCreateCalled, false);
      assert.equal(savedInquiries.length, 1);
      assert.equal(savedInquiries[0].email, "an.student@gmail.com");
      assert.equal(savedInquiries[0].status, "NEW");
    });

    it("lists inquiries with status counts & legacySimulatedInquiries on GET /api/admin/contacts", async () => {
      (prisma.contactInquiry as unknown as Record<string, unknown>).findMany = async () => [
        {
          id: "inq-1",
          fullName: "Nguyễn Văn An",
          email: "an@gmail.com",
          subject: "Hỏi bài Ester",
          message: "Nội dung hỏi bài chi tiết.",
          status: "NEW",
          repliedBy: null,
          createdAt: new Date().toISOString(),
        },
      ];
      (prisma.contactInquiry as unknown as Record<string, unknown>).count = async ({
        where,
      }: {
        where?: { status?: string };
      }) => {
        if (where?.status === "NEW") return 4;
        if (where?.status === "IN_PROGRESS") return 2;
        if (where?.status === "RESOLVED") return 6;
        return 4;
      };
      (prisma.simulatedEmail as unknown as Record<string, unknown>).findMany = async () => [
        {
          id: "legacy-1",
          toEmail: "support@chemverse.vn",
          subject: "[Liên hệ] Câu hỏi cũ",
          category: "CONTACT_INQUIRY",
          htmlContent: "<p>Old</p>",
          createdAt: new Date().toISOString(),
        },
      ];

      const res = await adminContactsGet(
        await makeAuthedRequest("http://localhost:3000/api/admin/contacts?status=NEW&page=1&limit=20", {
          role: "ADMIN",
        })
      );
      assert.equal(res.status, 200);
      const json = await res.json();
      assert.equal(json.ok, true);
      assert.equal(json.inquiries.length, 1);
      assert.deepEqual(json.counts, { all: 12, new: 4, inProgress: 2, resolved: 6 });
      assert.equal(json.legacySimulatedInquiries.length, 1);
    });

    it("updates status/adminNote via PATCH and replies via POST /reply marking RESOLVED", async () => {
      (prisma.contactInquiry as unknown as Record<string, unknown>).findUnique = async ({
        where,
      }: {
        where: { id: string };
      }) =>
        where.id === "inq-1"
          ? {
              id: "inq-1",
              fullName: "Trần Minh",
              email: "minh@gmail.com",
              subject: "Lỗi đăng nhập",
              message: "Em không nhận được mã OTP khi đăng ký tài khoản mới.",
              status: "NEW",
            }
          : null;

      let patchData: Record<string, unknown> | null = null;
      (prisma.contactInquiry as unknown as Record<string, unknown>).update = async ({
        data,
      }: {
        data: Record<string, unknown>;
      }) => {
        patchData = data;
        return {
          id: "inq-1",
          fullName: "Trần Minh",
          email: "minh@gmail.com",
          subject: "Lỗi đăng nhập",
          message: "Em không nhận được mã OTP khi đăng ký tài khoản mới.",
          ...data,
          repliedBy: {
            id: "user-admin",
            fullName: "Test ADMIN",
            email: "admin@gmail.com",
          },
        };
      };

      const patchRes = await adminContactByIdPatch(
        await makeAuthedRequest("http://localhost:3000/api/admin/contacts/inq-1", {
          method: "PATCH",
          role: "ADMIN",
          body: { status: "IN_PROGRESS", adminNote: "Đang kiểm tra log SMTP" },
        }),
        { params: Promise.resolve({ id: "inq-1" }) }
      );
      assert.equal(patchRes.status, 200);
      assert.deepEqual(patchData, {
        status: "IN_PROGRESS",
        adminNote: "Đang kiểm tra log SMTP",
      });

      const shortReplyRes = await adminContactReplyPost(
        await makeAuthedRequest("http://localhost:3000/api/admin/contacts/inq-1/reply", {
          method: "POST",
          role: "ADMIN",
          body: { replyMessage: "Ok" },
        }),
        { params: Promise.resolve({ id: "inq-1" }) }
      );
      assert.equal(shortReplyRes.status, 400);

      const replyRes = await adminContactReplyPost(
        await makeAuthedRequest("http://localhost:3000/api/admin/contacts/inq-1/reply", {
          method: "POST",
          role: "ADMIN",
          body: {
            replyMessage:
              "Chào em, hệ thống đã kiểm tra và gửi lại mã OTP mới qua Gmail của em rồi nhé.",
          },
        }),
        { params: Promise.resolve({ id: "inq-1" }) }
      );
      assert.equal(replyRes.status, 200);
      const replyJson = await replyRes.json();
      assert.equal(replyJson.ok, true);
      assert.equal(typeof replyJson.smtpDelivered, "boolean");
      assert.equal(replyJson.inquiry.status, "RESOLVED");
      assert.equal(replyJson.inquiry.repliedById, "user-admin");
      assert.ok(replyJson.inquiry.repliedAt);

      const replyHtml = buildContactReplyEmailHtml({
        fullName: "Trần Minh",
        subject: "Lỗi đăng nhập",
        originalMessage: "Em không nhận được mã OTP.",
        replyMessage: "Đã xử lý thành công.",
        adminName: "Test ADMIN",
        repliedAt: "17/12/2026 12:00",
      });
      assert.ok(replyHtml.includes("Re: Lỗi đăng nhập"));
      assert.ok(replyHtml.includes("Đã xử lý thành công."));

      (prisma.contactInquiry as unknown as Record<string, unknown>).delete = async () => ({
        id: "inq-1",
      });
      const deleteRes = await adminContactByIdDelete(
        await makeAuthedRequest("http://localhost:3000/api/admin/contacts/inq-1", {
          method: "DELETE",
          role: "ADMIN",
        }),
        { params: Promise.resolve({ id: "inq-1" }) }
      );
      assert.equal(deleteRes.status, 200);
    });
  });

  describe("5. Navigation, Teacher Cleanup & File Guardrails", () => {
    it("wires Admin Portal navigation, TopicsGridSection CTA, and removes inline edit from teacher/lessons", () => {
      const root = process.cwd();
      const layoutSrc = fs.readFileSync(
        path.join(root, "src/app/admin-portal/layout.tsx"),
        "utf8"
      );
      assert.ok(layoutSrc.includes("/admin-portal/curriculum"));
      assert.ok(layoutSrc.includes("/admin-portal/contacts"));

      const topicsGridSrc = fs.readFileSync(
        path.join(root, "src/app/admin-portal/exams/_components/TopicsGridSection.tsx"),
        "utf8"
      );
      assert.ok(topicsGridSrc.includes("/admin-portal/curriculum"));
      assert.ok(topicsGridSrc.includes("CMS"));

      const teacherLessonsSrc = fs.readFileSync(
        path.join(root, "src/app/teacher/lessons/page.tsx"),
        "utf8"
      );
      assert.equal(teacherLessonsSrc.includes("updateLessonAction"), false);
      assert.ok(teacherLessonsSrc.includes("/admin-portal/curriculum"));
      assert.ok(teacherLessonsSrc.includes("Mở Admin Curriculum CMS"));
    });
  });
});
