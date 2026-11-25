"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Ban,
  CheckCircle2,
  ChevronDown,
  Edit3,
  Filter,
  GraduationCap,
  KeyRound,
  Laptop,
  Loader2,
  Lock,
  Mail,
  Plus,
  PowerOff,
  RefreshCw,
  Search,
  Shield,
  ShieldAlert,
  Smartphone,
  Trash2,
  Unlock,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useSessionGuard } from "@/components/security/SessionGuardProvider";
import { triggerOpenSimulatedGmail } from "@/lib/client-device";

interface UserItem {
  id: string;
  fullName: string;
  email: string;
  role: "STUDENT" | "TEACHER" | "ADMIN";
  grade: number;
  textbookSeries: "KNTT" | "CTST" | "CD";
  isEmailVerified: boolean;
  isLocked: boolean;
  activeSessionId: string | null;
  activeDeviceFingerprint: string | null;
  createdAt: string;
  updatedAt: string;
  _count: {
    sessionLogs: number;
    examSubmissions: number;
    createdExams: number;
  };
}

interface UserDetailData {
  user: UserItem;
  activeSessionLog: {
    deviceName: string;
    browser: string;
    os: string;
    ipAddress: string;
    loginAt: string;
    status: string;
  } | null;
  recentLogs: Array<{
    id: string;
    deviceName: string;
    browser: string;
    os: string;
    ipAddress: string;
    loginAt: string;
    status: string;
    revokedByDevice: string | null;
  }>;
}

