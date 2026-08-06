"use client";

import Image from "next/image";
import { CodeAuthScreen } from "@/components/auth/code-auth-screen";
import { EmailAuthScreen } from "@/components/auth/email-auth-screen";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { useAuthFlow } from "@/hooks/auth/use-auth-flow";

export interface AuthFlowProps {
  initialAuthError?: string;
}

export function AuthFlow({ initialAuthError }: AuthFlowProps) {
  const auth = useAuthFlow(initialAuthError);

  return (
    <main className="flex min-h-screen w-full bg-background text-foreground">
      <div className="flex w-full flex-col items-center justify-center px-6 py-16 md:w-1/2">
        <div className="mx-auto flex w-full max-w-[352px] flex-col items-center">
          {auth.step === "email" ? (
            <EmailAuthScreen
              authError={auth.authError}
              email={auth.email}
              emailError={auth.emailError}
              isGoogleLoading={auth.isGoogleLoading}
              isSending={auth.isSending}
              onEmailChange={auth.setEmail}
              onGoogleAuth={auth.continueWithGoogle}
              onSubmit={auth.sendCode}
            />
          ) : (
            <CodeAuthScreen
              authError={auth.authError}
              code={auth.code}
              codeError={auth.codeError}
              email={auth.email}
              isSending={auth.isSending}
              isGoogleLoading={auth.isGoogleLoading}
              isVerifying={auth.isVerifying}
              onChangeEmail={auth.changeEmail}
              onCodeChange={auth.setCode}
              onGoogleAuth={auth.continueWithGoogle}
              onResendCode={() => void auth.resendCode()}
              onVerifyCode={() => void auth.verifyCode()}
              secondsUntilResend={auth.secondsUntilResend}
            />
          )}
        </div>
      </div>

      <div className="fixed inset-y-0 right-0 hidden w-1/2 md:block">
        <Image
          alt=""
          aria-hidden="true"
          className="object-cover"
          fill
          priority
          src="/brand/auth-collage.png"
        />
      </div>

      <ThemeToggle className="fixed bottom-6 left-6" />
    </main>
  );
}
