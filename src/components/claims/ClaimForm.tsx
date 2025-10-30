"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Loader2, UploadCloud, File as FileIcon, X, FileText, Image as ImageIcon, AlertCircle, CheckCircle } from "lucide-react";
import { useDropzone } from "react-dropzone";

import type { ClaimAnalysisResponse, ClaimFormData } from "@/lib/types";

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
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { saveClaim } from "@/lib/firebase/firestore";

const formSchema = z.object({
  claim_doc_img: z.array(z.instanceof(File)).optional(),
  prescription_img: z.array(z.instanceof(File)).optional(),
  discharge_pdf: z.array(z.instanceof(File)).optional(),
}).refine(
  (data) => 
    (data.claim_doc_img && data.claim_doc_img.length > 0) ||
    (data.prescription_img && data.prescription_img.length > 0) ||
    (data.discharge_pdf && data.discharge_pdf.length > 0),
  {
    message: "Please upload at least one file from any category.",
    path: ["claim_doc_img"],
  }
);

// Helper function to format file size
const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
  if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  return (bytes / (1024 * 1024 * 1024)).toFixed(2) + ' GB';
};

// Helper function to get file icon
const getFileIcon = (fileName: string) => {
  const ext = fileName.split('.').pop()?.toLowerCase();
  if (['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'jfif'].includes(ext || '')) {
    return <ImageIcon className="h-4 w-4 text-blue-500" />;
  } else if (ext === 'pdf') {
    return <FileText className="h-4 w-4 text-red-500" />;
  }
  return <FileIcon className="h-4 w-4 text-gray-500" />;
};

type Session = {
  id: string;
  timestamp: Date;
  result: ClaimAnalysisResponse['data'];
  fileCount: number;
};

export function ClaimForm() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ClaimAnalysisResponse['data'] | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      claim_doc_img: [],
      prescription_img: [],
      discharge_pdf: [],
    }
  });

  const createDropzone = (fieldName: keyof ClaimFormData) => {
    return useDropzone({
      onDrop: (acceptedFiles) => {
        const currentFiles = form.getValues(fieldName) || [];
        form.setValue(fieldName, [...currentFiles, ...acceptedFiles], { shouldValidate: true });
      },
      // Accept all file types
      accept: undefined,
      multiple: true,
      maxSize: 100 * 1024 * 1024, // 100MB per file
    });
  };

  const claimDocDropzone = createDropzone('claim_doc_img');
  const prescriptionDropzone = createDropzone('prescription_img');
  const dischargeDropzone = createDropzone('discharge_pdf');

  const removeFile = (fieldName: keyof ClaimFormData, index: number) => {
    const currentFiles = [...(form.getValues(fieldName) || [])];
    currentFiles.splice(index, 1);
    form.setValue(fieldName, currentFiles, { shouldValidate: true });
  }

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setLoading(true);
    setResult(null);

    try {
      // Create FormData for direct API call
      const formData = new FormData();
      
      // Add claim document images - use the same field name for all files
      (values.claim_doc_img || []).forEach((file) => {
        formData.append('claim_doc_img', file);
      });
      
      // Add prescription images
      (values.prescription_img || []).forEach((file) => {
        formData.append('prescription_img', file);
      });
      
      // Add discharge PDFs
      (values.discharge_pdf || []).forEach((file) => {
        formData.append('discharge_pdf', file);
      });

      console.log('Sending files to API:', {
        claim_doc_img: values.claim_doc_img?.length || 0,
        prescription_img: values.prescription_img?.length || 0,
        discharge_pdf: values.discharge_pdf?.length || 0
      });

      // Call Next.js API route (which proxies to Flask)
      const response = await fetch('/api/analyze-claim', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('API Error Response:', errorText);
        throw new Error(`API request failed (${response.status}): ${errorText || response.statusText}`);
      }

      const apiResult = await response.json();
      console.log('API Success Response:', apiResult);
      
      if (apiResult.status === 'success') {
        // Validate that we have at least some data
        if (!apiResult.data) {
          toast({
            variant: "destructive",
            title: "Invalid Response",
            description: "API returned success but no data was provided.",
          });
          return;
        }

        setResult(apiResult.data);
        
        // Create a new session
        const newSession: Session = {
          id: Date.now().toString(),
          timestamp: new Date(),
          result: apiResult.data,
          fileCount: totalFiles
        };
        
        setSessions(prev => [newSession, ...prev]);
        setCurrentSessionId(newSession.id);
        
        // Only save if we have meaningful data
        if (apiResult.data.claim_status || apiResult.data.ICD_codes) {
          try {
            await saveClaim("Claim Analysis", apiResult.data);
            toast({
              title: "Success",
              description: "Claim analyzed and saved to history.",
            });
          } catch (error) {
            console.error('Error saving claim:', error);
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
          description: apiResult.message || "API returned error status",
        });
      }
    } catch (error) {
      console.error('Error in form submission:', error);
      toast({
        variant: "destructive",
        title: "File Processing Error",
        description: error instanceof Error ? error.message : "There was an error processing the uploaded files.",
      });
    } finally {
      setLoading(false);
    }
  }

  const renderFileUpload = (
    fieldName: keyof ClaimFormData,
    label: string,
    icon: React.ReactNode,
    dropzone: ReturnType<typeof useDropzone>
  ) => {
    const files = form.watch(fieldName) || [];
    
    return (
      <FormField
        control={form.control}
        name={fieldName}
        render={() => (
          <FormItem className="space-y-2">
            <FormLabel className="flex items-center gap-2 text-sm font-medium">
              {icon}
              {label}
            </FormLabel>
            <FormControl>
              <div>
                <div
                  {...dropzone.getRootProps()}
                  className={`flex items-center gap-3 px-4 py-3 border-2 border-dashed rounded-md cursor-pointer transition-colors ${
                    dropzone.isDragActive ? 'border-primary bg-primary/5' : 'border-input hover:border-primary/50 hover:bg-accent/50'
                  }`}
                >
                  <input {...dropzone.getInputProps()} />
                  <UploadCloud className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-muted-foreground truncate">
                      {dropzone.isDragActive ? 'Drop files here...' : "Click or drag to upload any document type"}
                    </p>
                  </div>
                  <span className="text-xs text-muted-foreground whitespace-nowrap">Max 100MB</span>
                </div>

                {files.length > 0 && (
                  <div className="mt-2 space-y-1">
                    {files.map((file, index) => (
                      <div key={index} className="flex items-center justify-between p-2 border rounded-md bg-secondary/50 hover:bg-secondary transition-colors">
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          {getFileIcon(file.name)}
                          <div className="text-xs min-w-0 flex-1">
                            <p className="font-medium truncate" title={file.name}>{file.name}</p>
                            <p className="text-muted-foreground">{formatFileSize(file.size)}</p>
                          </div>
                        </div>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-7 w-7 flex-shrink-0"
                          onClick={() => removeFile(fieldName, index)}
                          type="button"
                        >
                          <X className="h-3 w-3" />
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
    );
  };

  const totalFiles = (form.watch('claim_doc_img')?.length || 0) + 
                    (form.watch('prescription_img')?.length || 0) + 
                    (form.watch('discharge_pdf')?.length || 0);

  const totalSize = [...(form.watch('claim_doc_img') || []), ...(form.watch('prescription_img') || []), ...(form.watch('discharge_pdf') || [])].reduce((acc, file) => acc + file.size, 0);

  const formatCurrency = (amount: number | null | undefined) => {
    if (amount === null || amount === undefined) return "₹0.00";
    return `₹${new Intl.NumberFormat("en-IN", {
      maximumFractionDigits: 2,
      minimumFractionDigits: 2,
    }).format(amount)}`;
  };

  const loadSession = (session: Session) => {
    setResult(session.result);
    setCurrentSessionId(session.id);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Left Column - Upload Form */}
        <Card className="h-fit">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Submit a New Claim</CardTitle>
            <CardDescription className="text-xs">
              Upload medical documents. Accepts any type (images, PDFs, etc.). Max 100MB per file.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
                <div className="space-y-3">
                  {renderFileUpload(
                    'claim_doc_img',
                    'Claim Documents',
                    <FileText className="h-3.5 w-3.5" />,
                    claimDocDropzone
                  )}
                  
                  {renderFileUpload(
                    'prescription_img',
                    'Prescription Documents',
                    <ImageIcon className="h-3.5 w-3.5" />,
                    prescriptionDropzone
                  )}
                  
                  {renderFileUpload(
                    'discharge_pdf',
                    'Discharge Summary',
                    <FileText className="h-3.5 w-3.5" />,
                    dischargeDropzone
                  )}
                </div>

                {totalFiles > 0 && (
                  <Alert className="py-2 bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-900">
                    <AlertCircle className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                    <AlertDescription className="text-xs text-blue-800 dark:text-blue-300">
                      {totalFiles} file{totalFiles !== 1 ? 's' : ''} ready ({formatFileSize(totalSize)})
                    </AlertDescription>
                  </Alert>
                )}
                
                <Button 
                  type="submit" 
                  disabled={loading || totalFiles === 0}
                  className="w-full"
                  size="sm"
                >
                  {loading && <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />}
                  {loading ? 'Analyzing...' : 'Analyze Claim'}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        {/* Right Column - Results */}
        <div>
          {result ? (
            <ClaimResultCard result={result} />
          ) : (
            <Card className="h-full flex items-center justify-center">
              <CardContent className="text-center py-12">
                <div className="text-muted-foreground">
                  <FileText className="h-12 w-12 mx-auto mb-3 opacity-20" />
                  <p className="text-sm font-medium">No Analysis Yet</p>
                  <p className="text-xs mt-1">Upload and analyze documents to see results here</p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Session History */}
      {sessions.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Session History ({sessions.length})</CardTitle>
            <CardDescription className="text-xs">Click on a session to view its results</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {sessions.map((session) => {
                const isActive = session.id === currentSessionId;
                const isApproved = session.result?.claim_status?.status === "APPROVED";
                return (
                  <button
                    key={session.id}
                    onClick={() => loadSession(session)}
                    className={`w-full text-left p-3 rounded-lg border transition-colors ${
                      isActive 
                        ? 'border-primary bg-primary/5' 
                        : 'border-border hover:border-primary/50 hover:bg-accent/50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-medium">
                            {new Date(session.timestamp).toLocaleString('en-IN', { 
                              month: 'short', 
                              day: 'numeric',
                              hour: '2-digit', 
                              minute: '2-digit' 
                            })}
                          </p>
                          <Badge 
                            variant={isApproved ? "default" : "destructive"} 
                            className={`text-xs ${isApproved ? 'bg-green-600' : ''}`}
                          >
                            {session.result?.claim_status?.status || "UNKNOWN"}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-3 mt-1">
                          <p className="text-xs text-muted-foreground">
                            {session.fileCount} file{session.fileCount !== 1 ? 's' : ''}
                          </p>
                          <p className="text-xs font-medium">
                            {formatCurrency(session.result?.total_claimed_amount)}
                          </p>
                          <p className="text-xs font-medium text-green-600">
                            → {formatCurrency(session.result?.claim_status?.approved_amount)}
                          </p>
                        </div>
                      </div>
                      {isActive && (
                        <div className="ml-2">
                          <CheckCircle className="h-4 w-4 text-primary" />
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
