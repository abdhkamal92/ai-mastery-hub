import { useMemo } from 'react';
import { MODULE_ORDER, STAGES, type StageId } from '../content/academy';
import { currentStage, nextModule, stageState, type Certificate, type ExamRecord } from './academy';
import { useQuiz } from './progress';
import { useStored } from './store';

export const useExams = () => useStored<Partial<Record<StageId, ExamRecord>>>('exams', {});
export const useCertificates = () => useStored<Partial<Record<StageId, Certificate>>>('certificates', {});

/** Stage status, the current stage and the next module, from quiz results and exam records. */
export function useAcademy() {
  const [quiz] = useQuiz();
  const [exams] = useExams();
  const [certs] = useCertificates();
  return useMemo(() => {
    const stages = STAGES.map((s) => stageState(s, quiz, exams));
    return { stages, current: currentStage(quiz, exams), next: nextModule(MODULE_ORDER, quiz), exams, certs, quiz };
  }, [quiz, exams, certs]);
}
