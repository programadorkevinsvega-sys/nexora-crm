"use client"

import { useQuery } from "@tanstack/react-query"
import { DataTable, type ColumnDef } from "@/src/presentation/crm/components/common/DataTable"
import { StatusBadge } from "@/src/presentation/crm/components/common/StatusBadge"
import { Skeleton } from "@/src/presentation/crm/components/ui/Skeleton"
import { EmptyState } from "@/src/presentation/crm/components/common/EmptyState"
import { ApiAffiliateRepository, type Payout } from "@/src/infrastructure/crm/repositories/affiliates/api-affiliate.repository"

export interface PayoutTableProps {
  affiliateId: string
}

export function PayoutTable({ affiliateId }: PayoutTableProps) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["affiliate-payouts", affiliateId],
    queryFn: () => ApiAffiliateRepository.listPayouts(affiliateId),
    enabled: affiliateId.length > 0,
  })

  const columns: ColumnDef<Payout>[] = [
    { key: "amount", header: "Amount", render: (row) => `$${row.amount.toLocaleString()}` },
    { key: "status", header: "Status", render: (row) => <StatusBadge status={row.status ?? "PENDING"} /> },
    { key: "paidAt", header: "Paid At", render: (row) => row.paidAt ? new Date(row.paidAt).toLocaleDateString() : "—" },
    { key: "createdAt", header: "Created", render: (row) => new Date(row.createdAt).toLocaleDateString() },
  ]

  if (isLoading) return <Skeleton className="h-48" />
  if (isError) return <EmptyState title="Unable to load payouts" />
  return data && data.data.length > 0 ? <DataTable columns={columns} data={data.data} /> : <EmptyState title="No payouts" />
}
