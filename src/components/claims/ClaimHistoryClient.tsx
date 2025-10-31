"use client";

import { useState, useEffect } from "react";
import { getClaims } from "@/lib/firebase/firestore";
import { getChatSessions } from "@/lib/storage";
import type { Claim } from "@/lib/types";
import type { ChatSession } from "@/lib/storage";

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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { format } from "date-fns";
import { CheckCircle, XCircle, FileText, TrendingUp, TrendingDown, DollarSign } from "lucide-react";

export function ClaimHistoryClient() {
  const [claims, setClaims] = useState<Claim[]>([]);
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const userClaims = await getClaims();
        setClaims(userClaims);
        
        // Load chat sessions from localStorage
        const chatSessions = getChatSessions();
        setSessions(chatSessions);
      } catch (error) {
        console.error("Failed to fetch claims:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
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

  // Calculate aggregation statistics
  const totalClaimedAmount = claims.reduce((sum, claim) => sum + (claim.analysis?.total_claimed_amount || 0), 0);
  const totalApprovedAmount = claims.reduce((sum, claim) => sum + (claim.analysis?.claim_status?.approved_amount || 0), 0);
  const approvedClaims = claims.filter(claim => claim.analysis?.claim_status?.status === "APPROVED").length;
  const totalClaims = claims.length;
  const approvalRate = totalClaims > 0 ? (approvedClaims / totalClaims * 100).toFixed(1) : 0;

  // Calculate session statistics
  const totalSessions = sessions.length;
  const completedSessions = sessions.filter(s => s.result).length;

  if (claims.length === 0 && sessions.length === 0) {
    return (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed p-12 text-center">
            <h3 className="text-2xl font-bold tracking-tight">No claims found</h3>
            <p className="text-sm text-muted-foreground">You have not submitted any claims yet.</p>
        </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Aggregation Cards */}
      {(claims.length > 0 || sessions.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {claims.length > 0 && (
            <>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Total Claims</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    <span className="text-2xl font-bold">{totalClaims}</span>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Total Claimed</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                    <span className="text-2xl font-bold">₹{formatCurrency(totalClaimedAmount)}</span>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Total Approved</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    <span className="text-2xl font-bold text-green-600">₹{formatCurrency(totalApprovedAmount)}</span>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Approval Rate</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-blue-600" />
                    <span className="text-2xl font-bold">{approvalRate}%</span>
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </div>
      )}

      {/* Dashboard View for Sessions */}
      {sessions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recent Check Coverage Sessions</CardTitle>
            <CardDescription>
              {completedSessions} of {totalSessions} sessions completed
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[300px]">
              <div className="space-y-4">
                {sessions.map((session) => {
                  const status = session.result?.claim_status?.status;
                  const isApproved = status === 'APPROVED';
                  const totalClaimed = session.result?.total_claimed_amount || 0;
                  
                  return (
                    <div key={session.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-gradient-to-br from-indigo-100 to-purple-100 dark:from-indigo-900/30 dark:to-purple-900/30">
                          <FileText className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                        </div>
                        <div>
                          <p className="font-medium">{session.title}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(session.updatedAt).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        {status && (
                          <Badge variant={isApproved ? "default" : "destructive"} className={isApproved ? 'bg-green-600 hover:bg-green-700' : ''}>
                            {isApproved ? <CheckCircle className="w-3 h-3 mr-1" /> : <XCircle className="w-3 h-3 mr-1" />}
                            {status}
                          </Badge>
                        )}
                        {totalClaimed > 0 && (
                          <span className="text-sm font-semibold">
                            ₹{totalClaimed.toLocaleString('en-IN')}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      )}

      {/* Claims Table */}
      {claims.length > 0 && (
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
      )}
    </div>
  );
}
