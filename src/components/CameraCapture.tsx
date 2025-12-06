import React, { useRef, useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Camera, RefreshCw, CheckCircle2, AlertCircle, Loader2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { loadFaceApiModels, detectFace, getFaceDescriptor } from '@/lib/face-api';

interface CameraCaptureProps {
  onCapture: (imageData: string, embedding: number[] | null) => void;
  onCancel?: () => void;
  mode?: 'capture' | 'verify';
  onSwitchToUpload?: () => void; // Callback to switch to file upload mode
}

export function CameraCapture({ onCapture, onCancel, mode = 'capture', onSwitchToUpload }: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [faceDetected, setFaceDetected] = useState(false);
  const [faceBox, setFaceBox] = useState<{ x: number; y: number; width: number; height: number } | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [capturedEmbedding, setCapturedEmbedding] = useState<number[] | null>(null);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isVideoReady, setIsVideoReady] = useState(false);

  // Initialize camera and face-api models
  useEffect(() => {
    const init = async () => {
      try {
        // Load face-api models
        await loadFaceApiModels();
        setModelsLoaded(true);

        // Start camera
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: 640, height: 480 },
        });
        setStream(mediaStream);
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
        }
        setIsLoading(false);
      } catch (err: any) {
        console.error('Camera/model init error:', err);
        let errorMessage = 'Failed to initialize camera.';

        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          errorMessage = 'Camera access denied. Please enable camera permissions in your browser settings.';
        } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
          errorMessage = 'No camera found. Please connect a camera or use file upload instead.';
        } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
          errorMessage = 'Camera is already in use by another application.';
        } else if (err.name === 'OverconstrainedError' || err.name === 'ConstraintNotSatisfiedError') {
          errorMessage = 'Camera does not support the required settings.';
        } else {
          errorMessage = `Camera error: ${err.message || 'Please check your camera settings.'}`;
        }

        setError(errorMessage);
        setIsLoading(false);
      }
    };



    init();

    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  // Attach stream to video element once it's rendered
  useEffect(() => {
    if (stream && videoRef.current && !videoRef.current.srcObject) {
      videoRef.current.srcObject = stream;
    }
  }, [stream, isLoading]);

  // Face detection loop
  useEffect(() => {
    if (!modelsLoaded || !videoRef.current || capturedImage) return;

    let animationId: number;
    const detect = async () => {
      if (videoRef.current && videoRef.current.readyState === 4) {
        const detection = await detectFace(videoRef.current);
        if (detection) {
          setFaceDetected(true);
          // Calculate face box position for overlay
          const video = videoRef.current;
          const box = detection.detection.box;
          const scaleX = video.offsetWidth / video.videoWidth;
          const scaleY = video.offsetHeight / video.videoHeight;
          setFaceBox({
            x: box.x * scaleX,
            y: box.y * scaleY,
            width: box.width * scaleX,
            height: box.height * scaleY,
          });
        } else {
          setFaceDetected(false);
          setFaceBox(null);
        }
      }
      animationId = requestAnimationFrame(detect);
    };

    detect();

    return () => {
      if (animationId) cancelAnimationFrame(animationId);
    };
  }, [modelsLoaded, capturedImage, isVideoReady]);

  const capturePhoto = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    if (!ctx) return;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0);

    const imageData = canvas.toDataURL('image/jpeg', 0.8);
    setCapturedImage(imageData);

    // Get face descriptor for the captured image
    const descriptor = await getFaceDescriptor(canvas);
    const embedding = descriptor ? Array.from(descriptor) : null;
    setCapturedEmbedding(embedding);

    // For verify mode, wait for user confirmation
    // For capture mode, auto-submit if embedding is available
    if (mode === 'capture' && embedding) {
      // Small delay to show the captured image before submitting
      setTimeout(() => {
        onCapture(imageData, embedding);
      }, 300);
    }
  }, [onCapture]);

  const retake = useCallback(() => {
    setCapturedImage(null);
    setCapturedEmbedding(null);
  }, []);

  const retryCamera = async () => {
    setError(null);
    setIsLoading(true);
    try {
      // Stop any existing stream
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }

      // Try to get camera access again
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: 640, height: 480 },
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
      setIsLoading(false);
    } catch (err: any) {
      console.error('Camera retry error:', err);
      let errorMessage = 'Failed to initialize camera.';

      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        errorMessage = 'Camera access denied. Please allow camera access in your browser settings. Note: Camera access requires HTTPS or localhost.';
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        errorMessage = 'No camera found. Please connect a camera or use file upload instead.';
      } else {
        errorMessage = `Camera error: ${err.message || 'Please check your camera settings.'}`;
      }

      setError(errorMessage);
      setIsLoading(false);
    }
  };

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center p-8 rounded-2xl border bg-card text-card-foreground shadow-sm space-y-4">
        <AlertCircle className="w-16 h-16 text-destructive mb-2" />
        <div className="text-center space-y-2">
          <p className="text-lg font-semibold text-foreground">{error}</p>
          <div className="text-sm text-muted-foreground space-y-1 max-w-md">
            <p>To enable camera access:</p>
            <ol className="list-decimal list-inside space-y-1 text-left">
              <li>Click the camera icon in your browser's address bar</li>
              <li>Select "Allow" for camera access</li>
              <li>Or use "Upload from Device" instead</li>
            </ol>
          </div>
        </div>
        <div className="flex gap-2 w-full max-w-sm">
          {onSwitchToUpload && (
            <Button
              variant="default"
              className="flex-1"
              onClick={onSwitchToUpload}
            >
              <Upload className="w-4 h-4 mr-2" />
              Upload from Device
            </Button>
          )}
          <Button
            variant="outline"
            className="flex-1"
            onClick={retryCamera}
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Retry Camera
          </Button>
          {onCancel && (
            <Button variant="outline" onClick={onCancel}>
              Cancel
            </Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full max-w-md mx-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative rounded-2xl overflow-hidden glass-card"
      >
        {/* Video/Image Display */}
        <div className="relative aspect-[4/3] bg-muted">
          <AnimatePresence mode="wait">
            {isLoading ? (
              <motion.div
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 flex flex-col items-center justify-center"
              >
                <Loader2 className="w-12 h-12 text-primary animate-spin" />
                <p className="mt-4 text-sm text-muted-foreground">Initializing camera...</p>
              </motion.div>
            ) : capturedImage ? (
              <motion.img
                key="captured"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                src={capturedImage}
                alt="Captured"
                className="w-full h-full object-cover"
              />
            ) : (
              <motion.video
                key="video"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                ref={(node) => {
                  videoRef.current = node;
                  if (node) {
                    setIsVideoReady(true);
                    if (stream) {
                      node.srcObject = stream;
                    }
                  } else {
                    setIsVideoReady(false);
                  }
                }}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />
            )}
          </AnimatePresence>

          {/* Face Detection Overlay */}
          {!capturedImage && !isLoading && (
            <>
              {/* Face detection box */}
              {faceDetected && faceBox && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{
                    opacity: [0.5, 1, 0.5],
                    scale: [1, 1.02, 1],
                  }}
                  transition={{
                    duration: 1.5,
                    repeat: Infinity,
                    ease: "easeInOut"
                  }}
                  className="absolute border-3 border-success rounded-lg pointer-events-none shadow-lg shadow-success/50"
                  style={{
                    left: `${faceBox.x}px`,
                    top: `${faceBox.y}px`,
                    width: `${faceBox.width}px`,
                    height: `${faceBox.height}px`,
                    borderWidth: '3px',
                  }}
                >
                  <div className="absolute -top-8 left-0 bg-success text-success-foreground px-2 py-1 rounded text-xs font-medium flex items-center gap-1 shadow-md">
                    <CheckCircle2 className="w-3 h-3 animate-pulse" />
                    Face Detected
                  </div>
                  {/* Corner indicators */}
                  <div className="absolute -top-1 -left-1 w-3 h-3 bg-success rounded-full" />
                  <div className="absolute -top-1 -right-1 w-3 h-3 bg-success rounded-full" />
                  <div className="absolute -bottom-1 -left-1 w-3 h-3 bg-success rounded-full" />
                  <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-success rounded-full" />
                </motion.div>
              )}

              {/* Corners */}
              <div className="detection-corner detection-corner-tl" />
              <div className="detection-corner detection-corner-tr" />
              <div className="detection-corner detection-corner-bl" />
              <div className="detection-corner detection-corner-br" />

              {/* Scan line animation */}
              {!faceDetected && <div className="scan-line" />}

              {/* Face detected indicator at top */}
              <AnimatePresence>
                {faceDetected && (
                  <motion.div
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0, opacity: 0 }}
                    className="absolute top-4 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full bg-success/90 backdrop-blur-sm text-success-foreground text-sm font-medium flex items-center gap-2 shadow-lg"
                  >
                    <CheckCircle2 className="w-4 h-4 animate-pulse" />
                    Face Detected - Ready to Capture
                  </motion.div>
                )}
              </AnimatePresence>
            </>
          )}
        </div>

        {/* Hidden canvas for capture */}
        <canvas ref={canvasRef} className="hidden" />

        {/* Controls */}
        <div className="p-4 flex justify-center gap-4">
          {!capturedImage ? (
            <>
              {onCancel && (
                <Button variant="outline" onClick={onCancel}>
                  Cancel
                </Button>
              )}
              <Button
                variant="hero"
                size="lg"
                onClick={capturePhoto}
                disabled={!faceDetected || isLoading}
              >
                <Camera className="w-5 h-5 mr-2" />
                {mode === 'verify' ? 'Verify Face' : 'Capture Photo'}
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" onClick={retake}>
                <RefreshCw className="w-4 h-4 mr-2" />
                Retake
              </Button>
              <Button
                variant="success"
                onClick={async () => {
                  if (!capturedImage) return;

                  if (capturedEmbedding) {
                    // Use stored embedding
                    onCapture(capturedImage, capturedEmbedding);
                  } else {
                    // If embedding is missing, try to get it again from the captured image
                    try {
                      const img = new Image();
                      await new Promise((resolve, reject) => {
                        img.onload = resolve;
                        img.onerror = reject;
                        img.src = capturedImage;
                      });

                      const descriptor = await getFaceDescriptor(img);
                      if (descriptor) {
                        const embedding = Array.from(descriptor);
                        setCapturedEmbedding(embedding);
                        onCapture(capturedImage, embedding);
                      } else {
                        alert('Face not detected in the captured image. Please retake the photo.');
                      }
                    } catch (err) {
                      console.error('Error getting embedding:', err);
                      alert('Failed to process face. Please retake the photo.');
                    }
                  }
                }}
                disabled={!capturedImage}
              >
                <CheckCircle2 className="w-4 h-4 mr-2" />
                Confirm
              </Button>
            </>
          )}
        </div>
      </motion.div>

      {/* Instructions */}
      <motion.p
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="text-center text-sm text-muted-foreground mt-4"
      >
        {!faceDetected
          ? 'Position your face within the frame'
          : 'Face detected! Click capture when ready.'}
      </motion.p>
    </div>
  );
}
