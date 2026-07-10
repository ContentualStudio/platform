import { create } from "zustand";
import { resendWindowSeconds } from "@/components/auth/auth-utils";

export type AuthStep = "email" | "code";

interface AuthStore {
  code: string;
  codeError: string;
  email: string;
  emailError: string;
  secondsUntilResend: number;
  step: AuthStep;
  changeEmail: () => void;
  clearCodeError: () => void;
  decrementResendTimer: () => void;
  reset: () => void;
  resetCodeEntry: () => void;
  setCode: (code: string) => void;
  setCodeError: (error: string) => void;
  setEmail: (email: string) => void;
  setEmailError: (error: string) => void;
  showCodeStep: (email: string) => void;
  startResendTimer: () => void;
}

const initialState = {
  code: "",
  codeError: "",
  email: "",
  emailError: "",
  secondsUntilResend: resendWindowSeconds,
  step: "email" as AuthStep,
};

export const useAuthStore = create<AuthStore>((set) => ({
  ...initialState,

  changeEmail: () =>
    set({
      code: "",
      codeError: "",
      step: "email",
    }),

  clearCodeError: () => set({ codeError: "" }),

  decrementResendTimer: () =>
    set((state) => ({
      secondsUntilResend: Math.max(state.secondsUntilResend - 1, 0),
    })),

  reset: () => set(initialState),

  resetCodeEntry: () =>
    set({
      code: "",
      codeError: "",
    }),

  setCode: (code) =>
    set((state) => ({
      code: code.replace(/\D/g, ""),
      codeError: state.codeError ? "" : state.codeError,
    })),

  setCodeError: (error) => set({ codeError: error }),

  setEmail: (email) =>
    set((state) => ({
      email,
      emailError: state.emailError ? "" : state.emailError,
    })),

  setEmailError: (error) => set({ emailError: error }),

  showCodeStep: (email) =>
    set({
      code: "",
      codeError: "",
      email,
      emailError: "",
      secondsUntilResend: resendWindowSeconds,
      step: "code",
    }),

  startResendTimer: () =>
    set({
      secondsUntilResend: resendWindowSeconds,
    }),
}));
