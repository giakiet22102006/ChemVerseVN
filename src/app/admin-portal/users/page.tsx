"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2, RefreshCw, UserPlus, X } from "lucide-react";
import { useSessionGuard } from "@/components/security/SessionGuardProvider";
import { triggerOpenSimulatedGmail } from "@/lib/client-device";
import type {
  CreateUserFormState,
  EditUserFormState,
  UserActionType,
  UserDetailData,
  UserItem,
  UserTab,
} from "./_components/types";
import { UsersTableSection } from "./_components/UsersTableSection";
import { UserDeviceModal } from "./_components/UserDeviceModal";
import { CreateUserModal, EditUserModal } from "./_components/UserFormModals";
import { DeleteUserModal, ResetPasswordModal } from "./_components/UserSecurityModals";

const INITIAL_CREATE_FORM: CreateUserFormState = {
  fullName: "",
  email: "",
  password: "",
  role: "STUDENT",
  grade: 12,
  textbookSeries: "KNTT",
  isEmailVerified: true,
  sendOtp: false,
};

function UsersManagementContent() {
  const { user: currentAdmin } = useSessionGuard();
  const searchParams = useSearchParams();
  const initialStatus = searchParams.get("status") || "ALL";

  const [activeTab, setActiveTab] = useState<UserTab>(
    initialStatus === "LOCKED"
      ? "LOCKED"
      : initialStatus === "UNVERIFIED"
      ? "UNVERIFIED"
      : "ALL"
  );

  const [users, setUsers] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [gradeFilter, setGradeFilter] = useState("ALL");
  const [actionMessage, setActionMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeviceModalOpen, setIsDeviceModalOpen] = useState(false);
  const [isResetPwdModalOpen, setIsResetPwdModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<UserItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [selectedUser, setSelectedUser] = useState<UserItem | null>(null);
  const [userDetail, setUserDetail] = useState<UserDetailData | null>(null);
  const [deviceLoading, setDeviceLoading] = useState(false);

  const [createForm, setCreateForm] = useState<CreateUserFormState>(INITIAL_CREATE_FORM);
  const [editForm, setEditForm] = useState<EditUserFormState>({
    fullName: "",
    role: "STUDENT",
    grade: 12,
    textbookSeries: "KNTT",
    isEmailVerified: true,
  });
  const [newDirectPassword, setNewDirectPassword] = useState("");

  const loadUsers = useCallback(async () => {
    try {
      setLoading(true);
      let roleParam = "ALL";
      let statusParam = "ALL";

      if (activeTab === "STUDENT") roleParam = "STUDENT";
      else if (activeTab === "TEACHER") roleParam = "TEACHER";
      else if (activeTab === "UNVERIFIED") statusParam = "UNVERIFIED";
      else if (activeTab === "LOCKED") statusParam = "LOCKED";

      const query = new URLSearchParams();
      if (search) query.set("search", search);
      if (roleParam !== "ALL") query.set("role", roleParam);
      if (statusParam !== "ALL") query.set("status", statusParam);
      if (gradeFilter !== "ALL") query.set("grade", gradeFilter);

      const res = await fetch(`/api/admin/users?${query.toString()}`, { cache: "no-store" });
      const json = await res.json();
      if (json.ok) {
        setUsers(json.users || []);
      }
    } catch {
      setActionMessage({ type: "error", text: "Không thể kết nối danh sách người dùng." });
    } finally {
      setLoading(false);
    }
  }, [activeTab, search, gradeFilter]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleViewDevice = async (user: UserItem) => {
    setSelectedUser(user);
    setIsDeviceModalOpen(true);
    setDeviceLoading(true);
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, { cache: "no-store" });
      const json = await res.json();
      if (json.ok) {
        setUserDetail(json);
      }
    } catch {
      setActionMessage({ type: "error", text: "Không thể tải thông tin thiết bị người dùng." });
    } finally {
      setDeviceLoading(false);
    }
  };

  const handleOpenEdit = (user: UserItem) => {
    setSelectedUser(user);
    setEditForm({
      fullName: user.fullName,
      role: user.role,
      grade: user.grade,
      textbookSeries: user.textbookSeries,
      isEmailVerified: user.isEmailVerified,
    });
    setIsEditModalOpen(true);
  };

  const handleOpenResetPwd = (user: UserItem) => {
    setSelectedUser(user);
    setNewDirectPassword("");
    setIsResetPwdModalOpen(true);
  };

  const handleOpenDelete = (user: UserItem) => {
    setUserToDelete(user);
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!userToDelete) return;
    setIsDeleting(true);
    setActionMessage(null);
    try {
      const res = await fetch(`/api/admin/users/${userToDelete.id}`, { method: "DELETE" });
      const json = await res.json();
      if (json.ok) {
        setActionMessage({ type: "success", text: json.message });
        setIsDeleteModalOpen(false);
        setUserToDelete(null);
        await loadUsers();
      } else {
        setActionMessage({ type: "error", text: json.error || "Xóa tài khoản thất bại." });
      }
    } catch {
      setActionMessage({ type: "error", text: "Lỗi kết nối máy chủ khi xóa tài khoản." });
    } finally {
      setIsDeleting(false);
    }
  };

  const executeUserAction = async (
    userId: string,
    action: UserActionType,
    extraBody?: Record<string, unknown>
  ) => {
    setActionMessage(null);
    try {
      const res = await fetch(`/api/admin/users/${userId}/actions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...extraBody }),
      });
      const json = await res.json();
      if (json.ok) {
        setActionMessage({ type: "success", text: json.message });
        if (action === "RESEND_VERIFICATION_OTP" || action === "SEND_PASSWORD_RESET_OTP") {
          setTimeout(() => {
            triggerOpenSimulatedGmail();
          }, 1000);
        }
        await loadUsers();
        if (isDeviceModalOpen && selectedUser) {
          handleViewDevice(selectedUser);
        }
      } else {
        setActionMessage({ type: "error", text: json.error || "Thao tác thất bại." });
      }
    } catch {
      setActionMessage({ type: "error", text: "Lỗi kết nối máy chủ." });
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionMessage(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(createForm),
      });
      const json = await res.json();
      if (json.ok) {
        setActionMessage({ type: "success", text: json.message });
        setIsCreateModalOpen(false);
        setCreateForm(INITIAL_CREATE_FORM);
        loadUsers();
      } else {
        setActionMessage({ type: "error", text: json.error || "Không thể tạo tài khoản." });
      }
    } catch {
      setActionMessage({ type: "error", text: "Lỗi kết nối khi tạo tài khoản." });
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    setActionMessage(null);
    try {
      const res = await fetch(`/api/admin/users/${selectedUser.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm),
      });
      const json = await res.json();
      if (json.ok) {
        setActionMessage({ type: "success", text: json.message });
        setIsEditModalOpen(false);
        loadUsers();
      } else {
        setActionMessage({ type: "error", text: json.error || "Không thể cập nhật." });
      }
    } catch {
      setActionMessage({ type: "error", text: "Lỗi kết nối khi cập nhật tài khoản." });
    }
  };

  return (
    <div className="space-y-6 min-w-0">
      <section className="surface-card rounded-3xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <h1 className="font-display text-2xl font-bold text-ink">
            Quản trị tài khoản học sinh và giáo viên
          </h1>
          <p className="text-sm text-ink-secondary">
            Phân quyền GDPT 2018, kiểm soát phiên đăng nhập đơn thiết bị và khóa tài khoản khẩn
            cấp.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button type="button" onClick={loadUsers} className="btn-secondary text-sm">
            <RefreshCw className={`w-4 h-4 text-accent shrink-0 ${loading ? "animate-spin" : ""}`} />
            <span>Làm mới</span>
          </button>

          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            className="btn-primary text-sm"
          >
            <UserPlus className="w-4 h-4 shrink-0" />
            <span>Tạo tài khoản mới</span>
          </button>
        </div>
      </section>

      {actionMessage && (
        <div
          role={actionMessage.type === "error" ? "alert" : "status"}
          className={`p-3.5 rounded-xl border text-sm font-medium flex items-center justify-between gap-3 ${
            actionMessage.type === "success"
              ? "bg-success-soft border-success/30 text-success-ink"
              : "bg-phenol-soft border-phenol/30 text-phenol-ink"
          }`}
        >
          <span className="inline-flex items-center gap-2">
            {actionMessage.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{actionMessage.text}</span>
          </span>
          <button
            type="button"
            onClick={() => setActionMessage(null)}
            aria-label="Đóng thông báo"
            className="p-1 rounded-lg hover:bg-surface/60 shrink-0 cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <UsersTableSection
        users={users}
        loading={loading}
        currentAdminId={currentAdmin?.id}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        gradeFilter={gradeFilter}
        setGradeFilter={setGradeFilter}
        search={search}
        setSearch={setSearch}
        onViewDevice={handleViewDevice}
        onOpenEdit={handleOpenEdit}
        onOpenResetPwd={handleOpenResetPwd}
        onOpenDelete={handleOpenDelete}
        onExecuteAction={(userId, action) => executeUserAction(userId, action)}
      />

      {isDeviceModalOpen && selectedUser && (
        <UserDeviceModal
          selectedUser={selectedUser}
          userDetail={userDetail}
          deviceLoading={deviceLoading}
          onRevokeSession={(userId) => executeUserAction(userId, "REVOKE_SESSION")}
          onClose={() => setIsDeviceModalOpen(false)}
        />
      )}

      {isCreateModalOpen && (
        <CreateUserModal
          createForm={createForm}
          setCreateForm={setCreateForm}
          onSubmit={handleCreateSubmit}
          onClose={() => setIsCreateModalOpen(false)}
        />
      )}

      {isEditModalOpen && selectedUser && (
        <EditUserModal
          selectedUser={selectedUser}
          editForm={editForm}
          setEditForm={setEditForm}
          onSubmit={handleEditSubmit}
          onClose={() => setIsEditModalOpen(false)}
        />
      )}

      {isResetPwdModalOpen && selectedUser && (
        <ResetPasswordModal
          selectedUser={selectedUser}
          newDirectPassword={newDirectPassword}
          setNewDirectPassword={setNewDirectPassword}
          onSendResetOtp={(userId) => executeUserAction(userId, "SEND_PASSWORD_RESET_OTP")}
          onSetDirectPassword={(userId, password) =>
            executeUserAction(userId, "SET_NEW_PASSWORD", { newPassword: password })
          }
          onClose={() => setIsResetPwdModalOpen(false)}
        />
      )}

      {isDeleteModalOpen && userToDelete && (
        <DeleteUserModal
          userToDelete={userToDelete}
          isDeleting={isDeleting}
          onConfirmDelete={handleConfirmDelete}
          onClose={() => setIsDeleteModalOpen(false)}
        />
      )}
    </div>
  );
}

export default function UsersManagementPage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center text-sm text-ink-muted">
          Đang tải danh sách người dùng...
        </div>
      }
    >
      <UsersManagementContent />
    </Suspense>
  );
}
