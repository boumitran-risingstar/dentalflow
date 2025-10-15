'use client';

import React, { useState, useTransition } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Patient } from '@/lib/types';
import { summarizePatientHistory } from '@/ai/flows/summarize-patient-history';
import { BrainCircuit, Loader2, Sparkles } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function PatientSummary({ patient }: { patient: Patient }) {
  const [isPending, startTransition] = useTransition();
  const [summary, setSummary] = useState<string | null>(null);
  const { toast } = useToast();

  const handleSummarize = () => {
    startTransition(async () => {
      setSummary(null);
      const result = await summarizePatientHistory({ patientHistory: patient.medicalHistory });
      if (result.summary) {
        setSummary(result.summary);
      } else {
        toast({
          variant: "destructive",
          title: "Summarization Failed",
          description: "Could not generate summary. Please try again.",
        });
      }
    });
  };

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Medical History</CardTitle>
            <CardDescription>Full recorded medical history.</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{patient.medicalHistory}</p>
          </CardContent>
        </Card>
        <Card className="lg:col-span-4">
          <CardHeader className="flex flex-row items-start justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <BrainCircuit className="h-5 w-5 text-primary" />
                AI-Powered Summary
              </CardTitle>
              <CardDescription>A concise overview of the patient's history.</CardDescription>
            </div>
            <Button onClick={handleSummarize} disabled={isPending} size="sm">
              {isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="mr-2 h-4 w-4" />
              )}
              Generate Summary
            </Button>
          </CardHeader>
          <CardContent className="min-h-[120px]">
            {isPending && (
              <div className="flex items-center justify-center h-full text-muted-foreground">
                <Loader2 className="mr-2 h-6 w-6 animate-spin" />
                <p>Analyzing history...</p>
              </div>
            )}
            {summary ? (
              <p className="text-sm text-foreground">{summary}</p>
            ) : !isPending && (
              <div className="text-center text-muted-foreground pt-8">
                Click "Generate Summary" to get an AI-powered overview.
              </div>
            )}
          </CardContent>
        </Card>
    </div>
  );
}
