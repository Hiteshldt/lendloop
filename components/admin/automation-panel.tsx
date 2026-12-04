"use client";

import Link from "next/link";
import { useAction, useMutation } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";
import { CircleCheck, CircleX, Play, RotateCcw } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { useMemberQuery } from "@/lib/hooks";
import type { OutboxStatus, RunStatus } from "@/convex/lib/validators";
import { errorMessage } from "@/lib/errors";
import { formatRelative, formatTimestamp } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/status-badge";
import { ListSkeleton, Notice, SectionHeading } from "@/components/ui/states";
import { Table, Td } from "./table";

const eventStatus: Record<OutboxStatus, { label: string; tone: "amber" | "blue" | "green" | "red" }> = {
  pending: { label: "Queued", tone: "amber" },
  sending: { label: "Sending", tone: "blue" },
  delivered: { label: "Processed by n8n", tone: "green" },
  failed: { label: "Gave up", tone: "red" },
};

const runStatus: Record<RunStatus, { label: string; tone: "blue" | "green" | "amber" | "red" }> = {
  running: { label: "Running / unfinished", tone: "blue" },
  completed: { label: "Completed", tone: "green" },
  completed_with_errors: { label: "Completed with errors", tone: "amber" },
  failed: { label: "Failed", tone: "red" },
};

const workflowNames = {
  loan_notifications: "Loan notifications",
  overdue_reminders: "Overdue reminders",
  unknown: "Unknown workflow",
};

