
"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Loader2, UploadCloud, File as FileIcon, X } from "lucide-react";
import { useDropzone } from "react-dropzone";

import { analyzeClaimAction } from "@/app/actions";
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
import { useToast } from "@/hooks/use-toast";
import { ClaimResultCard } from "./ClaimResultCard";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { saveClaim } from "@/lib/firebase/firestore";

const formSchema = z.object({
  file: z.instanceof(File).refine(file => file.size > 0, { message: "Please upload a file." }),
});

export function ClaimForm() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalyzeClaimOutput | null>(null);
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
  });
  
  const { getRootProps, getInputProps, isDragActive, acceptedFiles } = useDropzone({
    onDrop: (acceptedFiles) => {
      form.setValue("file", acceptedFiles[0], { shouldValidate: true });
    },
    accept: {
      'image/*': ['.jpeg', '.png', '.jpg'],
      'application/pdf': ['.pdf'],
    },
    multiple: false
  });

  const selectedFile = form.watch("file");

  const removeFile = () => {
    form.resetField("file");
  }

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setLoading(true);
    setResult(null);

    const reader = new FileReader();
    reader.readAsDataURL(values.file);
    reader.onload = async () => {
      const fileDataUri = reader.result as string;

      const actionResult = await analyzeClaimAction({ fileDataUri });

      if (actionResult.success && actionResult.data) {
        setResult(actionResult.data);
        try {
          // We are not saving the ocrText anymore as we don't have it on the client
          await saveClaim("Uploaded File", actionResult.data);
        } catch (error) {
           toast({
            variant: "destructive",
            title: "Error Saving Claim",
            description: "The analysis was successful, but the claim could not be saved to your history.",
          });
        }
      } else {
        toast({
          variant: "destructive",
          title: "Analysis Failed",
          description: actionResult.error || "An unknown error occurred during analysis.",
        });
      }
      setLoading(false);
    };
    reader.onerror = () => {
        toast({
            variant: "destructive",
            title: "File Read Error",
            description: "Could not read the uploaded file.",
        });
        setLoading(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Submit a New Claim</CardTitle>
        <CardDescription>
            Upload an image or PDF of your medical claim document below.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            <FormField
              control={form.control}
              name="file"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Claim Document</FormLabel>
                  <FormControl>
                    <div>
                      <div
                        {...getRootProps()}
                        className={`flex justify-center items-center flex-col p-8 border-2 border-dashed rounded-lg cursor-pointer transition-colors ${
                          isDragActive ? 'border-primary bg-primary/10' : 'border-input hover:border-primary/50'
                        }`}
                      >
                        <input {...getInputProps()} />
                        <UploadCloud className="w-12 h-12 text-muted-foreground" />
                        <p className="mt-2 text-sm text-muted-foreground">
                          {isDragActive ? 'Drop the file here...' : "Drag 'n' drop a file here, or click to select a file"}
                        </p>
                        <p className="text-xs text-muted-foreground">Image or PDF files are accepted.</p>
                      </div>
                      {selectedFile && (
                        <div className="mt-4 flex items-center justify-between p-3 border rounded-lg bg-secondary">
                          <div className="flex items-center gap-3">
                            <FileIcon className="h-6 w-6 text-secondary-foreground" />
                            <div className="text-sm">
                              <p className="font-medium">{selectedFile.name}</p>
                              <p className="text-muted-foreground">{(selectedFile.size / 1024).toFixed(2)} KB</p>
                            </div>
                          </div>
                          <Button variant="ghost" size="icon" onClick={removeFile}>
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      )}
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" disabled={loading || !selectedFile}>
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

