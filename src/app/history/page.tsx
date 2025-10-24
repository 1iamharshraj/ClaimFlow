import { ClaimHistoryClient } from "@/components/claims/ClaimHistoryClient";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function HistoryPage() {
  return (
    <div className="container mx-auto">
      <Card>
        <CardHeader>
          <CardTitle>Claim History</CardTitle>
          <CardDescription>
            A record of all the claims you have submitted for analysis.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ClaimHistoryClient />
        </CardContent>
      </Card>
    </div>
  );
}