function UsersManagementContent() {
  const { user: currentAdmin } = useSessionGuard();
  const searchParams = useSearchParams();
  const initialStatus = searchParams.get("status") || "ALL";

  const [activeTab, setActiveTab] = useState<"ALL" | "STUDENT" | "TEACHER" | "UNVERIFIED" | "LOCKED">(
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
  const [actionMessage, setActionMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Modals state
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

  // Form state: Create
  const [createForm, setCreateForm] = useState({
    fullName: "",
    email: "",
    password: "",
    role: "STUDENT" as "STUDENT" | "TEACHER",
    grade: 12,
    textbookSeries: "KNTT" as "KNTT" | "CTST" | "CD",
    isEmailVerified: true,
    sendOtp: false,
  });

  // Form state: Edit
  const [editForm, setEditForm] = useState({
    fullName: "",
    role: "STUDENT" as "STUDENT" | "TEACHER" | "ADMIN",
    grade: 12,
    textbookSeries: "KNTT" as "KNTT" | "CTST" | "CD",
    isEmailVerified: true,
  });

  // Form state: Reset Password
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

  // View Device Details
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
      // ignore
    } finally {
      setDeviceLoading(false);
    }
  };

  // Open Edit Modal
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

  // Open Password Modal
  const handleOpenResetPwd = (user: UserItem) => {
    setSelectedUser(user);
    setNewDirectPassword("");
    setIsResetPwdModalOpen(true);
  };

  // Open Delete Modal
  const handleOpenDelete = (user: UserItem) => {
    setUserToDelete(user);
    setIsDeleteModalOpen(true);
  };

  // Confirm Delete User
  const handleConfirmDelete = async () => {
    if (!userToDelete) return;
    setIsDeleting(true);
    setActionMessage(null);
    try {
      const res = await fetch(`/api/admin/users/${userToDelete.id}`, {
        method: "DELETE",
      });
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

  // User Actions
  const executeUserAction = async (
    userId: string,
    action: "REVOKE_SESSION" | "LOCK_USER" | "UNLOCK_USER" | "RESEND_VERIFICATION_OTP" | "SEND_PASSWORD_RESET_OTP" | "SET_NEW_PASSWORD",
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

  // Submit Create Form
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
        setCreateForm({
          fullName: "",
          email: "",
          password: "",
          role: "STUDENT",
          grade: 12,
          textbookSeries: "KNTT",
          isEmailVerified: true,
          sendOtp: false,
        });
        loadUsers();
      } else {
        setActionMessage({ type: "error", text: json.error || "Không thể tạo tài khoản." });
      }
    } catch {
      setActionMessage({ type: "error", text: "Lỗi kết nối khi tạo tài khoản." });
    }
  };

  // Submit Edit Form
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
      {/* 1. HEADER & ACTIONS BAR */}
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
            <RefreshCw className={`w-3.5 h-3.5 text-[#00F5D4] shrink-0 ${loading ? "animate-spin" : ""}`} />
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

      {/* ACTION BANNER NOTIFICATION */}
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

      {/* 2. TABS & FILTER BAR */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* TAB BUTTONS (TẤT CẢ, HỌC SINH, GIÁO VIÊN, CHỜ OTP, ĐANG KHÓA) */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveTab("ALL")}
            className={`px-3.5 py-2 rounded-xl transition whitespace-nowrap ${
              activeTab === "ALL"
                ? "bg-slate-800 text-white shadow-md"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Tất Cả ({users.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("STUDENT")}
            className={`px-3.5 py-2 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === "STUDENT"
                ? "bg-[#00F5D4]/20 text-[#00F5D4] border border-[#00F5D4]/40"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5 shrink-0" />
            Học Sinh
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("TEACHER")}
            className={`px-3.5 py-2 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === "TEACHER"
                ? "bg-[#8B5CF6]/20 text-[#8B5CF6] border border-[#8B5CF6]/40"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <UserCheck className="w-3.5 h-3.5 shrink-0" />
            Giáo Viên
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("UNVERIFIED")}
            className={`px-3.5 py-2 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === "UNVERIFIED"
                ? "bg-amber-500/20 text-amber-400 border border-amber-500/40"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Ban className="w-3.5 h-3.5 shrink-0" />
            Chờ Xác Thực Gmail
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("LOCKED")}
            className={`px-3.5 py-2 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === "LOCKED"
                ? "bg-rose-500/20 text-rose-400 border border-rose-500/40"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Lock className="w-3.5 h-3.5 shrink-0" />
            Đang Bị Khóa
          </button>
        </div>

        {/* SEARCH & GRADE FILTERS */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 w-full lg:w-auto">
          {/* Grade filter */}
          <select
            value={gradeFilter}
            onChange={(e) => setGradeFilter(e.target.value)}
            className="h-9 px-3 shrink-0 w-full sm:w-auto rounded-xl bg-slate-900 border border-slate-700 text-xs font-mono text-slate-200 focus:outline-none focus:border-[#00F5D4]"
          >
            <option value="ALL">Mọi Khối Lớp</option>
            <option value="10">Khối 10 (GDPT 2018)</option>
            <option value="11">Khối 11 (GDPT 2018)</option>
            <option value="12">Khối 12 (Thi THPT 2025)</option>
          </select>

          {/* Search box */}
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Tìm theo Tên hoặc Gmail..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9 w-full pl-8 pr-3 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#00F5D4]"
            />
          </div>
        </div>
      </div>

      {/* 3. BẢNG DỮ LIỆU TÀI KHOẢN CHUYÊN SÂU */}
      <div className="rounded-3xl bg-[#0B1120]/90 border border-slate-800 overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] text-left text-xs">
            <thead className="bg-slate-950/80 text-slate-400 font-mono border-b border-slate-800">
              <tr>
                <th className="py-3 px-4 whitespace-nowrap">Tài khoản &amp; Gmail</th>
                <th className="py-3 px-3 whitespace-nowrap">Vai trò</th>
                <th className="py-3 px-3 whitespace-nowrap">Khối / Sách</th>
                <th className="py-3 px-3 whitespace-nowrap">Xác thực Gmail</th>
                <th className="py-3 px-3 whitespace-nowrap">Thiết bị đang giữ phiên</th>
                <th className="py-3 px-3 whitespace-nowrap">Trạng thái TK</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Thao tác Admin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-sans">
              {users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500 font-mono">
                    {loading ? "Đang tải dữ liệu..." : "Không tìm thấy tài khoản nào khớp với bộ lọc."}
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const hasActiveSession = Boolean(u.activeSessionId);
                  return (
                    <tr
                      key={u.id}
                      className={`hover:bg-slate-900/40 transition-colors ${
                        u.isLocked ? "bg-rose-950/15" : ""
                      }`}
                    >
                      {/* Name & Email */}
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-white text-[13px] flex items-center gap-1.5">
                          <span>{u.fullName}</span>
                          {u.isLocked && (
                            <span className="px-1.5 py-0.5 whitespace-nowrap shrink-0 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40 text-[9px] font-mono">
                              LOCKED
                            </span>
                          )}
                        </div>
                        <div className="font-mono text-[11px] text-slate-400">{u.email}</div>
                        <div className="text-[10px] text-slate-500 font-mono mt-0.5 whitespace-nowrap">
                          Tạo ngày: {new Date(u.createdAt).toLocaleDateString("vi-VN")}
                        </div>
                      </td>

                      {/* Role */}
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold whitespace-nowrap inline-block ${
                            u.role === "TEACHER"
                              ? "bg-purple-500/20 text-purple-300 border border-purple-500/40"
                              : u.role === "ADMIN"
                              ? "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                              : "bg-[#00F5D4]/15 text-[#00F5D4] border border-[#00F5D4]/40"
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>

                      {/* Grade & Series */}
                      <td className="py-3.5 px-3 font-mono text-[11px] whitespace-nowrap">
                        <div className="font-semibold text-slate-200 whitespace-nowrap">
                          {u.role === "STUDENT" ? `Khối ${u.grade}` : "Toàn cấp 3"}
                        </div>
                        <div className="text-slate-400 text-[10px] whitespace-nowrap">{u.textbookSeries}</div>
                      </td>

                      {/* Email Verified */}
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        {u.isEmailVerified ? (
                          <span className="inline-flex items-center gap-1 text-emerald-400 text-[11px] font-semibold whitespace-nowrap">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> Đã xác thực
                          </span>
                        ) : (
                          <div className="space-y-1">
                            <span className="inline-flex items-center gap-1 text-amber-400 text-[11px] font-semibold whitespace-nowrap">
                              <Ban className="w-3.5 h-3.5 shrink-0" /> Chờ OTP
                            </span>
                            <button
                              type="button"
                              onClick={() => executeUserAction(u.id, "RESEND_VERIFICATION_OTP")}
                              className="block text-[10px] font-mono text-[#00F5D4] hover:underline whitespace-nowrap"
                            >
                              Gửi lại mã OTP
                            </button>
                          </div>
                        )}
                      </td>

                      {/* Active Session & Device Fingerprint */}
                      <td className="py-3.5 px-3 max-w-xs font-mono text-[11px]">
                        {hasActiveSession ? (
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-1.5 text-emerald-400 font-bold whitespace-nowrap">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping shrink-0" />
                              <span>ACTIVE SESSION</span>
                            </div>
                            <div className="text-slate-400 truncate max-w-[200px]" title={u.activeDeviceFingerprint || ""}>
                              {u.activeDeviceFingerprint || "Thiết bị phiên hợp lệ"}
                            </div>
                            <button
                              type="button"
                              onClick={() => handleViewDevice(u)}
                              className="text-[10px] text-[#00F5D4] hover:underline flex items-center gap-1 whitespace-nowrap"
                            >
                              <Laptop className="w-3 h-3 shrink-0" /> Chi tiết thiết bị
                            </button>
                          </div>
                        ) : (
                          <span className="text-slate-500 font-mono text-[11px] whitespace-nowrap">
                            Ngoại tuyến (Không có phiên)
                          </span>
                        )}
                      </td>

                      {/* Account Lock status */}
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        {u.isLocked ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-500/20 text-rose-300 border border-rose-500/40 text-[10px] font-mono font-bold whitespace-nowrap">
                            <Lock className="w-3 h-3 shrink-0" /> ĐANG KHÓA
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-slate-400 text-[11px] whitespace-nowrap">
                            <Unlock className="w-3 h-3 text-emerald-400 shrink-0" /> Bình thường
                          </span>
                        )}
                      </td>

                      {/* Action buttons */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {/* Xem thiết bị */}
                          <button
                            type="button"
                            onClick={() => handleViewDevice(u)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer"
                            title="Xem chi tiết thiết bị & Nhật ký đăng nhập"
                          >
                            <Smartphone className="w-3.5 h-3.5" />
                          </button>

                          {/* Chỉnh sửa */}
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(u)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer"
                            title="Chỉnh sửa thông tin & Phân quyền"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>

                          {/* Thu hồi phiên (Force Logout) */}
                          {hasActiveSession && (
                            <button
                              type="button"
                              onClick={() => executeUserAction(u.id, "REVOKE_SESSION")}
                              className="p-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 font-bold transition cursor-pointer"
                              title="Thu hồi phiên đăng nhập ngay lập tức (Force Logout)"
                            >
                              <PowerOff className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {/* Khóa / Mở khóa */}
                          {u.isLocked ? (
                            <button
                              type="button"
                              onClick={() => executeUserAction(u.id, "UNLOCK_USER")}
                              className="p-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 font-bold transition cursor-pointer"
                              title="Mở khóa tài khoản"
                            >
                              <Unlock className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => executeUserAction(u.id, "LOCK_USER")}
                              className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 font-bold transition cursor-pointer"
                              title="Khóa tài khoản khẩn cấp & Ngắt toàn bộ phiên"
                            >
                              <Lock className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {/* Reset Mật khẩu / Gửi OTP */}
                          <button
                            type="button"
                            onClick={() => handleOpenResetPwd(u)}
                            className="p-1.5 rounded-lg bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/40 text-purple-300 font-bold transition cursor-pointer"
                            title="Gửi mã OTP khôi phục hoặc Đặt lại mật khẩu"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                          </button>

                          {/* Xóa tài khoản */}
                          <button
                            type="button"
                            disabled={u.id === currentAdmin?.id}
                            onClick={() => handleOpenDelete(u)}
                            className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/25 border border-rose-500/30 text-rose-400 font-bold transition cursor-pointer disabled:opacity-25 disabled:cursor-not-allowed"
                            title={
                              u.id === currentAdmin?.id
                                ? "Không thể tự xóa tài khoản Quản trị viên đang đăng nhập"
                                : "Xóa vĩnh viễn tài khoản"
                            }
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. MODAL CHI TIẾT THIẾT BỊ ĐANG ĐĂNG NHẬP */}
      {isDeviceModalOpen && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
          <div className="max-w-2xl w-full max-h-[90dvh] overflow-y-auto bg-[#0D1322] border border-slate-700 rounded-3xl p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 shrink-0 rounded-2xl bg-sky-500/20 border border-sky-500/40 flex items-center justify-center text-sky-400">
                  <Laptop className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-black text-white">
                    Chi Tiết Thiết Bị &amp; Khóa Phiên Đơn
                  </h3>
                  <p className="text-xs font-mono text-slate-400 truncate">
                    {selectedUser.fullName} ({selectedUser.email})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsDeviceModalOpen(false)}
                className="p-1.5 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {deviceLoading ? (
              <div className="py-12 text-center text-slate-400 text-xs">
                Đang tải thông tin thiết bị và phiên hoạt động...
              </div>
            ) : (
              <div className="space-y-4">
                {/* Active Session Box */}
                <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-mono text-slate-400 font-bold uppercase">
                      Phiên Hoạt Động Hiện Tại
                    </span>
                    {selectedUser.activeSessionId ? (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-[10px] font-mono font-bold whitespace-nowrap">
                        ACTIVE SINGLE-SESSION
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 text-[10px] font-mono whitespace-nowrap">
                        OFFLINE
                      </span>
                    )}
                  </div>

                  {selectedUser.activeSessionId ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
                      <div className="min-w-0">
                        <span className="text-slate-500 block">Session ID:</span>
                        <code className="text-[#00F5D4] font-mono text-[11px] truncate block">
                          {selectedUser.activeSessionId}
                        </code>
                      </div>
                      <div className="min-w-0">
                        <span className="text-slate-500 block">Dấu vân tay thiết bị:</span>
                        <div className="text-slate-200 font-mono text-[11px] truncate">
                          {selectedUser.activeDeviceFingerprint || "N/A"}
                        </div>
                      </div>
                      {userDetail?.activeSessionLog && (
                        <>
                          <div className="min-w-0">
                            <span className="text-slate-500 block">Trình duyệt &amp; OS:</span>
                            <div className="text-white font-medium">
                              {userDetail.activeSessionLog.browser} ({userDetail.activeSessionLog.os})
                            </div>
                          </div>
                          <div className="min-w-0">
                            <span className="text-slate-500 block">Địa chỉ IP &amp; Thời gian:</span>
                            <div className="text-[#F59E0B] font-mono">
                              {userDetail.activeSessionLog.ipAddress} • {new Date(userDetail.activeSessionLog.loginAt).toLocaleTimeString("vi-VN")}
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 pt-1">
                      Tài khoản hiện không có thiết bị nào đang giữ phiên hoạt động.
                    </p>
                  )}
                </div>

                {/* Nhật ký gần nhất của tài khoản này */}
                <div className="space-y-2">
                  <div className="text-xs font-mono font-bold text-slate-400 uppercase">
                    Nhật Ký Phiên Gần Nhất Của Người Này
                  </div>
                  <div className="max-h-48 overflow-y-auto space-y-1.5">
                    {userDetail?.recentLogs && userDetail.recentLogs.length > 0 ? (
                      userDetail.recentLogs.map((log) => (
                        <div
                          key={log.id}
                          className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-[11px] flex items-center justify-between gap-3 font-mono"
                        >
                          <div className="min-w-0">
                            <span className="text-white font-semibold truncate block">{log.deviceName}</span>
                            <div className="text-slate-500 text-[10px]">
                              IP: {log.ipAddress} • {new Date(log.loginAt).toLocaleString("vi-VN")}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold whitespace-nowrap ${
                                log.status === "ACTIVE"
                                  ? "text-emerald-400"
                                  : log.status === "REVOKED_BY_NEW_DEVICE"
                                  ? "text-[#FF2A85]"
                                  : "text-slate-400"
                              }`}
                            >
                              {log.status === "ACTIVE"
                                ? "Đang hoạt động"
                                : log.status === "REVOKED_BY_NEW_DEVICE"
                                ? "Thu hồi (Thiết bị mới)"
                                : log.status === "LOGGED_OUT"
                                ? "Đã đăng xuất"
                                : log.status}
                            </span>
                            {log.revokedByDevice && (
                              <div className="text-[9px] text-slate-500 truncate max-w-[120px]">
                                {log.revokedByDevice}
                              </div>
                            )}
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-slate-500">Chưa ghi nhận nhật ký nào.</p>
                    )}
                  </div>
                </div>

                {/* Footer Buttons */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
                  <span className="text-[11px] text-slate-400 font-mono">
                    Chính sách Single-Device Lock: Ngắt tức thì khi có phiên mới
                  </span>

                  <div className="flex flex-wrap items-center gap-2">
                    {selectedUser.activeSessionId && (
                      <button
                        type="button"
                        onClick={() => executeUserAction(selectedUser.id, "REVOKE_SESSION")}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/50 text-xs font-bold text-amber-300 whitespace-nowrap transition cursor-pointer"
                      >
                        <PowerOff className="w-3.5 h-3.5 shrink-0" />
                        Thu Hồi Phiên Ngay (Force Logout)
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setIsDeviceModalOpen(false)}
                      className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 whitespace-nowrap cursor-pointer"
                    >
                      Đóng
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. MODAL TẠO MỚI TÀI KHOẢN */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
          <div className="max-w-lg w-full max-h-[90dvh] overflow-y-auto bg-[#0D1322] border border-slate-700 rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 shrink-0 rounded-xl bg-[#00F5D4]/20 border border-[#00F5D4]/40 flex items-center justify-center text-[#00F5D4]">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-black text-white">
                    Tạo Mới Tài Khoản Học Sinh / Giáo Viên
                  </h3>
                  <p className="text-[11px] text-slate-400 font-mono">
                    CHỈ CHẤP NHẬN ĐỊA CHỈ @GMAIL.COM HỢP LỆ
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1.5 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Họ và Tên đầy đủ:
                </label>
                <input
                  type="text"
                  required
                  placeholder="VD: TS. Nguyễn Hoàng Minh hoặc Lê Minh Khôi"
                  value={createForm.fullName}
                  onChange={(e) => setCreateForm({ ...createForm, fullName: e.target.value })}
                  className="h-10 w-full px-3 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-[#00F5D4]"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Địa chỉ Gmail (@gmail.com bắt buộc):
                </label>
                <input
                  type="email"
                  required
                  placeholder="VD: user.chemverse@gmail.com"
                  value={createForm.email}
                  onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                  className="h-10 w-full px-3 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono focus:outline-none focus:border-[#00F5D4]"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Mật khẩu ban đầu (tối thiểu 6 ký tự):
                </label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={createForm.password}
                  onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                  className="h-10 w-full px-3 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono focus:outline-none focus:border-[#00F5D4]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    Vai trò tài khoản:
                  </label>
                  <select
                    value={createForm.role}
                    onChange={(e) =>
                      setCreateForm({
                        ...createForm,
                        role: e.target.value as "STUDENT" | "TEACHER",
                      })
                    }
                    className="h-10 w-full px-3 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-[#00F5D4]"
                  >
                    <option value="STUDENT">Học sinh (STUDENT)</option>
                    <option value="TEACHER">Giáo viên (TEACHER)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    Khối lớp GDPT 2018:
                  </label>
                  <select
                    value={createForm.grade}
                    onChange={(e) =>
                      setCreateForm({ ...createForm, grade: Number(e.target.value) })
                    }
                    className="h-10 w-full px-3 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-[#00F5D4]"
                  >
                    <option value={10}>Lớp 10</option>
                    <option value={11}>Lớp 11</option>
                    <option value={12}>Lớp 12 (Thi 2025)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Bộ sách giáo khoa:
                </label>
                <select
                  value={createForm.textbookSeries}
                  onChange={(e) =>
                    setCreateForm({
                      ...createForm,
                      textbookSeries: e.target.value as "KNTT" | "CTST" | "CD",
                    })
                  }
                  className="h-10 w-full px-3 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-[#00F5D4]"
                >
                  <option value="KNTT">Kết nối tri thức với cuộc sống (KNTT)</option>
                  <option value="CTST">Chân trời sáng tạo (CTST)</option>
                  <option value="CD">Cánh diều (CD)</option>
                </select>
              </div>

              <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                  <input
                    type="checkbox"
                    checked={createForm.isEmailVerified}
                    onChange={(e) =>
                      setCreateForm({
                        ...createForm,
                        isEmailVerified: e.target.checked,
                        sendOtp: !e.target.checked,
                      })
                    }
                    className="w-4 h-4 shrink-0 rounded text-[#00F5D4] focus:ring-0"
                  />
                  <span>Đánh dấu tài khoản này ĐÃ XÁC THỰC GMAIL ngay lập tức</span>
                </label>

                {!createForm.isEmailVerified && (
                  <label className="flex items-center gap-2 cursor-pointer text-amber-300">
                    <input
                      type="checkbox"
                      checked={createForm.sendOtp}
                      onChange={(e) =>
                        setCreateForm({ ...createForm, sendOtp: e.target.checked })
                      }
                      className="w-4 h-4 shrink-0 rounded text-amber-400 focus:ring-0"
                    />
                    <span>Tự động phát hành mã OTP 6 số gửi tới hộp thư Gmail</span>
                  </label>
                )}
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#00F5D4] hover:brightness-110 text-slate-950 font-black shadow-lg shadow-[#00F5D4]/20 cursor-pointer"
                >
                  Khởi Tạo Tài Khoản
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. MODAL CHỈNH SỬA THÔNG TIN & PHÂN QUYỀN */}
      {isEditModalOpen && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
          <div className="max-w-lg w-full max-h-[90dvh] overflow-y-auto bg-[#0D1322] border border-slate-700 rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 shrink-0 rounded-xl bg-[#8B5CF6]/20 border border-[#8B5CF6]/40 flex items-center justify-center text-[#8B5CF6]">
                  <Edit3 className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-black text-white">
                    Chỉnh Sửa Thông Tin &amp; Phân Quyền
                  </h3>
                  <p className="text-[11px] font-mono text-slate-400 truncate">
                    {selectedUser.email}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                className="p-1.5 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Họ và Tên:
                </label>
                <input
                  type="text"
                  required
                  value={editForm.fullName}
                  onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                  className="h-10 w-full px-3 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-[#00F5D4]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    Phân quyền (Role):
                  </label>
                  <select
                    value={editForm.role}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        role: e.target.value as "STUDENT" | "TEACHER" | "ADMIN",
                      })
                    }
                    className="h-10 w-full px-3 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-[#00F5D4]"
                  >
                    <option value="STUDENT">Học sinh (STUDENT)</option>
                    <option value="TEACHER">Giáo viên (TEACHER)</option>
                    <option value="ADMIN">Quản trị viên (ADMIN)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    Khối lớp:
                  </label>
                  <select
                    value={editForm.grade}
                    onChange={(e) =>
                      setEditForm({ ...editForm, grade: Number(e.target.value) })
                    }
                    className="h-10 w-full px-3 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-[#00F5D4]"
                  >
                    <option value={10}>Lớp 10</option>
                    <option value={11}>Lớp 11</option>
                    <option value={12}>Lớp 12</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Bộ sách giáo khoa:
                </label>
                <select
                  value={editForm.textbookSeries}
                  onChange={(e) =>
                    setEditForm({
                      ...editForm,
                      textbookSeries: e.target.value as "KNTT" | "CTST" | "CD",
                    })
                  }
                  className="h-10 w-full px-3 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-[#00F5D4]"
                >
                  <option value="KNTT">Kết nối tri thức với cuộc sống (KNTT)</option>
                  <option value="CTST">Chân trời sáng tạo (CTST)</option>
                  <option value="CD">Cánh diều (CD)</option>
                </select>
              </div>

              <div>
                <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                  <input
                    type="checkbox"
                    checked={editForm.isEmailVerified}
                    onChange={(e) =>
                      setEditForm({ ...editForm, isEmailVerified: e.target.checked })
                    }
                    className="w-4 h-4 shrink-0 rounded text-[#00F5D4] focus:ring-0"
                  />
                  <span>Trạng thái Gmail đã xác thực</span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#8B5CF6] hover:brightness-110 text-white font-black shadow-lg shadow-[#8B5CF6]/20 cursor-pointer"
                >
                  Lưu Thay Đổi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 7. MODAL ĐẶT LẠI MẬT KHẨU HOẶC GỬI MÃ OTP QUA GMAIL */}
      {isResetPwdModalOpen && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
          <div className="max-w-md w-full max-h-[90dvh] overflow-y-auto bg-[#0D1322] border border-slate-700 rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 shrink-0 rounded-xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-400">
                  <KeyRound className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-black text-white">
                    Reset Mật Khẩu &amp; Khôi Phục
                  </h3>
                  <p className="text-[11px] font-mono text-slate-400 truncate">
                    {selectedUser.email}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsResetPwdModalOpen(false)}
                className="p-1.5 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {/* Option 1: Send OTP to Gmail */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="font-bold text-white flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-[#00F5D4] shrink-0" />
                  Cách 1: Gửi Mã OTP Khôi Phục Về Gmail
                </div>
                <p className="text-slate-400 text-[11px] leading-relaxed break-words">
                  Hệ thống sẽ phát hành mã OTP 6 số băm SHA-256 gửi tới hộp thư Gmail <strong>{selectedUser.email}</strong> để người dùng tự đặt mật khẩu mới.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    executeUserAction(selectedUser.id, "SEND_PASSWORD_RESET_OTP");
                    setIsResetPwdModalOpen(false);
                  }}
                  className="w-full py-2 rounded-xl bg-[#00F5D4]/15 hover:bg-[#00F5D4]/25 border border-[#00F5D4]/40 text-[#00F5D4] font-bold cursor-pointer transition"
                >
                  Phát Hành OTP Khôi Phục Về Gmail
                </button>
              </div>

              {/* Option 2: Set directly */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="font-bold text-white flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                  Cách 2: Đặt Mật Khẩu Mới Trực Tiếp Bởi Admin
                </div>
                <p className="text-slate-400 text-[11px]">
                  Cưỡng bức đặt mật khẩu mới và tự động ngắt kết nối toàn bộ thiết bị đang đăng nhập của tài khoản này.
                </p>
                <input
                  type="password"
                  placeholder="Nhập mật khẩu mới (tối thiểu 6 ký tự)..."
                  value={newDirectPassword}
                  onChange={(e) => setNewDirectPassword(e.target.value)}
                  className="h-10 w-full px-3 rounded-xl bg-[#070B14] border border-slate-700 text-white font-mono focus:outline-none focus:border-[#00F5D4]"
                />
                <button
                  type="button"
                  disabled={!newDirectPassword || newDirectPassword.length < 6}
                  onClick={() => {
                    executeUserAction(selectedUser.id, "SET_NEW_PASSWORD", {
                      newPassword: newDirectPassword,
                    });
                    setIsResetPwdModalOpen(false);
                  }}
                  className="w-full py-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-white font-bold cursor-pointer transition"
                >
                  Lưu &amp; Cập Nhật Mật Khẩu Mới
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 6. MODAL XÁC NHẬN XÓA TÀI KHOẢN */}
      {isDeleteModalOpen && userToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
          <div className="max-w-md w-full max-h-[90dvh] overflow-y-auto bg-[#0D1322] border-2 border-rose-500/60 rounded-3xl p-6 shadow-2xl shadow-rose-950/50 space-y-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 shrink-0 rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-black text-white">
                    Xác Nhận Xóa Tài Khoản
                  </h3>
                  <p className="text-[11px] text-rose-400 font-medium">
                    HÀNH ĐỘNG NÀY KHÔNG THỂ HOÀN TÁC
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                className="p-1.5 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-xs space-y-2">
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-400 shrink-0">Họ và tên:</span>
                <span className="text-white font-bold truncate min-w-0">{userToDelete.fullName}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-400 shrink-0">Địa chỉ Gmail:</span>
                <span className="text-[#00F5D4] font-mono font-semibold truncate min-w-0">{userToDelete.email}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-400 shrink-0">Vai trò:</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-200 shrink-0 whitespace-nowrap">
                  {userToDelete.role === "STUDENT" ? `Học sinh Lớp ${userToDelete.grade}` : userToDelete.role}
                </span>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200 space-y-1">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>
                  Hệ thống sẽ lập tức thu hồi mọi phiên đăng nhập, xóa hồ sơ người dùng và toàn bộ dữ liệu bài nộp liên quan khỏi cơ sở dữ liệu.
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setIsDeleteModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs cursor-pointer disabled:opacity-50"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-black text-xs shadow-lg shadow-rose-600/30 cursor-pointer transition"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Đang xóa...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Xác Nhận Xóa Vĩnh Viễn</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function UsersManagementPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-slate-400 font-mono">Đang tải danh sách người dùng...</div>}>
      <UsersManagementContent />
    </Suspense>
  );
}
