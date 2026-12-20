"use client";

import { useParams } from "next/navigation";

import { AgentDetailView } from "@/components/dashboard/AgentDetailView";

export default function DashboardCompanyDetailPage() {
  const params = useParams<{ id: string }>();
  return <AgentDetailView id={Number(params.id)} kind="company" />;
}
