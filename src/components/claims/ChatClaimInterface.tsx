"use client";

import { useState, useEffect, useRef } from "react";
import { 
  Loader2, 
  UploadCloud, 
  X, 
  Send, 
  Plus,
  Trash2,
  FileText,
  Sparkles,
  FileCheck,
  Image as ImageIcon,
  File as FileIcon,
  Clock,
  CheckCircle,
  XCircle,
  ArrowRight
} from "lucide-react";
import { useDropzone } from "react-dropzone";

import type { ClaimAnalysisResponse } from "@/lib/types";
import { 
  getChatSessions, 
  saveChatSession, 
  deleteChatSession,
  generateSessionTitle,
  type ChatSession,
  type ChatMessage 
} from "@/lib/storage";
import { formatFileSize } from "@/lib/utils";

import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { ChatMessageComponent } from "./ChatMessage";
import { ClaimResultCard } from "./ClaimResultCard";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface CategorizedFile {
  file: File;
  category: 'claim_doc_img' | 'prescription_img' | 'discharge_pdf';
  status: 'pending' | 'categorized' | 'error';
}

export function ChatClaimInterface() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [categorizing, setCategorizing] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<CategorizedFile[]>([]);
  const { toast } = useToast();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load sessions on mount
  useEffect(() => {
    const loadedSessions = getChatSessions();
    setSessions(loadedSessions);
  }, []);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [currentSessionId, sessions]);

  const currentSession = sessions.find(s => s.id === currentSessionId) || null;

  const createNewSession = () => {
    const newSession: ChatSession = {
      id: Date.now().toString(),
      title: "Check Coverage",
      createdAt: Date.now(),
      updatedAt: Date.now(),
      messages: [],
    };
    saveChatSession(newSession);
    setSessions([newSession, ...sessions]);
    setCurrentSessionId(newSession.id);
    setUploadedFiles([]);
  };

  const deleteSession = (sessionId: string) => {
    deleteChatSession(sessionId);
    const updated = sessions.filter(s => s.id !== sessionId);
    setSessions(updated);
    if (currentSessionId === sessionId) {
      setCurrentSessionId(null);
    }
  };

  // Convert file to data URI
  const fileToDataUri = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  // Categorize a single file using LLM
  const categorizeFile = async (file: File): Promise<'claim_doc_img' | 'prescription_img' | 'discharge_pdf'> => {
    try {
      const fileDataUri = await fileToDataUri(file);
      
      const response = await fetch('/api/categorize-documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileDataUri,
          fileName: file.name,
        }),
      });

      if (!response.ok) {
        throw new Error('Categorization failed');
      }

      const result = await response.json();
      if (result.status === 'success' && result.data) {
        return result.data.category;
      }
      
      // Fallback: use file extension as heuristic
      const ext = file.name.toLowerCase().split('.').pop() || '';
      if (ext === 'pdf') return 'discharge_pdf';
      return 'claim_doc_img';
    } catch (error) {
      console.error('Error categorizing file:', error);
      // Fallback categorization
      const ext = file.name.toLowerCase().split('.').pop() || '';
      if (file.name.toLowerCase().includes('prescription') || file.name.toLowerCase().includes('rx')) {
        return 'prescription_img';
      }
      if (ext === 'pdf' || file.name.toLowerCase().includes('discharge')) {
        return 'discharge_pdf';
      }
      return 'claim_doc_img';
    }
  };

  // Handle file drop - auto-categorize files
  const mainDropzone = useDropzone({
    onDrop: async (acceptedFiles) => {
      setCategorizing(true);
      
      // Add files as pending
      const newFiles: CategorizedFile[] = acceptedFiles.map(file => ({
        file,
        category: 'claim_doc_img' as const,
        status: 'pending' as const,
      }));
      
      setUploadedFiles(prev => [...prev, ...newFiles]);

      // Categorize each file
      const categorizedFiles: CategorizedFile[] = await Promise.all(
        newFiles.map(async (fileObj) => {
          try {
            const category = await categorizeFile(fileObj.file);
            return {
              ...fileObj,
              category,
              status: 'categorized' as const,
            };
          } catch (error) {
            return {
              ...fileObj,
              category: 'claim_doc_img' as const,
              status: 'error' as const,
            };
          }
        })
      );

      setUploadedFiles(prev => {
        const updated = [...prev];
        categorizedFiles.forEach((categorized, index) => {
          const originalIndex = prev.length - newFiles.length + index;
          updated[originalIndex] = categorized;
        });
        return updated;
      });

      setCategorizing(false);
      
      toast({
        title: "Files Categorized",
        description: `${acceptedFiles.length} file${acceptedFiles.length !== 1 ? 's' : ''} automatically categorized and ready to analyze.`,
      });
    },
    accept: undefined,
    multiple: true,
    maxSize: 100 * 1024 * 1024,
  });

  const removeFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
  };

  async function handleAnalyze() {
    if (!currentSessionId || uploadedFiles.length === 0) return;

    setLoading(true);
    const session = sessions.find(s => s.id === currentSessionId);
    if (!session) return;

    // Group files by category
    const categorized: Record<string, File[]> = {
      claim_doc_img: [],
      prescription_img: [],
      discharge_pdf: [],
    };

    uploadedFiles.forEach(({ file, category }) => {
      categorized[category].push(file);
    });

    const allFiles = uploadedFiles.map(f => f.file);

    // Create user message
    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: `Analyzing ${allFiles.length} automatically categorized document${allFiles.length !== 1 ? 's' : ''}...`,
      timestamp: Date.now(),
      files: allFiles.map(file => ({
        name: file.name,
        size: file.size,
        type: file.type,
      })),
    };

    session.messages.push(userMessage);
    saveChatSession(session);
    setSessions([...sessions]);

    // Create FormData
    const formData = new FormData();
    categorized.claim_doc_img.forEach((file) => {
      formData.append('claim_doc_img', file);
    });
    categorized.prescription_img.forEach((file) => {
      formData.append('prescription_img', file);
    });
    categorized.discharge_pdf.forEach((file) => {
      formData.append('discharge_pdf', file);
    });

    try {
      const response = await fetch('/api/analyze-claim', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`API request failed: ${response.status}`);
      }

      const apiResult = await response.json();
      
      if (apiResult.status === 'success' && apiResult.data) {
        const status = apiResult.data.claim_status?.status || 'Pending';
        const amount = apiResult.data.total_claimed_amount || 0;
        const approved = apiResult.data.claim_status?.approved_amount || 0;
        const reasoning = apiResult.data.claim_status?.reasoning || 'Analysis complete.';
        
        const assistantMessage: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: `Claim Analysis Complete\n\nStatus: ${status}\nTotal Claimed: ₹${amount.toLocaleString('en-IN')}\nApproved Amount: ₹${approved.toLocaleString('en-IN')}\n\n${reasoning}`,
          timestamp: Date.now(),
        };

        session.messages.push(assistantMessage);
        session.result = apiResult.data;
        session.title = generateSessionTitle(apiResult.data);
        session.updatedAt = Date.now();
        
        saveChatSession(session);
        setSessions([...sessions]);
        
        setUploadedFiles([]);
        
        toast({
          title: "Analysis Complete",
          description: `Claim ${status.toLowerCase()} successfully.`,
        });
      } else {
        throw new Error(apiResult.message || 'Unknown error');
      }
    } catch (error) {
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `Error: ${error instanceof Error ? error.message : 'Failed to analyze claim'}`,
        timestamp: Date.now(),
      };
      
      session.messages.push(errorMessage);
      saveChatSession(session);
      setSessions([...sessions]);
      
      toast({
        variant: "destructive",
        title: "Analysis Failed",
        description: error instanceof Error ? error.message : "Unknown error occurred",
      });
    } finally {
      setLoading(false);
    }
  }

  // Dashboard View - No session selected
  if (!currentSession) {
    return (
      <div className="h-full flex flex-col overflow-y-auto p-6 bg-gray-100 dark:bg-gray-950">
        {/* Header Row */}
        <div className="flex items-start justify-between mb-8 max-w-7xl mx-auto w-full">
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 dark:from-gray-100 dark:to-gray-300 bg-clip-text text-transparent mb-2">
              Analysis Dashboard
            </h1>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Manage and track your AI-powered claim analyses
            </p>
          </div>
          <Button
            onClick={createNewSession}
            className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white shadow-md hover:shadow-lg transition-all duration-200"
            size="lg"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Analysis
          </Button>
        </div>

        {/* Content Area */}
        {sessions.length === 0 ? (
          <div className="flex-1 flex items-center justify-center">
            <Card className="w-full max-w-3xl border border-gray-200 dark:border-gray-800 shadow-2xl bg-white dark:bg-gray-900 rounded-2xl">
              <CardContent className="p-12 text-center">
                <div className="relative mb-6 inline-block">
                  <div className="absolute inset-0 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full blur-3xl opacity-20 animate-pulse"></div>
                  <div className="relative bg-gradient-to-br from-indigo-500 to-purple-600 p-5 rounded-full">
                    <Sparkles className="w-10 h-10 text-white" />
                  </div>
                </div>
                <h3 className="text-2xl font-bold mb-3 bg-gradient-to-r from-indigo-600 to-purple-600 dark:from-indigo-400 dark:to-purple-400 bg-clip-text text-transparent">
                  No Active Analysis Sessions
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-8 max-w-sm mx-auto">
                  Start a new session to analyze claim documents intelligently.
                </p>
                <Button
                  onClick={createNewSession}
                  className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white shadow-md hover:shadow-lg transition-all duration-200"
                  size="lg"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Create new analysis Check Coverage
                </Button>
              </CardContent>
            </Card>
          </div>
        ) : (
          <ScrollArea className="flex-1">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-6 max-w-7xl mx-auto w-full px-6">
              {sessions.map((session) => {
                const status = session.result?.claim_status?.status;
                const isApproved = status === 'APPROVED';
                
                return (
                  <Card
                    key={session.id}
                    className="group cursor-pointer border border-gray-200 dark:border-gray-800 shadow-lg bg-white dark:bg-gray-900 rounded-2xl hover:shadow-xl hover:scale-[1.01] transition-all duration-200"
                    onClick={() => setCurrentSessionId(session.id)}
                  >
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <div className="p-2 rounded-lg bg-gradient-to-br from-indigo-100 to-purple-100 dark:from-indigo-900/30 dark:to-purple-900/30">
                            <FileText className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                          </div>
                          <CardTitle className="text-base font-semibold truncate">
                            {session.title}
                          </CardTitle>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-100 dark:hover:bg-red-900/20"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteSession(session.id);
                          }}
                        >
                          <Trash2 className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0 space-y-3">
                      <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                        <Clock className="w-3.5 h-3.5" />
                        <span>
                          {new Date(typeof session.updatedAt === 'number' ? session.updatedAt : Date.parse(session.updatedAt as any)).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </span>
                      </div>
                      
                      {status && (
                        <div className="flex items-center gap-2">
                          <Badge
                            variant={isApproved ? "default" : "destructive"}
                            className={`text-xs ${isApproved ? 'bg-green-600 hover:bg-green-700' : ''}`}
                          >
                            {isApproved ? (
                              <CheckCircle className="w-3 h-3 mr-1" />
                            ) : (
                              <XCircle className="w-3 h-3 mr-1" />
                            )}
                            {status}
                          </Badge>
                          {session.result?.total_claimed_amount && (
                            <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                              ₹{session.result.total_claimed_amount.toLocaleString('en-IN')}
                            </span>
                          )}
                        </div>
                      )}
                      
                      <div className="flex items-center gap-2 text-xs text-indigo-600 dark:text-indigo-400 font-medium pt-2 border-t border-gray-100 dark:border-gray-800">
                        <span>View Details</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </ScrollArea>
        )}
      </div>
    );
  }

  // Session Detail View - Session selected
  return (
    <div className="h-full flex flex-col overflow-hidden bg-gray-100 dark:bg-gray-950 overflow-y-auto">
      {/* Header Row for Session View */}
      <div className="flex items-center justify-between p-6 border-b border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900">
        <div>
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">{currentSession.title}</h2>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setCurrentSessionId(null)}
          className="text-gray-600 dark:text-gray-400"
        >
          ← Back to Dashboard
        </Button>
      </div>

      {/* Chat Messages */}
      <ScrollArea className="flex-1 py-6">
        <div className="w-full px-6 max-w-7xl mx-auto">
          {currentSession.messages.length === 0 ? (
            <div className="flex items-center justify-center h-full min-h-[400px]">
              <Card className="w-full max-w-2xl border border-gray-200 dark:border-gray-800 shadow-xl bg-white dark:bg-gray-900 rounded-2xl">
                <CardContent className="p-8 text-center">
                  <div className="relative mb-6 inline-block">
                    <div className="absolute inset-0 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full blur-2xl opacity-20 animate-pulse"></div>
                    <div className="relative bg-gradient-to-br from-indigo-500 to-purple-600 p-4 rounded-full">
                      <Sparkles className="w-12 h-12 text-white" />
                    </div>
                  </div>
                  <h3 className="text-2xl font-bold mb-2 bg-gradient-to-r from-indigo-600 to-purple-600 dark:from-indigo-400 dark:to-purple-400 bg-clip-text text-transparent">
                    Ready to Analyze
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
                    Upload documents below to start your claim analysis.
                  </p>
                </CardContent>
              </Card>
            </div>
          ) : (
            <>
              {currentSession.messages.map((message) => (
                <ChatMessageComponent key={message.id} message={message} />
              ))}
              {currentSession.result && (
                <div className="mt-6">
                  <ClaimResultCard result={currentSession.result} />
                </div>
              )}
            </>
          )}
          <div ref={messagesEndRef} />
        </div>
      </ScrollArea>

      {/* Upload Area */}
      <div className="border-t border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 p-6 shadow-lg">
        <div className="w-full max-w-7xl mx-auto space-y-4">
          <Card className={`border-2 border-dashed transition-all duration-200 rounded-2xl bg-white dark:bg-gray-900 ${
            mainDropzone.isDragActive 
              ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/30 scale-[1.01] shadow-lg' 
              : categorizing
              ? 'border-purple-400 bg-purple-50 dark:bg-purple-950/30'
              : 'border-gray-300 dark:border-gray-700 hover:border-indigo-400 dark:hover:border-indigo-600 hover:shadow-md'
          }`}>
            <CardContent className="p-8">
              <div {...mainDropzone.getRootProps()} className="cursor-pointer">
                <input {...mainDropzone.getInputProps()} />
                <div className="flex flex-col items-center justify-center text-center">
                  {categorizing ? (
                    <>
                      <Loader2 className="w-10 h-10 text-purple-600 animate-spin mb-4" />
                      <p className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-1">
                        Categorizing documents with AI...
                      </p>
                      <p className="text-xs text-gray-500">Analyzing document types</p>
                    </>
                  ) : (
                    <>
                      <div className="mb-4 p-3 rounded-full bg-gradient-to-br from-indigo-100 to-purple-100 dark:from-indigo-900/20 dark:to-purple-900/20">
                        <UploadCloud className="w-8 h-8 text-indigo-600 dark:text-indigo-400" />
                      </div>
                      <p className="text-base font-semibold text-gray-800 dark:text-gray-200 mb-1">
                        {mainDropzone.isDragActive 
                          ? 'Drop files here...' 
                          : 'Drag & drop documents or click to upload'}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        AI will automatically categorize: Claim docs, Prescriptions, Discharge summaries
                      </p>
                    </>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {uploadedFiles.length > 0 && (
            <Card className="border border-gray-200 dark:border-gray-800 shadow-md bg-white dark:bg-gray-900 rounded-2xl">
              <CardContent className="p-4">
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {uploadedFiles.map((fileObj, index) => (
                    <div 
                      key={index} 
                      className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 hover:shadow-sm transition-all duration-200"
                    >
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        {fileObj.status === 'pending' ? (
                          <Loader2 className="w-4 h-4 text-blue-600 animate-spin flex-shrink-0" />
                        ) : (
                          <FileCheck className="w-4 h-4 text-green-600 flex-shrink-0" />
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{fileObj.file.name}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant="secondary" className="text-xs">
                              {fileObj.category === 'prescription_img' ? (
                                <ImageIcon className="w-3.5 h-3.5 mr-1" />
                              ) : fileObj.category === 'discharge_pdf' ? (
                                <FileText className="w-3.5 h-3.5 mr-1" />
                              ) : (
                                <FileIcon className="w-3.5 h-3.5 mr-1" />
                              )}
                              {fileObj.category === 'claim_doc_img' ? 'Claim' : 
                               fileObj.category === 'prescription_img' ? 'Prescription' : 'Discharge'}
                            </Badge>
                            <span className="text-xs text-gray-500">
                              {formatFileSize(fileObj.file.size)}
                            </span>
                          </div>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 flex-shrink-0"
                        onClick={() => removeFile(index)}
                        type="button"
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {uploadedFiles.length > 0 && !categorizing && uploadedFiles.every(f => f.status === 'categorized') && (
            <Button 
              onClick={handleAnalyze} 
              disabled={loading || categorizing}
              className="w-full bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white shadow-md hover:shadow-lg transition-all duration-200 disabled:opacity-50 rounded-xl"
              size="lg"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Analyze Claim
                </>
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
