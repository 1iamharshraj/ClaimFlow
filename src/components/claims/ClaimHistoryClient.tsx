"use client";

import { useState, useEffect } from "react";
import { getClaims } from "@/lib/firebase/firestore";
import type { Claim } from "@/lib/types";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import { CheckCircle, XCircle } from "lucide-react";

export function ClaimHistoryClient() {
  const [claims, setClaims] = useState<Claim[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchClaims() {
      try {
        const userClaims = await getClaims();
        setClaims(userClaims);
      } catch (error) {
        console.error("Failed to fetch claims:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchClaims();
  }, []);

  const formatCurrency = (amount: number | null | undefined) => {
    if (amount === null || amount === undefined) return "N/A";
    return `${new Intl.NumberFormat("en-IN", {
      maximumFractionDigits: 2,
      minimumFractionDigits: 2,
    }).format(amount)}`;
  };
  
  if (loading) {
    return (
        <div className="space-y-2">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
        </div>
    );
  }

  if (claims.length === 0) {
    return (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed p-12 text-center">
            <h3 className="text-2xl font-bold tracking-tight">No claims found</h3>
            <p className="text-sm text-muted-foreground">You have not submitted any claims yet.</p>
        </div>
    )
  }

  return (
    <div className="rounded-lg border">
        <Table>
        <TableHeader>
            <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>ICD Codes</TableHead>
            <TableHead className="text-right">Claimed</TableHead>
            <TableHead className="text-right">Approved</TableHead>
            </TableRow>
        </TableHeader>
        <TableBody>
            {claims.map((claim) => {
            const icdCodes = claim.analysis?.ICD_codes || [];
            const claimStatus = claim.analysis?.claim_status;
            const isApproved = claimStatus?.status === "APPROVED";
            const statusText = claimStatus?.status || "UNKNOWN";
            return (
                <TableRow key={claim.id}>
                <TableCell className="font-medium">
                    {claim.createdAt ? format(claim.createdAt.toDate(), "MMM d, yyyy") : 'N/A'}
                </TableCell>
                <TableCell>
                    <Badge variant={isApproved ? "default" : "destructive"} className={isApproved ? 'bg-green-600 hover:bg-green-700' : ''}>
                        {isApproved ? <CheckCircle className="mr-1 h-3 w-3" /> : <XCircle className="mr-1 h-3 w-3" />}
                        {statusText}
                    </Badge>
                </TableCell>
                <TableCell>
                    <div className="flex flex-wrap gap-1">
                        {icdCodes.length > 0 ? (
                          <>
                            {icdCodes.slice(0, 3).map((code, index) => (
                                <Badge key={`${code}-${index}`} variant="secondary">{code}</Badge>
                            ))}
                            {icdCodes.length > 3 && (
                                <Badge variant="outline">+{icdCodes.length - 3}</Badge>
                            )}
                          </>
                        ) : (
                          <span className="text-xs text-muted-foreground">None</span>
                        )}
                    </div>
                </TableCell>
                <TableCell className="text-right">{formatCurrency(claim.analysis?.total_claimed_amount)}</TableCell>
                <TableCell className="text-right font-semibold">{formatCurrency(claimStatus?.approved_amount)}</TableCell>
                </TableRow>
            )
            })}
        </TableBody>
        </Table>
    </div>
  );
}
