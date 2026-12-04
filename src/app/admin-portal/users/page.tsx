"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { RefreshCw, UserPlus } from "lucide-react";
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
      <section className="flex flex-wrap items-center justify-between gap-4 p-6 rounded-3xl bg-[#0B1120]/90 border border-slate-800">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#38BDF8]/20 text-[#38BDF8] border border-[#38BDF8]/40 whitespace-nowrap">
              QUẢN TRỊ TÀI KHOẢN
            </span>
            <span className="text-xs text-slate-400">DANH SÁCH NGƯỜI DÙNG</span>
          </div>
          <h1 className="text-2xl font-black text-white mt-1">
            Quản Trị Tài Khoản Học Sinh &amp; Giáo Viên
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Phân quyền GDPT 2018, kiểm soát phiên đăng nhập đơn thiết bị và khóa tài khoản khẩn cấp.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={loadUsers}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 whitespace-nowrap shrink-0 transition cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-[#00F5D4] shrink-0 ${loading ? "animate-spin" : ""}`}
            />
            <span>Làm mới</span>
          </button>

          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00F5D4] hover:brightness-110 text-xs font-black text-slate-950 shadow-lg shadow-[#00F5D4]/20 whitespace-nowrap shrink-0 transition cursor-pointer"
          >
            <UserPlus className="w-4 h-4 shrink-0" />
            <span>Tạo Tài Khoản Mới</span>
          </button>
        </div>
      </section>

      {actionMessage && (
        <div
          className={`p-3.5 rounded-2xl border text-xs font-semibold flex items-center justify-between ${
            actionMessage.type === "success"
              ? "bg-[#00F5D4]/15 border-[#00F5D4]/40 text-[#00F5D4]"
              : "bg-rose-500/15 border-rose-500/40 text-rose-300"
          }`}
        >
          <span>⚡ {actionMessage.text}</span>
          <button
            type="button"
            onClick={() => setActionMessage(null)}
            className="text-slate-400 hover:text-white font-mono ml-3 shrink-0"
          >
            ✕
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
        <div className="py-20 text-center text-slate-400 font-mono">
          Đang tải danh sách người dùng...
        </div>
      }
    >
      <UsersManagementContent />
    </Suspense>
  );
}
