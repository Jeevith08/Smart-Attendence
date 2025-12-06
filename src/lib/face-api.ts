import * as faceapi from 'face-api.js';

let modelsLoaded = false;

export const loadFaceApiModels = async () => {
  if (modelsLoaded) return;
  
  const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.12/model';
  
  try {
    await Promise.all([
      faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
      faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
      faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
    ]);
    modelsLoaded = true;
    console.log('Face-api models loaded successfully');
  } catch (error) {
    console.error('Error loading face-api models:', error);
    throw error;
  }
};

export const detectFace = async (
  videoOrImage: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement
): Promise<faceapi.WithFaceLandmarks<{ detection: faceapi.FaceDetection }, faceapi.FaceLandmarks68> | undefined> => {
  const detection = await faceapi
    .detectSingleFace(videoOrImage, new faceapi.TinyFaceDetectorOptions())
    .withFaceLandmarks();
  
  return detection;
};

export const getFaceDescriptor = async (
  videoOrImage: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement
): Promise<Float32Array | null> => {
  const detection = await faceapi
    .detectSingleFace(videoOrImage, new faceapi.TinyFaceDetectorOptions())
    .withFaceLandmarks()
    .withFaceDescriptor();

  if (!detection) {
    return null;
  }

  return detection.descriptor;
};

export const compareFaces = (
  descriptor1: Float32Array | number[],
  descriptor2: Float32Array | number[]
): number => {
  // Convert to Float32Array if needed
  const d1 = descriptor1 instanceof Float32Array ? descriptor1 : new Float32Array(descriptor1);
  const d2 = descriptor2 instanceof Float32Array ? descriptor2 : new Float32Array(descriptor2);
  
  // Calculate Euclidean distance
  let sum = 0;
  for (let i = 0; i < d1.length; i++) {
    sum += Math.pow(d1[i] - d2[i], 2);
  }
  const distance = Math.sqrt(sum);
  
  // Convert distance to similarity score (0 to 1, where 1 is identical)
  // Face-api typically considers distance < 0.6 as a match
  const similarity = Math.max(0, 1 - distance);
  
  return similarity;
};

export const isModelsLoaded = () => modelsLoaded;
