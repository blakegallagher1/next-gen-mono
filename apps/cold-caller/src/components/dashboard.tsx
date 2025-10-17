"use client";

import { useMemo, useState } from "react";
import useSWR, { mutate } from "swr";
import { fetcher } from "@/lib/fetcher";
import type {
  LeadWithRelations,
  OwnerWithRelations,
  PropertyWithOwner,
  InsightPayload,
  CallScript,
} from "@/types";
import { formatDistanceToNow } from "date-fns";
import { Dialog } from "@headlessui/react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Select } from "./ui/select";
import { Textarea } from "./ui/textarea";
import { Badge } from "./ui/badge";
import { cn } from "@/lib/utils";
import { CallPanel } from "./realtime/call-panel";

interface LeadFormState {
  ownerId: string;
  propertyId: string;
  status: string;
  priority: number;
  potentialValue?: number;
  stageNotes?: string;
}

const defaultLeadForm: LeadFormState = {
  ownerId: "",
  propertyId: "",
  status: "NEW",
  priority: 3,
  potentialValue: undefined,
  stageNotes: "",
};

const statusColorMap: Record<string, string> = {
  NEW: "bg-slate-100 text-slate-700 border-slate-200",
  QUALIFYING: "bg-blue-100 text-blue-700 border-blue-200",
  FOLLOW_UP: "bg-amber-100 text-amber-700 border-amber-200",
  NEGOTIATING: "bg-purple-100 text-purple-700 border-purple-200",
  CLOSED_WON: "bg-emerald-100 text-emerald-700 border-emerald-200",
  CLOSED_LOST: "bg-rose-100 text-rose-700 border-rose-200",
};

