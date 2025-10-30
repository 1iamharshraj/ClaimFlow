import { Bot, User, FileText, Image as ImageIcon, File } from "lucide-react";
import { formatFileSize } from "@/lib/utils";
import type { ChatMessage } from "@/lib/storage";
import { Badge } from "@/components/ui/badge";

interface ChatMessageProps {
  message: ChatMessage;
}

export function ChatMessageComponent({ message }: ChatMessageProps) {
  const isUser = message.role === 'user';
  
  return (
    <div className={`flex gap-4 ${isUser ? 'justify-end' : 'justify-start'} mb-6`}>
      {!isUser && (
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
          <Bot className="w-5 h-5 text-white" />
        </div>
      )}
      
      <div className={`flex flex-col gap-2 max-w-[80%] ${isUser ? 'items-end' : 'items-start'}`}>
        <div
          className={`rounded-2xl px-4 py-3 ${
            isUser
              ? 'bg-blue-600 text-white rounded-br-sm'
              : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 rounded-bl-sm'
          }`}
        >
          {message.content && (
            <p className="text-sm whitespace-pre-wrap break-words">{message.content}</p>
          )}
          
          {message.files && message.files.length > 0 && (
            <div className="mt-2 space-y-1">
              {message.files.map((file, index) => (
                <div
                  key={index}
                  className={`flex items-center gap-2 text-xs ${
                    isUser ? 'text-blue-100' : 'text-gray-600 dark:text-gray-400'
                  }`}
                >
                  {file.type?.startsWith('image/') ? (
                    <ImageIcon className="w-3.5 h-3.5" />
                  ) : file.type === 'application/pdf' ? (
                    <FileText className="w-3.5 h-3.5" />
                  ) : (
                    <File className="w-3.5 h-3.5" />
                  )}
                  <span className="truncate max-w-[200px]">{file.name}</span>
                  <span>({formatFileSize(file.size)})</span>
                </div>
              ))}
            </div>
          )}
        </div>
        
        <span className="text-xs text-gray-500 dark:text-gray-400">
          {new Date(typeof message.timestamp === 'number' ? message.timestamp : Date.parse(message.timestamp)).toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </span>
      </div>
      
      {isUser && (
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gray-300 dark:bg-gray-700 flex items-center justify-center">
          <User className="w-5 h-5 text-gray-600 dark:text-gray-300" />
        </div>
      )}
    </div>
  );
}

