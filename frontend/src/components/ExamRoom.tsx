import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  Clock,
  Cpu,
  Eye,
  Lock,
  Play,
  Send,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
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

const QUESTIONS: Question[] = [
  {
    id: 1,
    text: '1. เหตุใดระบบ ProctorChain-AI จึงเก็บเฉพาะค่า Hash (SHA-256) และ CID บน Blockchain แทนที่จะเก็บไฟล์วิดีโอสอบทั้งไฟล์บนเชน?',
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
    text: '2. ฟิลด์ใดในโครงสร้าง Block ที่ทำให้หากมีการแอบแก้ไขข้อมูลใน Block เก่าแล้วระบบตรวจจับได้ทันทีทั้งสาย?',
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
    text: '3. ในกลไก PoIA Consensus ของ ProctorChain-AI วิธีใดช่วยป้องกันการเกิด 51% Attack ได้โดยตรง?',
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
    text: '4. ก่อนอัปโหลดคลิปหลักฐานช่วงที่ AI แจ้งเตือนขึ้นสู่ระบบ IPFS ระบบต้องทำขั้นตอนใดเพื่อป้องกันคนนอกที่มี CID แอบเปิดดู?',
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
    text: '5. ข้อใดคือ Incentive (แรงจูงใจ) ที่ทำให้ Validator Nodes จากมหาวิทยาลัยและองค์กรภายนอกอยากเข้าร่วมเครือข่าย?',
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
  const [secondsLeft, setSecondsLeft] = useState(300); // 5 minutes demo exam
  const [aiScore, setAiScore] = useState(100);
  const [logs, setLogs] = useState<AiLogEvent[]>([]);
  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  const [violationCount, setViolationCount] = useState(0);

  // Live Webcam & AI Computer Vision state
  const [webcamActive, setWebcamActive] = useState(false);
  const [webcamError, setWebcamError] = useState<string | null>(null);
  const [cvStatus, setCvStatus] = useState<'FACE_OK' | 'LOW_LIGHT_COVERED' | 'HIGH_MOTION' | 'STANDBY'>('STANDBY');
  const [frameMotionPct, setFrameMotionPct] = useState(0);
  const [frameBrightness, setFrameBrightness] = useState(0);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const prevFrameRef = useRef<Uint8ClampedArray | null>(null);
  const lastMotionAlertRef = useRef<number>(0);
  const lastDarkAlertRef = useRef<number>(0);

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

  // Stop webcam helper
  const stopWebcam = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setWebcamActive(false);
    setCvStatus('STANDBY');
    prevFrameRef.current = null;
  }, []);

  // Start webcam helper
  const startWebcam = useCallback(async () => {
    setWebcamError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 320, height: 240, facingMode: 'user' },
        audio: false,
      });
      streamRef.current = stream;
      setWebcamActive(true);
      setCvStatus('FACE_OK');
      pushAiEvent(
        'INFO',
        'CAMERA_INITIALIZED',
        'Webcam AI Proctoring stream connected (320x240 @ real-time frame analysis)',
        0
      );
    } catch {
      setWebcamError(
        'ไม่สามารถเปิดกล้องได้ (อาจยังไม่อนุญาตสิทธิ์กล้อง) — ระบบยังตรวจจับการสลับแท็บ/คัดลอก และให้กดจำลอง AI Alert ได้ตามปกติ'
      );
      setWebcamActive(false);
    }
  }, [pushAiEvent]);

  // Attach stream to video element when active
  useEffect(() => {
    if (webcamActive && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [webcamActive, phase]);

  // Cleanup webcam on unmount
  useEffect(() => {
    return () => stopWebcam();
  }, [stopWebcam]);

  // Countdown timer during EXAM phase
  useEffect(() => {
    if (phase !== 'EXAM') return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [phase]);

  // REAL Anti-Cheat Browser Listeners during EXAM phase (Tab Switch, Window Blur, Copy/Paste/Right-Click)
  useEffect(() => {
    if (phase !== 'EXAM') return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        setTabSwitchCount((c) => c + 1);
        pushAiEvent(
          'CRITICAL',
          'TAB_SWITCH_DETECTED',
          'ตรวจพบการสลับแท็บหรือพับหน้าต่างสอบ! บันทึกหลักฐานเข้า AI Clip Buffer',
          12
        );
      }
    };

    const handleBlur = () => {
      // Avoid double-firing if document is already hidden
      if (!document.hidden) {
        pushAiEvent(
          'WARN',
          'WINDOW_FOCUS_LOST',
          'หน้าต่างสอบหลุดโฟกัส (คลิกไปแอปอื่นนอกเบราว์เซอร์)',
          6
        );
      }
    };

    const handleCopyPaste = (e: ClipboardEvent) => {
      e.preventDefault();
      pushAiEvent(
        'WARN',
        'CLIPBOARD_BLOCKED',
        `ตรวจพบความพยายาม ${e.type.toUpperCase()} ระหว่างทำข้อสอบ (ถูกบล็อกโดยระบบคุมสอบ)`,
        8
      );
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      pushAiEvent('WARN', 'RIGHT_CLICK_BLOCKED', 'ตรวจพบการคลิกขวาเปิดเมนูบริบทระหว่างสอบ', 4);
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

  // REAL-TIME Webcam Frame Analyzer (Brightness / Camera Covered + Motion Spike Detection)
  useEffect(() => {
    if (phase !== 'EXAM' || !webcamActive) return;

    const interval = setInterval(() => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.readyState < 2) return;

      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;

      const w = 160;
      const h = 120;
      canvas.width = w;
      canvas.height = h;
      ctx.drawImage(video, 0, 0, w, h);

      const frame = ctx.getImageData(0, 0, w, h).data;
      let brightnessSum = 0;
      let diffPixels = 0;
      const totalPixels = w * h;
      const prev = prevFrameRef.current;

      for (let i = 0; i < frame.length; i += 4) {
        const lum = 0.299 * frame[i] + 0.587 * frame[i + 1] + 0.114 * frame[i + 2];
        brightnessSum += lum;
        if (prev) {
          const prevLum = 0.299 * prev[i] + 0.587 * prev[i + 1] + 0.114 * prev[i + 2];
          if (Math.abs(lum - prevLum) > 28) {
            diffPixels++;
          }
        }
      }

      const avgBright = Math.round(brightnessSum / totalPixels);
      const motionPct = Math.round((diffPixels / totalPixels) * 100);
      setFrameBrightness(avgBright);
      setFrameMotionPct(motionPct);

      prevFrameRef.current = new Uint8ClampedArray(frame);

      const now = Date.now();
      if (avgBright < 22) {
        setCvStatus('LOW_LIGHT_COVERED');
        if (now - lastDarkAlertRef.current > 6000) {
          lastDarkAlertRef.current = now;
          pushAiEvent(
            'CRITICAL',
            'CAMERA_OBSTRUCTED',
            `AI Vision ตรวจพบกล้องถูกปิดหรือมืดผิดปกติ (Luminance=${avgBright}) — ไม่พบใบหน้าผู้เข้าสอบ`,
            10
          );
        }
      } else if (motionPct > 35) {
        setCvStatus('HIGH_MOTION');
        if (now - lastMotionAlertRef.current > 6000) {
          lastMotionAlertRef.current = now;
          pushAiEvent(
            'WARN',
            'ABNORMAL_HEAD_MOVEMENT',
            `AI Vision ตรวจพบการเคลื่อนไหวผิดปกติ/หันหน้าออกจากจอ (MotionDelta=${motionPct}%)`,
            7
          );
        }
      } else {
        setCvStatus('FACE_OK');
      }
    }, 800);

    return () => clearInterval(interval);
  }, [phase, webcamActive, pushAiEvent]);

  const handleStartExam = () => {
    setAnswers({});
    setSecondsLeft(300);
    setAiScore(100);
    setTabSwitchCount(0);
    setViolationCount(0);
    setSubmitResult(null);
    setLogs([
      {
        time: nowTimeStr(),
        severity: 'INFO',
        eventType: 'SESSION_STARTED',
        detail: `เริ่มคุมสอบออนไลน์ด้วย AI สำหรับ ${studentId} วิชา ${courseCode}`,
        penalty: 0,
      },
    ]);
    setPhase('EXAM');
  };

  const handleFinishAndSeal = async () => {
    setSubmitting(true);
    try {
      // Grade the 5-question exam
      let correct = 0;
      for (const q of QUESTIONS) {
        if (answers[q.id] === q.correctIndex) correct++;
      }
      const computedExamScore = Math.round((correct / QUESTIONS.length) * 100);
      setFinalExamScore(computedExamScore);

      // Summarize AI telemetry & full evidence log for AES-256 encryption + IPFS storage
      const summary =
        violationCount === 0
          ? `0 violations | Live AI Proctoring Clean (${webcamActive ? 'Webcam Active' : 'Browser Telemetry'}) | TabSwitches=0`
          : `ALERT: ${violationCount} AI violations detected (TabSwitches=${tabSwitchCount}, FinalAI=${aiScore}%) -> Encrypted Evidence Clip Archived`;

      const evidencePayload = [
        `[PROCTORCHAIN-AI TELEMETRY REPORT]`,
        `Student=${studentId} | Course=${courseCode} | ExamScore=${computedExamScore}/100 | AIIntegrity=${aiScore}%`,
        `WebcamMode=${webcamActive ? 'LIVE_CV_ENABLED' : 'BROWSER_ONLY'} | TotalAlerts=${violationCount} | TabSwitches=${tabSwitchCount}`,
        `--- CHRONOLOGICAL AI LOG ---`,
        ...logs
          .slice()
          .reverse()
          .map((l) => `[${l.time}] [${l.severity}] ${l.eventType} (-${l.penalty}%): ${l.detail}`),
      ].join('\n');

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
      {/* PHASE 1: PRE-EXAM SETUP */}
      {phase === 'SETUP' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-5 rounded-2xl border border-slate-800 bg-slate-900/70 p-6 lg:col-span-7">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
                <Cpu className="h-3.5 w-3.5" /> Live AI Proctoring Exam Room
              </span>
              <h2 className="mt-2 text-xl font-bold text-white">
                ห้องสอบออนไลน์พร้อมระบบ AI ตรวจจับการทุจริตแบบเรียลไทม์
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                จำลองขั้นตอนการเข้าสอบจริง: ระบบจะเปิด AI คุมสอบ (ตรวจจับการสลับแท็บ, หลุดโฟกัส, Copy/Paste, และวิเคราะห์ภาพจากกล้องเว็บแคม) จากนั้นคำนวณ AI Integrity Score → เข้ารหัสหลักฐาน AES-256 → โหวต PoIA Consensus → บันทึก Block ลง Blockchain อัตโนมัติ
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">รหัสนักศึกษา</label>
                <input
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">ชื่อ-นามสกุล</label>
                <input
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">รหัสวิชา</label>
                <input
                  value={courseCode}
                  onChange={(e) => setCourseCode(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">สาขา / คณะ</label>
                <input
                  value={faculty}
                  onChange={(e) => setFaculty(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-300">ชื่อรายวิชา</label>
                <input
                  value={courseName}
                  onChange={(e) => setCourseName(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={webcamActive ? stopWebcam : startWebcam}
                className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition ${
                  webcamActive
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    : 'border-slate-700 bg-slate-950 text-slate-200 hover:bg-slate-800'
                }`}
              >
                {webcamActive ? (
                  <>
                    <Camera className="h-4 w-4" /> กล้อง AI Proctoring เปิดอยู่ (คลิกเพื่อปิด)
                  </>
                ) : (
                  <>
                    <CameraOff className="h-4 w-4" /> เปิดกล้องเว็บแคมตรวจจับจริง (แนะนำ)
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleStartExam}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-950/60 hover:bg-indigo-500"
              >
                <Play className="h-4 w-4" /> เริ่มเข้าห้องสอบ (5 ข้อ)
              </button>
            </div>

            {webcamError && (
              <div className="rounded-xl border border-amber-500/40 bg-amber-950/40 p-3 text-xs text-amber-200">
                {webcamError}
              </div>
            )}
          </div>

          {/* Right Preview Box */}
          <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-6 lg:col-span-5">
            <h3 className="flex items-center gap-2 text-base font-semibold text-white">
              <Eye className="h-4 w-4 text-indigo-400" />
              AI Proctoring Preview & Sensors
            </h3>

            <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
              {webcamActive ? (
                <>
                  <video
                    ref={videoRef}
                    autoPlay
                    muted
                    playsInline
                    className="h-full w-full object-cover"
                  />
                  {/* AI HUD Overlay */}
                  <div className="pointer-events-none absolute inset-4 rounded-lg border-2 border-dashed border-emerald-400/70">
                    <span className="absolute left-2 top-2 rounded bg-emerald-500/90 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-950">
                      AI FACE ZONE READY
                    </span>
                  </div>
                </>
              ) : (
                <div className="p-6 text-center text-xs text-slate-400">
                  <Camera className="mx-auto mb-2 h-8 w-8 text-slate-600" />
                  กดปุ่ม &ldquo;เปิดกล้องเว็บแคม&rdquo; เพื่อใช้ AI Vision วิเคราะห์ภาพจริง หรือเริ่มสอบแบบ Browser Sensor อย่างเดียวก็ได้ครับ
                </div>
              )}
            </div>

            <div className="space-y-2 text-xs text-slate-300">
              <div className="font-semibold text-white">สิ่งที่ AI ตรวจจับอัตโนมัติระหว่างสอบ:</div>
              <ul className="space-y-1.5 text-slate-400">
                <li>• <strong className="text-slate-200">Real Tab Switch / Blur:</strong> สลับแท็บไปเปิด Google หรือสลับหน้าต่าง → หักคะแนน Integrity ทันที</li>
                <li>• <strong className="text-slate-200">Real Copy/Paste/Right-Click:</strong> บล็อกและบันทึก Log อัตโนมัติ</li>
                <li>• <strong className="text-slate-200">Real Webcam CV Analysis:</strong> ตรวจจับกล้องถูกปิด (มืดผิดปกติ) และการหันหน้า/เคลื่อนไหวผิดปกติ</li>
                <li>• <strong className="text-slate-200">Stage Demo Triggers:</strong> มีปุ่มจำลอง AI เจอสมาร์ทโฟน/บุคคลที่ 2 สำหรับกดโชว์ตอนพรีเซนต์ได้ทันที</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* PHASE 2: LIVE PROCTORED EXAM */}
      {phase === 'EXAM' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Exam Questions (8 cols) */}
          <div className="space-y-5 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-500/30 bg-indigo-950/20 p-4">
              <div>
                <div className="text-xs text-indigo-300">
                  {courseCode} — {courseName}
                </div>
                <div className="text-base font-bold text-white">
                  ผู้เข้าสอบ: {studentId} ({studentName})
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 font-mono text-sm font-bold text-white">
                  <Clock className="h-4 w-4 text-indigo-400" />
                  {formatTimer(secondsLeft)}
                </div>
                <div
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-mono text-sm font-bold ${
                    aiScore >= 80
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-rose-500/20 text-rose-300'
                  }`}
                >
                  {aiScore >= 80 ? (
                    <ShieldCheck className="h-4 w-4" />
                  ) : (
                    <ShieldAlert className="h-4 w-4" />
                  )}
                  AI Integrity: {aiScore}%
                </div>
              </div>
            </div>

            {/* Question Cards */}
            <div className="space-y-4">
              {QUESTIONS.map((q) => (
                <div
                  key={q.id}
                  className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5"
                >
                  <div className="mb-3 text-sm font-semibold text-white">{q.text}</div>
                  <div className="space-y-2">
                    {q.options.map((opt, idx) => {
                      const picked = answers[q.id] === idx;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: idx }))}
                          className={`flex w-full items-center gap-3 rounded-xl border px-4 py-2.5 text-left text-xs transition ${
                            picked
                              ? 'border-indigo-400 bg-indigo-500/20 text-white'
                              : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold ${
                              picked
                                ? 'border-indigo-400 bg-indigo-500 text-white'
                                : 'border-slate-600 text-slate-400'
                            }`}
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

            <div className="flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
              <div className="text-xs text-slate-400">
                ตอบแล้ว {Object.keys(answers).length} / {QUESTIONS.length} ข้อ • เมื่อกดส่ง ระบบจะเข้ารหัสหลักฐาน AES-256 และรัน PoIA Consensus ทันที
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={handleFinishAndSeal}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg hover:bg-emerald-500 disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                {submitting ? 'กำลังส่งเข้า PoIA Blockchain...' : 'ส่งข้อสอบ & บันทึกลง Blockchain'}
              </button>
            </div>
          </div>

          {/* Right: Live AI Proctoring HUD & Event Log (4 cols) */}
          <div className="space-y-4 lg:col-span-4">
            <div className="sticky top-28 space-y-4">
              {/* Camera + Live AI HUD */}
              <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-white">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-rose-500" />
                    AI PROCTORING ACTIVE
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">
                    Alerts: {violationCount}
                  </span>
                </div>

                <div className="relative aspect-video overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
                  <canvas ref={canvasRef} className="hidden" />
                  {webcamActive ? (
                    <>
                      <video
                        ref={videoRef}
                        autoPlay
                        muted
                        playsInline
                        className="h-full w-full object-cover"
                      />
                      <div
                        className={`pointer-events-none absolute inset-3 rounded-lg border-2 transition ${
                          cvStatus === 'FACE_OK'
                            ? 'border-emerald-400/80'
                            : 'border-rose-500 bg-rose-500/10'
                        }`}
                      >
                        <div
                          className={`inline-block rounded-br px-2 py-0.5 font-mono text-[10px] font-bold ${
                            cvStatus === 'FACE_OK'
                              ? 'bg-emerald-500 text-slate-950'
                              : 'bg-rose-600 text-white'
                          }`}
                        >
                          {cvStatus === 'FACE_OK'
                            ? 'AI: FACE & GAZE NORMAL'
                            : cvStatus === 'LOW_LIGHT_COVERED'
                            ? 'ALERT: CAMERA OBSTRUCTED!'
                            : 'ALERT: ABNORMAL MOVEMENT!'}
                        </div>
                      </div>
                      <div className="absolute bottom-2 left-2 right-2 flex justify-between rounded bg-slate-950/75 px-2 py-1 font-mono text-[10px] text-slate-300">
                        <span>Motion: {frameMotionPct}%</span>
                        <span>Light: {frameBrightness}</span>
                      </div>
                    </>
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center p-4 text-center text-xs text-slate-400">
                      <Cpu className="mb-1.5 h-6 w-6 text-indigo-400" />
                      <div>Browser Telemetry Active</div>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        (กำลังดักจับการสลับแท็บ, หลุดโฟกัส, Copy/Paste จริง)
                      </div>
                    </div>
                  )}
                </div>

                {/* Integrity Progress Bar */}
                <div className="mt-3">
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-slate-400">Live AI Integrity Score</span>
                    <span
                      className={`font-mono font-bold ${
                        aiScore >= 80 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {aiScore}% ({aiScore >= 80 ? 'CLEAN' : 'FLAGGED'})
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full transition-all duration-300 ${
                        aiScore >= 80 ? 'bg-emerald-500' : 'bg-rose-500'
                      }`}
                      style={{ width: `${aiScore}%` }}
                    />
                  </div>
                </div>

                {/* Stage Demo Simulation Triggers */}
                <div className="mt-4 space-y-2 border-t border-slate-800 pt-3">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    จำลองเหตุการณ์ AI ตรวจพบทุจริต (สำหรับ Demo พรีเซนต์)
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        pushAiEvent(
                          'CRITICAL',
                          'YOLO_SMARTPHONE_DETECTED',
                          'AI Object Detection ตรวจพบสมาร์ทโฟนบริเวณโต๊ะสอบ (conf=0.93) — ตัดคลิปส่ง AES-256 Buffer',
                          22
                        )
                      }
                      className="inline-flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-950/40 px-3 py-1.5 text-left text-xs text-rose-200 hover:bg-rose-950/70"
                    >
                      <Smartphone className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                      จำลอง AI เจอมือถือในเฟรม (-22%)
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        pushAiEvent(
                          'CRITICAL',
                          'MULTI_FACE_DETECTED',
                          'AI Face Recognition ตรวจพบบุคคลที่ 2 เข้ามาในกรอบกล้อง (FaceCount=2)',
                          18
                        )
                      }
                      className="inline-flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-950/40 px-3 py-1.5 text-left text-xs text-amber-200 hover:bg-amber-950/70"
                    >
                      <Users className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                      จำลอง AI เจอบุคคลที่ 2 ในกล้อง (-18%)
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        pushAiEvent(
                          'WARN',
                          'GAZE_OFF_SCREEN',
                          'AI Eye-Tracking ตรวจพบสายตามองออกนอกหน้าจอนานเกิน 15 วินาที',
                          8
                        )
                      }
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-left text-xs text-slate-300 hover:bg-slate-800"
                    >
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                      จำลอง AI เจอมองออกนอกจอ (-8%)
                    </button>
                  </div>
                  <p className="text-[10px] text-slate-500">
                    * หรือทดลอง <strong>สลับแท็บเบราว์เซอร์ / คลิกขวา / ปิดหน้ากล้อง</strong> จริงๆ ได้เลย ระบบจับได้สดๆ!
                  </p>
                </div>
              </div>

              {/* Live AI Event Timeline */}
              <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
                <div className="mb-2 text-xs font-semibold text-white">
                  Live AI Telemetry Log ({logs.length})
                </div>
                <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                  {logs.map((l, idx) => (
                    <div
                      key={idx}
                      className={`rounded-lg border p-2 text-[11px] ${
                        l.severity === 'CRITICAL'
                          ? 'border-rose-500/40 bg-rose-950/40 text-rose-200'
                          : l.severity === 'WARN'
                          ? 'border-amber-500/40 bg-amber-950/30 text-amber-200'
                          : 'border-slate-800 bg-slate-950/60 text-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between font-mono text-[10px]">
                        <span className="font-bold">{l.eventType}</span>
                        <span>
                          {l.time} {l.penalty > 0 ? `(-${l.penalty}%)` : ''}
                        </span>
                      </div>
                      <div className="mt-0.5 leading-snug">{l.detail}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PHASE 3: SEALED ON BLOCKCHAIN RESULT */}
      {phase === 'SUBMITTED' && submitResult && (
        <div className="mx-auto max-w-3xl space-y-5 rounded-2xl border border-emerald-500/40 bg-slate-900/80 p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-300">
              <Sparkles className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">
                ส่งข้อสอบเสร็จสิ้น — เข้ารหัสหลักฐานและบันทึก Block ใหม่ลง Blockchain แล้ว!
              </h2>
              <p className="text-sm text-emerald-300">{submitResult.message}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
              <div className="text-xs text-slate-400">คะแนนสอบที่ทำได้</div>
              <div className="mt-1 text-2xl font-bold text-white">{finalExamScore} / 100</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
              <div className="text-xs text-slate-400">AI Integrity Score</div>
              <div
                className={`mt-1 text-2xl font-bold ${
                  aiScore >= 80 ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                {aiScore}%
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
              <div className="text-xs text-slate-400">สถานะความโปร่งใส</div>
              <div className="mt-1 text-sm font-bold text-indigo-300">
                {submitResult.block?.data.integrity_status === 'VERIFIED_CLEAN'
                  ? `VERIFIED CLEAN (+${submitResult.block.data.trust_score_awarded} Trust)`
                  : 'FLAGGED FOR COMMITTEE REVIEW'}
              </div>
            </div>
          </div>

          {submitResult.block && (
            <div className="space-y-1.5 rounded-xl border border-slate-800 bg-slate-950/80 p-4 font-mono text-xs text-slate-300">
              <div className="flex items-center gap-1.5 text-emerald-300">
                <Lock className="h-3.5 w-3.5" /> On-Chain Commitment & Encrypted IPFS Evidence
              </div>
              <div>Block Index: #{submitResult.block.index}</div>
              <div className="break-all text-indigo-300">
                Block Hash (SHA-256): {submitResult.block.block_hash}
              </div>
              <div className="break-all text-slate-400">
                Evidence Log Hash (SHA-256): {submitResult.block.data.evidence_sha256}
              </div>
              <div className="break-all text-emerald-300">
                Encrypted IPFS CID (AES-256-GCM): {submitResult.ipfs_cid}
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-slate-300">
              ผลโหวต PoIA Consensus จาก 5 Validator Nodes:
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {submitResult.consensus.votes.map((v) => (
                <div
                  key={v.node_id}
                  className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2 text-xs"
                >
                  <span className="truncate text-slate-200">{v.node_name}</span>
                  <span className="inline-flex shrink-0 items-center gap-1 font-mono text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {v.effective_weight}% (+{v.v_credit_reward} VC)
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={onGoToExplorer}
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
            >
              ไปดู Block #{submitResult.block?.index} ใน Blockchain Explorer →
            </button>
            <button
              type="button"
              onClick={() => setPhase('SETUP')}
              className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800"
            >
              ทำข้อสอบรอบใหม่อีกครั้ง
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
