import React, { useState, useEffect } from 'react';
import {
  Plus, X, FileText, Users, User, Search, RotateCcw,
  Shuffle, CheckCircle2, AlertCircle, Upload, Loader2, Check
} from 'lucide-react';
import { WeeklyExamReport } from '../components/WeeklyExamReport';
import { resetStudentSubmissionForExam } from '../components/WeeklyAssessmentFlow';
import {
  HYPERMESH_SKILL_TEST_1_MCQS,
  HyperMeshMCQQuestion
} from '../data/hyperMeshSkillTest1Mcqs';
import {
  getFromCloudflare,
  saveToCloudflare,
  replaceInCloudflare,
  getMentorKey,
  getStudentsKey,
  getMentorBatches,
  isMuniUser
} from '../utils/cloudflare';
import { MUNI_STUDENTS } from '../data/students';
import { extractTextFromPdf, parseMcqQuestionsAndAnswers } from '../utils/pdfMcqExtractor';

export interface HyperMeshExamData {
  id: string;
  title: string;
  assessmentMode: 'mcq';
  theoryQuestions: HyperMeshMCQQuestion[];
  targetBatch: string; // 'A1' | 'A2'
  jumbled: boolean;
  targetStudentEmails?: string[];
  targetStudentName?: string;
  conductMode?: 'batch' | 'student';
  conductedAt?: string;
}

const ALLOWED_HYPERMESH_BATCHES = ['A1', 'A2'] as const;

