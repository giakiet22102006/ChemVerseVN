import { expect, test } from "@playwright/test";
import {
  cleanupContactsByQuery,
  createAuthedApiClient,
  deleteLessonAsAdmin,
  loginViaUi,
  SEED_ACCOUNTS,
} from "./helpers/auth";

test.describe("Admin Curriculum CMS & Public Contact Inbox Workflow", () => {
  test("Admin creates a draft lesson with \\ce{H2SO4}, verifies KaTeX live preview, edits title, and deletes it", async ({
    page,
    baseURL,
  }) => {
    const resolvedBaseURL = baseURL || "http://127.0.0.1:3000";
    const runId = Date.now();
    const draftTitle = `E2E Draft Sulfuric Acid ${runId}`;
    const updatedTitle = `${draftTitle} (Updated)`;
    let createdLessonId: string | null = null;
    let deletedViaUi = false;

    try {
      await loginViaUi(
        page,
        SEED_ACCOUNTS.admin.email,
        SEED_ACCOUNTS.admin.password,
        /\/admin-portal\/dashboard/
      );

      await page.goto("/admin-portal/curriculum", {
        waitUntil: "domcontentloaded",
      });
      await expect(
        page.getByRole("heading", {
          name: /Quản trị Học liệu, Chuyên đề & Bài giảng/,
        })
      ).toBeVisible();

      const createLessonBtn = page.getByRole("button", {
        name: "Tạo bài giảng",
      });
      await expect(createLessonBtn).toBeEnabled();
      await createLessonBtn.click();

      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      await expect(
        dialog.getByText("Xem trước trực tiếp (KaTeX + mhchem)")
      ).toBeVisible();

      // Fill lesson fields including \ce{H2SO4}
      await dialog
        .getByPlaceholder("Bài 1: Ester — Danh pháp IUPAC & Phản ứng thủy phân")
        .fill(draftTitle);
      await dialog
        .getByPlaceholder("Tóm tắt mục tiêu và kiến thức cốt lõi của bài học...")
        .fill("Bài giảng nháp kiểm thử E2E về Sulfuric acid (H2SO4).");

      const markdownTextarea = dialog.locator("textarea").first();
      await markdownTextarea.fill(
        "### E2E KaTeX Live Preview\nDung dịch acid mạnh $\\ce{H2SO4}$ phản ứng với kim loại:\n$$\\ce{Zn + H2SO4 -> ZnSO4 + H2 ^}$$"
      );

      // Verify Live Preview pane renders KaTeX & mhchem output
      await expect(
        dialog.getByRole("heading", { name: draftTitle })
      ).toBeVisible();
      const katexFormula = dialog.locator(".katex").first();
      await expect(katexFormula).toBeVisible();
      await expect(dialog.locator(".katex-mathml").first()).toContainText("SO");

      // Submit creation and capture created lesson ID for fallback cleanup
      const createRespPromise = page.waitForResponse(
        (res) =>
          res.url().endsWith("/api/admin/lessons") &&
          res.request().method() === "POST"
      );
      await dialog.getByRole("button", { name: "Tạo bài giảng" }).click();
      const createResp = await createRespPromise;
      expect(createResp.status()).toBe(201);
      const createJson = (await createResp.json()) as {
        ok?: boolean;
        lesson?: { id: string; title: string };
      };
      expect(createJson.ok).toBe(true);
      createdLessonId = createJson.lesson?.id ?? null;
      expect(createdLessonId).toBeTruthy();

      await expect(dialog).toBeHidden();
      await expect(page.getByText(draftTitle, { exact: true })).toBeVisible();

      // Edit the draft lesson title (scope to lesson card, not status banner)
      const lessonCard = page
        .locator("div.rounded-2xl.bg-canvas")
        .filter({ has: page.getByText(draftTitle, { exact: true }) })
        .first();
      await lessonCard.getByRole("button", { name: "Sửa" }).click();

      const editDialog = page.getByRole("dialog");
      await expect(editDialog).toBeVisible();
      await expect(
        editDialog.getByText("Biên tập bài giảng (Live KaTeX Preview)")
      ).toBeVisible();

      const titleInput = editDialog.getByPlaceholder(
        "Bài 1: Ester — Danh pháp IUPAC & Phản ứng thủy phân"
      );
      await expect(titleInput).toHaveValue(draftTitle);
      await titleInput.fill(updatedTitle);
      await expect(editDialog.locator(".katex").first()).toBeVisible();

      const updateRespPromise = page.waitForResponse(
        (res) =>
          res.url().includes(`/api/admin/lessons/${createdLessonId}`) &&
          res.request().method() === "PATCH"
      );
      await editDialog.getByRole("button", { name: "Lưu bài giảng" }).click();
      const updateResp = await updateRespPromise;
      expect(updateResp.status()).toBe(200);

      await expect(editDialog).toBeHidden();
      await expect(page.getByText(updatedTitle, { exact: true })).toBeVisible();

      // Delete the draft lesson cleanly via UI (scope to lesson card, not status banner)
      const updatedCard = page
        .locator("div.rounded-2xl.bg-canvas")
        .filter({ has: page.getByText(updatedTitle, { exact: true }) })
        .first();
      await updatedCard
        .getByRole("button", { name: "Xóa bài giảng" })
        .click();

      const confirmDialog = page.getByRole("dialog");
      await expect(confirmDialog).toBeVisible();
      await expect(
        confirmDialog.getByText("Xác nhận xóa bài giảng?")
      ).toBeVisible();

      const deleteRespPromise = page.waitForResponse(
        (res) =>
          res.url().includes(`/api/admin/lessons/${createdLessonId}`) &&
          res.request().method() === "DELETE"
      );
      await confirmDialog
        .getByRole("button", { name: "Xóa vĩnh viễn" })
        .click();
      const deleteResp = await deleteRespPromise;
      expect(deleteResp.status()).toBe(200);
      deletedViaUi = true;

      await expect(confirmDialog).toBeHidden();
      await expect(page.getByText(updatedTitle, { exact: true })).toHaveCount(0);
    } finally {
      if (createdLessonId && !deletedViaUi) {
        const adminClient = await createAuthedApiClient(
          resolvedBaseURL,
          SEED_ACCOUNTS.admin.email,
          SEED_ACCOUNTS.admin.password,
          "E2E CMS Cleanup"
        ).catch(() => null);
        if (adminClient) {
          await deleteLessonAsAdmin(adminClient.context, createdLessonId).catch(
            () => {}
          );
          await adminClient.dispose();
        }
      }
    }
  });

  test("Guest submits /contact form and Admin processes NEW -> IN_PROGRESS -> RESOLVED -> deletes ticket", async ({
    browser,
    page,
    baseURL,
  }) => {
    const resolvedBaseURL = baseURL || "http://127.0.0.1:3000";
    const runId = Date.now();
    const guestName = `E2E Guest ${runId}`;
    const guestEmail = `e2e.guest.${runId}@gmail.com`;
    const guestMessage = `Tin nhắn kiểm thử E2E ${runId}: Xác minh luồng hộp thư liên hệ Admin ChemVerse VN.`;
    const adminNoteText = `Ghi chú nội bộ E2E ${runId}: Đã tiếp nhận và kiểm tra ticket.`;

    let deletedViaUi = false;

    try {
      // 1. Unauthenticated guest submits the public /contact form
      const guestContext = await browser.newContext({
        baseURL: resolvedBaseURL,
      });
      const guestPage = await guestContext.newPage();

      try {
        await guestPage.goto("/contact", { waitUntil: "domcontentloaded" });
        await guestPage.locator("#contact-full-name").fill(guestName);
        await guestPage.locator("#contact-email").fill(guestEmail);
        await guestPage
          .locator("#contact-subject")
          .selectOption("Báo cáo lỗi kỹ thuật hoặc bảo mật");
        await guestPage.locator("#contact-message").fill(guestMessage);

        const contactPostPromise = guestPage.waitForResponse(
          (res) =>
            res.url().endsWith("/api/contact") &&
            res.request().method() === "POST"
        );
        await guestPage.getByRole("button", { name: "Gửi tin nhắn" }).click();
        const contactPostRes = await contactPostPromise;
        expect(contactPostRes.status()).toBe(200);

        await expect(guestPage.locator('[role="status"]')).toBeVisible();
      } finally {
        await guestContext.close();
      }

      // 2. Admin logs in and opens /admin-portal/contacts
      await loginViaUi(
        page,
        SEED_ACCOUNTS.admin.email,
        SEED_ACCOUNTS.admin.password,
        /\/admin-portal\/dashboard/
      );
      await page.goto("/admin-portal/contacts", {
        waitUntil: "domcontentloaded",
      });
      await expect(
        page.getByRole("heading", {
          name: /Hộp thư Liên hệ & Hỗ trợ Người dùng/,
        })
      ).toBeVisible();

      // Search for the exact guest email so the test ticket is guaranteed visible
      await page
        .getByPlaceholder("Tìm tên, email, chủ đề...")
        .fill(guestEmail);
      const searchRespPromise = page.waitForResponse(
        (res) =>
          res.url().includes("/api/admin/contacts?") &&
          res.url().includes(encodeURIComponent(guestEmail))
      );
      await page.getByRole("button", { name: "Tìm", exact: true }).click();
      await searchRespPromise;

      const ticketButton = page
        .locator("button")
        .filter({ hasText: guestEmail })
        .first();
      await expect(ticketButton).toBeVisible();
      await expect(ticketButton).toContainText("Mới tiếp nhận");
      await ticketButton.click();

      // Verify detail pane displays original guest message (avoid matching list preview <p>)
      await expect(
        page.locator("div.whitespace-pre-wrap", { hasText: guestMessage })
      ).toBeVisible();

      const statusSelect = page.locator("select").first();
      const adminNoteInput = page.getByPlaceholder(
        "Ghi chú phân công hoặc tình trạng xử lý nội bộ..."
      );
      const saveMetaBtn = page.getByRole("button", {
        name: "Lưu trạng thái & ghi chú",
      });

      // 3. Save adminNote + transition NEW -> IN_PROGRESS
      await adminNoteInput.fill(adminNoteText);
      await statusSelect.selectOption("IN_PROGRESS");

      const inProgressPromise = page.waitForResponse(
        (res) =>
          res.url().includes("/api/admin/contacts/") &&
          res.request().method() === "PATCH"
      );
      await saveMetaBtn.click();
      const inProgressRes = await inProgressPromise;
      expect(inProgressRes.status()).toBe(200);

      await expect(ticketButton).toContainText("Đang xử lý");
      await expect(adminNoteInput).toHaveValue(adminNoteText);

      // 4. Transition IN_PROGRESS -> RESOLVED
      await statusSelect.selectOption("RESOLVED");
      const resolvedPromise = page.waitForResponse(
        (res) =>
          res.url().includes("/api/admin/contacts/") &&
          res.request().method() === "PATCH"
      );
      await saveMetaBtn.click();
      const resolvedRes = await resolvedPromise;
      expect(resolvedRes.status()).toBe(200);

      await expect(ticketButton).toContainText("Đã giải quyết");
      await expect(adminNoteInput).toHaveValue(adminNoteText);

      // 5. Delete the test ticket cleanly via UI
      await page
        .getByRole("button", { name: "Xóa yêu cầu liên hệ" })
        .click();
      const deleteTicketPromise = page.waitForResponse(
        (res) =>
          res.url().includes("/api/admin/contacts/") &&
          res.request().method() === "DELETE"
      );
      await page.getByRole("button", { name: "Xác nhận" }).click();
      const deleteTicketRes = await deleteTicketPromise;
      expect(deleteTicketRes.status()).toBe(200);
      deletedViaUi = true;

      await expect(page.getByText(guestEmail)).toHaveCount(0);
    } finally {
      if (!deletedViaUi) {
        const adminClient = await createAuthedApiClient(
          resolvedBaseURL,
          SEED_ACCOUNTS.admin.email,
          SEED_ACCOUNTS.admin.password,
          "E2E Contact Cleanup"
        ).catch(() => null);
        if (adminClient) {
          await cleanupContactsByQuery(adminClient.context, guestEmail).catch(
            () => {}
          );
          await adminClient.dispose();
        }
      }
    }
  });
});
