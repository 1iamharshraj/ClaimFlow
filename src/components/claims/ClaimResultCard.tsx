import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { ClaimAnalysisResponse } from "@/lib/types";
import { CheckCircle, XCircle } from "lucide-react";

type ClaimResultCardProps = {
  result: ClaimAnalysisResponse['data'];
};

export function ClaimResultCard({ result }: ClaimResultCardProps) {
  const isApproved = result?.claim_status?.status === "APPROVED";
  const formatCurrency = (amount: number | null | undefined) => {
    if (amount === null || amount === undefined) return "N/A";
    return `₹${new Intl.NumberFormat("en-IN", {
      maximumFractionDigits: 2,
      minimumFractionDigits: 2,
    }).format(amount)}`;
  };

  // Defensive checks for undefined/null values
  const icdCodes = result?.ICD_codes || [];
  const totalClaimedAmount = result?.total_claimed_amount;
  const claimStatus = result?.claim_status || { status: "UNKNOWN", approved_amount: 0, reasoning: "No reasoning provided" };
  const statusText = claimStatus.status || "UNKNOWN";
  const approvedAmount = claimStatus.approved_amount;
  const reasoning = claimStatus.reasoning || "No reasoning provided.";

  return (
    <Card className="animate-in fade-in-50 border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-lg">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
            <CardTitle className="text-lg">Analysis Result</CardTitle>
            <Badge variant={isApproved ? "default" : "destructive"} className={`text-sm ${isApproved ? 'bg-green-600 hover:bg-green-700' : ''}`}>
                {isApproved ? <CheckCircle className="mr-1 h-3 w-3" /> : <XCircle className="mr-1 h-3 w-3" />}
                {statusText}
            </Badge>
        </div>
        <CardDescription className="text-xs">
            AI-powered analysis of the provided claim document.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3">
        <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50 p-3">
                <p className="text-xs font-medium text-muted-foreground">Total Claimed</p>
                <p className="text-xl font-bold text-foreground">
                    {formatCurrency(totalClaimedAmount)}
                </p>
            </div>
            <div className="space-y-1 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50 p-3">
                <p className="text-xs font-medium text-muted-foreground">Approved Amount</p>
                <p className={`text-xl font-bold ${isApproved ? "text-green-600" : "text-destructive"}`}>
                    {formatCurrency(approvedAmount)}
                </p>
            </div>
        </div>
        <div className="space-y-2 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50 p-3">
            <p className="text-xs font-medium text-muted-foreground">ICD Codes</p>
            <div className="flex flex-wrap gap-1.5">
                {icdCodes.length > 0 ? icdCodes.map((code, index) => (
                    <Badge key={`${code}-${index}`} variant="secondary" className="text-xs">{code}</Badge>
                )) : <p className="text-xs text-muted-foreground">No ICD codes found.</p>}
            </div>
        </div>
        <div className="space-y-2 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50 p-3">
            <p className="text-xs font-medium text-muted-foreground">Reasoning</p>
            <p className="text-sm text-foreground leading-relaxed">{reasoning}</p>
        </div>
      </CardContent>
    </Card>
  );
}
