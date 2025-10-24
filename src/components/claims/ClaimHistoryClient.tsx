"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/lib/hooks/use-auth";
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
  const { user } = useAuth();
  const [claims, setClaims] = useState<Claim[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchClaims() {
      if (user) {
        try {
          const userClaims = await getClaims(user.uid);
          setClaims(userClaims);
        } catch (error) {
          console.error("Failed to fetch claims:", error);
        } finally {
          setLoading(false);
        }
      }
    }
    fetchClaims();
  }, [user]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
    }).format(amount);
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
            const isApproved = claim.analysis.Claim_Status === "APPROVED";
            return (
                <TableRow key={claim.id}>
                <TableCell className="font-medium">
                    {claim.createdAt ? format(claim.createdAt.toDate(), "MMM d, yyyy") : 'N/A'}
                </TableCell>
                <TableCell>
                    <Badge variant={isApproved ? "default" : "destructive"} className={isApproved ? 'bg-green-600 hover:bg-green-700' : ''}>
                        {isApproved ? <CheckCircle className="mr-1 h-3 w-3" /> : <XCircle className="mr-1 h-3 w-3" />}
                        {claim.analysis.Claim_Status}
                    </Badge>
                </TableCell>
                <TableCell>
                    <div className="flex flex-wrap gap-1">
                        {claim.analysis.ICD_Codes.slice(0, 3).map(code => (
                            <Badge key={code} variant="secondary">{code}</Badge>
                        ))}
                        {claim.analysis.ICD_Codes.length > 3 && (
                            <Badge variant="outline">+{claim.analysis.ICD_Codes.length - 3}</Badge>
                        )}
                    </div>
                </TableCell>
                <TableCell className="text-right">{formatCurrency(claim.analysis.Total_Claimed_Amount)}</TableCell>
                <TableCell className="text-right font-semibold">{formatCurrency(claim.analysis.Approved_Amount)}</TableCell>
                </TableRow>
            )
            })}
        </TableBody>
        </Table>
    </div>
  );
}