const HyperMeshAssessments: React.FC = () => {
  const loggedInEmail = (
    sessionStorage.getItem('loggedInEmail') ||
    localStorage.getItem('loggedInEmail') ||
    'muni@geonixa.com'
  ).toLowerCase().trim();
  const isMuni = isMuniUser(loggedInEmail);
  const availableBatches = getMentorBatches(loggedInEmail);
  const examsKey = getMentorKey('anuragLmsHyperMeshExams', loggedInEmail);

  const [exams, setExams] = useState<HyperMeshExamData[]>(() => {
    try {
      const saved =
        localStorage.getItem(examsKey) ||
        (isMuni ? localStorage.getItem('anuragLmsHyperMeshExams_muni@geonixa.com') : null);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {}
    return [];
  });

  const [isAdding, setIsAdding] = useState(false);
  const [evaluatingExamId, setEvaluatingExamId] = useState<string | null>(null);

  // Filters
  const [filterExam, setFilterExam] = useState('');
  const [filterBatch, setFilterBatch] = useState('All');
  const [filterStudent, setFilterStudent] = useState('');

  // Form state
  const [examTitle, setExamTitle] = useState('HyperMesh Skill Test 1');
  const [targetBatch, setTargetBatch] = useState<string>('A1');
  const [projectBatches, setProjectBatches] = useState<any[]>([]);
  const [theoryQuestions, setTheoryQuestions] = useState<HyperMeshMCQQuestion[]>(() =>
    HYPERMESH_SKILL_TEST_1_MCQS.map(q => ({ ...q, options: [...q.options] }))
  );
  const [conductStudentMode, setConductStudentMode] = useState<'all' | 'specific'>('all');
  const [targetStudentEmails, setTargetStudentEmails] = useState<string[]>([]);
  const [studentSearchQuery, setStudentSearchQuery] = useState('');

  // Optional PDF/Paste extraction state
  const [isParsingPdf, setIsParsingPdf] = useState(false);
  const [pdfUploadSuccessMsg, setPdfUploadSuccessMsg] = useState('');
  const [pdfUploadErrorMsg, setPdfUploadErrorMsg] = useState('');
  const [showPasteModal, setShowPasteModal] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [isCustomPaperUploaded, setIsCustomPaperUploaded] = useState(false);

  // Re-Exam modal state
  const [reExamModalExam, setReExamModalExam] = useState<HyperMeshExamData | null>(null);
  const [reExamTab, setReExamTab] = useState<'batch' | 'student'>('batch');
  const [reExamSelectedBatch, setReExamSelectedBatch] = useState<string>('A1');
  const [reExamSearch, setReExamSearch] = useState('');
  const [isProcessingReExam, setIsProcessingReExam] = useState(false);
  const [reExamSuccessMsg, setReExamSuccessMsg] = useState('');

  useEffect(() => {
    const fetchExams = async () => {
      let cloudExams = await getFromCloudflare(examsKey);
      if ((!cloudExams || (Array.isArray(cloudExams) && cloudExams.length === 0)) && isMuni) {
        cloudExams = await getFromCloudflare('anuragLmsHyperMeshExams_muni@geonixa.com');
      }
      if (cloudExams && Array.isArray(cloudExams)) {
        setExams(cloudExams);
        try {
          localStorage.setItem(examsKey, JSON.stringify(cloudExams));
          if (isMuni) {
            localStorage.setItem('anuragLmsHyperMeshExams_muni@geonixa.com', JSON.stringify(cloudExams));
          }
        } catch (e) {}
      }
      const batchesKey = getMentorKey('anuragLmsProjectBatchData', loggedInEmail);
      const cloudBatches = await getFromCloudflare(batchesKey);
      if (Array.isArray(cloudBatches)) {
        setProjectBatches(cloudBatches);
      } else {
        try {
          const savedBatches = localStorage.getItem(batchesKey);
          if (savedBatches) setProjectBatches(JSON.parse(savedBatches));
        } catch (e) {}
      }
    };
    fetchExams();
  }, [examsKey, isMuni]);

  const getAllStudents = () => {
    const studentsKey = getStudentsKey(loggedInEmail);
    let localStudents: any[] = [];
    let localMuniStudents: any[] = [];
    try {
      localStudents = JSON.parse(localStorage.getItem(studentsKey) || '[]');
    } catch (e) {}
    try {
      localMuniStudents = JSON.parse(localStorage.getItem('registeredStudents_muni@geonixa.com') || '[]');
    } catch (e) {}

    const map = new Map<string, any>();
    if (isMuni) {
      MUNI_STUDENTS.forEach(s => {
        if (s?.email) map.set(s.email.toLowerCase().trim(), { ...s, email: s.email.toLowerCase().trim() });
      });
    }
    [...localStudents, ...localMuniStudents].forEach((s: any) => {
      if (s?.email) {
        const clean = s.email.toLowerCase().trim();
        const existing = map.get(clean) || {};
        map.set(clean, { ...existing, ...s, email: clean });
      }
    });
    return Array.from(map.values());
  };

  const getStudentsForBatch = (bName: string) => {
    const all = getAllStudents();
    const cleanTarget = (bName || '').toLowerCase().replace(/batch/gi, '').trim();
    if (!cleanTarget || cleanTarget === 'all' || cleanTarget === 'all batches') {
      return all;
    }
    if (cleanTarget === 'a1 & a2') {
      return all.filter(s => {
        const sb = (s.batch || '').toLowerCase().replace(/batch/gi, '').trim();
        return sb === 'a1' || sb === 'a2' || sb === 'morning' || sb === 'evening';
      });
    }
    return all.filter(s => {
      const sb = (s.batch || '').toLowerCase().replace(/batch/gi, '').trim();
      return (
        sb === cleanTarget ||
        (cleanTarget === 'a1' && sb === 'morning') ||
        (cleanTarget === 'a2' && sb === 'evening')
      );
    });
  };

  const studentsInCurrentBatch = React.useMemo(
    () => getStudentsForBatch(targetBatch),
    [targetBatch, isMuni, exams]
  );

  const filteredStudentsList = React.useMemo(() => {
    const q = studentSearchQuery.toLowerCase().trim();
    if (!q) return studentsInCurrentBatch;
    return studentsInCurrentBatch.filter(
      s =>
        (s.name && s.name.toLowerCase().includes(q)) ||
        (s.roll && s.roll.toLowerCase().includes(q)) ||
        (s.email && s.email.toLowerCase().includes(q))
    );
  }, [studentsInCurrentBatch, studentSearchQuery]);

  const persistExams = async (updatedExams: HyperMeshExamData[]) => {
    setExams(updatedExams);
    try {
      localStorage.setItem(examsKey, JSON.stringify(updatedExams));
      if (isMuni) {
        localStorage.setItem('anuragLmsHyperMeshExams_muni@geonixa.com', JSON.stringify(updatedExams));
      }
    } catch (e) {}

    const promises: Promise<any>[] = [
      saveToCloudflare(examsKey, updatedExams),
      replaceInCloudflare(examsKey, updatedExams)
    ];
    if (isMuni && examsKey !== 'anuragLmsHyperMeshExams_muni@geonixa.com') {
      promises.push(saveToCloudflare('anuragLmsHyperMeshExams_muni@geonixa.com', updatedExams));
      promises.push(replaceInCloudflare('anuragLmsHyperMeshExams_muni@geonixa.com', updatedExams));
    }
    await Promise.all(promises);
  };

  const handlePdfQuestionUpload = async (file: File) => {
    if (!file) return;
    setIsParsingPdf(true);
    setPdfUploadSuccessMsg('');
    setPdfUploadErrorMsg('');
    try {
      const extractedText = await extractTextFromPdf(file);
      if (!extractedText || extractedText.trim().length === 0) {
        setPdfUploadErrorMsg('Could not extract text from this PDF. Please use "Paste Text" instead.');
        return;
      }
      const parsedQuestions = parseMcqQuestionsAndAnswers(extractedText);
      if (!parsedQuestions || parsedQuestions.length === 0) {
        setPdfUploadErrorMsg('No MCQ questions detected in this PDF.');
        return;
      }
      setTheoryQuestions(parsedQuestions.slice(0, 20));
      setIsCustomPaperUploaded(true);
      setPdfUploadSuccessMsg(`✓ Extracted ${Math.min(20, parsedQuestions.length)} questions from "${file.name}".`);
    } catch (err: any) {
      setPdfUploadErrorMsg(err?.message || 'Failed to parse PDF.');
    } finally {
      setIsParsingPdf(false);
    }
  };

  const handlePasteQuestionsSubmit = () => {
    if (!pasteText.trim()) return;
    try {
      const parsedQuestions = parseMcqQuestionsAndAnswers(pasteText);
      if (!parsedQuestions || parsedQuestions.length === 0) {
        setPdfUploadErrorMsg('No MCQ questions detected in pasted text.');
        return;
      }
      setTheoryQuestions(parsedQuestions.slice(0, 20));
      setIsCustomPaperUploaded(true);
      setPdfUploadSuccessMsg(`✓ Extracted ${Math.min(20, parsedQuestions.length)} questions from text.`);
      setShowPasteModal(false);
      setPasteText('');
      setPdfUploadErrorMsg('');
    } catch (err: any) {
      setPdfUploadErrorMsg(err?.message || 'Failed to parse text.');
    }
  };

  const handleConductExam = async (e: React.FormEvent) => {
    e.preventDefault();

    if (conductStudentMode === 'specific' && targetStudentEmails.length === 0) {
      alert("Please select at least one student, or switch to 'All Students in Batch'.");
      return;
    }

    const questionsToUse = theoryQuestions.slice(0, 20);
    if (questionsToUse.length < 20) {
      alert(`Please provide all 20 MCQ questions (currently ${questionsToUse.length}).`);
      return;
    }

    const batchesToCreate: string[] =
      targetBatch === 'All Batches'
        ? availableBatches
        : targetBatch === 'A1 & A2'
        ? ['A1', 'A2']
        : [targetBatch];

    const newExamsToAdd: HyperMeshExamData[] = [];
    const baseTitle = examTitle.trim() || 'HyperMesh Skill Test 1';

    for (const batch of batchesToCreate) {
      let examId = `hypermesh_skill_test_1_${batch}`;
      let targetStudentName = '';
      let batchSpecificEmails: string[] | undefined = undefined;

      if (conductStudentMode === 'specific' && targetStudentEmails.length > 0) {
        const batchStudents = getStudentsForBatch(batch);
        batchSpecificEmails = targetStudentEmails.filter(email =>
          batchStudents.some(s => s.email.toLowerCase().trim() === email.toLowerCase().trim())
        );
        if (batchSpecificEmails.length === 0 && batchesToCreate.length > 1) continue;
        const emailsForExam = batchSpecificEmails.length > 0 ? batchSpecificEmails : targetStudentEmails;

        if (emailsForExam.length === 1) {
          const singleEmail = emailsForExam[0];
          const studentObj = batchStudents.find(s => s.email.toLowerCase().trim() === singleEmail.toLowerCase().trim());
          targetStudentName = studentObj
            ? `${studentObj.name}${studentObj.roll ? ` (${studentObj.roll})` : ''}`
            : singleEmail.split('@')[0];
          const studentPrefix = singleEmail.split('@')[0].replace(/[^a-zA-Z0-9]/g, '_');
          examId = `${examId}_student_${studentPrefix}_${Date.now().toString().slice(-4)}`;
        } else {
          targetStudentName = `${emailsForExam.length} Students`;
          examId = `${examId}_students_${Date.now().toString().slice(-4)}`;
        }
        batchSpecificEmails = emailsForExam;
      }

      newExamsToAdd.push({
        id: examId,
        title: baseTitle,
        assessmentMode: 'mcq',
        theoryQuestions: questionsToUse,
        targetBatch: batch,
        jumbled: true,
        targetStudentEmails: batchSpecificEmails,
        targetStudentName: targetStudentName || undefined,
        conductMode: conductStudentMode === 'specific' ? 'student' : 'batch',
        conductedAt: new Date().toISOString()
      });
    }

    let nextExams = [...exams];
    for (const newEx of newExamsToAdd) {
      if (newEx.conductMode === 'student') {
        nextExams = [...nextExams.filter(ex => ex.id !== newEx.id), newEx];
      } else {
        nextExams = [
          ...nextExams.filter(
            ex =>
              ex.id !== newEx.id &&
              !(
                ex.targetBatch === newEx.targetBatch &&
                (!ex.targetStudentEmails || ex.targetStudentEmails.length === 0)
              )
          ),
          newEx
        ];
      }
    }

    await persistExams(nextExams);
    setIsAdding(false);
    setConductStudentMode('all');
    setTargetStudentEmails([]);
    setStudentSearchQuery('');
  };

  const handleRemoveExam = async (exam: HyperMeshExamData) => {
    if (
      !window.confirm(
        `Are you sure you want to remove "${exam.title}" for Batch ${exam.targetBatch}? This will also remove student submissions and reports for this batch exam.`
      )
    ) {
      return;
    }

    const updatedExams = exams.filter(e => e.id !== exam.id);
    await persistExams(updatedExams);

    const studentsList = getStudentsForBatch(exam.targetBatch);
    const promises: Promise<any>[] = [];

    for (const student of studentsList) {
      if (!student?.email) continue;
      const email = student.email.toLowerCase().trim();
      const keys = [
        `examDraft_${email}_${exam.id}`,
        `weeklyReportDraft_${email}_${exam.id}`,
        `weeklyReport_${email}_${exam.id}`,
        `weeklyReport_${email}_hypermesh_skill_test_1_${exam.targetBatch}`,
        `weeklyReportSubmission_${email}_${exam.id}`,
        `weeklyReportSubmission_${email}_hypermesh_skill_test_1_${exam.targetBatch}`
      ];
      keys.forEach(k => {
        try { localStorage.removeItem(k); } catch (e) {}
        promises.push(saveToCloudflare(k, null));
      });

      const subRecordKey = `weeklyExamSubmissions_${email}`;
      try {
        const localSub = JSON.parse(localStorage.getItem(subRecordKey) || '{}');
        if (localSub[exam.id]) {
          delete localSub[exam.id];
          localStorage.setItem(subRecordKey, JSON.stringify(localSub));
        }
        promises.push(
          getFromCloudflare(subRecordKey).then((cloudSub: any) => {
            const sub = cloudSub || localSub;
            if (sub && sub[exam.id]) {
              delete sub[exam.id];
              return saveToCloudflare(subRecordKey, sub);
            }
          })
        );
      } catch (e) {}
    }
    await Promise.all(promises);
  };

  const handleOpenReExamModal = (exam: HyperMeshExamData) => {
    setReExamModalExam(exam);
    setReExamTab('batch');
    setReExamSelectedBatch(exam.targetBatch || 'A1');
    setReExamSearch('');
    setReExamSuccessMsg('');
  };

  const handleGrantSingleStudentReExam = async (student: any, exam: HyperMeshExamData) => {
    if (!student?.email || !exam) return;
    if (!window.confirm(`Grant Re-Exam for ${student.name} (${student.roll || student.email}) on "${exam.title}"?`)) {
      return;
    }
    setIsProcessingReExam(true);
    setReExamSuccessMsg('');
    try {
      await resetStudentSubmissionForExam(
        student.email.toLowerCase().trim(),
        exam.id,
        student.batch || exam.targetBatch
      );
      setReExamSuccessMsg(`Re-Exam granted for ${student.name}! They can retake the exam now.`);
    } catch (e) {
      alert('Failed to grant re-exam.');
    } finally {
      setIsProcessingReExam(false);
    }
  };

  const handleConductBatchReExam = async (batchName: string, exam: HyperMeshExamData) => {
    const targetStudents = getStudentsForBatch(batchName);
    if (targetStudents.length === 0) {
      alert(`No students found in Batch ${batchName}.`);
      return;
    }
    if (
      !window.confirm(
        `Conduct Re-Exam for all ${targetStudents.length} students in Batch ${batchName} on "${exam.title}"?`
      )
    ) {
      return;
    }
    setIsProcessingReExam(true);
    setReExamSuccessMsg('');
    try {
      const now = new Date().toISOString();
      const cleanB = batchName.replace(/batch/gi, '').trim().toUpperCase();
      const batchReExamKey = `reExamBatch_${exam.id}_${cleanB}`;
      localStorage.setItem(batchReExamKey, now);
      await saveToCloudflare(batchReExamKey, { granted: true, batch: cleanB, examId: exam.id, timestamp: now });
      localStorage.setItem(`reExamBatch_hypermesh_skill_test_1_${cleanB}`, now);
      await saveToCloudflare(`reExamBatch_hypermesh_skill_test_1_${cleanB}`, {
        granted: true,
        batch: cleanB,
        timestamp: now
      });

      for (const student of targetStudents) {
        if (!student?.email) continue;
        await resetStudentSubmissionForExam(student.email.toLowerCase().trim(), exam.id, student.batch || cleanB);
      }
      setReExamSuccessMsg(`Re-Exam enabled for all ${targetStudents.length} students in Batch ${batchName}!`);
    } catch (e) {
      alert('Failed to conduct batch re-exam.');
    } finally {
      setIsProcessingReExam(false);
    }
  };

  if (evaluatingExamId) {
    return (
      <div className="w-full max-w-4xl mx-auto pb-12">
        <div className="bg-white rounded-xl shadow-xs border border-gray-200 p-6">
          <WeeklyExamReport
            pattern={evaluatingExamId}
            isMentor={true}
            loggedInEmail={loggedInEmail}
            onBack={() => setEvaluatingExamId(null)}
          />
        </div>
      </div>
    );
  }

  const filteredExams = exams.filter(exam => {
    if (
      filterExam.trim() &&
      !exam.title.toLowerCase().includes(filterExam.toLowerCase()) &&
      !exam.id.toLowerCase().includes(filterExam.toLowerCase())
    ) {
      return false;
    }
    if (filterBatch !== 'All' && exam.targetBatch !== filterBatch) {
      return false;
    }
    if (filterStudent.trim()) {
      const q = filterStudent.toLowerCase().trim();
      const matchesName = exam.targetStudentName && exam.targetStudentName.toLowerCase().includes(q);
      const matchesEmail =
        exam.targetStudentEmails && exam.targetStudentEmails.some(em => em.toLowerCase().includes(q));
      const inBatch = getStudentsForBatch(exam.targetBatch).some(
        s =>
          (s.name && s.name.toLowerCase().includes(q)) ||
          (s.roll && s.roll.toLowerCase().includes(q)) ||
          (s.email && s.email.toLowerCase().includes(q))
      );
      if (!matchesName && !matchesEmail && !inBatch) return false;
    }
    return true;
  });

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6 pb-12">
      {/* Header & Top Action Buttons */}
      <div className="mb-6">
        {!isAdding ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold text-gray-900">HyperMesh Assessments</h1>
              <p className="text-xs text-gray-500 mt-0.5">
                Conduct HyperMesh Skill Test 1 (20 MCQs) batch-wise with automatic question jumbling.
              </p>
            </div>
            <button
              onClick={() => {
                setExamTitle('HyperMesh Skill Test 1');
                setTargetBatch('A1');
                setConductStudentMode('all');
                setTargetStudentEmails([]);
                setTheoryQuestions(HYPERMESH_SKILL_TEST_1_MCQS.map(q => ({ ...q, options: [...q.options] })));
                setIsAdding(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-primary hover:bg-primary-dark text-white text-xs font-semibold rounded-lg shadow-xs transition-colors cursor-pointer"
            >
              <Plus size={15} /> Conduct HyperMesh Skill Test 1
            </button>
          </div>
        ) : (
          <div className="bg-white border border-gray-200 p-6 rounded-xl shadow-xs relative">
            <button
              onClick={() => setIsAdding(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 p-1.5 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>

            <h3 className="text-xl font-bold text-gray-900 mb-1">Configure HyperMesh Skill Test 1</h3>
            <p className="text-xs text-gray-500 mb-6 flex items-center gap-1.5">
              <Shuffle size={13} className="text-primary" />
              Jumbling System Enabled: All 20 MCQs and options are uniquely shuffled per student. Only the selected batch will receive this test.
            </p>

            <form onSubmit={handleConductExam} className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Exam Title</label>
                  <input
                    type="text"
                    value={examTitle}
                    onChange={e => setExamTitle(e.target.value)}
                    className="w-full px-3.5 py-2 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary text-xs font-medium shadow-xs"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Target Batch
                  </label>
                  <select
                    value={targetBatch}
                    onChange={e => {
                      setTargetBatch(e.target.value);
                      setTargetStudentEmails([]);
                    }}
                    className="w-full px-3.5 py-2 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary text-xs font-medium shadow-xs"
                  >
                    <option value="All Batches">All Batches</option>
                    {availableBatches.map(b => (
                      <option key={b} value={b}>{b} Batch</option>
                    ))}
                    <option value="A1 & A2">A1 &amp; A2 Batches</option>
                    {projectBatches.map(b => (
                      <option key={b.id} value={b.batchNumber}>{b.batchNumber}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-gray-700">Conduct For</label>
                    {conductStudentMode === 'specific' && targetStudentEmails.length > 0 && (
                      <span className="text-[10px] font-bold text-primary">
                        {targetStudentEmails.length} Selected
                      </span>
                    )}
                  </div>
                  <select
                    value={
                      conductStudentMode === 'all'
                        ? 'ALL'
                        : targetStudentEmails.length === 1
                        ? targetStudentEmails[0]
                        : 'CUSTOM'
                    }
                    onChange={e => {
                      const val = e.target.value;
                      if (val === 'ALL') {
                        setConductStudentMode('all');
                        setTargetStudentEmails([]);
                      } else if (val === 'CUSTOM') {
                        setConductStudentMode('specific');
                      } else {
                        setConductStudentMode('specific');
                        setTargetStudentEmails([val]);
                      }
                    }}
                    className="w-full px-3.5 py-2 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary text-xs font-medium shadow-xs"
                  >
                    <option value="ALL">All Students in {targetBatch} (Default)</option>
                    <option value="CUSTOM">Select Specific Students...</option>
                    {studentsInCurrentBatch.length > 0 && (
                      <optgroup label={`Students in ${targetBatch} (${studentsInCurrentBatch.length})`}>
                        {studentsInCurrentBatch.map(s => (
                          <option key={s.email} value={s.email}>
                            {s.roll ? `[${s.roll}] ` : ''}
                            {s.name} ({s.email})
                          </option>
                        ))}
                      </optgroup>
                    )}
                  </select>
                </div>
              </div>

              {/* Specific Student Multi-Select Panel */}
              {conductStudentMode === 'specific' && (
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-3.5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-200 pb-2.5">
                    <div className="flex items-center gap-2">
                      <User size={15} className="text-primary" />
                      <span className="text-xs font-bold text-gray-900">
                        Student-Wise Conduct ({targetStudentEmails.length} of {studentsInCurrentBatch.length} Selected)
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() =>
                          setTargetStudentEmails(studentsInCurrentBatch.map(s => s.email.toLowerCase().trim()))
                        }
                        className="text-primary hover:underline font-semibold cursor-pointer text-[11px]"
                      >
                        Select All
                      </button>
                      <span className="text-gray-300">|</span>
                      <button
                        type="button"
                        onClick={() => setTargetStudentEmails([])}
                        className="text-gray-500 hover:text-red-600 font-semibold cursor-pointer text-[11px]"
                      >
                        Clear
                      </button>
                    </div>
                  </div>

                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={13} />
                    <input
                      type="text"
                      placeholder="Search student by name, roll no, or email..."
                      value={studentSearchQuery}
                      onChange={e => setStudentSearchQuery(e.target.value)}
                      className="w-full pl-8 pr-3 py-1.5 bg-white border border-gray-300 rounded-md text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>

                  <div className="max-h-48 overflow-y-auto border border-gray-200 rounded-md bg-white divide-y divide-gray-100">
                    {filteredStudentsList.map(student => {
                      const sEmail = (student.email || '').toLowerCase().trim();
                      const isChecked = targetStudentEmails.some(e => e.toLowerCase().trim() === sEmail);
                      return (
                        <label
                          key={sEmail}
                          className={`flex items-center justify-between p-2 text-xs hover:bg-gray-50 cursor-pointer ${
                            isChecked ? 'bg-primary/5' : ''
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={e => {
                                if (e.target.checked) {
                                  setTargetStudentEmails(prev => [...prev, sEmail]);
                                } else {
                                  setTargetStudentEmails(prev =>
                                    prev.filter(em => em.toLowerCase().trim() !== sEmail)
                                  );
                                }
                              }}
                              className="accent-primary rounded h-3.5 w-3.5 cursor-pointer"
                            />
                            <div className="truncate">
                              <span className="font-semibold text-gray-900">{student.name}</span>
                              {student.roll && (
                                <span className="ml-1.5 px-1 text-[10px] font-mono bg-gray-100 text-gray-600 rounded border border-gray-200">
                                  {student.roll}
                                </span>
                              )}
                              <span className="text-[10px] text-gray-400 block truncate">{sEmail}</span>
                            </div>
                          </div>
                          <span className="text-[10px] font-semibold text-gray-500 px-1.5 py-0.5 bg-gray-100 rounded border border-gray-200">
                            Batch {student.batch}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 20 MCQs Question Paper Section */}
              <div className="bg-gray-50/50 p-4 rounded-lg border border-gray-200 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-200 pb-2">
                  <div>
                    <h4 className="font-semibold text-gray-900 text-sm">
                      Multiple Choice Questions ({theoryQuestions.length} MCQs • FEM &amp; HyperMesh)
                    </h4>
                    <p className="text-[11px] text-gray-500">
                      Pre-loaded with your 20 FEM &amp; HyperMesh questions and answer keys.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <label
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 rounded-lg text-xs font-medium cursor-pointer ${
                        isParsingPdf ? 'opacity-60 pointer-events-none' : ''
                      }`}
                    >
                      {isParsingPdf ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
                      <span>Upload PDF</span>
                      <input
                        type="file"
                        accept=".pdf,.txt"
                        className="hidden"
                        onChange={e => {
                          const f = e.target.files?.[0];
                          if (f) handlePdfQuestionUpload(f);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowPasteModal(!showPasteModal)}
                      className="px-2.5 py-1.5 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 rounded-lg text-xs font-medium cursor-pointer"
                    >
                      {showPasteModal ? 'Hide Paste' : 'Paste Text'}
                    </button>
                    {isCustomPaperUploaded && (
                      <button
                        type="button"
                        onClick={() => {
                          setTheoryQuestions(HYPERMESH_SKILL_TEST_1_MCQS.map(q => ({ ...q, options: [...q.options] })));
                          setIsCustomPaperUploaded(false);
                          setPdfUploadSuccessMsg('Reset to default 20 HyperMesh MCQs.');
                        }}
                        className="text-xs text-red-600 hover:underline font-medium cursor-pointer"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>

                {showPasteModal && (
                  <div className="p-3 bg-white border border-gray-200 rounded-lg space-y-2">
                    <textarea
                      rows={4}
                      value={pasteText}
                      onChange={e => setPasteText(e.target.value)}
                      placeholder="Paste 20 MCQs and answers here..."
                      className="w-full p-2 text-xs font-mono border border-gray-200 rounded-md"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowPasteModal(false)}
                        className="px-3 py-1 text-xs text-gray-600 hover:bg-gray-100 rounded"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handlePasteQuestionsSubmit}
                        className="px-3 py-1 text-xs font-semibold text-white bg-primary rounded"
                      >
                        Parse Questions
                      </button>
                    </div>
                  </div>
                )}

                {pdfUploadSuccessMsg && (
                  <div className="flex items-center gap-2 p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-md text-xs font-medium">
                    <CheckCircle2 size={15} />
                    <span>{pdfUploadSuccessMsg}</span>
                  </div>
                )}
                {pdfUploadErrorMsg && (
                  <div className="flex items-center gap-2 p-2.5 bg-red-50 border border-red-200 text-red-700 rounded-md text-xs font-medium">
                    <AlertCircle size={15} />
                    <span>{pdfUploadErrorMsg}</span>
                  </div>
                )}

                <div className="max-h-[420px] overflow-y-auto space-y-4 pr-2">
                  {theoryQuestions.map((q, qIdx) => (
                    <div key={qIdx} className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm space-y-3">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                          <label className="text-xs font-bold text-primary uppercase">
                            Question {qIdx + 1}
                          </label>
                          {q.section && (
                            <span className="text-[10px] font-semibold text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                              {q.section}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-gray-500 font-medium">Correct Answer:</span>
                          <select
                            value={q.answerIndex}
                            onChange={e => {
                              const updated = [...theoryQuestions];
                              updated[qIdx].answerIndex = Number(e.target.value);
                              setTheoryQuestions(updated);
                            }}
                            className="text-xs border border-primary/40 bg-orange-50 text-orange-900 rounded font-bold px-2 py-1 focus:outline-none"
                          >
                            <option value={0}>Option A</option>
                            <option value={1}>Option B</option>
                            <option value={2}>Option C</option>
                            <option value={3}>Option D</option>
                          </select>
                        </div>
                      </div>
                      <input
                        type="text"
                        value={q.question}
                        onChange={e => {
                          const updated = [...theoryQuestions];
                          updated[qIdx].question = e.target.value;
                          setTheoryQuestions(updated);
                        }}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm font-medium focus:outline-none focus:border-primary"
                      />
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {['A', 'B', 'C', 'D'].map((label, optIdx) => (
                          <div key={optIdx} className="flex items-center gap-2 bg-gray-50 p-1.5 rounded-lg border border-gray-100">
                            <span className="text-xs font-bold text-gray-500 w-5 text-center">{label}</span>
                            <input
                              type="text"
                              value={q.options[optIdx] || ''}
                              onChange={e => {
                                const updated = [...theoryQuestions];
                                const newOpts = [...updated[qIdx].options];
                                newOpts[optIdx] = e.target.value;
                                updated[qIdx].options = newOpts;
                                setTheoryQuestions(updated);
                              }}
                              className="w-full px-2 py-1 bg-white border border-gray-200 rounded text-xs focus:outline-none focus:border-primary"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAdding(false)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-primary hover:bg-primary-dark text-white rounded-lg font-medium text-xs transition-colors shadow-xs cursor-pointer"
                >
                  Submit &amp; Conduct Exam ({targetBatch})
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* Filters */}
      {exams.length > 0 && (
        <div className="flex flex-col md:flex-row gap-3 mb-4">
          <input
            type="text"
            placeholder="Search by Exam Title..."
            value={filterExam}
            onChange={e => setFilterExam(e.target.value)}
            className="px-3.5 py-2 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary text-xs flex-1 shadow-xs"
          />
          <select
            value={filterBatch}
            onChange={e => setFilterBatch(e.target.value)}
            className="px-3.5 py-2 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary text-xs font-medium flex-1 md:flex-none md:w-48 shadow-xs cursor-pointer"
          >
            <option value="All">All Batches</option>
            {availableBatches.map(b => (
              <option key={b} value={b}>
                {b} Batch
              </option>
            ))}
            {projectBatches.map(b => (
              <option key={b.id} value={b.batchNumber}>
                {b.batchNumber}
              </option>
            ))}
          </select>
          <div className="relative flex-1 md:w-60">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={13} />
            <input
              type="text"
              placeholder="Filter by Student (Name, Roll, Email)..."
              value={filterStudent}
              onChange={e => setFilterStudent(e.target.value)}
              className="w-full pl-8 pr-3 py-2 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary text-xs shadow-xs"
            />
          </div>
        </div>
      )}

      {/* Conducted Exams List */}
      <div className="grid grid-cols-1 gap-4">
        {filteredExams.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-xl p-10 text-center space-y-2 shadow-xs">
            <FileText className="mx-auto text-gray-300" size={40} />
            <h3 className="text-base font-bold text-gray-900">No HyperMesh Exams Conducted Yet</h3>
            <p className="text-xs text-gray-500 max-w-md mx-auto">
              Click <strong>+ Conduct HyperMesh Skill Test 1</strong> above to publish the 20-MCQ jumbled exam for Batch A1 or Batch A2. Once conducted, students in that batch will see it under Assessments.
            </p>
          </div>
        ) : (
          filteredExams.map(exam => (
            <div
              key={exam.id}
              className="bg-white border border-gray-200 rounded-xl p-4 sm:p-5 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4 hover:border-gray-300 transition-colors"
            >
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-bold text-base text-gray-900">{exam.title}</h3>
                <span className="px-2 py-0.5 bg-gray-100 text-gray-700 border border-gray-200 text-xs font-semibold rounded-md">
                  {exam.targetBatch}
                </span>
                {(!exam.targetStudentEmails || exam.targetStudentEmails.length === 0) ? (
                  <span className="px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 text-xs font-semibold rounded-md flex items-center gap-1">
                    <Users size={11} /> Entire Batch
                  </span>
                ) : (
                  <span className="px-2 py-0.5 bg-amber-50 text-amber-700 border border-amber-200 text-xs font-semibold rounded-md flex items-center gap-1">
                    <User size={11} /> {exam.targetStudentName || `${exam.targetStudentEmails.length} Student(s)`}
                  </span>
                )}
                <span className="px-2 py-0.5 bg-purple-50 text-purple-700 border border-purple-200 text-xs font-semibold rounded-md flex items-center gap-1">
                  <Shuffle size={11} /> Jumbled • {exam.theoryQuestions?.length || 20} MCQs
                </span>
              </div>

              <div className="w-full md:w-auto flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setEvaluatingExamId(exam.id)}
                  className="px-3.5 py-1.5 bg-primary hover:bg-primary-dark text-white font-medium text-xs rounded-lg shadow-xs transition-colors cursor-pointer"
                >
                  Evaluate Submissions
                </button>
                <button
                  onClick={() => handleOpenReExamModal(exam)}
                  className="px-3 py-1.5 bg-white hover:bg-gray-50 border border-gray-300 text-gray-700 font-medium text-xs rounded-lg transition-colors inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <RotateCcw size={13} />
                  <span>Re-Exam</span>
                </button>
                <button
                  onClick={() => handleRemoveExam(exam)}
                  className="px-2.5 py-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 font-medium text-xs rounded-lg transition-colors cursor-pointer"
                >
                  Remove
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Re-Exam Modal */}
      {reExamModalExam && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] flex flex-col shadow-xl border border-gray-200 my-auto overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between shrink-0 bg-white">
              <div className="flex items-center gap-3">
                <span className="p-2 bg-gray-100 text-gray-700 rounded-md border border-gray-200">
                  <RotateCcw size={18} />
                </span>
                <div>
                  <h3 className="text-base font-bold text-gray-900">Conduct Re-Exam</h3>
                  <p className="text-xs text-gray-500">
                    {reExamModalExam.title} • Batch <span className="text-primary font-semibold">{reExamModalExam.targetBatch}</span>
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setReExamModalExam(null);
                  setReExamSuccessMsg('');
                }}
                className="text-gray-400 hover:text-gray-600 p-1.5 hover:bg-gray-100 rounded-md cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 flex-1">
              {reExamSuccessMsg && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-md flex items-center gap-2 text-xs font-medium">
                  <Check size={16} className="text-emerald-600 shrink-0" />
                  <span>{reExamSuccessMsg}</span>
                </div>
              )}

              <div className="flex rounded-md bg-gray-100 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setReExamTab('batch');
                    setReExamSuccessMsg('');
                  }}
                  className={`flex-1 py-1.5 rounded-md text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer ${
                    reExamTab === 'batch' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500'
                  }`}
                >
                  <Users size={14} /> Batch-Wise Re-Exam
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setReExamTab('student');
                    setReExamSuccessMsg('');
                  }}
                  className={`flex-1 py-1.5 rounded-md text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer ${
                    reExamTab === 'student' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500'
                  }`}
                >
                  <User size={14} /> Student-Wise Re-Exam
                </button>
              </div>

              {reExamTab === 'batch' ? (
                (() => {
                  const targetStudents = getStudentsForBatch(reExamSelectedBatch);
                  return (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">Select Target Batch</label>
                        <select
                          value={reExamSelectedBatch}
                          onChange={e => setReExamSelectedBatch(e.target.value)}
                          className="w-full px-3 py-2 bg-white border border-gray-300 rounded-md text-xs font-medium"
                        >
                          <option value="All Batches">All Batches</option>
                          {availableBatches.map(b => (
                            <option key={b} value={b}>{b} Batch</option>
                          ))}
                        </select>
                      </div>
                      <button
                        type="button"
                        disabled={isProcessingReExam || targetStudents.length === 0}
                        onClick={() => handleConductBatchReExam(reExamSelectedBatch, reExamModalExam)}
                        className="w-full py-2.5 px-4 rounded-md font-medium text-white bg-primary hover:bg-primary-dark text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                      >
                        <RotateCcw size={15} />
                        <span>
                          {isProcessingReExam
                            ? 'Processing...'
                            : `Conduct Re-Exam for Batch ${reExamSelectedBatch} (${targetStudents.length} Students)`}
                        </span>
                      </button>
                    </div>
                  );
                })()
              ) : (
                (() => {
                  const studentsInBatch = getStudentsForBatch(reExamSelectedBatch);
                  const q = reExamSearch.toLowerCase().trim();
                  const filtered = studentsInBatch.filter(
                    s =>
                      !q ||
                      (s.name && s.name.toLowerCase().includes(q)) ||
                      (s.roll && s.roll.toLowerCase().includes(q)) ||
                      (s.email && s.email.toLowerCase().includes(q))
                  );
                  return (
                    <div className="space-y-3">
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
                          <input
                            type="text"
                            placeholder="Search student..."
                            value={reExamSearch}
                            onChange={e => setReExamSearch(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-md text-xs"
                          />
                        </div>
                        <select
                          value={reExamSelectedBatch}
                          onChange={e => setReExamSelectedBatch(e.target.value)}
                          className="px-3 py-2 border border-gray-300 rounded-md text-xs"
                        >
                          <option value="All Batches">All Batches</option>
                          {availableBatches.map(b => (
                            <option key={b} value={b}>{b}</option>
                          ))}
                        </select>
                      </div>
                      <div className="max-h-[320px] overflow-y-auto border border-gray-200 rounded-md p-2 divide-y divide-gray-100">
                        {filtered.map(student => (
                          <div key={student.email} className="py-2 px-2 flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <span className="font-semibold text-xs text-gray-900">{student.name}</span>
                              {student.roll && (
                                <span className="ml-1.5 text-[10px] px-1.5 py-0.5 bg-gray-100 rounded border border-gray-200">
                                  {student.roll}
                                </span>
                              )}
                              <span className="block text-[11px] text-gray-500 truncate">{student.email}</span>
                            </div>
                            <button
                              type="button"
                              disabled={isProcessingReExam}
                              onClick={() => handleGrantSingleStudentReExam(student, reExamModalExam)}
                              className="px-2.5 py-1 rounded-md text-xs font-medium text-gray-700 bg-white hover:bg-gray-50 border border-gray-300 flex items-center gap-1 cursor-pointer"
                            >
                              <RotateCcw size={12} /> Grant Re-Exam
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()
              )}
            </div>

            <div className="px-6 py-3 border-t border-gray-200 flex justify-end bg-gray-50">
              <button
                type="button"
                onClick={() => {
                  setReExamModalExam(null);
                  setReExamSuccessMsg('');
                }}
                className="px-4 py-2 bg-white border border-gray-300 text-gray-700 font-medium rounded-md text-xs cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HyperMeshAssessments;
