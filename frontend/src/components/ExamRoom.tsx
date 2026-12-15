import { useCallback, useEffect, useRef, useState } from 'react';
import * as tf from '@tensorflow/tfjs';
import * as cocoSsd from '@tensorflow-models/coco-ssd';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Camera,
  CameraOff,
  CheckCircle2,
  Clock,
  Cpu,
  Eye,
  Loader2,
  Lock,
  Play,
  Send,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Users,
} from 'lucide-react';
import { api } from '../api';
import type { SubmitExamResponse } from '../types';

interface Props {
  onExamSubmitted: () => Promise<void>;
  onGoToExplorer: () => void;
}

interface Question {
  id: number;
  text: string;
  options: string[];
  correctIndex: number;
}

interface AiLogEvent {
  time: string;
  severity: 'INFO' | 'WARN' | 'CRITICAL';
  eventType: string;
  detail: string;
  penalty: number;
}

type ModelStatus = 'IDLE' | 'LOADING' | 'READY' | 'ERROR';

const QUESTIONS: Question[] = [
  {
    id: 1,
    text: 'เหตุใดระบบ ProctorChain-AI จึงเก็บเฉพาะค่า Hash (SHA-256) และ CID บน Blockchain แทนที่จะเก็บไฟล์วิดีโอสอบทั้งไฟล์บนเชน?',
    options: [
      'เพราะไฟล์วิดีโอมีขนาดใหญ่ทำให้เชนช้า และต้องปกป้องข้อมูลส่วนบุคคลตาม PDPA',
      'เพราะ Blockchain ไม่สามารถเก็บข้อมูลตัวอักษรได้',
      'เพราะต้องการให้บุคคลภายนอกดาวน์โหลดคลิปนักศึกษาได้ง่ายขึ้น',
      'เพราะ SHA-256 สามารถบีบอัดวิดีโอแล้วแปลงกลับเป็นไฟล์เดิมได้',
    ],
    correctIndex: 0,
  },
  {
    id: 2,
    text: 'ฟิลด์ใดในโครงสร้าง Block ที่ทำให้หากมีการแอบแก้ไขข้อมูลใน Block เก่าแล้วระบบตรวจจับได้ทันทีทั้งสาย?',
    options: [
      'Course Name และ Faculty',
      'Previous Hash ที่เชื่อมโยงกับ Block Hash ของ Block ก่อนหน้า',
      'ชื่อผู้คุมสอบในฐานข้อมูลกลาง',
      'จำนวนข้อสอบทั้งหมดในรายวิชา',
    ],
    correctIndex: 1,
  },
  {
    id: 3,
    text: 'ในกลไก PoIA Consensus ของ ProctorChain-AI วิธีใดช่วยป้องกันการเกิด 51% Attack ได้โดยตรง?',
    options: [
      'ให้มหาวิทยาลัยเจ้าภาพถือสิทธิ์โหวต 100% เพียงแห่งเดียว',
      'ปิดการตรวจสอบ Hash เพื่อให้สร้าง Block เร็วขึ้น',
      'จำกัดเพดานน้ำหนักโหวต ≤ 25% ต่อองค์กร + เกณฑ์ Supermajority ≥ 66.7% ข้าม ≥ 3 องค์กร + Slashing',
      'ให้เฉพาะนักศึกษาเป็นผู้โหวตผลสอบของตนเอง',
    ],
    correctIndex: 2,
  },
  {
    id: 4,
    text: 'ก่อนอัปโหลดคลิปหลักฐานช่วงที่ AI แจ้งเตือนขึ้นสู่ระบบ IPFS ระบบต้องทำขั้นตอนใดเพื่อป้องกันคนนอกที่มี CID แอบเปิดดู?',
    options: [
      'เปลี่ยนชื่อไฟล์เป็นภาษาอังกฤษ',
      'เข้ารหัสไฟล์ด้วย AES-256 และเก็บกุญแจถอดรหัสไว้เฉพาะฐานข้อมูลมหาวิทยาลัยสำหรับคณะกรรมการ',
      'ลบ Timestamp ออกจากไฟล์วิดีโอ',
      'ส่งกุญแจถอดรหัสประกาศไว้บน Blockchain สาธารณะ',
    ],
    correctIndex: 1,
  },
  {
    id: 5,
    text: 'ข้อใดคือ Incentive (แรงจูงใจ) ที่ทำให้ Validator Nodes จากมหาวิทยาลัยและองค์กรภายนอกอยากเข้าร่วมเครือข่าย?',
    options: [
      'ได้สิทธิ์แก้ไขคะแนนนักศึกษาโดยไม่ต้องผ่าน Consensus',
      'ได้รับ V-Credit / ส่วนแบ่งค่าธรรมเนียมตรวจสอบจากบริษัทภายนอก และสิทธิ์ตรวจสอบผลสอบข้ามสถาบันฟรี',
      'ไม่ต้องใช้ Hash function ในการตรวจสอบข้อมูล',
      'ได้ไฟล์วิดีโอส่วนตัวของนักศึกษาไปเผยแพร่สาธารณะ',
    ],
    correctIndex: 1,
  },
];

function nowTimeStr() {
  return new Date().toTimeString().slice(0, 8);
}

