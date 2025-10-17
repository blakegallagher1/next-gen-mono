"use client";

import { useEffect, useMemo, useState } from "react";
import type {
  CallScript,
  LeadWithRelations,
  OwnerWithRelations,
  PropertyWithOwner,
} from "@/types";
import { Button } from "../ui/button";
import { Select } from "../ui/select";
import { Textarea } from "../ui/textarea";
import { Badge } from "../ui/badge";
import { formatDistanceToNow } from "date-fns";
import { useRealtimeCaller } from "@/hooks/useRealtimeCaller";
import { cn } from "@/lib/utils";

interface CallPanelProps {
  activeLead?: LeadWithRelations;
  leads: LeadWithRelations[];
  owners: OwnerWithRelations[];
  properties: PropertyWithOwner[];
  scripts: CallScript[];
  onRefreshPipeline: () => void;
}

export function CallPanel({ activeLead, leads, owners, properties, scripts, onRefreshPipeline }: CallPanelProps) {
  const [selectedLeadId, setSelectedLeadId] = useState<string | undefined>(activeLead?.id);
  const [selectedScriptId, setSelectedScriptId] = useState<string | undefined>(scripts[0]?.id);
  const [notes, setNotes] = useState("");

  const { state, startCall, stopCall, reset } = useRealtimeCaller();

  const selectedLead = useMemo(
    () => leads.find((lead) => lead.id === selectedLeadId) ?? activeLead,
    [activeLead, leads, selectedLeadId]
  );

  const selectedScript = useMemo(
    () => scripts.find((script) => script.id === selectedScriptId) ?? scripts[0],
    [scripts, selectedScriptId]
  );

  useEffect(() => {
    if (!selectedLead && activeLead) {
      setSelectedLeadId(activeLead.id);
    } else if (!selectedLead && leads.length > 0) {
      setSelectedLeadId(leads[0].id);
    }
  }, [activeLead, leads, selectedLead]);

  useEffect(() => {
    if (scripts.length > 0 && !selectedScriptId) {
      setSelectedScriptId(scripts[0].id);
    }
  }, [scripts, selectedScriptId]);

  const callScriptPreview = useMemo(() => {
    if (!selectedLead || !selectedScript) return "Select a lead and script to preview.";
    const property = properties.find((p) => p.id === selectedLead.propertyId);
    const owner = owners.find((o) => o.id === selectedLead.ownerId);
    const replacements: Record<string, string> = {
      "{owner_first_name}": owner?.firstName ?? "",
      "{owner_last_name}": owner?.lastName ?? "",
      "{property_name}": property?.name ?? "",
      "{property_city}": property?.city ?? "",
      "{property_state}": property?.state ?? "",
      "{agent_name}": "Skyline Ventures AI",
    };
    return [
      selectedScript.opening,
      selectedScript.qualificationQuestions,
      selectedScript.objectionHandling,
      selectedScript.closing,
    ]
      .join("\n\n")
      .replace(/\{[^}]+\}/g, (placeholder) => replacements[placeholder] ?? placeholder);
  }, [owners, properties, selectedLead, selectedScript]);

  const callHistory = useMemo(() => {
    if (!selectedLead?.calls) return [];
    return [...selectedLead.calls].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [selectedLead]);

  async function handleCallAction() {
    if (!selectedLead || !selectedScript) return;

    if (state.status === "in_call" || state.status === "connecting") {
      stopCall();
      return;
    }

    if (state.status === "ended") {
      reset();
      return;
    }

    await startCall({
      lead: selectedLead,
      script: selectedScript,
      callerName: "Skyline Ventures AI",
    });
  }

  return (
    <div className="flex h-full flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">AI Cold Caller</h3>
          <p className="text-sm text-slate-500">
            OpenAI Realtime voice agent dials owners using your acquisition scripts.
          </p>
        </div>
        <Badge
          className={cn("border", {
            "border-emerald-200 bg-emerald-50 text-emerald-700": state.status === "in_call",
            "border-amber-200 bg-amber-50 text-amber-700": state.status === "connecting" || state.status === "preparing",
            "border-slate-200 bg-slate-100 text-slate-600": state.status === "idle",
            "border-rose-200 bg-rose-50 text-rose-700": state.status === "error",
          })}
        >
          {state.status.replace("_", " ")}
        </Badge>
      </div>

      <div className="space-y-4">
        <label className="space-y-1 text-sm">
          <span className="font-medium text-slate-700">Lead</span>
          <Select
            value={selectedLeadId ?? ""}
            onValueChange={(value) => setSelectedLeadId(value || undefined)}
            disabled={leads.length === 0}
          >
            <option value="" disabled>
              Select lead to dial
            </option>
            {leads.map((lead) => (
              <option key={lead.id} value={lead.id}>
                {lead.property.name} · {lead.owner.firstName} {lead.owner.lastName} · {lead.status.replace(
                  "_",
                  " "
                )}
              </option>
            ))}
          </Select>
        </label>

        <label className="space-y-1 text-sm">
          <span className="font-medium text-slate-700">Call Script</span>
          <Select
            value={selectedScriptId ?? ""}
            onValueChange={(value) => setSelectedScriptId(value || undefined)}
            disabled={scripts.length === 0}
          >
            <option value="" disabled>
              Select script
            </option>
            {scripts.map((script) => (
              <option key={script.id} value={script.id}>
                {script.title}
              </option>
            ))}
          </Select>
        </label>
      </div>

      <div className="flex-1 space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Script Preview
          </h4>
          <span className="text-xs text-slate-400">
            Real-time voice + transcript generated by OpenAI Realtime
          </span>
        </div>
        <div className="h-48 overflow-auto rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-700 shadow-inner">
          <pre className="whitespace-pre-wrap font-sans">{callScriptPreview}</pre>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>Realtime transcript</span>
          <span>Audio level: {Math.round(state.audioLevel * 100)}%</span>
        </div>
        <div className="h-32 overflow-auto rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm leading-relaxed text-slate-700 shadow-inner">
          {state.transcript.length === 0 ? (
            <p className="text-slate-400">Transcript will appear here when the AI starts talking.</p>
          ) : (
            state.transcript.map((line, index) => (
              <p key={index} className="mb-2 last:mb-0">
                {line}
              </p>
            ))
          )}
        </div>
        {state.summary && (
          <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
            Summary: {state.summary}
          </p>
        )}
        {state.error && (
          <p className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            {state.error}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={handleCallAction} className="flex-1">
          {state.status === "in_call" || state.status === "connecting"
            ? "End Call"
            : state.status === "ended"
            ? "Reset"
            : "Start AI Call"}
        </Button>
        <Button variant="outline" onClick={reset}>
          Clear Transcript
        </Button>
      </div>

      <div className="space-y-3">
        <label className="space-y-1 text-sm">
          <span className="font-medium text-slate-700">Follow-up Notes</span>
          <Textarea
            rows={4}
            placeholder="Capture next steps, objections, and follow-up tasks."
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
          />
        </label>
        <div className="flex justify-end gap-3">
          <Button
            variant="outline"
            onClick={() => {
              setNotes("");
              reset();
            }}
          >
            Discard
          </Button>
          <Button
            onClick={async () => {
              if (!selectedLead) return;
              const response = await fetch(`/api/leads/${selectedLead.id}/calls`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  leadId: selectedLead.id,
                  dialedNumber: selectedLead.owner.phone,
                  summary: notes || state.summary,
                  sentimentScore: state.sentimentScore,
                  metadata: {
                    transcript: state.transcript,
                    aiSummary: state.summary,
                  },
                }),
              });
              if (!response.ok) {
                console.error("Failed to save call log", await response.text());
                return;
              }
              onRefreshPipeline();
              setNotes("");
            }}
          >
            Log Call Outcome
          </Button>
        </div>
      </div>

      <div>
        <h4 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Recent AI Calls
        </h4>
        <div className="mt-2 space-y-3">
          {callHistory.map((call) => (
            <div key={call.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>{formatDistanceToNow(new Date(call.createdAt), { addSuffix: true })}</span>
                <span>{call.outcome}</span>
              </div>
              {call.summary && <p className="mt-1 text-slate-600">{call.summary}</p>}
            </div>
          ))}
          {callHistory.length === 0 && (
            <p className="rounded-xl border border-dashed border-slate-200 bg-white p-4 text-center text-xs text-slate-400">
              AI call summaries will appear here as you dial leads.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
