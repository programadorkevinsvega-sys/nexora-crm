"use client"

import { useQuery } from "@tanstack/react-query"
import { DataTable, type ColumnDef } from "@/src/presentation/crm/components/common/DataTable"
import { StatusBadge } from "@/src/presentation/crm/components/common/StatusBadge"
import { Skeleton } from "@/src/presentation/crm/components/ui/Skeleton"
import { EmptyState } from "@/src/presentation/crm/components/common/EmptyState"
import { ApiAffiliateRepository, type Commission } from "@/src/infrastructure/crm/repositories/affiliates/api-affiliate.repository"

export interface CommissionTableProps {
  affiliateId: string
}

export function CommissionTable({ affiliateId }: CommissionTableProps) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["affiliate-commissions", affiliateId],
    queryFn: () => ApiAffiliateRepository.listCommissions(affiliateId),
    enabled: affiliateId.length > 0,
  })

  const columns: ColumnDef<Commission>[] = [
    { key: "commissionAmount", header: "Amount", render: (row) => `$${row.commissionAmount.toLocaleString()}` },
    { key: "status", header: "Status", render: (row) => <StatusBadge status={row.status ?? "PENDING"} /> },
    { key: "approvedAt", header: "Approved At", render: (row) => row.approvedAt ? new Date(row.approvedAt).toLocaleDateString() : "—" },
    { key: "createdAt", header: "Created", render: (row) => new Date(row.createdAt).toLocaleDateString() },
  ]

  if (isLoading) return <Skeleton className="h-48" />
  if (isError) return <EmptyState title="Unable to load commissions" />
  return data && data.data.length > 0 ? <DataTable columns={columns} data={data.data} /> : <EmptyState title="No commissions" />
}
