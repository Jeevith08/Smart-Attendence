import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Upload, Camera, X, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getFaceDescriptor } from '@/lib/face-api';
import { loadFaceApiModels } from '@/lib/face-api';

interface PhotoUploadProps {
  onUpload: (imageData: string, embedding: number[] | null) => void;
  onCancel?: () => void;
  mode?: 'capture' | 'upload';
}

export function PhotoUpload({ onUpload, onCancel, mode = 'upload' }: PhotoUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [embedding, setEmbedding] = useState<number[] | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modelsLoaded, setModelsLoaded] = useState(false);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (JPG, PNG, etc.)');
      return;
    }

    // Reset state
    setError(null);
    setProcessing(true);
    setSelectedImage(null);
    setEmbedding(null);

    try {
      // Load face-api models if not loaded
      if (!modelsLoaded) {
        try {
          // Add timeout for model loading
          const modelLoadPromise = loadFaceApiModels();
          const timeoutPromise = new Promise((_, reject) =>
            setTimeout(() => reject(new Error('Model loading timed out')), 15000)
          );

          await Promise.race([modelLoadPromise, timeoutPromise]);
          setModelsLoaded(true);
        } catch (err) {
          console.error('Failed to load face-api models:', err);
          setError('System is taking too long to initialize. Please check your connection and try again.');
          setProcessing(false);
          return;
        }
      }

      // Read file as data URL
      const reader = new FileReader();
      reader.onload = async (event) => {
        const imageData = event.target?.result as string;
        setSelectedImage(imageData);

        // Create image element to process
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = async () => {
          try {
            // Get face descriptor with timeout
            const detectionPromise = getFaceDescriptor(img);
            const detectionTimeoutPromise = new Promise((_, reject) =>
              setTimeout(() => reject(new Error('Face detection timed out')), 10000)
            );

            const descriptor = await Promise.race([detectionPromise, detectionTimeoutPromise]) as Float32Array | undefined;

            if (descriptor) {
              setEmbedding(Array.from(descriptor));
            } else {
              setError('No face detected. Please ensure the face is clearly visible and well-lit.');
            }
          } catch (err) {
            console.error('Face detection error:', err);
            setError('Error processing image. Please try a different photo.');
          } finally {
            setProcessing(false);
          }
        };
        img.onerror = () => {
          setError('Failed to load image data.');
          setProcessing(false);
        };
        img.src = imageData;
      };
      reader.onerror = () => {
        setError('Failed to read file from device.');
        setProcessing(false);
      };
      reader.readAsDataURL(file);
    } catch (err) {
      console.error('File processing error:', err);
      setError('An unexpected error occurred while processing the image.');
      setProcessing(false);
    }
  };

  const handleConfirm = () => {
    if (selectedImage && embedding) {
      onUpload(selectedImage, embedding);
    } else if (!embedding) {
      setError('Cannot proceed without a detected face.');
    }
  };

  const handleRemove = () => {
    setSelectedImage(null);
    setEmbedding(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Button
          variant="outline"
          onClick={() => fileInputRef.current?.click()}
          disabled={processing}
          className="flex-1"
        >
          <Upload className="w-4 h-4 mr-2" />
          Upload from Device
        </Button>
        {onCancel && (
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        className="hidden"
      />

      {processing && (
        <div className="flex items-center justify-center p-8 glass-card rounded-xl">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
          <p className="ml-3 text-sm text-muted-foreground">Processing image...</p>
        </div>
      )}

      {error && (
        <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-xl flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
          <p className="text-sm text-destructive">{error}</p>
        </div>
      )}

      {selectedImage && !processing && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="space-y-4"
        >
          <div className="relative rounded-xl overflow-hidden border-2 border-border bg-black/5">
            <img
              src={selectedImage}
              alt="Selected"
              className="w-full h-auto max-h-96 object-contain mx-auto"
            />
            {embedding && (
              <div className="absolute top-2 right-2 bg-success/90 text-success-foreground px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1 shadow-sm">
                <CheckCircle2 className="w-3 h-3" />
                Face Detected
              </div>
            )}
          </div>

          <div className="flex gap-2">
            <Button variant="outline" onClick={handleRemove} className="flex-1">
              <X className="w-4 h-4 mr-2" />
              Remove
            </Button>
            <Button
              onClick={handleConfirm}
              disabled={!embedding}
              className="flex-1"
            >
              <CheckCircle2 className="w-4 h-4 mr-2" />
              Confirm Upload
            </Button>
          </div>
        </motion.div>
      )}
    </div>
  );
}

