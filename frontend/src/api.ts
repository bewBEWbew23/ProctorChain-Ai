import type {
  AnalyticsOverview,
  AttackSimulationResult,
  ChainOverviewResponse,
  DecryptResponse,
  RecruiterVerifyResponse,
  SubmitExamRequest,
  SubmitExamResponse,
  VerificationReport,
} from './types';

const API_BASE = '/api';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || data.message || `API error (${res.status})`);
  }
  return data as T;
}

export const api = {
  getChain: () => request<ChainOverviewResponse>('/chain'),
  verifyChain: () => request<VerificationReport>('/verify'),
  getAnalytics: () => request<AnalyticsOverview>('/analytics'),
  submitExam: (payload: SubmitExamRequest) =>
    request<SubmitExamResponse>('/exams', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  simulateTamper: (block_index: number, tamper_type: string, new_value?: string) =>
    request<VerificationReport>('/tamper', {
      method: 'POST',
      body: JSON.stringify({ block_index, tamper_type, new_value }),
    }),
  simulateAttack: (attack_type: 'WEIGHT_DOMINANCE_51' | 'COLLUSION_FORGED_BLOCK') =>
    request<AttackSimulationResult>('/simulate-attack', {
      method: 'POST',
      body: JSON.stringify({ attack_type }),
    }),
  decryptEvidence: (block_index: number, committee_role: 'EXAM_COMMITTEE' | 'PUBLIC_OUTSIDER') =>
    request<DecryptResponse>('/decrypt', {
      method: 'POST',
      body: JSON.stringify({ block_index, committee_role }),
    }),
  recruiterVerify: (student_id: string, verifier_company: string) =>
    request<RecruiterVerifyResponse>('/recruiter-verify', {
      method: 'POST',
      body: JSON.stringify({ student_id, verifier_company }),
    }),
  resetChain: () =>
    request<{ reset: boolean; total_blocks: number; message: string }>('/reset', {
      method: 'POST',
    }),
};
