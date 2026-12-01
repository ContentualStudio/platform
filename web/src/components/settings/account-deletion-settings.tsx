"use client";

import Link from "next/link";
import { useState } from "react";
import { PlanningModal } from "@/components/planning/planning-modal";
import {
  SettingsOutlineButton,
  SettingsRow,
} from "@/components/settings/settings-ui";
import { requestAccountDeletion } from "@/services/profile.service";

export function AccountDeletionSettings() {
  const [confirming, setConfirming] = useState(false);
  const [sending, setSending] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [failed, setFailed] = useState(false);

  function close() {
    if (!sending) {
      setConfirming(false);
    }
  }

  async function submit() {
    setSending(true);
    setFailed(false);
    try {
      await requestAccountDeletion();
      setSubmitted(true);
      setConfirming(false);
    } catch {
      setFailed(true);
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <SettingsRow
        action={
          <SettingsOutlineButton
            destructive
            disabled={submitted}
            onClick={() => {
              setFailed(false);
              setConfirming(true);
            }}
          >
            Delete account
          </SettingsOutlineButton>
        }
        description="Request to permanently delete your account and data within 30 days"
        title="Account deletion"
        type="delete"
      />
      {submitted ? (
        <p className="mt-3 text-sm text-foreground" role="status">
          Your deletion request was submitted. Support will email you when it’s complete.
        </p>
      ) : null}
      {confirming ? (
        <PlanningModal labelledBy="account-deletion-title" onClose={close}>
          <h2 className="type-card-title" id="account-deletion-title">
            Delete your account?
          </h2>
          <p className="text-sm text-foreground">
            Support will process your request within 30 days. Deleting your
            account is permanent. If you have a paid plan, cancel it before
            submitting. <Link className="underline" href="/delete-your-data">Read the data deletion policy</Link>.
          </p>
          {failed ? (
            <p className="text-sm text-destructive" role="alert">
              We couldn’t submit your request. Try again or email{" "}
              <a className="underline" href="mailto:support@contentual.studio">
                support@contentual.studio
              </a>.
            </p>
          ) : null}
          <div className="flex flex-wrap gap-3">
            <SettingsOutlineButton disabled={sending} onClick={close}>
              Cancel
            </SettingsOutlineButton>
            <SettingsOutlineButton
              destructive
              disabled={sending}
              onClick={() => void submit()}
            >
              {sending ? "Submitting…" : "Confirm deletion request"}
            </SettingsOutlineButton>
          </div>
        </PlanningModal>
      ) : null}
    </>
  );
}
