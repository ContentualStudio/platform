import * as React from "react";
import { AuthDivider } from "@/components/auth/auth-divider";
import { AuthLogo } from "@/components/auth/auth-logo";
import { GoogleAuthButton } from "@/components/auth/google-auth-button";
import { Button } from "@/components/ui/button";
import {
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";

interface EmailAuthScreenProps {
  authError?: string;
  email: string;
  emailError: string;
  isGoogleLoading: boolean;
  isSending: boolean;
  onEmailChange: (email: string) => void;
  onGoogleAuth: () => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
}

export function EmailAuthScreen({
  authError,
  email,
  emailError,
  isGoogleLoading,
  isSending,
  onEmailChange,
  onGoogleAuth,
  onSubmit,
}: EmailAuthScreenProps) {
  return (
    <div className="auth-screen-enter flex w-full flex-col items-center">
      <CardHeader className="mb-8 p-0">
        <AuthLogo />
        <CardTitle className="text-2xl font-bold">Sign in to Cee</CardTitle>
        <CardDescription className="mt-2">
          Enter your email to continue
        </CardDescription>
      </CardHeader>

      <CardContent className="p-0">
        <form onSubmit={onSubmit}>
          <FieldGroup>
            <Field data-invalid={Boolean(emailError) || undefined}>
              <FieldLabel htmlFor="email">Email address</FieldLabel>
              <Input
                aria-describedby={emailError ? "email-error" : undefined}
                aria-invalid={Boolean(emailError)}
                autoComplete="email"
                id="email"
                inputMode="email"
                onChange={(event) => onEmailChange(event.target.value)}
                placeholder="name@example.com"
                required
                type="email"
                value={email}
              />
              {emailError ? (
                <FieldError id="email-error">{emailError}</FieldError>
              ) : null}
            </Field>

            <Button className="w-full" disabled={isSending} type="submit">
              {isSending ? <Spinner data-icon="inline-start" /> : null}
              <span>{isSending ? "Sending" : "Send code"}</span>
            </Button>
          </FieldGroup>
        </form>

        <AuthDivider />
        <GoogleAuthButton isLoading={isGoogleLoading} onClick={onGoogleAuth} />
        {authError ? (
          <p
            className="mt-4 text-center text-[13px] font-medium leading-[1.4] text-destructive"
            role="alert"
          >
            {authError}
          </p>
        ) : null}
      </CardContent>

      <CardFooter className="mt-8 p-0">
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-[13px] text-muted">
          {/* Terms and privacy live on the marketing site, not in this app, so
              plain anchors are correct here. */}
          {/* oxlint-disable-next-line no-html-link-for-pages */}
          <a className="underline-offset-2 hover:text-foreground" href="/terms">
            Terms of Service
          </a>
          <span>·</span>
          {/* oxlint-disable-next-line no-html-link-for-pages */}
          <a
            className="underline-offset-2 hover:text-foreground"
            href="/privacy"
          >
            Privacy Policy
          </a>
        </div>
      </CardFooter>
    </div>
  );
}
