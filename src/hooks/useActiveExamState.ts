"use client";

import { useEffect, useState } from "react";

export interface ActiveExamState {
  inActiveExam: boolean;
  hasExamSignal: boolean;
}

function readExamStateFromDom(): ActiveExamState {
  if (typeof document === "undefined") {
    return { inActiveExam: false, hasExamSignal: false };
  }
  const val = document.body.dataset.inActiveExam;
  if (val === "true") {
    return { inActiveExam: true, hasExamSignal: true };
  }
  if (val === "false") {
    return { inActiveExam: false, hasExamSignal: true };
  }
  return { inActiveExam: false, hasExamSignal: false };
}

/**
 * Tracks whether the student is currently in an active exam session
 * via `document.body.dataset.inActiveExam` and the `chemverse:exam-state` custom event.
 */
export function useActiveExamState(pathname?: string | null): ActiveExamState {
  const [state, setState] = useState<ActiveExamState>({
    inActiveExam: false,
    hasExamSignal: false,
  });

  useEffect(() => {
    const syncFromDom = () => {
      setState(readExamStateFromDom());
    };

    syncFromDom();

    const handleExamState = (event: Event) => {
      const custom = event as CustomEvent<{ inActiveExam?: boolean }>;
      if (typeof custom.detail?.inActiveExam === "boolean") {
        setState({
          inActiveExam: custom.detail.inActiveExam,
          hasExamSignal: true,
        });
      } else {
        syncFromDom();
      }
    };

    window.addEventListener("chemverse:exam-state", handleExamState);
    return () => {
      window.removeEventListener("chemverse:exam-state", handleExamState);
    };
  }, []);

  useEffect(() => {
    const isExamPath =
      Boolean(pathname?.startsWith("/student/exam")) ||
      Boolean(pathname?.startsWith("/student/exams"));
    if (!isExamPath) {
      setState({ inActiveExam: false, hasExamSignal: false });
    } else {
      setState(readExamStateFromDom());
    }
  }, [pathname]);

  return state;
}