export function ExamRoom({ onExamSubmitted, onGoToExplorer }: Props) {
  const [phase, setPhase] = useState<'SETUP' | 'EXAM' | 'SUBMITTED'>('SETUP');

  // Student & Exam Info
  const [studentId, setStudentId] = useState('B6706876');
  const [studentName, setStudentName] = useState('นายพงศ์พิพัฒน์ พงเจริญ');
  const [faculty, setFaculty] = useState('Computer Engineering');
  const [courseCode, setCourseCode] = useState('ENG23 3055');
  const [courseName, setCourseName] = useState('Introduction to Blockchain Technology');

  // Exam State
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [aiScore, setAiScore] = useState(100);
  const [logs, setLogs] = useState<AiLogEvent[]>([]);
  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  const [violationCount, setViolationCount] = useState(0);

  // Real TensorFlow.js COCO-SSD Edge AI Model State
  const [modelStatus, setModelStatus] = useState<ModelStatus>('IDLE');
  const [tfBackend, setTfBackend] = useState<string>('');
  const [modelError, setModelError] = useState<string | null>(null);
  const modelRef = useRef<cocoSsd.ObjectDetection | null>(null);

  // Live Webcam & Detection HUD State
  const [webcamActive, setWebcamActive] = useState(false);
  const [webcamError, setWebcamError] = useState<string | null>(null);
  const [liveDetections, setLiveDetections] = useState<cocoSsd.DetectedObject[]>([]);
  const [detectedPeople, setDetectedPeople] = useState(0);
  const [frameBrightness, setFrameBrightness] = useState(0);
  const [hudAlertBanner, setHudAlertBanner] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const scratchCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordedMimeRef = useRef<string>('video/webm');
  const [isRecordingVideo, setIsRecordingVideo] = useState(false);
  const [recordedKb, setRecordedKb] = useState(0);
  const isDetectingRef = useRef(false);
  const noPersonStreakRef = useRef(0);
  const cooldownRef = useRef<Record<string, number>>({});

  // Submission Result
  const [submitting, setSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<SubmitExamResponse | null>(null);
  const [finalExamScore, setFinalExamScore] = useState<number>(0);

  const pushAiEvent = useCallback(
    (severity: AiLogEvent['severity'], eventType: string, detail: string, penalty: number) => {
      setLogs((prev) => [
        { time: nowTimeStr(), severity, eventType, detail, penalty },
        ...prev,
      ]);
      if (penalty > 0) {
        setViolationCount((v) => v + 1);
        setAiScore((s) => Math.max(0, Math.round((s - penalty) * 10) / 10));
      }
    },
    []
  );

  const canTriggerCooldown = (key: string, cooldownMs: number) => {
    const now = Date.now();
    const last = cooldownRef.current[key] ?? 0;
    if (now - last >= cooldownMs) {
      cooldownRef.current[key] = now;
      return true;
    }
    return false;
  };

  const ensureAiModelLoaded = useCallback(async () => {
    if (modelRef.current) {
      setModelStatus('READY');
      return modelRef.current;
    }
    setModelStatus('LOADING');
    setModelError(null);
    try {
      await tf.ready();
      const backend = tf.getBackend();
      setTfBackend(backend);
      const loaded = await cocoSsd.load({ base: 'lite_mobilenet_v2' });
      modelRef.current = loaded;
      setModelStatus('READY');
      return loaded;
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'โหลดโมเดล TensorFlow.js ไม่สำเร็จ (ต้องใช้อินเทอร์เน็ตเพื่อดาวน์โหลดน้ำหนักโมเดลครั้งแรก)';
      setModelError(msg);
      setModelStatus('ERROR');
      return null;
    }
  }, []);

  const stopWebcam = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore stop race
      }
    }
    mediaRecorderRef.current = null;
    setIsRecordingVideo(false);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setWebcamActive(false);
    setLiveDetections([]);
    setDetectedPeople(0);
    setHudAlertBanner(null);
    noPersonStreakRef.current = 0;
  }, []);

  // Start real webcam video recording during EXAM phase
  const startEvidenceRecording = useCallback((stream: MediaStream) => {
    if (typeof MediaRecorder === 'undefined') return;
    recordedChunksRef.current = [];
    setRecordedKb(0);

    const candidates = [
      'video/webm;codecs=vp8',
      'video/webm',
      'video/mp4',
    ];
    const chosenMime =
      candidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? '';

    try {
      const options: MediaRecorderOptions = chosenMime
        ? { mimeType: chosenMime, videoBitsPerSecond: 250_000 }
        : { videoBitsPerSecond: 250_000 };
      const recorder = new MediaRecorder(stream, options);
      recordedMimeRef.current = recorder.mimeType || chosenMime || 'video/webm';

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recordedChunksRef.current.push(ev.data);
          const totalBytes = recordedChunksRef.current.reduce((acc, b) => acc + b.size, 0);
          setRecordedKb(Math.round(totalBytes / 1024));
        }
      };

      recorder.start(1000); // emit chunk every 1s
      mediaRecorderRef.current = recorder;
      setIsRecordingVideo(true);
    } catch {
      setIsRecordingVideo(false);
    }
  }, []);

  // Stop MediaRecorder and convert recorded webcam video clip to Base64 for AES-256 encryption
  const finalizeRecordedVideo = useCallback(async (): Promise<{
    base64: string;
    mime: string;
  } | null> => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      await new Promise<void>((resolve) => {
        const onStop = () => {
          recorder.removeEventListener('stop', onStop);
          resolve();
        };
        recorder.addEventListener('stop', onStop);
        try {
          recorder.stop();
        } catch {
          resolve();
        }
      });
    }
    mediaRecorderRef.current = null;
    setIsRecordingVideo(false);

    if (recordedChunksRef.current.length === 0) return null;
    const cleanMime = recordedMimeRef.current.split(';')[0] || 'video/webm';
    const blob = new Blob(recordedChunksRef.current, { type: cleanMime });
    if (blob.size === 0) return null;

    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = typeof reader.result === 'string' ? reader.result : '';
        const commaIdx = result.indexOf(',');
        if (commaIdx !== -1) {
          resolve({ base64: result.slice(commaIdx + 1), mime: cleanMime });
        } else {
          resolve(null);
        }
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  }, []);

  const startWebcam = useCallback(async () => {
    setWebcamError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
        audio: false,
      });
      streamRef.current = stream;
      setWebcamActive(true);
      if (phase === 'EXAM') {
        startEvidenceRecording(stream);
      }

      const loaded = await ensureAiModelLoaded();
      if (loaded) {
        pushAiEvent(
          'INFO',
          'EDGE_AI_READY',
          `TensorFlow.js COCO-SSD (lite_mobilenet_v2) พร้อมทำงานบนเครื่อง (${tf.getBackend()})`,
          0
        );
      }
    } catch {
      setWebcamError(
        'ไม่สามารถเข้าถึงกล้องได้ (กรุณาอนุญาตสิทธิ์กล้องในเบราว์เซอร์) — ระบบยังดักจับการสลับแท็บและคลิปบอร์ดได้ตามปกติ'
      );
      setWebcamActive(false);
    }
  }, [ensureAiModelLoaded, phase, pushAiEvent, startEvidenceRecording]);

  useEffect(() => {
    if (webcamActive && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [webcamActive, phase]);

  useEffect(() => {
    return () => stopWebcam();
  }, [stopWebcam]);

  useEffect(() => {
    if (phase !== 'EXAM') return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [phase]);

  // Real Anti-Cheat Browser Listeners
  useEffect(() => {
    if (phase !== 'EXAM') return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        setTabSwitchCount((c) => c + 1);
        pushAiEvent(
          'CRITICAL',
          'TAB_SWITCH_DETECTED',
          'ตรวจพบการสลับแท็บหรือพับหน้าต่างสอบ บันทึกเข้า AI Log Buffer',
          12
        );
      }
    };

    const handleBlur = () => {
      if (!document.hidden) {
        pushAiEvent(
          'WARN',
          'WINDOW_FOCUS_LOST',
          'หน้าต่างสอบหลุดโฟกัส (สลับไปโปรแกรมอื่น)',
          6
        );
      }
    };

    const handleCopyPaste = (e: ClipboardEvent) => {
      e.preventDefault();
      pushAiEvent(
        'WARN',
        'CLIPBOARD_BLOCKED',
        `ตรวจพบคำสั่ง ${e.type.toUpperCase()} ระหว่างสอบ (ถูกบล็อก)`,
        8
      );
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      pushAiEvent('WARN', 'RIGHT_CLICK_BLOCKED', 'ตรวจพบการคลิกขวาระหว่างทำข้อสอบ', 4);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleBlur);
    document.addEventListener('copy', handleCopyPaste);
    document.addEventListener('paste', handleCopyPaste);
    document.addEventListener('contextmenu', handleContextMenu);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('copy', handleCopyPaste);
      document.removeEventListener('paste', handleCopyPaste);
      document.removeEventListener('contextmenu', handleContextMenu);
    };
  }, [phase, pushAiEvent]);

  // Real-Time TensorFlow.js COCO-SSD Inference + Overlay
  useEffect(() => {
    if (!webcamActive || (phase !== 'SETUP' && phase !== 'EXAM')) return;

    const interval = setInterval(async () => {
      if (isDetectingRef.current) return;
      const video = videoRef.current;
      const overlay = overlayCanvasRef.current;
      const model = modelRef.current;
      if (!video || !overlay || video.readyState < 2 || video.videoWidth === 0) return;

      isDetectingRef.current = true;
      try {
        let avgBright = 128;
        const scratch = scratchCanvasRef.current;
        if (scratch) {
          scratch.width = 80;
          scratch.height = 60;
          const sctx = scratch.getContext('2d', { willReadFrequently: true });
          if (sctx) {
            sctx.drawImage(video, 0, 0, 80, 60);
            const data = sctx.getImageData(0, 0, 80, 60).data;
            let sum = 0;
            for (let i = 0; i < data.length; i += 4) {
              sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
            }
            avgBright = Math.round(sum / (80 * 60));
            setFrameBrightness(avgBright);
          }
        }

        let predictions: cocoSsd.DetectedObject[] = [];
        if (model) {
          predictions = await model.detect(video, 10, 0.42);
        }
        setLiveDetections(predictions);

        const persons = predictions.filter((p) => p.class === 'person' && p.score >= 0.45);
        const phones = predictions.filter(
          (p) => (p.class === 'cell phone' || p.class === 'remote') && p.score >= 0.42
        );
        const booksOrLaptops = predictions.filter(
          (p) => (p.class === 'book' || p.class === 'laptop') && p.score >= 0.52
        );

        setDetectedPeople(persons.length);

        if (overlay.width !== video.videoWidth || overlay.height !== video.videoHeight) {
          overlay.width = video.videoWidth;
          overlay.height = video.videoHeight;
        }
        const ctx = overlay.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, overlay.width, overlay.height);
          for (const pred of predictions) {
            const [x, y, w, h] = pred.bbox;
            const isDanger =
              pred.class === 'cell phone' ||
              pred.class === 'remote' ||
              pred.class === 'book' ||
              pred.class === 'laptop' ||
              (pred.class === 'person' && persons.length >= 2);

            const color = isDanger
              ? '#c82838'
              : pred.class === 'person'
              ? '#1f6e43'
              : '#c2410c';

            ctx.strokeStyle = color;
            ctx.lineWidth = isDanger ? 3 : 2;
            ctx.strokeRect(x, y, w, h);

            const label = `${pred.class.toUpperCase()} ${(pred.score * 100).toFixed(0)}%`;
            ctx.font = '600 12px "IBM Plex Mono", monospace';
            const textW = ctx.measureText(label).width;
            const labelY = Math.max(20, y);

            ctx.fillStyle = color;
            ctx.fillRect(x, labelY - 20, textW + 12, 20);
            ctx.fillStyle = '#faf9f5';
            ctx.fillText(label, x + 6, labelY - 5);
          }
        }

        let banner: string | null = null;

        if (avgBright < 20) {
          banner = 'ALERT: CAMERA OBSTRUCTED';
          if (phase === 'EXAM' && canTriggerCooldown('CAMERA_OBSTRUCTED', 7000)) {
            pushAiEvent(
              'CRITICAL',
              'AI_CAMERA_OBSTRUCTED',
              `AI Vision ตรวจพบกล้องถูกปิดหรือมืดผิดปกติ (Luminance=${avgBright})`,
              10
            );
          }
        } else if (phones.length > 0) {
          const topPhone = phones[0];
          const conf = (topPhone.score * 100).toFixed(1);
          banner = `DETECTED: ${topPhone.class.toUpperCase()} (${conf}%)`;
          if (phase === 'EXAM' && canTriggerCooldown('SMARTPHONE', 7000)) {
            pushAiEvent(
              'CRITICAL',
              'AI_SMARTPHONE_DETECTED',
              `COCO-SSD ตรวจพบ "${topPhone.class}" (conf=${conf}%, bbox=[${topPhone.bbox.map((n) => Math.round(n)).join(',')}])`,
              20
            );
          }
        } else if (persons.length >= 2) {
          banner = `DETECTED: ${persons.length} PERSONS IN FRAME`;
          if (phase === 'EXAM' && canTriggerCooldown('MULTI_PERSON', 7000)) {
            pushAiEvent(
              'CRITICAL',
              'AI_MULTI_PERSON_DETECTED',
              `COCO-SSD ตรวจพบบุคคลในกรอบกล้อง ${persons.length} คนพร้อมกัน`,
              18
            );
          }
        } else if (booksOrLaptops.length > 0) {
          const obj = booksOrLaptops[0];
          const conf = (obj.score * 100).toFixed(1);
          banner = `WARNING: ${obj.class.toUpperCase()} (${conf}%)`;
          if (phase === 'EXAM' && canTriggerCooldown('FORBIDDEN_OBJ', 8000)) {
            pushAiEvent(
              'WARN',
              'AI_UNAUTHORIZED_OBJECT',
              `COCO-SSD ตรวจพบวัตถุต้องห้าม "${obj.class}" (conf=${conf}%)`,
              12
            );
          }
        } else if (model && persons.length === 0) {
          noPersonStreakRef.current += 1;
          if (noPersonStreakRef.current >= 3) {
            banner = 'WARNING: STUDENT OUT OF FRAME';
            if (phase === 'EXAM' && canTriggerCooldown('NO_PERSON', 7000)) {
              pushAiEvent(
                'WARN',
                'AI_STUDENT_ABSENT',
                'COCO-SSD ไม่พบผู้เข้าสอบในกรอบกล้องติดต่อกันหลายเฟรม',
                10
              );
            }
          }
        } else {
          noPersonStreakRef.current = 0;
        }

        setHudAlertBanner(banner);
      } finally {
        isDetectingRef.current = false;
      }
    }, 450);

    return () => clearInterval(interval);
  }, [webcamActive, phase, pushAiEvent]);

  const handleStartExam = () => {
    setAnswers({});
    setSecondsLeft(300);
    setAiScore(100);
    setTabSwitchCount(0);
    setViolationCount(0);
    setSubmitResult(null);
    cooldownRef.current = {};
    noPersonStreakRef.current = 0;
    setLogs([
      {
        time: nowTimeStr(),
        severity: 'INFO',
        eventType: 'SESSION_STARTED',
        detail: `เริ่มคุมสอบ ${studentId} • ${courseCode} (${
          modelStatus === 'READY'
            ? `Edge AI: COCO-SSD / ${tfBackend}`
            : 'Browser Anti-Cheat Telemetry'
        })`,
        penalty: 0,
      },
    ]);
    if (streamRef.current) {
      startEvidenceRecording(streamRef.current);
    }
    setPhase('EXAM');
  };

  const handleFinishAndSeal = async () => {
    setSubmitting(true);
    try {
      let correct = 0;
      for (const q of QUESTIONS) {
        if (answers[q.id] === q.correctIndex) correct++;
      }
      const computedExamScore = Math.round((correct / QUESTIONS.length) * 100);
      setFinalExamScore(computedExamScore);

      const aiEngineTag =
        modelStatus === 'READY'
          ? `TensorFlow.js COCO-SSD (lite_mobilenet_v2, backend=${tfBackend})`
          : 'Browser Telemetry';

      const summary =
        violationCount === 0
          ? `0 violations | Edge AI Clean [${aiEngineTag}] | TabSwitches=0`
          : `ALERT: ${violationCount} AI violations [${aiEngineTag}] (TabSwitches=${tabSwitchCount}, FinalAI=${aiScore}%) -> Encrypted Evidence Archived`;

      const evidencePayload = [
        `[PROCTORCHAIN-AI EDGE DEEP LEARNING TELEMETRY]`,
        `AIModel=${aiEngineTag}`,
        `Student=${studentId} | Course=${courseCode} | ExamScore=${computedExamScore}/100 | AIIntegrity=${aiScore}%`,
        `TotalAlerts=${violationCount} | TabSwitches=${tabSwitchCount}`,
        `--- CHRONOLOGICAL AI DETECTION LOG ---`,
        ...logs
          .slice()
          .reverse()
          .map((l) => `[${l.time}] [${l.severity}] ${l.eventType} (-${l.penalty}%): ${l.detail}`),
      ].join('\n');

      const recordedVideo = await finalizeRecordedVideo();

      const res = await api.submitExam({
        student_id: studentId,
        student_name: studentName,
        faculty,
        course_code: courseCode,
        course_name: courseName,
        exam_score: computedExamScore,
        ai_integrity_score: aiScore,
        ai_events_summary: summary,
        evidence_clip_log: evidencePayload,
        video_base64: recordedVideo?.base64,
        video_mime: recordedVideo?.mime,
      });

      stopWebcam();
      setSubmitResult(res);
      setPhase('SUBMITTED');
      await onExamSubmitted();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'ส่งผลสอบเข้า Blockchain ไม่สำเร็จ');
    } finally {
      setSubmitting(false);
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6">
      <canvas ref={scratchCanvasRef} className="hidden" />

      {/* PHASE 1: PRE-EXAM CHECK-IN */}
      {phase === 'SETUP' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Registration Sheet (7 cols) */}
          <section className="panel lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-6 py-4">
              <div>
                <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">
                  EXAM CHECK-IN • ON-DEVICE EDGE AI
                </div>
                <h2 className="mt-0.5 text-[19px] font-semibold text-[var(--text)]">
                  เตรียมห้องสอบและตรวจจับพฤติกรรม
                </h2>
              </div>
              <div className="flex items-center gap-2">
                {modelStatus === 'LOADING' && (
                  <span className="inline-flex items-center gap-1.5 rounded-[2px] border border-[var(--border)] bg-[var(--surface-sunk)] px-2.5 py-1 font-mono text-[11px] text-[var(--muted)]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.6} />
                    LOADING MODEL
                  </span>
                )}
                {modelStatus === 'READY' && (
                  <span
                    className="inline-flex items-center gap-1.5 rounded-[2px] border px-2.5 py-1 font-mono text-[11px] font-medium"
                    style={{
                      backgroundColor: 'var(--ok-bg)',
                      color: 'var(--ok-ink)',
                      borderColor: 'var(--ok-border)',
                    }}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                    COCO-SSD READY ({tfBackend})
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-6 p-6">
              <p className="text-[14px] text-[var(--muted)]">
                ประมวลผลภาพบนเครื่องผู้สอบด้วยโมเดล{' '}
                <span className="font-mono text-[13px] text-[var(--text)]">
                  TensorFlow.js COCO-SSD
                </span>{' '}
                โดยไม่ส่งวิดีโอดิบออกนอกเบราว์เซอร์ (PDPA) เมื่อส่งข้อสอบ ระบบจะเข้ารหัสบันทึกเหตุการณ์ด้วย{' '}
                <span className="font-mono text-[13px] text-[var(--text)]">AES-256-GCM</span>{' '}
                และส่งเข้าการโหวต PoIA Consensus
              </p>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[var(--muted)]">
                    รหัสนักศึกษา
                  </label>
                  <input
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    className="input-field font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[var(--muted)]">
                    ชื่อ-นามสกุล (เก็บเฉพาะ Off-Chain DB)
                  </label>
                  <input
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[var(--muted)]">
                    รหัสวิชา
                  </label>
                  <input
                    value={courseCode}
                    onChange={(e) => setCourseCode(e.target.value)}
                    className="input-field font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[var(--muted)]">
                    สาขา / สำนักวิชา
                  </label>
                  <input
                    value={faculty}
                    onChange={(e) => setFaculty(e.target.value)}
                    className="input-field"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[12px] font-medium text-[var(--muted)]">
                    ชื่อรายวิชา
                  </label>
                  <input
                    value={courseName}
                    onChange={(e) => setCourseName(e.target.value)}
                    className="input-field"
                  />
                </div>
              </div>

              {webcamError && (
                <div
                  className="rounded-[4px] border px-3.5 py-2.5 text-[13px]"
                  style={{
                    backgroundColor: 'var(--warn-bg)',
                    borderColor: 'var(--warn-border)',
                    color: 'var(--warn-ink)',
                  }}
                >
                  {webcamError}
                </div>
              )}

              {modelError && (
                <div
                  className="rounded-[4px] border px-3.5 py-2.5 text-[13px]"
                  style={{
                    backgroundColor: 'var(--err-bg)',
                    borderColor: 'var(--err-border)',
                    color: 'var(--err-ink)',
                  }}
                >
                  โหลดโมเดลไม่สำเร็จ: {modelError}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 border-t border-[var(--border)] pt-4">
                <button
                  type="button"
                  onClick={webcamActive ? stopWebcam : startWebcam}
                  className="btn-secondary"
                >
                  {webcamActive ? (
                    <>
                      <Camera className="h-4 w-4" strokeWidth={1.6} />
                      ปิดกล้อง
                    </>
                  ) : (
                    <>
                      <CameraOff className="h-4 w-4" strokeWidth={1.6} />
                      เปิดกล้อง &amp; โหลด AI Model
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={modelStatus === 'LOADING'}
                  onClick={handleStartExam}
                  className="btn-primary"
                >
                  <Play className="h-4 w-4" strokeWidth={1.6} />
                  เริ่มทำข้อสอบ (5 ข้อ)
                </button>
              </div>
            </div>
          </section>

          {/* Right: Live Camera Calibration & Sensor Rules (5 cols) */}
          <aside className="panel flex flex-col lg:col-span-5">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3.5">
              <div className="flex items-center gap-2 text-[13px] font-medium text-[var(--text)]">
                <Eye className="h-4 w-4 text-[var(--muted)]" strokeWidth={1.6} />
                <span style={{ fontFamily: 'var(--font-display)' }}>Camera &amp; Object Detection</span>
              </div>
              <span className="font-mono text-[11px] text-[var(--muted)]">
                {webcamActive ? `OBJECTS: ${liveDetections.length}` : 'STANDBY'}
              </span>
            </div>

            <div className="p-5">
              <div className="relative aspect-[4/3] overflow-hidden rounded-[4px] border border-[var(--border-strong)] bg-[#1b1917]">
                {webcamActive ? (
                  <>
                    <video
                      ref={videoRef}
                      autoPlay
                      muted
                      playsInline
                      className="h-full w-full object-fill"
                    />
                    <canvas
                      ref={overlayCanvasRef}
                      className="pointer-events-none absolute inset-0 h-full w-full"
                    />
                    {modelStatus === 'LOADING' && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#1b1917]/80 font-mono text-xs text-[#faf9f5]">
                        <Loader2 className="mb-2 h-5 w-5 animate-spin" strokeWidth={1.6} />
                        DOWNLOADING COCO-SSD (~5 MB)
                      </div>
                    )}
                    {hudAlertBanner && (
                      <div
                        className="absolute left-2 right-2 top-2 rounded-[2px] px-2.5 py-1 text-center font-mono text-[11px] font-semibold"
                        style={{ backgroundColor: 'var(--err-ink)', color: 'var(--surface)' }}
                      >
                        {hudAlertBanner}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="flex h-full flex-col items-center justify-center p-6 text-center text-[#d6d1c4]">
                    <Camera className="mb-2 h-7 w-7 opacity-60" strokeWidth={1.6} />
                    <div className="text-[13px] font-medium text-[#faf9f5]">
                      ยังไม่ได้เชื่อมต่อกล้องเว็บแคม
                    </div>
                    <p className="mt-1 max-w-[260px] text-[12px] text-[#b5ae9c]">
                      กด &ldquo;เปิดกล้อง &amp; โหลด AI Model&rdquo; แล้วลองชูมือถือหรือให้เพื่อนเข้ากล้องเพื่อทดสอบกรอบตรวจจับ
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-5 border-t border-[var(--border)] pt-4">
                <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">
                  DETECTION RULESET (PENALTY)
                </div>
                <dl className="mt-2 divide-y divide-[var(--border)] text-[13px]">
                  <div className="flex items-center justify-between py-2">
                    <dt className="text-[var(--text)]">มือถือ / อุปกรณ์สื่อสาร (COCO-SSD)</dt>
                    <dd className="font-mono text-[12px] font-medium text-[var(--err-ink)]">-20%</dd>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <dt className="text-[var(--text)]">บุคคลในเฟรม ≥ 2 คน (COCO-SSD)</dt>
                    <dd className="font-mono text-[12px] font-medium text-[var(--err-ink)]">-18%</dd>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <dt className="text-[var(--text)]">หนังสือ / โน้ตบุ๊ก / สลับแท็บ</dt>
                    <dd className="font-mono text-[12px] font-medium text-[var(--warn-ink)]">-12%</dd>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <dt className="text-[var(--text)]">ปิดกล้อง / ออกจากเฟรม / Copy-Paste</dt>
                    <dd className="font-mono text-[12px] font-medium text-[var(--warn-ink)]">-8% to -10%</dd>
                  </div>
                </dl>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* PHASE 2: LIVE PROCTORED EXAM */}
      {phase === 'EXAM' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Exam Sheet (8 cols) */}
          <div className="space-y-4 lg:col-span-8">
            <div className="panel flex flex-wrap items-center justify-between gap-4 px-5 py-3.5">
              <div>
                <div className="font-mono text-[11px] text-[var(--muted)]">
                  {courseCode} • {studentId}
                </div>
                <div className="text-[16px] font-semibold text-[var(--text)]">
                  {courseName} — {studentName}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="inline-flex items-center gap-1.5 rounded-[4px] border border-[var(--border)] bg-[var(--surface-sunk)] px-3 py-1.5 font-mono text-[13px] font-semibold text-[var(--text)]">
                  <Clock className="h-4 w-4 text-[var(--muted)]" strokeWidth={1.6} />
                  {formatTimer(secondsLeft)}
                </div>
                <div
                  className="inline-flex items-center gap-1.5 rounded-[4px] border px-3 py-1.5 font-mono text-[13px] font-semibold"
                  style={
                    aiScore >= 80
                      ? {
                          backgroundColor: 'var(--ok-bg)',
                          borderColor: 'var(--ok-border)',
                          color: 'var(--ok-ink)',
                        }
                      : {
                          backgroundColor: 'var(--err-bg)',
                          borderColor: 'var(--err-border)',
                          color: 'var(--err-ink)',
                        }
                  }
                >
                  {aiScore >= 80 ? (
                    <ShieldCheck className="h-4 w-4" strokeWidth={1.6} />
                  ) : (
                    <ShieldAlert className="h-4 w-4" strokeWidth={1.6} />
                  )}
                  AI {aiScore}%
                </div>
              </div>
            </div>

            <div className="panel divide-y divide-[var(--border)]">
              {QUESTIONS.map((q) => (
                <div key={q.id} className="p-5">
                  <div className="mb-3 flex items-baseline gap-2.5">
                    <span className="font-mono text-[12px] font-semibold text-[var(--muted)]">
                      0{q.id}.
                    </span>
                    <div className="text-[15px] font-medium text-[var(--text)]">{q.text}</div>
                  </div>
                  <div className="space-y-2 pl-6">
                    {q.options.map((opt, idx) => {
                      const picked = answers[q.id] === idx;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: idx }))}
                          className="min-h-[40px] flex w-full items-center gap-3 rounded-[4px] border px-3.5 py-2 text-left text-[14px]"
                          style={
                            picked
                              ? {
                                  backgroundColor: 'var(--accent-tint)',
                                  borderColor: 'var(--accent)',
                                  color: 'var(--text)',
                                }
                              : {
                                  backgroundColor: 'var(--surface)',
                                  borderColor: 'var(--border)',
                                  color: 'var(--text)',
                                }
                          }
                        >
                          <span
                            className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[2px] border font-mono text-[11px] font-semibold"
                            style={
                              picked
                                ? {
                                    backgroundColor: 'var(--accent)',
                                    borderColor: 'var(--accent)',
                                    color: 'var(--surface)',
                                  }
                                : {
                                    backgroundColor: 'var(--surface-sunk)',
                                    borderColor: 'var(--border-strong)',
                                    color: 'var(--muted)',
                                  }
                            }
                          >
                            {String.fromCharCode(65 + idx)}
                          </span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="panel flex flex-wrap items-center justify-between gap-3 px-5 py-4">
              <div className="font-mono text-[12px] text-[var(--muted)]">
                ANSWERED {Object.keys(answers).length}/{QUESTIONS.length} • AES-256 + PoIA FINALITY
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={handleFinishAndSeal}
                className="btn-primary"
              >
                <Send className="h-4 w-4" strokeWidth={1.6} />
                {submitting ? 'กำลังบันทึกลงบล็อกเชน...' : 'ส่งข้อสอบและบันทึก Block'}
              </button>
            </div>
          </div>

          {/* Right: Live Proctor Console (4 cols) */}
          <aside className="lg:col-span-4">
            <div className="sticky top-[112px] space-y-4">
              <div className="panel">
                <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-[2px] border px-2 py-0.5 font-mono text-[10px] font-semibold"
                    style={{
                      backgroundColor: 'var(--err-bg)',
                      borderColor: 'var(--err-border)',
                      color: 'var(--err-ink)',
                    }}
                  >
                    ● {modelStatus === 'READY' ? 'EDGE AI ACTIVE' : 'TELEMETRY ACTIVE'}
                  </span>
                  <span className="font-mono text-[11px] text-[var(--muted)]">
                    {isRecordingVideo ? `REC ${recordedKb} KB • ` : ''}ALERTS: {violationCount}
                  </span>
                </div>

                <div className="p-4">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-[4px] border border-[var(--border-strong)] bg-[#1b1917]">
                    {webcamActive ? (
                      <>
                        <video
                          ref={videoRef}
                          autoPlay
                          muted
                          playsInline
                          className="h-full w-full object-fill"
                        />
                        <canvas
                          ref={overlayCanvasRef}
                          className="pointer-events-none absolute inset-0 h-full w-full"
                        />
                        {hudAlertBanner && (
                          <div
                            className="absolute left-2 right-2 top-2 rounded-[2px] px-2 py-1 text-center font-mono text-[10px] font-semibold"
                            style={{ backgroundColor: 'var(--err-ink)', color: 'var(--surface)' }}
                          >
                            {hudAlertBanner}
                          </div>
                        )}
                        <div className="absolute bottom-0 left-0 right-0 flex justify-between bg-[#1b1917]/85 px-2.5 py-1 font-mono text-[10px] text-[#faf9f5]">
                          <span>PERSONS: {detectedPeople}</span>
                          <span>LUM: {frameBrightness}</span>
                          <span>{(tfBackend || 'js').toUpperCase()}</span>
                        </div>
                      </>
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center p-4 text-center text-[#d6d1c4]">
                        <Cpu className="mb-1.5 h-5 w-5" strokeWidth={1.6} />
                        <div className="text-[12px] text-[#faf9f5]">Browser Telemetry Active</div>
                        <button
                          type="button"
                          onClick={startWebcam}
                          className="btn-secondary mt-2 !px-3 !text-[12px]"
                        >
                          เปิดกล้อง + AI
                        </button>
                      </div>
                    )}
                  </div>

                  {webcamActive && liveDetections.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {liveDetections.map((d, i) => {
                        const danger =
                          d.class === 'cell phone' ||
                          d.class === 'remote' ||
                          d.class === 'book' ||
                          d.class === 'laptop';
                        return (
                          <span
                            key={i}
                            className="rounded-[2px] border px-1.5 py-0.5 font-mono text-[10px] font-medium"
                            style={
                              danger
                                ? {
                                    backgroundColor: 'var(--err-bg)',
                                    borderColor: 'var(--err-border)',
                                    color: 'var(--err-ink)',
                                  }
                                : {
                                    backgroundColor: 'var(--ok-bg)',
                                    borderColor: 'var(--ok-border)',
                                    color: 'var(--ok-ink)',
                                  }
                            }
                          >
                            {d.class} {(d.score * 100).toFixed(0)}%
                          </span>
                        );
                      })}
                    </div>
                  )}

                  {/* Integrity Meter */}
                  <div className="mt-3">
                    <div className="mb-1 flex justify-between font-mono text-[11px]">
                      <span className="text-[var(--muted)]">INTEGRITY SCORE</span>
                      <span
                        className="font-semibold"
                        style={{ color: aiScore >= 80 ? 'var(--ok-ink)' : 'var(--err-ink)' }}
                      >
                        {aiScore}% ({aiScore >= 80 ? 'CLEAN' : 'FLAGGED'})
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-[2px] bg-[var(--surface-sunk)]">
                      <div
                        className="h-full transition-all duration-150 ease-out"
                        style={{
                          width: `${aiScore}%`,
                          backgroundColor: aiScore >= 80 ? 'var(--ok-ink)' : 'var(--err-ink)',
                        }}
                      />
                    </div>
                  </div>

                  {/* Backup Manual Triggers */}
                  <details className="mt-3 border-t border-[var(--border)] pt-2.5 text-[12px]">
                    <summary className="cursor-pointer select-none text-[var(--muted)] hover:text-[var(--text)]">
                      จำลองเหตุการณ์สำรอง (กรณีไม่มีกล้อง)
                    </summary>
                    <div className="mt-2 space-y-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          pushAiEvent(
                            'CRITICAL',
                            'SIM_SMARTPHONE_DETECTED',
                            'Manual Trigger: จำลอง AI ตรวจพบมือถือในกรอบกล้อง (-20%)',
                            20
                          )
                        }
                        className="btn-secondary w-full !justify-start !text-[12px]"
                      >
                        <Smartphone className="h-3.5 w-3.5 text-[var(--err-ink)]" strokeWidth={1.6} />
                        จำลองเจอมือถือ (-20%)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          pushAiEvent(
                            'CRITICAL',
                            'SIM_MULTI_PERSON',
                            'Manual Trigger: จำลอง AI ตรวจพบบุคคลที่ 2 (-18%)',
                            18
                          )
                        }
                        className="btn-secondary w-full !justify-start !text-[12px]"
                      >
                        <Users className="h-3.5 w-3.5 text-[var(--warn-ink)]" strokeWidth={1.6} />
                        จำลองเจอบุคคลที่ 2 (-18%)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          pushAiEvent(
                            'WARN',
                            'SIM_FORBIDDEN_BOOK',
                            'Manual Trigger: จำลอง AI ตรวจพบหนังสือ/ตำรา (-12%)',
                            12
                          )
                        }
                        className="btn-secondary w-full !justify-start !text-[12px]"
                      >
                        <BookOpen className="h-3.5 w-3.5 text-[var(--muted)]" strokeWidth={1.6} />
                        จำลองเจอหนังสือ (-12%)
                      </button>
                    </div>
                  </details>
                </div>
              </div>

              {/* Telemetry Event Feed */}
              <div className="panel">
                <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-2.5">
                  <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[var(--muted)]">
                    AI TELEMETRY LOG ({logs.length})
                  </span>
                  <AlertTriangle className="h-3.5 w-3.5 text-[var(--muted)]" strokeWidth={1.6} />
                </div>
                <div className="max-h-56 divide-y divide-[var(--border)] overflow-y-auto">
                  {logs.map((l, idx) => (
                    <div
                      key={idx}
                      className="px-4 py-2.5 text-[12px]"
                      style={
                        l.severity === 'CRITICAL'
                          ? { backgroundColor: 'var(--err-bg)' }
                          : l.severity === 'WARN'
                          ? { backgroundColor: 'var(--warn-bg)' }
                          : undefined
                      }
                    >
                      <div className="flex items-center justify-between font-mono text-[10px]">
                        <span
                          className="font-semibold"
                          style={{
                            color:
                              l.severity === 'CRITICAL'
                                ? 'var(--err-ink)'
                                : l.severity === 'WARN'
                                ? 'var(--warn-ink)'
                                : 'var(--muted)',
                          }}
                        >
                          {l.eventType}
                        </span>
                        <span className="text-[var(--muted)]">
                          {l.time} {l.penalty > 0 ? `(-${l.penalty}%)` : ''}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[var(--text)]">{l.detail}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* PHASE 3: SEALED RECEIPT */}
      {phase === 'SUBMITTED' && submitResult && (
        <section className="panel mx-auto max-w-3xl">
          <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] px-6 py-5">
            <div>
              <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--ok-ink)]">
                BLOCK SEALED • PoIA CONSENSUS FINALIZED
              </div>
              <h2 className="mt-1 text-[20px] font-semibold text-[var(--text)]">
                บันทึกผลสอบและหลักฐานลงบล็อกเชนเรียบร้อย
              </h2>
              <p className="mt-1 text-[13px] text-[var(--muted)]">{submitResult.message}</p>
            </div>
            <CheckCircle2
              className="h-7 w-7 shrink-0 text-[var(--ok-ink)]"
              strokeWidth={1.6}
            />
          </div>

          {/* Horizontal Metric Strip */}
          <div className="grid grid-cols-1 divide-y divide-[var(--border)] border-b border-[var(--border)] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="px-6 py-4">
              <div className="font-mono text-[11px] uppercase text-[var(--muted)]">Exam Score</div>
              <div className="mt-1 font-mono text-[24px] font-semibold text-[var(--text)]">
                {finalExamScore}
                <span className="text-[14px] font-normal text-[var(--muted)]"> / 100</span>
              </div>
            </div>
            <div className="px-6 py-4">
              <div className="font-mono text-[11px] uppercase text-[var(--muted)]">
                AI Integrity Score
              </div>
              <div
                className="mt-1 font-mono text-[24px] font-semibold"
                style={{ color: aiScore >= 80 ? 'var(--ok-ink)' : 'var(--warn-ink)' }}
              >
                {aiScore}%
              </div>
            </div>
            <div className="px-6 py-4">
              <div className="font-mono text-[11px] uppercase text-[var(--muted)]">Status</div>
              <div className="mt-1.5 font-mono text-[13px] font-semibold text-[var(--text)]">
                {submitResult.block?.data.integrity_status === 'VERIFIED_CLEAN'
                  ? `VERIFIED CLEAN (+${submitResult.block.data.trust_score_awarded} TRUST)`
                  : 'FLAGGED FOR COMMITTEE'}
              </div>
            </div>
          </div>

          <div className="space-y-5 p-6">
            {submitResult.block && (
              <div className="rounded-[4px] border border-[var(--border)] bg-[var(--surface-sunk)] p-4 font-mono text-[12px]">
                <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                  <Lock className="h-3.5 w-3.5" strokeWidth={1.6} />
                  Cryptographic Commitments (Block #{submitResult.block.index})
                </div>
                <dl className="space-y-1.5">
                  <div>
                    <dt className="text-[10px] text-[var(--muted)]">BLOCK HASH (SHA-256)</dt>
                    <dd className="break-all text-[var(--text)]">{submitResult.block.block_hash}</dd>
                  </div>
                  <div>
                    <dt className="text-[10px] text-[var(--muted)]">EVIDENCE LOG HASH (SHA-256)</dt>
                    <dd className="break-all text-[var(--text)]">
                      {submitResult.block.data.evidence_sha256}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10px] text-[var(--muted)]">ENCRYPTED IPFS CID (AES-256-GCM)</dt>
                    <dd className="break-all text-[var(--ok-ink)]">{submitResult.ipfs_cid}</dd>
                  </div>
                  {submitResult.storage_provider && (
                    <div>
                      <dt className="text-[10px] text-[var(--muted)]">OFF-CHAIN STORAGE</dt>
                      <dd className="text-[var(--text)]">
                        {submitResult.storage_provider}
                        {submitResult.gateway_url && (
                          <>
                            {' — '}
                            <a
                              href={submitResult.gateway_url}
                              target="_blank"
                              rel="noreferrer"
                              className="underline text-[var(--accent)]"
                            >
                              เปิดไฟล์เข้ารหัสบน Pinata Cloud
                            </a>
                          </>
                        )}
                      </dd>
                    </div>
                  )}
                </dl>
              </div>
            )}

            <div>
              <div className="mb-2 font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">
                PoIA Consensus Votes (5 Validator Nodes)
              </div>
              <div className="divide-y divide-[var(--border)] rounded-[4px] border border-[var(--border)]">
                {submitResult.consensus.votes.map((v) => (
                  <div
                    key={v.node_id}
                    className="flex items-center justify-between px-3.5 py-2 text-[13px]"
                  >
                    <span className="text-[var(--text)]">{v.node_name}</span>
                    <span className="font-mono text-[12px] text-[var(--ok-ink)]">
                      APPROVE • {v.effective_weight}% (+{v.v_credit_reward} VC)
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-3 border-t border-[var(--border)] pt-4">
              <button type="button" onClick={onGoToExplorer} className="btn-primary">
                ดู Block #{submitResult.block?.index} ในบัญชีบล็อกเชน
                <ArrowRight className="h-4 w-4" strokeWidth={1.6} />
              </button>
              <button type="button" onClick={() => setPhase('SETUP')} className="btn-secondary">
                เริ่มรอบสอบใหม่
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