export default function Dashboard() {
  const [isLeadModalOpen, setLeadModalOpen] = useState(false);
  const [leadForm, setLeadForm] = useState<LeadFormState>(defaultLeadForm);
  const [isSubmitting, setSubmitting] = useState(false);

  const { data: leadsData } = useSWR<{ leads: LeadWithRelations[] }>("/api/leads", fetcher);
  const { data: ownersData } = useSWR<{ owners: OwnerWithRelations[] }>("/api/owners", fetcher);
  const { data: propertiesData } = useSWR<{ properties: PropertyWithOwner[] }>(
    "/api/properties",
    fetcher
  );
  const { data: insightsData } = useSWR<InsightPayload>("/api/insights", fetcher);
  const { data: scriptsData } = useSWR<{ scripts: CallScript[] }>("/api/call-scripts", fetcher);

  const activeLead = leadsData?.leads?.[0];

  const statusCards = useMemo(() => {
    if (!insightsData?.statusCounts) return [];
    return Object.entries(insightsData.statusCounts).map(([status, value]) => ({
      status,
      value,
    }));
  }, [insightsData]);

  const owners = ownersData?.owners ?? [];
  const properties = propertiesData?.properties ?? [];
  const leads = leadsData?.leads ?? [];
  const scripts = scriptsData?.scripts ?? [];

  async function submitLeadForm(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...leadForm,
          potentialValue: leadForm.potentialValue
            ? Number(leadForm.potentialValue)
            : undefined,
        }),
      });
      if (!response.ok) {
        throw new Error("Failed to create lead");
      }
      await mutate("/api/leads");
      setLeadForm(defaultLeadForm);
      setLeadModalOpen(false);
    } catch (error) {
      console.error(error);
      alert("Failed to create lead. See console for details.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-8">
      <section className="grid gap-4 md:grid-cols-4">
        {statusCards.map((card) => (
          <div
            key={card.status}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              {card.status.replace("_", " ")}
            </p>
            <p className="mt-2 text-3xl font-bold text-slate-900">{card.value}</p>
          </div>
        ))}
        <button
          onClick={() => setLeadModalOpen(true)}
          className="flex h-full items-center justify-center rounded-xl border-2 border-dashed border-brand-300 bg-brand-50 text-brand-600 transition hover:border-brand-500 hover:text-brand-700"
        >
          + Add New Lead
        </button>
      </section>

      <section className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Pipeline Overview</h2>
                <p className="text-sm text-slate-500">
                  Ranked by priority with AI call history to the right.
                </p>
              </div>
            </div>
            <div className="divide-y divide-slate-100">
              {leads.map((lead) => (
                <div key={lead.id} className="flex flex-col gap-2 px-6 py-4 lg:flex-row lg:items-center">
                  <div className="flex-1">
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
                      <p className="text-base font-semibold text-slate-900">
                        {lead.property.name} · {lead.property.city}, {lead.property.state}
                      </p>
                      <Badge className={cn("border text-xs font-semibold", statusColorMap[lead.status])}>
                        {lead.status.replace("_", " ")}
                      </Badge>
                      <Badge variant="outline">Priority {lead.priority}</Badge>
                    </div>
                    <p className="text-sm text-slate-600">
                      Owner: {lead.owner.firstName} {lead.owner.lastName} ({lead.owner.phone})
                    </p>
                    {lead.stageNotes && (
                      <p className="text-sm text-slate-500">{lead.stageNotes}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-4 text-sm text-slate-500">
                    {lead.potentialValue && (
                      <span className="font-medium text-slate-700">
                        ${lead.potentialValue.toLocaleString()}
                      </span>
                    )}
                    {lead.updatedAt && (
                      <span>
                        Updated {formatDistanceToNow(new Date(lead.updatedAt), { addSuffix: true })}
                      </span>
                    )}
                  </div>
                </div>
              ))}
              {leads.length === 0 && (
                <div className="px-6 py-12 text-center text-sm text-slate-500">
                  No leads yet. Add your first lead to start the pipeline.
                </div>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-6 py-4">
              <h3 className="text-lg font-semibold text-slate-900">Owner Insights</h3>
              <p className="text-sm text-slate-500">
                Prioritized by portfolio potential and deal momentum.
              </p>
            </div>
            <div className="divide-y divide-slate-100">
              {owners.map((owner) => (
                <div key={owner.id} className="flex items-start justify-between gap-4 px-6 py-4">
                  <div>
                    <p className="font-medium text-slate-900">
                      {owner.firstName} {owner.lastName}
                    </p>
                    <p className="text-sm text-slate-500">{owner.organization ?? "Independent"}</p>
                    <p className="text-sm text-slate-500">{owner.phone}</p>
                  </div>
                  <div className="text-right text-sm text-slate-500">
                    <p>{owner.properties.length} properties</p>
                    <p>{owner.leads.length} active leads</p>
                  </div>
                </div>
              ))}
              {owners.length === 0 && (
                <div className="px-6 py-12 text-center text-sm text-slate-500">
                  No owners found. Add leads to populate owner insights.
                </div>
              )}
            </div>
          </div>
        </div>

        <CallPanel
          activeLead={activeLead}
          leads={leads}
          owners={owners}
          properties={properties}
          scripts={scripts}
          onRefreshPipeline={() => mutate("/api/leads")}
        />
      </section>

      <Dialog open={isLeadModalOpen} onClose={() => setLeadModalOpen(false)} className="relative z-50">
        <div className="fixed inset-0 bg-black/25" aria-hidden="true" />
        <div className="fixed inset-0 flex items-center justify-center p-4">
          <Dialog.Panel className="w-full max-w-lg space-y-4 rounded-2xl bg-white p-6 shadow-xl">
            <Dialog.Title className="text-lg font-semibold text-slate-900">
              Create New Acquisition Lead
            </Dialog.Title>
            <form className="space-y-4" onSubmit={submitLeadForm}>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1 text-sm">
                  <span className="font-medium text-slate-700">Owner</span>
                  <Select
                    required
                    value={leadForm.ownerId}
                    onValueChange={(value) =>
                      setLeadForm((prev) => ({ ...prev, ownerId: value, propertyId: "" }))
                    }
                  >
                    <option value="" disabled>
                      Select owner
                    </option>
                    {owners.map((owner) => (
                      <option key={owner.id} value={owner.id}>
                        {owner.firstName} {owner.lastName}
                      </option>
                    ))}
                  </Select>
                </label>
                <label className="space-y-1 text-sm">
                  <span className="font-medium text-slate-700">Property</span>
                  <Select
                    required
                    value={leadForm.propertyId}
                    onValueChange={(value) => setLeadForm((prev) => ({ ...prev, propertyId: value }))}
                  >
                    <option value="" disabled>
                      Select property
                    </option>
                    {properties
                      .filter((property) => property.ownerId === leadForm.ownerId)
                      .map((property) => (
                        <option key={property.id} value={property.id}>
                          {property.name}
                        </option>
                      ))}
                  </Select>
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1 text-sm">
                  <span className="font-medium text-slate-700">Status</span>
                  <Select
                    required
                    value={leadForm.status}
                    onValueChange={(value) =>
                      setLeadForm((prev) => ({ ...prev, status: value as LeadFormState["status"] }))
                    }
                  >
                    {Object.keys(statusColorMap).map((status) => (
                      <option key={status} value={status}>
                        {status.replace("_", " ")}
                      </option>
                    ))}
                  </Select>
                </label>
                <label className="space-y-1 text-sm">
                  <span className="font-medium text-slate-700">Priority (1-5)</span>
                  <Input
                    type="number"
                    min={1}
                    max={5}
                    value={leadForm.priority}
                    onChange={(event) => {
                      const value = Number(event.target.value);
                      setLeadForm((prev) => ({
                        ...prev,
                        priority: Number.isNaN(value) ? prev.priority : value,
                      }));
                    }}
                  />
                </label>
              </div>

              <label className="space-y-1 text-sm">
                <span className="font-medium text-slate-700">Potential Value ($)</span>
                  <Input
                    type="number"
                    min={0}
                    step="1000"
                    value={leadForm.potentialValue ?? ""}
                    onChange={(event) => {
                      const value = event.target.value;
                      setLeadForm((prev) => ({
                        ...prev,
                        potentialValue: value === "" ? undefined : Number(value),
                      }));
                    }}
                  />
              </label>

              <label className="space-y-1 text-sm">
                <span className="font-medium text-slate-700">Notes</span>
                <Textarea
                  rows={4}
                  value={leadForm.stageNotes ?? ""}
                  onChange={(event) =>
                    setLeadForm((prev) => ({ ...prev, stageNotes: event.target.value }))
                  }
                />
              </label>

              <div className="flex justify-end gap-3">
                <Button type="button" variant="ghost" onClick={() => setLeadModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? "Creating..." : "Create Lead"}
                </Button>
              </div>
            </form>
          </Dialog.Panel>
        </div>
      </Dialog>
    </div>
  );
}
