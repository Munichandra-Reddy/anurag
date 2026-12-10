import { MUNI_A1_STUDENTS, MUNI_A2_STUDENTS } from './students';

export interface HyperMeshMCQQuestion {
  question: string;
  options: string[];
  answerIndex: number;
  section?: string;
}

export const HYPERMESH_SKILL_TEST_1_MCQS: HyperMeshMCQQuestion[] = [
  // Section A – Fundamentals of FEM (Finite Element Method)
  {
    section: 'Section A – Fundamentals of FEM (Finite Element Method)',
    question: 'What is the full form of FEM?',
    options: [
      'Finite Engineering Method',
      'Finite Element Method',
      'Fundamental Element Method',
      'Functional Engineering Method'
    ],
    answerIndex: 1 // 1-B
  },
  {
    section: 'Section A – Fundamentals of FEM (Finite Element Method)',
    question: 'What is the primary purpose of FEM?',
    options: [
      'Creating 3D models',
      'Analyzing the behavior of engineering structures and components',
      'Preparing 2D drawings',
      'Manufacturing components'
    ],
    answerIndex: 1 // 2-B
  },
  {
    section: 'Section A – Fundamentals of FEM (Finite Element Method)',
    question: 'What is the process of dividing a complex model into smaller elements called?',
    options: [
      'Meshing',
      'Rendering',
      'Modeling',
      'Drafting'
    ],
    answerIndex: 0 // 3-A
  },
  {
    section: 'Section A – Fundamentals of FEM (Finite Element Method)',
    question: 'What is a node in FEM?',
    options: [
      'A material property',
      'A connection point between elements',
      'A type of load',
      'A boundary condition'
    ],
    answerIndex: 1 // 4-B
  },
  {
    section: 'Section A – Fundamentals of FEM (Finite Element Method)',
    question: 'Which of the following is an example of a 1D element?',
    options: [
      'Shell element',
      'Solid element',
      'Beam element',
      'Hexa element'
    ],
    answerIndex: 2 // 5-C
  },
  {
    section: 'Section A – Fundamentals of FEM (Finite Element Method)',
    question: 'Which element is commonly used for thin-walled structures?',
    options: [
      'Shell element',
      'Beam element',
      'Solid element',
      'Spring element'
    ],
    answerIndex: 0 // 6-A
  },
  {
    section: 'Section A – Fundamentals of FEM (Finite Element Method)',
    question: 'What is the main difference between a tetrahedral and a hexahedral element?',
    options: [
      'Tetrahedral has four faces, while hexahedral has six faces',
      'Both have the same number of faces',
      'Hexahedral has four faces, while tetrahedral has six faces',
      'Neither has faces'
    ],
    answerIndex: 0 // 7-A
  },
  {
    section: 'Section A – Fundamentals of FEM (Finite Element Method)',
    question: 'What is the purpose of boundary conditions in FEM?',
    options: [
      'To change the material color',
      'To define constraints and applied conditions',
      'To create geometry',
      'To delete elements'
    ],
    answerIndex: 1 // 8-B
  },
  {
    section: 'Section A – Fundamentals of FEM (Finite Element Method)',
    question: 'Which of the following is an example of a boundary condition?',
    options: [
      'Fixed support',
      'Material density',
      'Element size',
      'Node numbering'
    ],
    answerIndex: 0 // 9-A
  },
  {
    section: 'Section A – Fundamentals of FEM (Finite Element Method)',
    question: 'What does the term DOF mean in FEM?',
    options: [
      'Degree of Force',
      'Direction of Failure',
      'Degree of Freedom',
      'Density of Force'
    ],
    answerIndex: 2 // 10-C
  },

  // Section B – Loads, Materials & Analysis
  {
    section: 'Section B – Loads, Materials & Analysis',
    question: 'Which of the following is a commonly used material property in structural analysis?',
    options: [
      "Young's Modulus",
      'Element color',
      'Mesh density',
      'Node number'
    ],
    answerIndex: 0 // 11-A
  },
  {
    section: 'Section B – Loads, Materials & Analysis',
    question: "What is Poisson's Ratio?",
    options: [
      'Ratio of stress to strain',
      'Ratio of lateral strain to longitudinal strain (with a negative sign)',
      'Ratio of force to area',
      'Ratio of mass to volume'
    ],
    answerIndex: 1 // 12-B
  },
  {
    section: 'Section B – Loads, Materials & Analysis',
    question: 'Which unit is commonly used for stress?',
    options: [
      'Newton',
      'Pascal (Pa)',
      'Kilogram',
      'Meter'
    ],
    answerIndex: 1 // 13-B
  },
  {
    section: 'Section B – Loads, Materials & Analysis',
    question: 'What does von Mises stress help us evaluate?',
    options: [
      'Temperature distribution',
      'Equivalent stress for yielding assessment',
      'Total mass',
      'Mesh quality'
    ],
    answerIndex: 1 // 14-B
  },
  {
    section: 'Section B – Loads, Materials & Analysis',
    question: 'What is the purpose of a static structural analysis?',
    options: [
      'To study structural response under loads that do not vary significantly with time',
      'To calculate fluid flow',
      'To create surface geometry',
      'To study sound waves only'
    ],
    answerIndex: 0 // 15-A
  },
  {
    section: 'Section B – Loads, Materials & Analysis',
    question: 'What is displacement in structural analysis?',
    options: [
      'Change in position of a node or point due to loading',
      'Total weight of a component',
      'Material density',
      'Element size'
    ],
    answerIndex: 0 // 16-A
  },
  {
    section: 'Section B – Loads, Materials & Analysis',
    question: 'What happens when a component is subjected to excessive stress beyond its yield strength?',
    options: [
      'It always returns to its original shape',
      'It may undergo permanent deformation',
      'Its density becomes zero',
      'Its material changes automatically'
    ],
    answerIndex: 1 // 17-B
  },

  // Section C – HyperMesh Basics
  {
    section: 'Section C – HyperMesh Basics',
    question: 'What is HyperMesh primarily used for?',
    options: [
      '2D drafting',
      'Pre-processing and finite element model preparation',
      'Photo editing',
      'CNC programming'
    ],
    answerIndex: 1 // 18-B
  },
  {
    section: 'Section C – HyperMesh Basics',
    question: 'Which company develops HyperMesh?',
    options: [
      'Autodesk',
      'Dassault Systèmes',
      'Altair',
      'Siemens'
    ],
    answerIndex: 2 // 19-C
  },
  {
    section: 'Section C – HyperMesh Basics',
    question: 'What is the main purpose of meshing in HyperMesh?',
    options: [
      'To create realistic materials',
      'To divide geometry into finite elements for analysis',
      'To generate engineering drawings',
      'To calculate manufacturing cost'
    ],
    answerIndex: 1 // 20-B
  }
];

