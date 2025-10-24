"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Loader2 } from "lucide-react";

import { analyzeClaimAction } from "@/app/actions";
import { useAuth } from "@/lib/hooks/use-auth";
import { saveClaim } from "@/lib/firebase/firestore";
import type { AnalyzeClaimOutput } from "@/ai/flows/analyze-claim-and-generate-json";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { ClaimResultCard } from "./ClaimResultCard";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

const formSchema = z.object({
  ocrText: z
    .string()
    .min(50, { message: "Claim text must be at least 50 characters." }),
});

export function ClaimForm() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalyzeClaimOutput | null>(null);
  const { user } = useAuth();
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      ocrText: "",
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setLoading(true);
    setResult(null);

    const actionResult = await analyzeClaimAction({ ocrText: values.ocrText });

    if (actionResult.success && actionResult.data) {
      setResult(actionResult.data);
      if (user) {
        try {
          await saveClaim(user.uid, values.ocrText, actionResult.data);
        } catch (error) {
           toast({
            variant: "destructive",
            title: "Error Saving Claim",
            description: "The analysis was successful, but the claim could not be saved to your history.",
          });
        }
      }
    } else {
      toast({
        variant: "destructive",
        title: "Analysis Failed",
        description: actionResult.error || "An unknown error occurred during analysis.",
      });
    }

    setLoading(false);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Submit a New Claim</CardTitle>
        <CardDescription>
            Paste the combined OCR text from the medical claim document below.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            <FormField
              control={form.control}
              name="ocrText"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Claim Document Text</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Paste discharge summaries, prescriptions, and claim lists here..."
                      className="min-h-[200px]"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    The more complete the text, the more accurate the analysis.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Analyze Claim
            </Button>
          </form>
        </Form>

        {result && <ClaimResultCard result={result} />}
      </CardContent>
    </Card>
  );
}