export function AutomationPanel() {
  const overview = useMemberQuery(api.admin.automationOverview);
  const retry = useMutation(api.admin.retryEvent);
  const triggerReminders = useAction(api.admin.triggerReminderRun);
  const [running, setRunning] = useState(false);

  if (overview === undefined) return <ListSkeleton label="Loading automation status…" />;

  const config = [
    { label: "Loan events webhook (N8N_LOAN_EVENTS_WEBHOOK_URL)", ok: overview.config.loanEventsWebhook },
    { label: "Reminders webhook (N8N_REMINDERS_WEBHOOK_URL)", ok: overview.config.remindersWebhook },
    { label: "Signing secret (CONVEX_TO_N8N_SECRET)", ok: overview.config.outgoingSecret },
    { label: "Verification secret (N8N_TO_CONVEX_SECRET)", ok: overview.config.incomingSecret },
  ];

  const runNow = async () => {
    setRunning(true);
    try {
      const result = await triggerReminders({});
      if (result.ok) toast.success(result.message);
      else toast.error(result.message);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setRunning(false);
    }
  };

  const connected = config.every((item) => item.ok);

  return (
    <div className="space-y-10">
      <section aria-label="Configuration">
        <SectionHeading title="Configuration" />
        {!connected && (
          <Notice title="n8n isn't connected to this deployment" className="mb-3">
            Loans still work, but no emails or reminders go out, and each event waits here as &ldquo;Gave up&rdquo; until n8n is
            connected and you press Retry. To see the automation working, run LendLoop locally with n8n (README, &ldquo;Run it
            locally&rdquo;).
          </Notice>
        )}
        <ul className="grid gap-2 sm:grid-cols-2">
          {config.map((item) => (
            <li key={item.label} className="flex items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2.5 text-[0.9rem]">
              {item.ok ? (
                <CircleCheck aria-hidden className="size-4 text-green-ink" />
              ) : (
                <CircleX aria-hidden className="size-4 text-red-ink" />
              )}
              <span>{item.label}</span>
              <span className="ml-auto font-medium">{item.ok ? "Set" : "Missing"}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-sm text-ink-muted">Only whether each value is set is shown. Values never leave the server.</p>
      </section>

      <section aria-label="Overdue reminders">
        <SectionHeading title="Workflow runs">
          <Button size="sm" onClick={runNow} pending={running} disabled={!overview.config.remindersWebhook}>
            <Play aria-hidden className="size-3.5" />
            Run reminders now
          </Button>
        </SectionHeading>
        <p className="mb-3 max-w-3xl text-[0.92rem] text-ink-muted">
          Daily at 09:00. At most one reminder per loan per day, so running it again is safe. n8n errors show up here too.
        </p>
        {overview.runs.length === 0 ? (
          <p className="card px-4 py-4 text-ink-muted">No runs recorded yet.</p>
        ) : (
          <Table caption="Workflow runs" head={["Started", "Workflow", "Trigger", "Status", "Eligible", "Sent", "Failed", "Skipped"]}>
            {overview.runs.map((run) => (
              <tr key={run._id}>
                <Td className="whitespace-nowrap">
                  <span title={formatTimestamp(run._creationTime)}>{formatRelative(run._creationTime)}</span>
                  <span className="block text-xs text-ink-muted">n8n execution {run.runId}</span>
                </Td>
                <Td>{workflowNames[run.workflow]}</Td>
                <Td className="text-ink-muted">{run.trigger ?? "—"}</Td>
                <Td>
                  <Badge tone={runStatus[run.status].tone}>{runStatus[run.status].label}</Badge>
                  {run.errorMessage && (
                    <span className="mt-1 block max-w-xs text-xs text-red-ink">
                      {run.failedNode ? `${run.failedNode}: ` : ""}
                      {run.errorMessage}
                    </span>
                  )}
                </Td>
                <Td>{run.eligible}</Td>
                <Td>{run.sent}</Td>
                <Td>{run.failed}</Td>
                <Td>{run.skipped}</Td>
              </tr>
            ))}
          </Table>
        )}
      </section>

      <section aria-label="Loan events">
        <SectionHeading title="Loan events sent to n8n" />
        <p className="mb-3 max-w-3xl text-[0.92rem] text-ink-muted">
          Saved first, then sent with retries (30s, 2m, 10m, 30m, 2h). Events that still fail stay here to retry.
        </p>
        {overview.events.length === 0 ? (
          <p className="card px-4 py-4 text-ink-muted">No events yet.</p>
        ) : (
          <Table caption="Loan events" head={["When", "Event", "Tool", "Status", "Attempts", "Details", ""]}>
            {overview.events.map((event) => (
              <tr key={event._id}>
                <Td className="whitespace-nowrap">{formatRelative(event._creationTime)}</Td>
                <Td className="font-mono text-[0.82rem]">{event.type}</Td>
                <Td>
                  <Link href={`/loans/${event.loanId}`} className="text-brand-700 hover:underline">
                    {event.toolName}
                  </Link>
                </Td>
                <Td>
                  <Badge tone={eventStatus[event.status].tone}>{eventStatus[event.status].label}</Badge>
                </Td>
                <Td>{event.attempts}</Td>
                <Td className="max-w-xs text-[0.85rem] text-ink-muted">
                  {event.lastError ?? (event.deliveredAt ? `HTTP ${event.lastHttpStatus}` : "—")}
                  {event.status === "pending" && event.nextAttemptAt && event.attempts > 0 && (
                    <span className="block">Next attempt {formatRelative(event.nextAttemptAt)}</span>
                  )}
                </Td>
                <Td className="text-right">
                  {event.status === "failed" && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={async () => {
                        try {
                          await retry({ eventId: event._id });
                          toast.success("Queued for another round of attempts");
                        } catch (error) {
                          toast.error(errorMessage(error));
                        }
                      }}
                    >
                      <RotateCcw aria-hidden className="size-3.5" />
                      Retry
                    </Button>
                  )}
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </section>

      {overview.failedDeliveries.length > 0 && (
        <section aria-label="Failed messages">
          <SectionHeading title="Messages that failed to send" count={overview.failedDeliveries.length} />
          <Notice tone="warning">
            <ul className="space-y-1">
              {overview.failedDeliveries.map((d) => (
                <li key={d._id}>
                  <Link href={`/loans/${d.loanId}`} className="font-medium underline underline-offset-2">
                    {d.toolName}
                  </Link>{" "}
                  · {d.kind === "overdue_reminder" ? "overdue reminder" : "notification"} · {d.attempts}{" "}
                  {d.attempts === 1 ? "attempt" : "attempts"} · {d.lastError}
                </li>
              ))}
            </ul>
          </Notice>
        </section>
      )}
    </div>
  );
}
