"use client";

import { CodeAuthScreen } from "@/components/auth/code-auth-screen";
import { EmailAuthScreen } from "@/components/auth/email-auth-screen";
import { Card } from "@/components/ui/card";
import { useAuthFlow } from "@/hooks/auth/use-auth-flow";

interface AuthFlowProps {
  initialAuthError?: string;
}

export function AuthFlow({ initialAuthError }: AuthFlowProps) {
  const auth = useAuthFlow(initialAuthError);

  return (
    <main className="grid min-h-screen place-items-center bg-background px-4 py-8 text-foreground">
      <Card className="w-full max-w-[500px] rounded-2xl p-8 shadow-none sm:p-12 md:px-[30px] md:py-20">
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
      </Card>
    </main>
  );
}
