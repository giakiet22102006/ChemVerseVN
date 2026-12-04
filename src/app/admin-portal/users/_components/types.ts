export type UserTab = "ALL" | "STUDENT" | "TEACHER" | "UNVERIFIED" | "LOCKED";

export type UserActionType =
  | "REVOKE_SESSION"
  | "LOCK_USER"
  | "UNLOCK_USER"
  | "RESEND_VERIFICATION_OTP"
  | "SEND_PASSWORD_RESET_OTP"
  | "SET_NEW_PASSWORD";

export interface UserItem {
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

export interface UserDetailData {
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

export interface CreateUserFormState {
  fullName: string;
  email: string;
  password: string;
  role: "STUDENT" | "TEACHER";
  grade: number;
  textbookSeries: "KNTT" | "CTST" | "CD";
  isEmailVerified: boolean;
  sendOtp: boolean;
}

export interface EditUserFormState {
  fullName: string;
  role: "STUDENT" | "TEACHER" | "ADMIN";
  grade: number;
  textbookSeries: "KNTT" | "CTST" | "CD";
  isEmailVerified: boolean;
}
