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
} from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { ClaimResultCard } from "./ClaimResultCard";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { saveClaim } from "@/lib/firebase/firestore";

const formSchema = z.object({
  files: z.array(z.instanceof(File)).min(1, "Please upload at least one file."),
});

export function ClaimForm() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalyzeClaimOutput | null>(null);
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      files: [],
    }
  });
  
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: (acceptedFiles) => {
      const currentFiles = form.getValues("files") || [];
      form.setValue("files", [...currentFiles, ...acceptedFiles], { shouldValidate: true });
    },
    accept: {
      'image/*': ['.jpeg', '.png', '.jpg'],
      'application/pdf': ['.pdf'],
    },
    multiple: true
  });

  const selectedFiles = form.watch("files");

  const removeFile = (index: number) => {
    const currentFiles = [...(form.getValues("files") || [])];
    currentFiles.splice(index, 1);
    form.setValue("files", currentFiles, { shouldValidate: true });
  }

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setLoading(true);
    setResult(null);

    const fileDataUris = await Promise.all(values.files.map(file => {
      return new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = (error) => reject(error);
      });
    }));

    try {
        const actionResult = await analyzeClaimAction({ fileDataUris });

        if (actionResult.success && actionResult.data) {
            setResult(actionResult.data);
            try {
            await saveClaim("Multiple Files Uploaded", actionResult.data);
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
    } catch (error) {
        toast({
            variant: "destructive",
            title: "File Processing Error",
            description: "There was an error processing the uploaded files.",
        });
    } finally {
        setLoading(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Submit a New Claim</CardTitle>
        <CardDescription>
            Upload one or more images or PDFs of your medical claim documents below.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            <FormField
              control={form.control}
              name="files"
              render={() => (
                <FormItem>
                  <FormLabel>Claim Documents</FormLabel>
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
                          {isDragActive ? 'Drop the files here...' : "Drag 'n' drop files here, or click to select files"}
                        </p>
                        <p className="text-xs text-muted-foreground">Image or PDF files are accepted.</p>
                      </div>

                      {selectedFiles.length > 0 && (
                        <div className="mt-4 space-y-2">
                            {selectedFiles.map((file, index) => (
                                <div key={index} className="flex items-center justify-between p-3 border rounded-lg bg-secondary">
                                    <div className="flex items-center gap-3">
                                    <FileIcon className="h-6 w-6 text-secondary-foreground" />
                                    <div className="text-sm">
                                        <p className="font-medium">{file.name}</p>
                                        <p className="text-muted-foreground">{(file.size / 1024).toFixed(2)} KB</p>
                                    </div>
                                    </div>
                                    <Button variant="ghost" size="icon" onClick={() => removeFile(index)}>
                                    <X className="h-4 w-4" />
                                    </Button>
                                </div>
                            ))}
                        </div>
                      )}
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" disabled={loading || selectedFiles.length === 0}>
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
