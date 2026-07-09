"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  getAuthErrorMessage,
} from "@/components/auth/auth-utils";
import {
  useSendEmailCodeMutation,
  useVerifyEmailCodeMutation,
} from "@/hooks/auth/use-auth-mutations";
import { emailSchema } from "@/schemas/auth.schema";
import { getGoogleAuthUrl } from "@/services/auth.service";
import { useAuthStore } from "@/stores/auth-store";

export function useAuthFlow(initialAuthError?: string) {
  const router = useRouter();
  const lastSubmittedCode = React.useRef("");
  const [authError, setAuthError] = React.useState(initialAuthError ?? "");
  const [isGoogleLoading, setIsGoogleLoading] = React.useState(false);
  const sendCodeMutation = useSendEmailCodeMutation();
  const verifyCodeMutation = useVerifyEmailCodeMutation();

  const code = useAuthStore((state) => state.code);
  const codeError = useAuthStore((state) => state.codeError);
  const email = useAuthStore((state) => state.email);
  const emailError = useAuthStore((state) => state.emailError);
  const secondsUntilResend = useAuthStore((state) => state.secondsUntilResend);
  const step = useAuthStore((state) => state.step);
  const changeEmailInStore = useAuthStore((state) => state.changeEmail);
  const decrementResendTimer = useAuthStore(
    (state) => state.decrementResendTimer,
  );
  const resetCodeEntry = useAuthStore((state) => state.resetCodeEntry);
  const setCode = useAuthStore((state) => state.setCode);
  const setCodeError = useAuthStore((state) => state.setCodeError);
  const setEmail = useAuthStore((state) => state.setEmail);
  const setEmailError = useAuthStore((state) => state.setEmailError);
  const showCodeStep = useAuthStore((state) => state.showCodeStep);
  const startResendTimer = useAuthStore((state) => state.startResendTimer);

  React.useEffect(() => {
    if (step !== "code" || secondsUntilResend <= 0) {
      return;
    }

    const timer = window.setTimeout(decrementResendTimer, 1000);

    return () => window.clearTimeout(timer);
  }, [decrementResendTimer, secondsUntilResend, step]);

  const sendCode = React.useCallback(
    async (event?: React.FormEvent<HTMLFormElement>) => {
      event?.preventDefault();

      const emailResult = emailSchema.safeParse(email);

      if (!emailResult.success) {
        setEmailError(emailResult.error.issues[0]?.message ?? "Invalid email.");
        return;
      }

      try {
        setAuthError("");
        await sendCodeMutation.mutateAsync({ email: emailResult.data });
        lastSubmittedCode.current = "";
        showCodeStep(emailResult.data);
      } catch (error) {
        setEmailError(
          getAuthErrorMessage(
            error,
            "We could not send a code. Please try again.",
          ),
        );
      }
    },
    [email, sendCodeMutation, setEmailError, showCodeStep],
  );

  const verifyCode = React.useCallback(
    async (candidateCode = code) => {
      if (candidateCode.length !== 6 || verifyCodeMutation.isPending) {
        return;
      }

      try {
        const payload = await verifyCodeMutation.mutateAsync({
          code: candidateCode,
          email,
        });

        router.replace(payload.redirectTo ?? "/onboarding");
      } catch (error) {
        lastSubmittedCode.current = "";
        resetCodeEntry();
        setCodeError(
          getAuthErrorMessage(error, "Invalid code. Please try again."),
        );
      }
    },
    [
      code,
      email,
      resetCodeEntry,
      router,
      setCodeError,
      verifyCodeMutation,
    ],
  );

  React.useEffect(() => {
    if (
      step === "code" &&
      code.length === 6 &&
      code !== lastSubmittedCode.current
    ) {
      lastSubmittedCode.current = code;
      void verifyCode(code);
    }
  }, [code, step, verifyCode]);

  const resendCode = React.useCallback(async () => {
    if (secondsUntilResend > 0 || sendCodeMutation.isPending) {
      return;
    }

    resetCodeEntry();
    await sendCode();
    startResendTimer();
  }, [
    resetCodeEntry,
    secondsUntilResend,
    sendCode,
    sendCodeMutation.isPending,
    startResendTimer,
  ]);

  const changeEmail = React.useCallback(() => {
    changeEmailInStore();
    lastSubmittedCode.current = "";
  }, [changeEmailInStore]);

  const continueWithGoogle = React.useCallback(() => {
    setAuthError("");
    setIsGoogleLoading(true);
    window.location.assign(getGoogleAuthUrl());
  }, []);

  return {
    code,
    codeError,
    email,
    emailError,
    authError,
    isSending: sendCodeMutation.isPending,
    isGoogleLoading,
    isVerifying: verifyCodeMutation.isPending,
    secondsUntilResend,
    step,
    changeEmail,
    continueWithGoogle,
    resendCode,
    sendCode,
    setCode,
    setEmail,
    verifyCode,
  };
}
