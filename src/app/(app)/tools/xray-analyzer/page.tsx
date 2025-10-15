import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Beaker } from 'lucide-react';
import XRayAnalyzerTool from './xray-analyzer-tool';

export default function XRayAnalyzerPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Beaker className="h-6 w-6" />
          AI-Powered Dental Image Analysis
        </CardTitle>
        <CardDescription>
          Upload a dental X-ray to let our AI assistant analyze it for potential
          issues like cavities or bone loss.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <XRayAnalyzerTool />
      </CardContent>
    </Card>
  );
}
