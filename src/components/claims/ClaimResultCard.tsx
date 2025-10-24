import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { AnalyzeClaimOutput } from "@/ai/flows/analyze-claim-and-generate-json";
import { CheckCircle, XCircle } from "lucide-react";

type ClaimResultCardProps = {
  result: AnalyzeClaimOutput;
};

export function ClaimResultCard({ result }: ClaimResultCardProps) {
  const isApproved = result.Claim_Status === "APPROVED";
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
    }).format(amount);
  };

  return (
    <Card className="mt-8 animate-in fade-in-50">
      <CardHeader>
        <div className="flex items-center justify-between">
            <CardTitle>Analysis Result</CardTitle>
            <Badge variant={isApproved ? "default" : "destructive"} className={`text-base ${isApproved ? 'bg-green-600 hover:bg-green-700' : ''}`}>
                {isApproved ? <CheckCircle className="mr-2 h-4 w-4" /> : <XCircle className="mr-2 h-4 w-4" />}
                {result.Claim_Status}
            </Badge>
        </div>
        <CardDescription>
            AI-powered analysis of the provided claim document.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="space-y-1 rounded-lg border bg-card p-3">
                <p className="font-medium text-muted-foreground">Total Claimed Amount</p>
                <p className="text-2xl font-bold text-foreground">
                    {formatCurrency(result.Total_Claimed_Amount)}
                </p>
            </div>
            <div className="space-y-1 rounded-lg border bg-card p-3">
                <p className="font-medium text-muted-foreground">Approved Amount</p>
                <p className={`text-2xl font-bold ${isApproved ? "text-green-600" : "text-destructive"}`}>
                    {formatCurrency(result.Approved_Amount)}
                </p>
            </div>
        </div>
        <div className="space-y-1 rounded-lg border bg-card p-3">
            <p className="font-medium text-muted-foreground">ICD Codes</p>
            <div className="flex flex-wrap gap-2">
                {result.ICD_Codes.length > 0 ? result.ICD_Codes.map(code => (
                    <Badge key={code} variant="secondary">{code}</Badge>
                )) : <p className="text-muted-foreground">No codes found.</p>}
            </div>
        </div>
        <div className="space-y-1 rounded-lg border bg-card p-3">
            <p className="font-medium text-muted-foreground">Reasoning</p>
            <p className="text-foreground">{result.Reasoning}</p>
        </div>
      </CardContent>
    </Card>
  );
}
