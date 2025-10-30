import type { ClaimAnalysisResponse } from "./types";

export interface ChatSession {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
  result?: ClaimAnalysisResponse['data'];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  files?: {
    name: string;
    size: number;
    type: string;
  }[];
}

const STORAGE_KEY = 'claimflow_chat_sessions';

export function getChatSessions(): ChatSession[] {
  if (typeof window === 'undefined') return [];
  
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return [];
    
    const sessions = JSON.parse(stored);
    return sessions.map((session: any) => ({
      ...session,
      createdAt: typeof session.createdAt === 'number' ? session.createdAt : new Date(session.createdAt).getTime(),
      updatedAt: typeof session.updatedAt === 'number' ? session.updatedAt : new Date(session.updatedAt).getTime(),
      messages: session.messages?.map((msg: any) => ({
        ...msg,
        timestamp: typeof msg.timestamp === 'number' ? msg.timestamp : new Date(msg.timestamp).getTime(),
      })) || [],
    }));
  } catch (error) {
    console.error('Error reading chat sessions:', error);
    return [];
  }
}

export function saveChatSession(session: ChatSession): void {
  if (typeof window === 'undefined') return;
  
  try {
    const sessions = getChatSessions();
    const existingIndex = sessions.findIndex(s => s.id === session.id);
    
    if (existingIndex >= 0) {
      sessions[existingIndex] = session;
    } else {
      sessions.unshift(session);
    }
    
    // Limit to last 50 sessions
    const limitedSessions = sessions.slice(0, 50);
    
    localStorage.setItem(STORAGE_KEY, JSON.stringify(limitedSessions));
  } catch (error) {
    console.error('Error saving chat session:', error);
  }
}

export function deleteChatSession(sessionId: string): void {
  if (typeof window === 'undefined') return;
  
  try {
    const sessions = getChatSessions();
    const filtered = sessions.filter(s => s.id !== sessionId);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
  } catch (error) {
    console.error('Error deleting chat session:', error);
  }
}

export function getChatSession(sessionId: string): ChatSession | null {
  const sessions = getChatSessions();
  return sessions.find(s => s.id === sessionId) || null;
}

export function generateSessionTitle(result: ClaimAnalysisResponse['data']): string {
  const status = result?.claim_decision?.status || 'Pending';
  const amount = result?.total_claimed_amount || 0;
  return `${status} - ₹${amount.toLocaleString('en-IN')}`;
}

