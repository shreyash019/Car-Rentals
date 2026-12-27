"use client";

import { FactList, LoadError, PanelSkeleton } from "@car-rentals/web-kit/views";
import { ReasonAction } from "@/features/reason";
import { useDecisions } from "../hooks/use-decisions";
import { useSubject, type Subject, type SubjectSource } from "../hooks/use-people";
import { BlockPanelView, DecisionView, SubjectView } from "../views/subject-view";

/** One partner, driver, car or customer, with the check and the block. */
export function SubjectDetails({ source, id }: { source: SubjectSource; id: string }) {
  const subject = useSubject(source, id);
  if (subject.status === "LOADING") return <PanelSkeleton panels={2} />;
  if (subject.status === "ERROR") return <LoadError title="We couldn't load this" {...subject} />;
  return <ReadySubject subject={subject.data} />;
}

function ReadySubject({ subject }: { subject: Subject }) {
  const { onApprove, isApproving, onReject, onBlock, onUnblock, isUnblocking } = useDecisions(subject);
  const { name, canDecide, canBlock, blockedReason, type } = subject;
  return (
    <SubjectView
      subject={subject}
      facts={<FactList facts={subject.facts} />}
      decision={
        canDecide && (
          <DecisionView isApproving={isApproving} onApprove={onApprove}>
            <ReasonAction
              openLabel="Don't approve"
              submitLabel="Send this answer"
              note="They read this, and can send new papers. Say what has to change."
              doneMessage={`We told ${name} what to change`}
              onSave={onReject}
            />
          </DecisionView>
        )
      }
      block={
        canBlock && (
          <BlockPanelView type={type} blockedReason={blockedReason} onUnblock={onUnblock} isUnblocking={isUnblocking}>
            <ReasonAction openLabel="Block" submitLabel="Block now" note="They read this reason on their account page." doneMessage={`${name} is blocked`} onSave={onBlock} />
          </BlockPanelView>
        )
      }
    />
  );
}
