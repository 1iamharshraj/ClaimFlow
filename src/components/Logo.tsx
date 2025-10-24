import { FileText } from 'lucide-react';
import type { SVGProps } from 'react';

export function Logo(props: SVGProps<SVGSVGElement>) {
  return (
    <div className="flex items-center gap-2" >
        <FileText className="h-6 w-6 text-primary" />
        <h1 className="text-xl font-bold">ClaimFlow</h1>
    </div>
  );
}