function stringToSeed(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

function seededRandom(seedRef: { value: number }): number {
  const x = Math.sin(seedRef.value++) * 10000;
  return x - Math.floor(x);
}

/**
 * Returns a deterministically jumbled copy of the 20 HyperMesh Skill Test 1 MCQs
 * uniquely shuffled for the given student identifier (email or roll).
 * Both the question order and option order (with updated answerIndex) are jumbled.
 */
export function getJumbledHyperMeshSkillTest1Questions(
  studentIdentifier?: string,
  baseQuestions?: HyperMeshMCQQuestion[]
): HyperMeshMCQQuestion[] {
  const source = (baseQuestions && baseQuestions.length > 0) ? baseQuestions : HYPERMESH_SKILL_TEST_1_MCQS;
  const cleanSeed = (studentIdentifier || '').toLowerCase().trim();
  const questionsCopy = source.map(q => ({
    ...q,
    options: [...q.options]
  }));

  if (!cleanSeed) return questionsCopy;

  const seedRef = { value: stringToSeed(`${cleanSeed}_hypermesh_skill_test_1`) || 73 };

  // Fisher-Yates deterministic shuffle of question order
  for (let i = questionsCopy.length - 1; i > 0; i--) {
    const j = Math.floor(seededRandom(seedRef) * (i + 1));
    const temp = questionsCopy[i];
    questionsCopy[i] = questionsCopy[j];
    questionsCopy[j] = temp;
  }

  // Also deterministically shuffle options within each question while preserving the correct answerIndex
  for (let qIdx = 0; qIdx < questionsCopy.length; qIdx++) {
    const q = questionsCopy[qIdx];
    const indexedOptions = q.options.map((text, idx) => ({
      text,
      isCorrect: idx === q.answerIndex
    }));
    for (let i = indexedOptions.length - 1; i > 0; i--) {
      const j = Math.floor(seededRandom(seedRef) * (i + 1));
      const temp = indexedOptions[i];
      indexedOptions[i] = indexedOptions[j];
      indexedOptions[j] = temp;
    }
    q.options = indexedOptions.map(o => o.text);
    const newCorrectIdx = indexedOptions.findIndex(o => o.isCorrect);
    q.answerIndex = newCorrectIdx >= 0 ? newCorrectIdx : 0;
  }

  return questionsCopy;
}

/**
 * Helper to check if a student belongs to Batch A1 or A2 (the eligible batches for HyperMesh Skill Test 1).
 */
export function isHyperMeshBatchA1OrA2(batch?: string, studentIdentifier?: string): 'A1' | 'A2' | null {
  const cleanBatch = (batch || '').toLowerCase().replace(/batch/gi, '').trim();
  if (cleanBatch === 'a1' || cleanBatch === 'morning') return 'A1';
  if (cleanBatch === 'a2' || cleanBatch === 'evening') return 'A2';

  const cleanId = (studentIdentifier || '').toLowerCase().trim();
  if (cleanId) {
    if (MUNI_A1_STUDENTS.some(s => s.email.toLowerCase() === cleanId || s.roll.toLowerCase() === cleanId)) {
      return 'A1';
    }
    if (MUNI_A2_STUDENTS.some(s => s.email.toLowerCase() === cleanId || s.roll.toLowerCase() === cleanId)) {
      return 'A2';
    }
  }
  return null;
}
