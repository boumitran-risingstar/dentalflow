'use client';
import React, { useState, useTransition, useEffect } from 'react';
import { analyzeDentalXRay } from '@/ai/flows/analyze-dental-xray';
import { useToast } from '@/hooks/use-toast';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { BrainCircuit, Loader2, Sparkles, Upload } from 'lucide-react';

export default function XRayAnalyzerTool() {
  const [isPending, startTransition] = useTransition();
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [imageDataUri, setImageDataUri] = useState<string>('');
  const [imagePreview, setImagePreview] = useState<string>('');
  const { toast } = useToast();

  useEffect(() => {
    const sampleXRay = PlaceHolderImages.find(img => img.id === 'dental-xray-1');
    if (sampleXRay) {
        setImagePreview(sampleXRay.imageUrl);
        // We don't pre-load the data URI for the sample to encourage uploads.
    }
  }, []);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUri = e.target?.result as string;
        setImageDataUri(dataUri);
        setImagePreview(dataUri);
        setAnalysis(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAnalyze = () => {
    if (!imageDataUri) {
      toast({
        variant: "destructive",
        title: "No Image",
        description: "Please upload an X-ray image to analyze.",
      });
      return;
    }
    startTransition(async () => {
      setAnalysis(null);
      try {
        const result = await analyzeDentalXRay({ xrayDataUri: imageDataUri });
        setAnalysis(result.findings);
      } catch (error) {
        console.error(error);
        toast({
          variant: "destructive",
          title: "Analysis Failed",
          description: "Could not analyze the image. Please try again.",
        });
      }
    });
  };
  
  const handleUseSample = () => {
     const sampleXRay = PlaceHolderImages.find(img => img.id === 'dental-xray-1');
     if (sampleXRay) {
        // To avoid CORS issues when converting URL to dataURI, we fetch it via a server action or API route in a real app.
        // For this demo, we'll just set the preview and inform the user.
        setImagePreview(sampleXRay.imageUrl);
        toast({
            title: "Sample Image Loaded",
            description: "Please upload your own image to use the analysis tool.",
        });
     }
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-2">
            <Input id="xray-upload" type="file" accept="image/*" onChange={handleFileChange} className="flex-1"/>
            <label htmlFor="xray-upload">
                <Button asChild variant="outline">
                    <span><Upload className="mr-2 h-4 w-4" /> Upload Image</span>
                </Button>
            </label>
        </div>
        <div className="aspect-video w-full overflow-hidden rounded-lg border border-dashed flex items-center justify-center bg-muted/40">
          {imagePreview ? (
            <Image
              src={imagePreview}
              alt="Dental X-ray"
              width={800}
              height={600}
              className="object-contain"
              data-ai-hint="dental xray"
            />
          ) : (
            <div className="text-center text-muted-foreground">
              <p>Upload an image or use the sample.</p>
              <Button onClick={handleUseSample} variant="link">Use Sample Image</Button>
            </div>
          )}
        </div>
      </div>
      <div className="flex flex-col gap-4">
        <Button onClick={handleAnalyze} disabled={isPending || !imageDataUri}>
          {isPending ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="mr-2 h-4 w-4" />
          )}
          Analyze X-Ray
        </Button>
        <div className="flex-1 rounded-lg border bg-card p-4">
          <h3 className="mb-2 flex items-center gap-2 text-lg font-semibold font-headline">
            <BrainCircuit className="h-5 w-5 text-primary" />
            Analysis Results
          </h3>
          <div className="text-sm text-foreground min-h-[200px]">
            {isPending ? (
              <div className="flex h-full items-center justify-center text-muted-foreground">
                <Loader2 className="mr-2 h-6 w-6 animate-spin" />
                <p>Analyzing X-Ray...</p>
              </div>
            ) : analysis ? (
              <p className="whitespace-pre-wrap">{analysis}</p>
            ) : (
              <p className="text-muted-foreground">
                Analysis results will appear here after you upload an image and
                click "Analyze X-Ray".
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
